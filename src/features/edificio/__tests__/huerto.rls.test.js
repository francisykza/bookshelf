// 1.210 · Tu huertecito (20270122120000_huerto.sql), en un Postgres real (PGlite) con todas las migraciones: solo con la terracita,
// el sobre de bienvenida, plantar, una fase por día regado, las estrellas y los Libocoins de la cosecha diaria (con su sol y el
// tope de 20 al día), las mismas cifras que la app (huerto.js), y nadie toca la tabla ni las funciones sin sesión.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';
import { BIENVENIDA, ORDEN_PLANTAS, ORDEN_SOBRE, PERFECTA, PLANTAS, TOPE_DIA, TOPE_RAMITOS, estrellasDe, huertoDe, monedasDe, muebleDePerfecta, muebleDeRamito, plantaDelSobre, puntoDeRiego, semillasDeCosecha } from '../huerto';

let db;
let A;
let B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const hoy = () => db.query('select current_date::text as d').then((r) => r.rows[0].d);
const tickets = (u) => db.query('select tickets from piso_cuentas where user_id = $1', [u]).then((r) => r.rows[0].tickets);
const huerto = (u, dia) => call(u, 'select piso_huerto($1::date) as r', [dia]);
const plantar = (u, m, p, dia, punto = 3) => call(u, 'select piso_huerto_plantar($1, $2, $3::date, $4) as r', [m, p, dia, punto]);
const regar = (u, m, dia, punto = 3) => call(u, 'select piso_huerto_regar($1, $2::date, $3) as r', [m, dia, punto]);
const recoger = (u, m, dia) => call(u, 'select piso_huerto_recoger($1, $2::date) as r', [m, dia]);
// Como si el último riego fuera de ayer (para pasar de día sin esperar)
const ayerRegada = (u) => db.query('update piso_huerto set regada = current_date - 1 where user_id = $1', [u]);

const suerte = (v) => db.query(`create or replace function piso_huerto_suerte() returns double precision language sql volatile set search_path = '' as $$ select ${v}::float8 $$`);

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

describe('las cifras', () => {
  it('son las mismas en el servidor y en la app', async () => {
    for (const p of Object.values(PLANTAS)) expect((await db.query('select piso_huerto_fases($1) as n', [p.id])).rows[0].n, p.id).toBe(p.fases);
    for (const [mimo, riegos] of [[0, 0], [3, 1], [10, 4], [9, 4], [7, 4], [6, 4], [5, 4], [4, 4], [12, 5], [8, 5]]) {
      const n = (await db.query('select piso_huerto_estrellas($1, $2) as n', [mimo, riegos])).rows[0].n;
      expect(n, `${mimo}/${riegos}`).toBe(estrellasDe(mimo, riegos));
    }
    for (const e of [1, 2, 3]) for (const sol of [false, true]) expect((await db.query('select piso_huerto_monedas($1, $2) as n', [e, sol])).rows[0].n).toBe(monedasDe(e, sol));
    expect([1, 2, 3].map((e) => monedasDe(e))).toEqual([2, 3, 4]);
    expect(TOPE_DIA).toBe(20);
    // El riego en su punto vale 3; cerca, 2; de más o de menos, 1
    expect([0, 0.3, 0.55, 0.7, 0.85, 0.99].map(puntoDeRiego)).toEqual([1, 1, 2, 3, 2, 1]);
  });
});

describe('sin la terracita', () => {
  it('no hay huerto ni se puede plantar', async () => {
    const d = await hoy();
    expect(await huerto(A, d)).toMatchObject({ terraza: false, macetas: [] });
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_plantar(1, $1, $2::date, 3)', ['albahaca', d])))).toMatch(/terracita/);
  });
});

