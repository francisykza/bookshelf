// 1.195 · Eliges qué miniatura montas, la casa de baños en su pabellón y el cambio de Libocoins por Plumas
// (docs/qa/miniaturas-elegir.md), en un Postgres real (PGlite) con todas las migraciones. Las piezas se cuentan por miniatura
// (sacadas del contador de antes, sin perder ninguna); sin elegir, el orden de siempre; la casa de baños cuesta 150 por pieza y
// llega en su pabellón (cada fase es el pabellón con la casa); 2 Libocoins por Pluma, de 10 en 10, hasta 30 a la semana.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { CATALOG, isEspecial } from '../catalog';
import { missionsOf } from '../dailyMissions';
import { starterRoom } from '../demo';
import { BANOS, CAMBIO, COLA, MINIATURAS, PLUMAS_DE, idMiniatura, montandoDe } from '../miniatura';
import { findFreeSpot } from '../room';

let db;
let A;
let B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const hoy = () => db.query("select to_char(current_date, 'YYYY-MM-DD') as d").then((r) => r.rows[0].d);
const cuenta = (u) => db.query('select plumas, tickets, miniatura, series, elegida, cambio_semana, cambio_plumas from piso_cuentas where user_id = $1', [u]).then((r) => r.rows[0]);
const poner = (u, campos) => {
  const claves = Object.keys(campos);
  return db.query(`update piso_cuentas set ${claves.map((k, i) => `${k} = $${i + 2}`).join(', ')} where user_id = $1`, [u, ...claves.map((k) => (k === 'series' ? JSON.stringify(campos[k]) : campos[k]))]);
};
const copias = (u) =>
  db.query("select mueble, copias from piso_inventario where user_id = $1 and (mueble like '%miniatura%' or mueble like 'vitrina%') and copias > 0", [u]).then((r) => Object.fromEntries(r.rows.map((x) => [x.mueble, x.copias])));
const elegir = async (u, serie) => call(u, 'select piso_miniatura_elegir($1, $2::date)', [serie, await hoy()]);
const cambiar = async (u, n) => call(u, 'select piso_plumas_cambiar($1, $2::date)', [n, await hoy()]);
const armario = async (u) => call(u, 'select piso_mi_armario($1::date)', [await hoy()]);
/** Una misión de hoy (borrando antes lo hecho, como si fuera otro día): +10 Plumas. */
async function mision(u) {
  await db.query('delete from piso_diarias where user_id = $1', [u]);
  const d = await hoy();
  // 1.217: uno de los que rotan (10 Plumas); el de leer da 20
  return call(u, 'select piso_mision_diaria($1, $2::date)', [missionsOf(d)[1].id, d]);
}
const limpiar = async (u) => {
  await db.query("update piso_inventario set copias = 0 where user_id = $1 and (mueble like '%miniatura%' or mueble like 'vitrina%')", [u]);
  await poner(u, { plumas: 0, miniatura: 0, series: {}, elegida: null, cambio_semana: null, cambio_plumas: 0 });
};

beforeAll(async () => {
  db = await createDatabase();
  [A, B] = await createUsers(db, 2);
  for (const [i, u] of [A, B].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
    await as(db, u, (q) => q('select piso_mi_inventario()'));
  }
}, 60000);

describe('la casa de baños en el catálogo', () => {
  it('seis fases de suelo, 2 × 2 y especiales, las mismas en el servidor y en catalog.js; fuera de la cola de las vitrinas', async () => {
    expect(MINIATURAS.map((c) => c.serie)).toEqual(['libreria', 'victoriana', 'barco', 'dragon', 'bar', 'banos', 'bruma', 'arena', 'libo', 'botica']);
    expect(COLA.some((c) => c.serie === 'banos')).toBe(false);
    expect(BANOS.especial).toBe(true);
    const { rows } = await db.query("select id, capa, w, d, rareza from piso_catalogo where id like 'casa-banos-miniatura%' order by id");
    expect(rows).toHaveLength(6);
    for (const r of rows) {
      expect(r).toMatchObject({ capa: 'suelo', w: 2, d: 2, rareza: 'especial' });
      const c = CATALOG.find((x) => x.id === r.id);
      expect(c).toMatchObject({ serie: 'banos', capa: 'suelo', w: 2, d: 2 });
      expect(isEspecial(c)).toBe(true);
    }
    // El mismo id en el servidor y en la app para cada fase de cada miniatura
    const { rows: ids } = await db.query('select s, f, piso_miniatura_fase_id(s, f) as id from unnest($1::text[]) as s, generate_series(1, 6) as f', [MINIATURAS.map((c) => c.serie)]);
    for (const r of ids) expect(r.id).toBe(idMiniatura(r.f, r.s));
    // Y el mismo precio
    const { rows: precios } = await db.query('select s, piso_miniatura_precio(s) as p from unnest($1::text[]) as s', [MINIATURAS.map((c) => c.serie)]);
    for (const r of precios) expect(r.p).toBe(PLUMAS_DE[r.s]);
  });
});

