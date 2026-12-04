// 1.196 · El duelo en la bruma y la arena de la laguna, las dos especiales nuevas, en un Postgres real (PGlite) con todas las
// migraciones: en el catálogo como en catalog.js, 150 Plumas por pieza, se eligen como las demás, llegan en su expositor (sin
// vitrina) y el total de piezas llega a 48.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers } from '../../social/__tests__/supabaseHarness';
import { CATALOG, isEspecial } from '../catalog';
import { starterRoom } from '../demo';
import { ARENA, BRUMA, COLA, MINIATURAS, PLUMAS_DE, esEspecialSerie, idMiniatura, montandoDe } from '../miniatura';

let db;
let A;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const hoy = () => db.query("select to_char(current_date, 'YYYY-MM-DD') as d").then((r) => r.rows[0].d);
const poner = (u, campos) => {
  const claves = Object.keys(campos);
  return db.query(`update piso_cuentas set ${claves.map((k, i) => `${k} = $${i + 2}`).join(', ')} where user_id = $1`, [u, ...claves.map((k) => (k === 'series' ? JSON.stringify(campos[k]) : campos[k]))]);
};
const copias = (u) =>
  db.query("select mueble, copias from piso_inventario where user_id = $1 and (mueble like '%miniatura%' or mueble like 'vitrina%') and copias > 0", [u]).then((r) => Object.fromEntries(r.rows.map((x) => [x.mueble, x.copias])));
const elegir = async (u, serie) => call(u, 'select piso_miniatura_elegir($1, $2::date)', [serie, await hoy()]);
const limpiar = async (u) => {
  await db.query("update piso_inventario set copias = 0 where user_id = $1 and (mueble like '%miniatura%' or mueble like 'vitrina%')", [u]);
  await poner(u, { plumas: 0, miniatura: 0, series: {}, elegida: null, cambio_semana: null, cambio_plumas: 0 });
};

beforeAll(async () => {
  db = await createDatabase();
  [A] = await createUsers(db, 1);
  await as(db, A, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ('Lectora', 'gato-lector', true)"));
  await as(db, A, (q) => q('select asignar_edificio()'));
  await as(db, A, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
  await as(db, A, (q) => q('select piso_mi_inventario()'));
}, 60000);

describe('el duelo y la arena en el catálogo', () => {
  it('seis fases de suelo cada una, 2 × 2 y especiales, las mismas en el servidor y en catalog.js; fuera de la cola de las vitrinas', async () => {
    expect(BRUMA.especial && ARENA.especial).toBe(true);
    expect(COLA.some((c) => esEspecialSerie(c.serie))).toBe(false);
    for (const [serie, prefijo] of [['bruma', 'duelo-bruma-miniatura'], ['arena', 'arena-laguna-miniatura']]) {
      const { rows } = await db.query('select id, capa, w, d, rareza from piso_catalogo where id like $1 order by id', [`${prefijo}%`]);
      expect(rows).toHaveLength(6);
      for (const r of rows) {
        expect(r).toMatchObject({ capa: 'suelo', w: 2, d: 2, rareza: 'especial' });
        const c = CATALOG.find((x) => x.id === r.id);
        expect(c).toMatchObject({ serie, capa: 'suelo', w: 2, d: 2 });
        expect(isEspecial(c)).toBe(true);
      }
    }
    const series = MINIATURAS.map((c) => c.serie);
    const { rows: orden } = await db.query('select piso_miniaturas_orden() as o');
    expect(orden[0].o).toEqual(series);
    const { rows: ids } = await db.query('select s, f, piso_miniatura_fase_id(s, f) as id from unnest($1::text[]) as s, generate_series(1, 6) as f', [series]);
    for (const r of ids) expect(r.id).toBe(idMiniatura(r.f, r.s));
    const { rows: precios } = await db.query('select s, piso_miniatura_precio(s) as p from unnest($1::text[]) as s', [series]);
    for (const r of precios) expect(r.p).toBe(PLUMAS_DE[r.s]);
    expect(PLUMAS_DE.bruma).toBe(150);
    expect(PLUMAS_DE.arena).toBe(150);
  });
});

describe('montarlas', () => {
  it('sin elegir, van detrás de la casa de baños (como montandoDe)', async () => {
    const todas = { libreria: 6, victoriana: 6, barco: 6, dragon: 6, bar: 6 };
    const casos = [
      [{ ...todas, banos: 6 }, null],
      [{ ...todas, banos: 6, bruma: 6 }, null],
      [{ ...todas, banos: 6, bruma: 6, arena: 6 }, null],
      [{ libreria: 2 }, 'arena'],
    ];
    for (const [series, elegida] of casos) {
      const { rows } = await db.query('select piso_miniatura_montando($1::jsonb, $2) as m', [JSON.stringify(series), elegida]);
      expect(rows[0].m).toBe(montandoDe(series, elegida));
    }
  });

  it('el duelo: 150 por pieza y la primera llega en su urna, sin vitrina de cristal', async () => {
    await limpiar(A);
    await poner(A, { plumas: 140 });
    const a = await elegir(A, 'bruma');
    expect(a).toMatchObject({ montando: 'bruma', precio: 150, pieza: null, plumas: 140 });
    await poner(A, { plumas: 310 });
    const b = await elegir(A, 'bruma');
    expect(b).toMatchObject({ pieza: 'duelo-bruma-miniatura-dos', plumas: 10, piezas: 2 });
    expect(await copias(A)).toEqual({ 'duelo-bruma-miniatura-dos': 1 });
  });

  it('con las especiales empezadas, la vitrina sigue llegando con la primera pieza de las de vitrina', async () => {
    await poner(A, { plumas: 90 });
    const r = await elegir(A, 'libreria');
    expect(r.pieza).toBe('libreria-miniatura-uno');
    expect(await copias(A)).toEqual({ 'duelo-bruma-miniatura-dos': 1, 'libreria-miniatura-uno': 1, 'vitrina-miniaturas': 1 });
  });

  // 1.199: detrás de la arena va Libo en la bruma (miniatura-libo.rls.test.js)
  it('la arena, entera de una vez con Plumas de sobra; después, Libo en la bruma', async () => {
    await limpiar(A);
    await poner(A, { plumas: 2000, series: { libreria: 6, victoriana: 6, barco: 6, dragon: 6, bar: 6, banos: 6, bruma: 6 }, miniatura: 42 });
    const a = await elegir(A, 'arena');
    expect(a).toMatchObject({ pieza: 'arena-laguna-miniatura', piezas: 48, montando: 'libo', precio: 150, plumas: 2000 - 6 * 150 });
    expect((await copias(A))['arena-laguna-miniatura']).toBe(1);
    expect(await call(A, 'select piso_mi_armario(current_date)')).toMatchObject({ plumas: 1100, montando: 'libo' });
  });
});