describe('con la terracita', () => {
  it('llega el sobre de bienvenida y se planta: una semilla menos y la maceta, en su fase 1 y regada', async () => {
    await db.query('update piso_cuentas set reformas = 1 where user_id = $1', [A]);
    const d = await hoy();
    const h0 = await huerto(A, d);
    expect(h0).toMatchObject({ terraza: true, macetas: [], semillas: BIENVENIDA, ganado: 0, tope: TOPE_DIA });
    const h1 = huertoDe(await plantar(A, 1, 'albahaca', d, 3));
    expect(h1.semillas.albahaca).toBe(0);
    expect(h1.macetas[0]).toMatchObject({ planta: 'albahaca', fase: 1, fases: 4, regada: true, madura: false, estrellas: 3 });
    // Sin semillas de esa, ni en una maceta ocupada, ni una semilla que no existe
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_plantar(2, $1, $2::date, 3)', ['albahaca', d])))).toMatch(/No te quedan/);
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_plantar(1, $1, $2::date, 3)', ['fresas', d])))).toMatch(/ya tiene/);
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_plantar(2, $1, $2::date, 3)', ['tomate', d])))).toMatch(/no se puede plantar/);
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_plantar(9, $1, $2::date, 3)', ['fresas', d])))).toMatch(/no está en tu jardinera/);
  });

  it('se riega una vez al día y crece una fase; madura, no pasa de la suya', async () => {
    const d = await hoy();
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_regar(1, $1::date, 3)', [d])))).toMatch(/ya la has regado/);
    // Esta cosecha mide el premio normal. El doble se comprueba por separado.
    await suerte(0.9);
    for (const fase of [2, 3, 4]) {
      await ayerRegada(A);
      expect(huertoDe(await regar(A, 1, d, 3)).macetas[0]).toMatchObject({ fase, regada: true });
    }
    expect(huertoDe(await huerto(A, d)).macetas[0]).toMatchObject({ fase: 4, madura: true });
    await ayerRegada(A);
    expect(huertoDe(await regar(A, 1, d, 3)).macetas[0].fase).toBe(4);
    // Un día lejano, no
    expect(await rejects(as(db, A, (q) => q("select piso_huerto_regar(1, current_date + 5, 3)")))).toMatch(/no se puede contar/);
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_regar(2, $1::date, 3)', [d])))).toMatch(/nada plantado/);
  });

  it('madura y regada hoy, se recoge una vez al día: Libocoins según sus estrellas, y uno más con sol', async () => {
    const d = await hoy();
    const antes = await tickets(A);
    const r = await recoger(A, 1, d);
    expect(r).toMatchObject({ ganados: 4, valen: 4, estrellas: 3, con_sol: false, ganado: 4 });
    expect(await tickets(A)).toBe(antes + 4);
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_recoger(1, $1::date)', [d])))).toMatch(/ya la has recogido/);
    // Al día siguiente, sin regar, no; regada, sí, y con su sol si ha cobrado la lectura
    await db.query('update piso_huerto set regada = current_date - 1, recogida = current_date - 1 where user_id = $1', [A]);
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_recoger(1, $1::date)', [d])))).toMatch(/Riégala primero/);
    await regar(A, 1, d, 3);
    await call(A, 'select piso_cobrar_lectura($1::date) as r', [d]);
    expect(await recoger(A, 1, d)).toMatchObject({ ganados: 5, con_sol: true, sol: true });
  });

  it('aún sin madurar no da fruto, y regar mal da menos estrellas', async () => {
    const d = await hoy();
    huertoDe(await plantar(A, 2, 'fresas', d, 1));
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_recoger(2, $1::date)', [d])))).toMatch(/Aún no ha dado fruto/);
    expect(huertoDe(await huerto(A, d)).macetas[1]).toMatchObject({ planta: 'fresas', estrellas: 1 });
  });

  it('entre todas, como mucho 20 al día', async () => {
    const d = await hoy();
    // Seis macetas maduras y bien cuidadas, regadas hoy y sin recoger
    await db.query('delete from piso_huerto where user_id = $1', [A]);
    await db.query("update piso_cuentas set huerto_dia = null, huerto_hoy = 0 where user_id = $1", [A]);
    for (let m = 1; m <= 6; m += 1) await db.query("insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada) values ($1, $2, 'girasol', 6, 6, 18, current_date - 6, current_date)", [A, m]);
    const antes = await tickets(A);
    const dados = [];
    for (let m = 1; m <= 6; m += 1) dados.push((await recoger(A, m, d)).ganados);
    expect(dados.reduce((a, b) => a + b, 0)).toBe(TOPE_DIA);
    expect(dados.at(-1)).toBe(0);
    expect(await tickets(A)).toBe(antes + TOPE_DIA);
    expect((await huerto(A, d)).ganado).toBe(TOPE_DIA);
  });
});