describe('las piezas por miniatura', () => {
  it('la migración las saca del contador de antes sin perder ninguna (y se puede volver a aplicar)', async () => {
    await poner(A, { miniatura: 20, series: {} });
    await poner(B, { miniatura: 0, series: {} });
    const sql = readFileSync('supabase/migrations/20270110120000_miniaturas_elegir.sql', 'utf8');
    // 1.196: la de las especiales vuelve a dejar sus funciones (esta las redefine con las seis de antes)
    const especiales = readFileSync('supabase/migrations/20270111120000_miniaturas_especiales.sql', 'utf8');
    await db.exec(sql);
    await db.exec(especiales);
    expect((await cuenta(A)).series).toEqual({ libreria: 6, victoriana: 6, barco: 6, dragon: 2, bar: 0 });
    expect((await cuenta(B)).series).toEqual({});
    // Otra vez: no cambia lo ya contado
    await poner(A, { series: { libreria: 6, victoriana: 6, barco: 6, dragon: 3, bar: 0 } });
    await db.exec(sql);
    await db.exec(especiales);
    expect((await cuenta(A)).series.dragon).toBe(3);
  });

  it('sin elegir, la primera sin acabar en el orden de siempre (como montandoDe)', async () => {
    const casos = [
      [{}, null],
      [{ libreria: 6, victoriana: 2 }, null],
      [{ libreria: 6, victoriana: 6, barco: 6, dragon: 6, bar: 6 }, null],
      [{ libreria: 6 }, 'bar'],
      [{ libreria: 6, bar: 6 }, 'bar'],
      [{ libreria: 6, victoriana: 6, barco: 6, dragon: 6, bar: 6, banos: 6 }, null],
    ];
    for (const [series, elegida] of casos) {
      const { rows } = await db.query('select piso_miniatura_montando($1::jsonb, $2) as m', [JSON.stringify(series), elegida]);
      expect(rows[0].m).toBe(montandoDe(series, elegida));
    }
  });

  it('eliges el bar con la librería a medias: las Plumas van al bar y la librería se queda como está', async () => {
    await limpiar(A);
    await poner(A, { plumas: 80, series: { libreria: 2 }, miniatura: 2 });
    await db.query('insert into piso_inventario (user_id, mueble, copias) values ($1, $2, 1), ($1, $3, 1) on conflict (user_id, mueble) do update set copias = 1', [A, 'libreria-miniatura-dos', 'vitrina-miniaturas']);
    const a = await elegir(A, 'bar');
    expect(a).toMatchObject({ montando: 'bar', precio: 90, pieza: null, plumas: 80 });
    const r = await mision(A);
    expect(r).toMatchObject({ pieza: 'bar-sotano-miniatura-uno', plumas: 0, piezas: 3, montando: 'bar' });
    expect(r.series).toEqual({ libreria: 2, bar: 1 });
    expect(await copias(A)).toEqual({ 'libreria-miniatura-dos': 1, 'bar-sotano-miniatura-uno': 1, 'vitrina-miniaturas': 1 });
  });

  it('acabada la elegida, las Plumas siguen a la primera sin acabar; no se elige una acabada ni una que no existe', async () => {
    await limpiar(A);
    await poner(A, { plumas: 80, series: { libreria: 2, bar: 5 }, miniatura: 7, elegida: 'bar' });
    await db.query('insert into piso_inventario (user_id, mueble, copias) values ($1, $2, 1) on conflict (user_id, mueble) do update set copias = 1', [A, 'bar-sotano-miniatura-cinco']);
    const r = await mision(A);
    expect(r).toMatchObject({ pieza: 'bar-sotano-miniatura', montando: 'libreria' });
    expect(await rejects(elegir(A, 'bar'))).toMatch(/ya está acabada/);
    expect(await rejects(elegir(A, 'castillo'))).toMatch(/no existe/);
  });

  it('con Plumas de sobra, al elegir llegan las piezas que den de una vez (como mucho, una miniatura entera)', async () => {
    await limpiar(A);
    await poner(A, { plumas: 1000, series: { libreria: 6, victoriana: 6, barco: 6, dragon: 6, bar: 6 }, miniatura: 30 });
    const a = await elegir(A, 'banos');
    expect(a.pieza).toBe('casa-banos-miniatura');
    expect(a.series.banos).toBe(6);
    // 1.196: acabada la casa de baños, sigue el duelo en la bruma
    expect(a).toMatchObject({ plumas: 1000 - 6 * 150, piezas: 36, montando: 'bruma', precio: 150 });
    expect(a.inventario).toBeTruthy();
    expect((await copias(A))['casa-banos-miniatura']).toBe(1);
  });
});

