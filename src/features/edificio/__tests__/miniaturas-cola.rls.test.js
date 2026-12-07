// 1.172 · Las miniaturas en cola (docs/qa/miniaturas-cola.md), en un Postgres real (PGlite) con todas las migraciones: después
// de la librería, la casa victoriana y después el barco en botella, con las mismas Plumas (90 por pieza). La primera pieza de
// cada una llega sola (la acabada de antes se queda), las demás cambian la fase anterior de la misma miniatura, también en el
// piso, y con las 18 ya no llegan más. Desde la 1.177, detrás del barco, la torre del dragón (2 × 1) y el bar del sótano: 30 piezas.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { CATALOG, isEspecial } from '../catalog';
import { PLUMAS_MISION, PLUMAS_PIEZA, missionsOf } from '../dailyMissions';
import { starterRoom } from '../demo';
import { COLA, PIEZAS_TOTALES, idMiniatura } from '../miniatura';

let db;
let A;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const dia = (k) => db.query("select to_char(current_date + $1::integer, 'YYYY-MM-DD') as d", [k]).then((r) => r.rows[0].d);
const contar = (u, mision, d) => call(u, 'select piso_mision_diaria($1, $2::date)', [mision, d]);
const copias = (u) =>
  db.query("select mueble, copias from piso_inventario where user_id = $1 and mueble like '%miniatura%' and copias > 0", [u]).then((r) => Object.fromEntries(r.rows.map((x) => [x.mueble, x.copias])));
const piso = (u) => db.query('select layout from pisos where user_id = $1', [u]).then((r) => r.rows[0].layout);
/** Una misión de hoy (borrando antes lo hecho, como si fuera otro día) con 80 Plumas y `piezas` montadas: llega la siguiente. */
async function siguiente(u, piezas) {
  await db.query('delete from piso_diarias where user_id = $1', [u]);
  await db.query("update piso_cuentas set plumas = $2, miniatura = $3::integer, series = jsonb_build_object('libreria', greatest(0, least(6, $3::integer)), 'victoriana', greatest(0, least(6, $3::integer - 6)), 'barco', greatest(0, least(6, $3::integer - 12)), 'dragon', greatest(0, least(6, $3::integer - 18)), 'bar', greatest(0, least(6, $3::integer - 24))), elegida = null where user_id = $1", [u, PLUMAS_PIEZA - PLUMAS_MISION, piezas]);
  const d = await dia(0);
  // 1.217: uno de los que rotan (10 Plumas); el de leer da 20
  return contar(u, missionsOf(d)[1].id, d);
}
const darFase = (u, id) => db.query('insert into piso_inventario (user_id, mueble, copias) values ($1, $2, 1) on conflict (user_id, mueble) do update set copias = 1', [u, id]);

beforeAll(async () => {
  db = await createDatabase();
  [A] = await createUsers(db, 1);
  await as(db, A, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ('Lectora', 'gato-lector', true)"));
  await as(db, A, (q) => q('select asignar_edificio()'));
  const room = starterRoom();
  room.items = room.items.filter((i) => i.id !== 'libros');
  await as(db, A, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(room)]));
  await as(db, A, (q) => q('select piso_mi_inventario()'));
}, 60000);