describe('nadie de fuera', () => {
  it('el huerto de cada uno es suyo y la tabla no se toca a pelo', async () => {
    const d = await hoy();
    // B no tiene terracita: no ve nada de A ni puede regar sus macetas
    expect(await huerto(B, d)).toMatchObject({ terraza: false, macetas: [] });
    expect(await rejects(as(db, B, (q) => q('select piso_huerto_regar(1, $1::date, 3)', [d])))).toMatch(/nada plantado/);
    expect(await rejects(as(db, A, (q) => q('select * from piso_huerto')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q("update piso_huerto set fase = 6")))).toMatch(/permission denied/);
    for (const f of ['piso_huerto_fases($1)', 'piso_huerto_estrellas(1, 1)', 'piso_huerto_monedas(1, true)', 'piso_huerto_listo($2)']) {
      const sql = `select ${f.replace('$1', "'fresas'").replace('$2', `'${A}'::uuid`)}`;
      expect(await rejects(as(db, A, (q) => q(sql))), f).toMatch(/permission denied/);
    }
  });
});

// 1.212 · La planta perfecta (20270123120000_huerto_perfecta_y_visitas.sql): con tres estrellas, 1 de cada 5 al madurar (la suerte
// se fija aquí); el doble en cada cosecha, dentro del tope; se lleva a tu piso y ese día leer da 20 (o los 10 que faltan)
describe('la planta perfecta', () => {
  const llevar = (u, m, dia) => call(u, 'select piso_huerto_llevar($1, $2::date) as r', [m, dia]);
  const inv = (u, id) => db.query('select copias from piso_inventario where user_id = $1 and mueble = $2', [u, id]).then((r) => r.rows[0]?.copias ?? 0);

  it('las cifras, las mismas que la app', async () => {
    expect(PERFECTA).toEqual({ prob: 0.2, estrellas: 3, cosecha: 2, leer: 20 });
    expect(monedasDe(3, true, true)).toBe(10);
    expect(muebleDePerfecta('fresas')).toBe('planta-perfecta-fresas');
    const { rows } = await db.query("select id, capa, w, d, rareza from piso_catalogo where id like 'planta-perfecta-%' order by id");
    expect(rows.map((r) => r.id)).toEqual(ORDEN_PLANTAS.map(muebleDePerfecta).sort());
    for (const r of rows) expect(r).toMatchObject({ capa: 'suelo', w: 1, d: 1, rareza: 'especial' });
  });

  it('sale al madurar con tres estrellas si toca; con menos estrellas o sin suerte, no', async () => {
    const d = await hoy();
    await db.query('delete from piso_huerto where user_id = $1', [A]);
    await db.query("update piso_cuentas set huerto_dia = null, huerto_hoy = 0, huerto_efecto = null where user_id = $1", [A]);
    // Tres estrellas a punto de madurar (girasol, fase 5 de 6) en la 1; dos estrellas en la 2
    await db.query("insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada) values ($1, 1, 'girasol', 5, 5, 15, current_date - 5, current_date - 1), ($1, 2, 'girasol', 5, 5, 10, current_date - 5, current_date - 1), ($1, 3, 'girasol', 5, 5, 15, current_date - 5, current_date - 1)", [A]);
    await suerte(0.5);
    const sin = await regar(A, 3, d, 3);
    expect(sin.perfecta).toBe(false);
    await suerte(0.1);
    const r = await regar(A, 1, d, 3);
    expect(r.perfecta).toBe(true);
    expect(huertoDe(r).macetas[0]).toMatchObject({ madura: true, perfecta: true, estrellas: 3 });
    expect((await regar(A, 2, d, 3)).perfecta).toBe(false);
    expect(huertoDe(await huerto(A, d)).macetas.map((m) => Boolean(m.perfecta))).toEqual([true, false, false, false, false, false]);
    // Ya madura, regarla otro día no vuelve a sortear (ni se la quita)
    await suerte(0.9);
    await db.query('update piso_huerto set regada = current_date - 1 where user_id = $1 and maceta = 1', [A]);
    expect(huertoDe(await regar(A, 1, d, 3)).macetas[0].perfecta).toBe(true);
  });

  it('da el doble al recogerla, dentro del tope de 20', async () => {
    const d = await hoy();
    const sol = (await huerto(A, d)).sol;
    const r = await recoger(A, 1, d);
    expect(r).toMatchObject({ perfecta: true, valen: monedasDe(3, sol, true), ganados: monedasDe(3, sol, true) });
    await db.query('update piso_cuentas set huerto_hoy = 18 where user_id = $1', [A]);
    await db.query('update piso_huerto set recogida = null where user_id = $1 and maceta = 1', [A]);
    expect((await recoger(A, 1, d)).ganados).toBe(2);
  });

  it('solo la perfecta y madura se lleva a tu piso: deja la maceta libre y llega a tu inventario', async () => {
    const d = await hoy();
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_llevar(2, $1::date)', [d])))).toMatch(/Solo las plantas perfectas/);
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_llevar(5, $1::date)', [d])))).toMatch(/nada plantado/);
    expect(await rejects(as(db, B, (q) => q('select piso_huerto_llevar(1, $1::date)', [d])))).toMatch(/nada plantado/);
    const antes = await inv(A, 'planta-perfecta-girasol');
    const r = await llevar(A, 1, d);
    expect(r).toMatchObject({ llevada: 'girasol', mueble: 'planta-perfecta-girasol', efecto: true });
    expect(huertoDe(r).macetas[0].planta).toBeNull();
    expect(await inv(A, 'planta-perfecta-girasol')).toBe(antes + 1);
  });

  it('ese día, leer da 20; si ya lo habías cobrado, al llevarla se pagan los 10 que faltan (una vez)', async () => {
    const d = await hoy();
    // A cobró su lectura antes (en «madura y regada hoy…»): al llevarla hoy ya recibió los 10 que faltaban
    const fila = await db.query("select tickets from piso_ganados where user_id = $1 and clave = 'leer:' || to_char(current_date, 'YYYY-MM-DD')", [A]);
    expect(fila.rows[0].tickets).toBe(20);
    // Otra perfecta el mismo día: ya no hay nada que pagar de más
    await db.query("insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada, perfecta) values ($1, 4, 'fresas', 5, 5, 15, current_date - 5, current_date, true)", [A]);
    const antes = await tickets(A);
    expect((await llevar(A, 4, d)).extra).toBe(0);
    expect(await tickets(A)).toBe(antes);
    // Sin haber leído: llevarla no paga nada y leer luego da 20
    await db.query("update piso_cuentas set huerto_efecto = null, reformas = 1 where user_id = $1", [B]);
    await db.query("insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada, perfecta) values ($1, 1, 'albahaca', 4, 4, 12, current_date - 4, current_date, true)", [B]);
    const b0 = await tickets(B);
    expect((await llevar(B, 1, d)).extra).toBe(0);
    expect(await tickets(B)).toBe(b0);
    expect(await call(B, 'select piso_cobrar_lectura($1::date) as r', [d])).toMatchObject({ ganados: 20 });
    expect(await tickets(B)).toBe(b0 + 20);
    // Otro día, como siempre
    expect(await call(B, 'select piso_cobrar_lectura(current_date - 1) as r')).toMatchObject({ ganados: 10 });
  });

  it('nadie llama a la suerte a pelo', async () => {
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_suerte()')))).toMatch(/permission denied/);
  });
});