describe('la casa de baños', () => {
  it('cuesta 150 por pieza; la primera llega en su pabellón (sin vitrina) y las demás cambian la de antes, también en tu piso', async () => {
    await limpiar(B);
    await poner(B, { plumas: 140, elegida: 'banos' });
    // Con 140 no llega
    expect(await call(B, 'select piso_mi_armario(current_date)')).toMatchObject({ montando: 'banos', precio: 150 });
    let r = await mision(B);
    expect(r).toMatchObject({ pieza: 'casa-banos-miniatura-uno', plumas: 0 });
    expect(await copias(B)).toEqual({ 'casa-banos-miniatura-uno': 1 });
    // Colocada en tu piso: la pieza siguiente la cambia ahí
    const { rows } = await db.query('select layout from pisos where user_id = $1', [B]);
    const layout = rows[0].layout;
    const hueco = findFreeSpot(layout, 'casa-banos-miniatura-uno');
    expect(hueco).toBeTruthy();
    layout.items.push({ ...hueco, uid: 77, tono: 1 });
    await db.query('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify(layout), B]);
    await poner(B, { plumas: 140 });
    r = await mision(B);
    expect(r).toMatchObject({ pieza: 'casa-banos-miniatura-dos', plumas: 0 });
    expect(await copias(B)).toEqual({ 'casa-banos-miniatura-dos': 1 });
    const { rows: despues } = await db.query('select layout from pisos where user_id = $1', [B]);
    expect(despues[0].layout.items.find((i) => i.uid === 77)).toMatchObject({ id: 'casa-banos-miniatura-dos', tono: 1 });
  });
});

describe('Libocoins por Plumas', () => {
  it('2 por Pluma, de 10 en 10, hasta 30 a la semana; nunca sin saldo', async () => {
    await limpiar(A);
    await poner(A, { tickets: 100, plumas: 0, series: { libreria: 6, victoriana: 6, barco: 6, dragon: 6, bar: 6, banos: 6 }, miniatura: 36 });
    expect(await rejects(cambiar(A, 5))).toMatch(/de 10 en 10/);
    expect(await rejects(cambiar(A, 40))).toMatch(/de 10 en 10/);
    const a = await cambiar(A, 20);
    expect(a).toMatchObject({ plumas: 20, cambiadas: 20 });
    expect(a.inventario.tickets).toBe(100 - 20 * CAMBIO.libocoins);
    expect(await rejects(cambiar(A, 20))).toMatch(/te quedan 10/);
    const b = await cambiar(A, 10);
    expect(b).toMatchObject({ plumas: 30, cambiadas: 30 });
    expect(await rejects(cambiar(A, 10))).toMatch(/te quedan 0/);
    expect((await cuenta(A)).tickets).toBe(40);
    // La semana que viene, otra vez (lo cambiado se cuenta por semana)
    await db.query("update piso_cuentas set cambio_semana = cambio_semana - 7 where user_id = $1", [A]);
    expect((await armario(A)).cambiadas).toBe(0);
    await poner(A, { tickets: 15 });
    expect(await rejects(cambiar(A, 10))).toMatch(/Libocoins suficientes/);
    expect((await cuenta(A)).tickets).toBe(15);
  });

  it('si llegan a una pieza, llega ya', async () => {
    await limpiar(B);
    await poner(B, { tickets: 100, plumas: 130, elegida: 'banos', series: { banos: 2 }, miniatura: 2 });
    await db.query('insert into piso_inventario (user_id, mueble, copias) values ($1, $2, 1) on conflict (user_id, mueble) do update set copias = 1', [B, 'casa-banos-miniatura-dos']);
    const r = await cambiar(B, 20);
    expect(r).toMatchObject({ pieza: 'casa-banos-miniatura-tres', plumas: 0 });
  });

  it('nadie toca su cuenta ni las funciones de dentro directamente', async () => {
    expect(await rejects(as(db, A, (q) => q('update piso_cuentas set cambio_plumas = 0 where user_id = $1', [A])))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select piso_miniatura_una($1)', [A])))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select piso_miniatura_avanzar($1)', [A])))).toMatch(/permission denied/);
  });
});

describe('la visita', () => {
  it('trae lo que lleva de cada miniatura, para que sus vitrinas enseñen las suyas', async () => {
    await poner(B, { series: { libreria: 6, bar: 3, banos: 2 }, miniatura: 11 });
    await as(db, A, (q) => q('insert into follows (followed) values ($1) on conflict do nothing', [B]));
    const v = await call(A, 'select piso_visita($1)', [B]);
    expect(v.series).toEqual({ libreria: 6, bar: 3, banos: 2 });
    const { fasesDePiezas } = await import('../vitrinaMiniaturas');
    expect(fasesDePiezas(v.series)).toEqual(['libreria-miniatura', 'bar-sotano-miniatura-tres']);
  });
});