describe('la cola', () => {
  it('cinco miniaturas de seis fases, las mismas en el servidor y en catalog.js, todas especiales', async () => {
    expect(COLA.map((c) => c.serie)).toEqual(['libreria', 'victoriana', 'barco', 'dragon', 'bar']);
    // 1.195: más la casa de baños, que no va en la cola de las vitrinas (miniaturas-elegir.rls.test.js); 1.196: y el duelo y la arena; 1.199: y Libo en la bruma; 1.216: y la botica
    expect(PIEZAS_TOTALES).toBe(60);
    const { rows } = await db.query('select n, piso_miniatura_id(n) as id from generate_series(0, 31) as n');
    const ids = rows.map((r) => r.id);
    expect(ids[0]).toBeNull();
    expect(ids[31]).toBeNull();
    for (let n = 1; n <= 30; n += 1) {
      const serie = COLA[Math.floor((n - 1) / 6)].serie;
      const fase = ((n - 1) % 6) + 1;
      expect(ids[n]).toBe(idMiniatura(fase, serie));
      const c = CATALOG.find((x) => x.id === ids[n]);
      expect(c).toMatchObject({ serie, miniatura: fase, capa: 'encima', rareza: 'especial' });
      expect(isEspecial(c)).toBe(true);
    }
    const { rows: cat } = await db.query(
      "select count(*)::integer as n from piso_catalogo where (id like 'casa-victoriana-miniatura%' or id like 'barco-botella-miniatura%') and rareza = 'especial' and capa = 'encima'",
    );
    expect(cat[0].n).toBe(12);
    // 1.177 · La torre del dragón ocupa dos celdas, en el servidor como en catalog.js; el bar, una
    const { rows: nuevas } = await db.query("select id, w, d from piso_catalogo where id like 'torre-dragon-miniatura%' or id like 'bar-sotano-miniatura%' order by id");
    expect(nuevas).toHaveLength(12);
    for (const r of nuevas) {
      expect(r.w).toBe(r.id.startsWith('torre-dragon') ? 2 : 1);
      expect(CATALOG.find((c) => c.id === r.id)).toMatchObject({ w: r.w, d: r.d });
    }
  });

  it('con la librería acabada, la siguiente pieza es la primera de la casa y la librería se queda colocada', async () => {
    await darFase(A, 'libreria-miniatura');
    const layout = await piso(A);
    const mesa = layout.items.find((i) => i.id === 'mesa-baja');
    layout.items.push({ uid: 99, id: 'libreria-miniatura', x: mesa.x, y: mesa.y, rot: 2, tono: 0 });
    await as(db, A, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify(layout), A]));
    const r = await siguiente(A, 6);
    expect(r).toMatchObject({ plumas: 0, piezas: 7, pieza: 'casa-victoriana-miniatura-uno' });
    expect(await copias(A)).toEqual({ 'libreria-miniatura': 1, 'casa-victoriana-miniatura-uno': 1 });
    expect((await piso(A)).items.find((i) => i.uid === 99).id).toBe('libreria-miniatura');
  });

  it('la casa, aparcada, pasa a la fase siguiente sin tocar la librería', async () => {
    const layout = await piso(A);
    layout.ocultos = [{ uid: 98, id: 'casa-victoriana-miniatura-uno', x: 0, y: 0, rot: 2, tono: 1 }];
    await as(db, A, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify(layout), A]));
    const r = await siguiente(A, 7);
    expect(r).toMatchObject({ piezas: 8, pieza: 'casa-victoriana-miniatura-dos' });
    expect(await copias(A)).toEqual({ 'libreria-miniatura': 1, 'casa-victoriana-miniatura-dos': 1 });
    const ahora = await piso(A);
    expect(ahora.ocultos).toEqual([{ uid: 98, id: 'casa-victoriana-miniatura-dos', x: 0, y: 0, rot: 2, tono: 1 }]);
    expect(ahora.items.find((i) => i.uid === 99).id).toBe('libreria-miniatura');
  });

  it('de la casa acabada al barco, y del quinto al sexto del barco', async () => {
    await db.query("update piso_inventario set copias = 0 where user_id = $1 and mueble like 'casa-victoriana-miniatura%'", [A]);
    await darFase(A, 'casa-victoriana-miniatura');
    let r = await siguiente(A, 12);
    expect(r).toMatchObject({ piezas: 13, pieza: 'barco-botella-miniatura-uno' });
    expect(await copias(A)).toEqual({ 'libreria-miniatura': 1, 'casa-victoriana-miniatura': 1, 'barco-botella-miniatura-uno': 1 });
    await db.query("update piso_inventario set copias = 0 where user_id = $1 and mueble like 'barco-botella-miniatura%'", [A]);
    await darFase(A, 'barco-botella-miniatura-cinco');
    r = await siguiente(A, 17);
    expect(r).toMatchObject({ piezas: 18, pieza: 'barco-botella-miniatura' });
    expect(await copias(A)).toEqual({ 'libreria-miniatura': 1, 'casa-victoriana-miniatura': 1, 'barco-botella-miniatura': 1 });
  });

  it('1.177 · del barco acabado a la torre del dragón (el barco se queda), y de la torre acabada al bar', async () => {
    let r = await siguiente(A, 18);
    expect(r).toMatchObject({ plumas: 0, piezas: 19, pieza: 'torre-dragon-miniatura-uno' });
    expect(await copias(A)).toEqual({ 'libreria-miniatura': 1, 'casa-victoriana-miniatura': 1, 'barco-botella-miniatura': 1, 'torre-dragon-miniatura-uno': 1 });
    // La torre, colocada en la mesa baja (2 × 1), pasa a la fase siguiente en su sitio
    const layout = await piso(A);
    const mesa = layout.items.find((i) => i.id === 'mesa-baja');
    // (sin la tetera, que está en esa mesa: la torre ocupa toda la mesa baja)
    layout.items = layout.items.filter((i) => i.uid !== 99 && i.id !== 'tetera');
    layout.items.push({ uid: 97, id: 'torre-dragon-miniatura-uno', x: mesa.x, y: mesa.y, rot: 2, tono: 0 });
    await as(db, A, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify(layout), A]));
    r = await siguiente(A, 19);
    expect(r).toMatchObject({ piezas: 20, pieza: 'torre-dragon-miniatura-dos' });
    expect((await piso(A)).items.find((i) => i.uid === 97).id).toBe('torre-dragon-miniatura-dos');
    await db.query("update piso_inventario set copias = 0 where user_id = $1 and mueble like 'torre-dragon-miniatura%'", [A]);
    await darFase(A, 'torre-dragon-miniatura');
    r = await siguiente(A, 24);
    expect(r).toMatchObject({ piezas: 25, pieza: 'bar-sotano-miniatura-uno' });
    expect(await copias(A)).toMatchObject({ 'torre-dragon-miniatura': 1, 'bar-sotano-miniatura-uno': 1 });
    await db.query("update piso_inventario set copias = 0 where user_id = $1 and mueble like 'bar-sotano-miniatura%'", [A]);
    await darFase(A, 'bar-sotano-miniatura-cinco');
    r = await siguiente(A, 29);
    expect(r).toMatchObject({ piezas: 30, pieza: 'bar-sotano-miniatura' });
    expect(await copias(A)).toEqual({
      'libreria-miniatura': 1,
      'casa-victoriana-miniatura': 1,
      'barco-botella-miniatura': 1,
      'torre-dragon-miniatura': 1,
      'bar-sotano-miniatura': 1,
    });
  });

  it('con las 30, ya no llegan más: las Plumas se guardan', async () => {
    const r = await siguiente(A, 30);
    expect(r).toMatchObject({ plumas: PLUMAS_PIEZA, piezas: 30, pieza: null });
    expect(await rejects(db.query('update piso_cuentas set miniatura = 61 where user_id = $1', [A]))).toMatch(/piso_cuentas_miniatura_check/);
  });
});