// 1.213 · Bloque 2 (20270124120000_huerto_cosecha_herbario.sql): las seis plantas, cosechar entera (la maceta queda libre y vuelven
// semillas según sus estrellas) y el herbario (una lámina por planta, la primera fecha, las veces, las mejores estrellas y si salió
// perfecta)
describe('cosechar entera y el herbario', () => {
  const cosechar = (u, m, dia) => call(u, 'select piso_huerto_cosechar($1, $2::date) as r', [m, dia]);
  const semillas = (u) => db.query('select huerto_semillas as s from piso_cuentas where user_id = $1', [u]).then((r) => r.rows[0].s);

  it('las seis plantas, con sus riegos, las mismas que la app; y sus perfectas, en el catálogo', async () => {
    expect(ORDEN_PLANTAS).toEqual(['albahaca', 'fresas', 'girasol', 'menta', 'tomatitos', 'lavanda']);
    for (const id of ORDEN_PLANTAS) expect((await db.query('select piso_huerto_fases($1) as n', [id])).rows[0].n, id).toBe(PLANTAS[id].fases);
    expect([1, 2, 3].map(semillasDeCosecha)).toEqual([1, 1, 2]);
    const { rows } = await db.query("select id from piso_catalogo where id like 'planta-perfecta-%' order by id");
    expect(rows.map((r) => r.id)).toEqual(ORDEN_PLANTAS.map(muebleDePerfecta).sort());
  });

  it('aún sin madurar, no; madura, se arranca, la maceta queda libre y vuelven semillas según sus estrellas', async () => {
    const d = await hoy();
    await db.query('delete from piso_huerto where user_id = $1', [A]);
    await db.query("update piso_cuentas set huerto_semillas = '{\"albahaca\": 0, \"fresas\": 0, \"girasol\": 0}'::jsonb, huerto_herbario = null where user_id = $1", [A]);
    // Tres estrellas (girasol hecho), dos (menta hecha) y una sin madurar (tomatitos)
    await db.query(
      "insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada) values ($1, 1, 'girasol', 6, 6, 18, current_date - 6, current_date), ($1, 2, 'menta', 4, 4, 8, current_date - 4, current_date - 1), ($1, 3, 'tomatitos', 3, 3, 9, current_date - 3, current_date)",
      [A],
    );
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_cosechar(3, $1::date)', [d])))).toMatch(/Aún no ha madurado/);
    expect(await rejects(as(db, A, (q) => q('select piso_huerto_cosechar(5, $1::date)', [d])))).toMatch(/nada plantado/);
    const r1 = await cosechar(A, 1, d);
    expect(r1).toMatchObject({ cosechada: 'girasol', semillas_vuelven: 2, estrellas: 3, lamina_nueva: true });
    expect(huertoDe(r1).macetas[0].planta).toBeNull();
    expect((await semillas(A)).girasol).toBe(2);
    const r2 = await cosechar(A, 2, d);
    expect(r2).toMatchObject({ cosechada: 'menta', semillas_vuelven: 1, estrellas: 2, lamina_nueva: true });
    expect((await semillas(A)).menta).toBe(1);
    // Con su semilla, la menta se vuelve a plantar en la maceta libre
    expect(huertoDe(await plantar(A, 2, 'menta', d, 3)).macetas[1]).toMatchObject({ planta: 'menta', fase: 1, fases: 4 });
    // El herbario, en lo que se ve
    const h = huertoDe(await huerto(A, d));
    expect(h.herbario).toEqual({ girasol: { dia: d, veces: 1, estrellas: 3, perfecta: false }, menta: { dia: d, veces: 1, estrellas: 2, perfecta: false } });
  });

  it('la segunda vez suma: la fecha de la primera, una vez más y las mejores estrellas; la perfecta, en su lámina', async () => {
    const d = await hoy();
    await db.query("insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada, perfecta) values ($1, 4, 'girasol', 6, 6, 8, current_date - 6, current_date, true)", [A]);
    await db.query("update piso_cuentas set huerto_herbario = jsonb_set(huerto_herbario, '{girasol,dia}', '\"2026-01-02\"') where user_id = $1", [A]);
    const r = await cosechar(A, 4, d);
    expect(r).toMatchObject({ lamina_nueva: false, semillas_vuelven: 1 });
    expect(huertoDe(r).herbario.girasol).toEqual({ dia: '2026-01-02', veces: 2, estrellas: 3, perfecta: true });
  });

  it('llevar la perfecta a tu piso también la apunta en el herbario', async () => {
    const d = await hoy();
    await db.query("insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada, perfecta) values ($1, 5, 'lavanda', 6, 6, 18, current_date - 6, current_date, true)", [A]);
    const r = await call(A, 'select piso_huerto_llevar(5, $1::date) as r', [d]);
    expect(r).toMatchObject({ llevada: 'lavanda', mueble: 'planta-perfecta-lavanda', lamina_nueva: true });
    expect(huertoDe(r).herbario.lavanda).toMatchObject({ veces: 1, estrellas: 3, perfecta: true });
  });

  it('nadie cosecha lo de otro, ni toca el herbario a pelo', async () => {
    const d = await hoy();
    expect(await rejects(as(db, B, (q) => q('select piso_huerto_cosechar(2, $1::date)', [d])))).toMatch(/nada plantado/);
    expect(await rejects(as(db, A, (q) => q(`select piso_huerto_anotar('${A}'::uuid, 'menta', current_date, 3, true)`)))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q("select piso_huerto_cosechar(2, current_date + 5)")))).toMatch(/no se puede contar/);
  });
});

