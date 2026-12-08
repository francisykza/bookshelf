// 1.228 · El taller de la trastienda, segunda tanda (entrega 3a; Francisco, 8-12-2026, «Sí, así»; cafe-libreria.md §16.8), en un
// Postgres real (PGlite) con todas las migraciones: los ocho daños y cuántos (de 4 a 6 desde el nivel 7) son los de la app; la
// tabla admite los nuevos y no más de 6; los hallazgos (12) los sortea el servidor, el primer encargo siempre trae uno, más o
// menos uno de cada tres los demás, y ninguno se repite hasta tenerlos todos; y el libro del taller, cada cuenta el suyo.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { DANOS, HALLAZGOS, cuantosDanos, encargoDe } from '../cafe/cafeTaller';

let db;
let A, B, C;
let hoy, ayer;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const taller = (u, d) => call(u, 'select cafe_taller($1::date)', [d]);
const restaurar = (u, d, n, mimo) => call(u, 'select cafe_restaurar($1::date, $2, $3::smallint[])', [d, n, mimo]);
const libro = (u) => call(u, 'select cafe_libro_taller()');
const alNivel = async (u, nivel, reputacion) => {
  await db.query('update cafe_locales set nivel = $2, reputacion = $3 where user_id = $1', [u, nivel, reputacion]);
  for (let n = 1; n <= nivel; n += 1) {
    await db.query('insert into cafe_niveles_cobrados (user_id, nivel, tickets) values ($1, $2, 0) on conflict do nothing', [u, n]);
    for (const k of [1, 2, 3]) await db.query('insert into cafe_hitos (user_id, nivel, hito) values ($1, $2, $3) on conflict do nothing', [u, n, k]);
  }
  for (let n = 2; n <= Math.min(8, nivel + 1); n += 1)
    await db.query('insert into cafe_influencers (user_id, nivel, empezado, despedido, dia) values ($1, $2, now(), now(), cafe_hoy() - 3) on conflict do nothing', [u, n]);
};

beforeAll(async () => {
  db = await createDatabase();
  [A, B, C] = await createUsers(db, 3);
  for (const [i, u] of [A, B, C].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await call(u, 'select cafe_mio()');
    await call(u, 'select cafe_inaugurar($1)', ['Taza y Lomo']);
  }
  hoy = (await db.query('select cafe_hoy()::text as h')).rows[0].h;
  ayer = (await db.query('select (cafe_hoy() - 1)::text as a')).rows[0].a;
}, 60000);