describe('las vitrinas', () => {
  it('tres expositores en el servidor como en catalog.js: la vitrina, especial; el aparador y la torre, a la venta', async () => {
    const { rows } = await db.query("select id, capa, w, d, rareza from piso_catalogo where id in ('vitrina-miniaturas', 'aparador-miniaturas', 'torre-miniaturas') order by id");
    expect(rows).toEqual([
      { id: 'aparador-miniaturas', capa: 'suelo', w: 3, d: 1, rareza: 'poco-comun' },
      { id: 'torre-miniaturas', capa: 'suelo', w: 1, d: 1, rareza: 'poco-comun' },
      { id: 'vitrina-miniaturas', capa: 'suelo', w: 2, d: 1, rareza: 'especial' },
    ]);
    for (const r of rows) expect(CATALOG.find((c) => c.id === r.id)).toMatchObject({ capa: r.capa, w: r.w, d: r.d, rareza: r.rareza });
  });

  it('la vitrina llega gratis con la primera pieza de todas, una sola vez', async () => {
    const [B] = await createUsers(db, 1);
    await as(db, B, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ('Bea', 'gato-lector', true)"));
    await as(db, B, (q) => q('select asignar_edificio()'));
    await as(db, B, (q) => q('select piso_mi_inventario()'));
    const vitrina = () => db.query("select copias from piso_inventario where user_id = $1 and mueble = 'vitrina-miniaturas'", [B]).then((r) => r.rows[0]?.copias ?? 0);
    const r = await siguiente(B, 0);
    expect(r).toMatchObject({ piezas: 1, pieza: 'libreria-miniatura-uno' });
    expect(await vitrina()).toBe(1);
    await siguiente(B, 1);
    expect(await vitrina()).toBe(1);
    // Si la quitara de su inventario (p. ej., aún no la tiene) y empezara de cero, no llega otra mientras tenga una
    await siguiente(B, 0);
    expect(await vitrina()).toBe(1);
  });

  it('quien te visita sabe cuántas piezas llevas (para que tus vitrinas enseñen las tuyas)', async () => {
    const [C] = await createUsers(db, 1);
    await as(db, C, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ('Carla', 'gato-lector', true)"));
    await as(db, C, (q) => q('select asignar_edificio()'));
    await db.query('insert into follows (follower, followed) values ($1, $2)', [C, A]);
    const v = await call(C, 'select piso_visita($1)', [A]);
    expect(v).toMatchObject({ user_id: A, miniaturas: 30 });
  });
});