// 1.214 · Bloque 3 (20270125120000_huerto_sobres_ramitos.sql): el sobre de don Celestino con los tres encargos (primero, lo que no
// está en tu herbario; la misma regla en la app), el ramito de cada cosecha entera y regalarlo, uno al día, a un amigo o a un vecino
describe('los sobres de don Celestino y el ramito', () => {
  const lamina = { dia: '2026-12-01', veces: 1, estrellas: 2, perfecta: false };
  const contar = (u, m, d) => call(u, 'select piso_mision_diaria($1, $2::date) as r', [m, d]);
  const misiones = (d) => db.query('select piso_diarias_del_dia($1::date) as m', [d]).then((r) => r.rows[0].m);
  const cosechar = (u, m, d) => call(u, 'select piso_huerto_cosechar($1, $2::date) as r', [m, d]);
  const ramito = (u, para, planta, d) => call(u, 'select piso_huerto_regalar_ramito($1, $2, $3::date) as r', [para, planta, d]);
  const cuenta = (u) => db.query('select huerto_semillas as s, huerto_ramitos as r from piso_cuentas where user_id = $1', [u]).then((x) => x.rows[0]);
  const poner = (u, semillas, herbario, ramitos = null) =>
    db.query('update piso_cuentas set huerto_semillas = $2::jsonb, huerto_herbario = $3::jsonb, huerto_ramitos = $4::jsonb where user_id = $1', [u, JSON.stringify(semillas), herbario && JSON.stringify(herbario), ramitos && JSON.stringify(ramitos)]);
  const copias = (u, mueble) => db.query('select copias from piso_inventario where user_id = $1 and mueble = $2', [u, mueble]).then((r) => r.rows[0]?.copias ?? 0);

  it('los ramitos, en el catálogo; y el orden del sobre, el de la app', async () => {
    const { rows } = await db.query("select id, capa, rareza from piso_catalogo where id like 'ramito-%' order by id");
    expect(rows.map((r) => r.id)).toEqual(ORDEN_PLANTAS.map(muebleDeRamito).sort());
    expect(rows.every((r) => r.capa === 'encima' && r.rareza === 'especial')).toBe(true);
    expect(ORDEN_SOBRE).toEqual(['menta', 'tomatitos', 'lavanda', 'albahaca', 'fresas', 'girasol']);
    expect(TOPE_RAMITOS).toBe(9);
  });

  it('con los tres encargos de hoy llega un sobre: primero, de lo que aún no está en tu herbario (y la app lo sabe)', async () => {
    const d = await hoy();
    await db.query('delete from piso_diarias where user_id = $1', [A]);
    await db.query('delete from piso_huerto where user_id = $1', [A]);
    await poner(A, { albahaca: 1, fresas: 0, girasol: 2, menta: 0, tomatitos: 0, lavanda: 0 }, { albahaca: lamina, fresas: lamina, girasol: lamina });
    // La menta ya está plantada: el sobre trae tomatitos
    await db.query("insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada) values ($1, 1, 'menta', 1, 1, 3, current_date, current_date)", [A]);
    expect(plantaDelSobre(huertoDe(await huerto(A, d)))).toBe('tomatitos');
    const [m1, m2, m3] = await misiones(d);
    expect((await contar(A, m1, d)).sobre).toBeNull();
    expect((await contar(A, m2, d)).sobre).toBeNull();
    expect((await contar(A, m3, d)).sobre).toBe('tomatitos');
    expect((await cuenta(A)).s.tomatitos).toBe(1);
    // Contarla otra vez no trae otro
    expect((await contar(A, m3, d)).sobre).toBeNull();
    expect((await cuenta(A)).s.tomatitos).toBe(1);
  });

  it('con el herbario completo, de la que menos tienes; con todo a 99, ninguno', async () => {
    const d = await hoy();
    await db.query('delete from piso_huerto where user_id = $1', [A]);
    const todas = Object.fromEntries(ORDEN_PLANTAS.map((id) => [id, lamina]));
    const semillas = { albahaca: 5, fresas: 5, girasol: 5, menta: 5, tomatitos: 5, lavanda: 2 };
    await poner(A, semillas, todas);
    expect(plantaDelSobre(huertoDe(await huerto(A, d)))).toBe('lavanda');
    expect((await db.query('select piso_huerto_sobre($1) as p', [A])).rows[0].p).toBe('lavanda');
    expect((await cuenta(A)).s.lavanda).toBe(3);
    await poner(A, Object.fromEntries(ORDEN_PLANTAS.map((id) => [id, 99])), todas);
    expect(plantaDelSobre(huertoDe(await huerto(A, d)))).toBeNull();
    expect((await db.query('select piso_huerto_sobre($1) as p', [A])).rows[0].p).toBeNull();
  });

  it('sin la terracita, los encargos dan lo de siempre y ningún sobre', async () => {
    const d = await hoy();
    await db.query('update piso_cuentas set reformas = 0, huerto_semillas = null where user_id = $1', [B]);
    for (const m of await misiones(d)) expect((await contar(B, m, d)).sobre).toBeNull();
    expect((await cuenta(B)).s).toBeNull();
  });

  it('cosechar entera guarda un ramito de esa planta, hasta 9', async () => {
    const d = await hoy();
    await db.query('delete from piso_huerto where user_id = $1', [A]);
    await poner(A, { albahaca: 0 }, null);
    const madura = "insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada) values ($1, $2, 'albahaca', 4, 4, 8, current_date - 4, current_date)";
    await db.query(madura, [A, 1]);
    const r1 = await cosechar(A, 1, d);
    expect(r1).toMatchObject({ cosechada: 'albahaca', ramito: 'albahaca' });
    expect(huertoDe(r1)).toMatchObject({ ramitos: { albahaca: 1 }, ramitoHoy: false });
    await db.query("update piso_cuentas set huerto_ramitos = '{\"albahaca\": 9}'::jsonb where user_id = $1", [A]);
    await db.query(madura, [A, 2]);
    expect(await cosechar(A, 2, d)).toMatchObject({ cosechada: 'albahaca', ramito: null });
    expect((await cuenta(A)).r.albahaca).toBe(9);
  });

  it('el ramito se regala uno al día a un amigo o a un vecino: le llega envuelto y no quita el regalo de mueble del día', async () => {
    const d = await hoy();
    await db.query('delete from piso_regalos');
    await db.query("update piso_cuentas set huerto_ramitos = '{\"menta\": 2}'::jsonb where user_id = $1", [A]);
    // A un desconocido, a ti mismo o algo que no existe, no
    expect(await rejects(ramito(A, B, 'menta', d))).toMatch(/amigo o a un vecino/);
    expect(await rejects(ramito(A, A, 'menta', d))).toMatch(/amigo o a un vecino/);
    expect(await rejects(ramito(A, B, 'tomate', d))).toMatch(/no existe/);
    await as(db, A, (q) => q('insert into follows (followed) values ($1)', [B]));
    await as(db, B, (q) => q('insert into follows (followed) values ($1)', [A]));
    expect(await rejects(ramito(A, B, 'lavanda', d))).toMatch(/No te quedan/);
    const r = await ramito(A, B, 'menta', d);
    expect(r).toMatchObject({ regalado: 'menta' });
    expect(huertoDe(r)).toMatchObject({ ramitoHoy: true, ramitos: { menta: 1 } });
    expect(await copias(B, 'ramito-menta')).toBe(1);
    expect(await call(B, 'select piso_regalos_por_abrir() as r')).toEqual([expect.objectContaining({ de: A, mueble: 'ramito-menta' })]);
    // Uno al día
    expect(await rejects(ramito(A, B, 'menta', d))).toMatch(/ramito de hoy/);
    // El regalo de mueble del día sigue libre
    const mueble = (await db.query("select id from piso_catalogo where rareza = 'comun' and saga is null and not piso_retirado(id) order by id limit 1")).rows[0].id;
    await db.query('insert into piso_inventario (user_id, mueble, copias) values ($1, $2, 3) on conflict (user_id, mueble) do update set copias = 3', [A, mueble]);
    await call(A, 'select piso_regalar($1, $2) as r', [B, mueble]);
    expect(await copias(B, mueble)).toBeGreaterThanOrEqual(1);
    // Y mañana, otro ramito
    await db.query("update piso_regalos set creado = creado - interval '2 days'");
    expect(huertoDe(await ramito(A, B, 'menta', d)).ramitos.menta).toBe(0);
    // Quien lo recibe no lo vuelve a regalar: es especial
    expect(await rejects(call(B, 'select piso_regalar($1, $2) as r', [A, 'ramito-menta']))).toMatch(/solo hasta/);
  });

  it('nadie da sobres ni toca los ramitos a pelo', async () => {
    expect(await rejects(as(db, A, (q) => q(`select piso_huerto_sobre('${A}'::uuid)`)))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q(`select piso_huerto_ramito_hoy('${A}'::uuid)`)))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q("select piso_huerto_regalar_ramito($1, 'menta', current_date + 5)", [B])))).toMatch(/no se puede contar/);
  });
});