describe('el taller de la trastienda, segunda tanda (1.228)', () => {
  it('los ocho daños, cuántos y los hallazgos del servidor son los de la app', async () => {
    const q = (await db.query('select cafe_danos_taller() d, cafe_hallazgos_taller() h')).rows[0];
    expect(q).toEqual({ d: DANOS, h: HALLAZGOS.length });
    for (let nivel = 1; nivel <= 8; nivel += 1)
      for (const s of [0, 1, 2, 3, 7, 999998, 999999]) expect((await db.query('select cafe_taller_cuantos($1, $2) k', [nivel, s])).rows[0].k, `${nivel}/${s}`).toBe(cuantosDanos(nivel, s));
    expect([7, 8].flatMap((n) => [0, 1, 2].map((s) => cuantosDanos(n, s)))).toEqual([4, 5, 6, 4, 5, 6]);
  });

  it('la tabla admite los daños nuevos y no más de seis', async () => {
    const ins = (n, danos) => db.query('insert into cafe_encargos (user_id, n, llega, libro, quien, danos) values ($1, $2, cafe_hoy(), 1, 1, $3::text[])', [C, n, danos]);
    await ins(900, ['polvo', 'desgarro', 'cuadernillo', 'lomo', 'esquinas', 'dorado']);
    expect(await rejects(ins(901, ['polvo', 'manchas', 'arrugas', 'desgarro', 'cuadernillo', 'lomo', 'esquinas']))).toMatch(/check/);
    expect(await rejects(ins(902, ['polvo', 'rasguño']))).toMatch(/check/);
    expect(await rejects(db.query('update cafe_encargos set hallazgo = 12 where user_id = $1 and n = 900', [C]))).toMatch(/check/);
    await db.query('delete from cafe_encargos where user_id = $1', [C]);
  });

  it('el primer encargo trae siempre un hallazgo, que se apunta y sale en el libro del taller', async () => {
    await alNivel(A, 3, 1200);
    expect(await libro(A)).toEqual({ registro: [], hallazgos: [] });
    const t = await taller(A, ayer);
    expect(t.encargo.n).toBe(1);
    const r = await restaurar(A, ayer, 1, [2, 2, 2]);
    expect(Number.isInteger(r.dado.hallazgo)).toBe(true);
    expect(r.dado.hallazgo).toBeGreaterThanOrEqual(0);
    expect(r.dado.hallazgo).toBeLessThan(12);
    const l = await libro(A);
    expect(l.registro).toEqual([{ n: 1, libro: 0, quien: 0, dia: ayer, estrellas: 3, hallazgo: r.dado.hallazgo }]);
    expect(l.hallazgos).toEqual([r.dado.hallazgo]);
    // Al día siguiente llega otro, con los daños de la segunda tanda posibles y en su orden
    const e = (await taller(A, hoy)).encargo;
    expect(e.danos).toEqual(DANOS.filter((d) => e.danos.includes(d)));
    expect(encargoDe(e)).toBeTruthy();
    const r2 = await restaurar(A, hoy, 2, e.danos.map(() => 1));
    expect(r2.dado).toHaveProperty('hallazgo');
    const l2 = await libro(A);
    expect(l2.registro.map((x) => x.n)).toEqual([2, 1]);
    expect(l2.registro[0]).toMatchObject({ n: 2, estrellas: 1, dia: hoy, hallazgo: r2.dado.hallazgo });
  });

  it('más o menos uno de cada tres trae hallazgo, y ninguno se repite hasta tenerlos todos', async () => {
    // Muchos encargos terminados, como si pasaran los días (el sorteo es el del servidor, `cafe_hallazgo_de`)
    const N = 120;
    const salen = [];
    for (let n = 1; n <= N; n += 1) {
      await db.query("insert into cafe_encargos (user_id, n, llega, libro, quien, danos) values ($1, $2::int, cafe_hoy() - $2::int, 1, 1, array['polvo'])", [B, n]);
      const h = (await db.query('select cafe_hallazgo_de($1, (cafe_hoy() - $2::int)::date, $2::int) h', [B, n])).rows[0].h;
      await db.query('update cafe_encargos set hecho = now(), dia_hecho = cafe_hoy() - $2::int, estrellas = 3, mimo = array[2]::smallint[], granos = 12, reputacion = 30, hallazgo = $3 where user_id = $1 and n = $2::int', [B, n, h]);
      salen.push(h);
    }
    expect(salen[0]).not.toBeNull();
    const con = salen.filter((h) => h != null);
    expect(con.length / N).toBeGreaterThan(0.22);
    expect(con.length / N).toBeLessThan(0.45);
    // En rondas de doce, sin repetir
    for (let k = 0; k + 12 <= con.length; k += 12) expect(new Set(con.slice(k, k + 12)).size, `ronda ${k / 12 + 1}`).toBe(12);
    const resto = con.slice(Math.floor(con.length / 12) * 12);
    expect(new Set(resto).size).toBe(resto.length);
    expect((await libro(B)).hallazgos).toHaveLength(12);
  });

  it('cada cuenta, su libro; el anónimo no puede nada y el sorteo no se llama desde fuera', async () => {
    expect((await libro(C)).registro).toEqual([]);
    expect(await rejects(as(db, null, (q) => q('select cafe_libro_taller()')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select cafe_hallazgo_de($1::uuid, $2::date, 3)', [A, hoy])))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select cafe_hallazgos_taller()')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('update cafe_encargos set hallazgo = 1')))).toMatch(/permission denied/);
  });
});
