// 1.247 · El ritmo del café en un Postgres real (PGlite) con todas las migraciones: la propina de la Zona Dorada tiene tope (2 por
// cliente), «Buena mano» la calcula el servidor (desde el tercero seguido de 3 estrellas, x1,5 de la base) y se corta con menos, el
// día lleva la racha, nada toca la reputación y un cliente se cobra una vez.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { premio, recetaPide } from '../cafe/cafeClientes';
import { BUENA_MANO, PROPINA, buenaMano, propinaDe } from '../cafe/cafeRitmo';

let db, A, B, hoy, ayer;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const dia = (u, d) => call(u, 'select cafe_dia($1::date)', [d]);
const despachar = (u, d, n, receta, libro = null, ok = null, punto = 0) => call(u, 'select cafe_despachar($1::date, $2, $3::text[], $4, $5::boolean[], $6)', [d, n, receta, libro, ok, punto]);
const TITULOS = [
  { clave: 'b1', titulo: 'El nombre del viento', genero: 'fantasia' },
  { clave: 'b2', titulo: 'Mistborn', genero: 'fantasia' },
  { clave: 'b3', titulo: 'Diez negritos', genero: 'misterio' },
];
const OK = [true, true, true];

beforeAll(async () => {
  db = await createDatabase();
  [A, B] = await createUsers(db, 2);
  [hoy, ayer] = Object.values((await db.query('select cafe_hoy()::text as h, (cafe_hoy() - 1)::text as a')).rows[0]);
  for (const [i, u] of [A, B].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await call(u, 'select cafe_mio()');
    await call(u, 'select cafe_inaugurar($1)', ['Taza y Lomo']);
    const b = await call(u, 'select cafe_bienvenida($1::jsonb)', [JSON.stringify(TITULOS)]);
    await call(u, 'select cafe_colocar($1::text[], $2::text[])', [b.caja, []]);
    await db.query("insert into cafe_libros (user_id, clave, titulo, genero, caja, balda) values ($1, 'b1', 'El nombre del viento', 'fantasia', 0, 9) on conflict (user_id, clave) do update set balda = 9", [u]);
  }
}, 60000);

describe('la propina y la buena mano', () => {
  it('tres seguidos de 3 estrellas: el tercero ya cobra x1,5 de la base; la propina, con su tope; la reputación no cambia', async () => {
    const d = await dia(A, hoy);
    expect(d.dia.racha).toBe(0);
    const [c1, c2, c3] = d.dia.clientes;
    const r1 = await despachar(A, hoy, 1, recetaPide(c1), 'b1', OK, 1);
    const p = premio('cliente', 3);
    expect(r1.dado).toMatchObject({ base: p.granos, extra: 6, propina: PROPINA.granos, buena_mano: 0, racha: 1, granos: p.granos + 6 + 2, reputacion: p.reputacion });
    expect(r1.cafe.granos).toBe(d.cafe.granos + p.granos + 8);
    expect(r1.dia.racha).toBe(1);
    // Aunque la app diga 99, el tope es de dos por cliente
    const r2 = await despachar(A, hoy, 2, recetaPide(c2), 'b1', OK, 99);
    expect(r2.dado).toMatchObject({ propina: PROPINA.granos * PROPINA.max, buena_mano: 0, racha: 2 });
    // El tercero (el excéntrico del nivel 1): x1,5 de 15, hacia arriba
    const r3 = await despachar(A, hoy, 3, recetaPide(c3), 'b1', OK, 0);
    const raro = premio('excentrico', 3);
    expect(r3.dado).toMatchObject({ base: raro.granos, buena_mano: 8, propina: 0, racha: 3, granos: raro.granos + 6 + 8, reputacion: raro.reputacion });
    expect(r3.cafe.granos).toBe(r2.cafe.granos + r3.dado.granos + (r3.progreso?.granos ?? 0));
    expect((await dia(A, hoy)).dia.racha).toBe(3);
    // Un cliente se cobra una vez (tampoco la propina)
    expect(await rejects(despachar(A, hoy, 1, recetaPide(c1), 'b1', OK, 2))).toMatch(/cafe:servido/);
    expect((await dia(A, hoy)).cafe.granos).toBe(r3.cafe.granos);
    const filas = (await db.query('select granos, propina, buena_mano from cafe_servicios where user_id = $1 and dia = $2 order by cliente', [A, hoy])).rows;
    expect(filas).toEqual([
      { granos: 13, propina: 2, buena_mano: 0 },
      { granos: 15, propina: 4, buena_mano: 0 },
      { granos: 29, propina: 0, buena_mano: 8 },
    ]);
  });

  it('menos de 3 estrellas la corta y cada día empieza de cero; nunca se quitan granos', async () => {
    const d = await dia(B, ayer);
    const [c1, c2, c3] = d.dia.clientes;
    expect((await despachar(B, ayer, 1, recetaPide(c1), 'b1', OK)).dado.racha).toBe(1);
    const r2 = await despachar(B, ayer, 2, recetaPide(c2), null, null, 1);
    expect(r2.dado).toMatchObject({ estrellas: 2, racha: 0, propina: 2, buena_mano: 0 });
    expect((await despachar(B, ayer, 3, recetaPide(c3), 'b1', OK, -5)).dado).toMatchObject({ racha: 1, propina: 0, buena_mano: 0 });
    expect((await dia(B, hoy)).dia.racha).toBe(0);
  });

  it('las cuentas de la app son las del servidor; sin sesión no se puede y la racha de otro no se pide', async () => {
    expect([0, 1, 2, 7].map(propinaDe)).toEqual([0, 2, 4, 4]);
    expect([buenaMano(5, 2), buenaMano(5, 3), buenaMano(6, 4), buenaMano(15, 3)]).toEqual([0, 3, 3, 8]);
    expect(BUENA_MANO).toEqual({ desde: 3, por: 1.5 });
    expect(await rejects(call(A, 'select cafe_racha($1, $2::date)', [B, hoy]))).toMatch(/permission denied/);
    const anon = (await db.query("select has_function_privilege('anon', 'public.cafe_despachar(date, integer, text[], text, boolean[], integer)', 'execute') p")).rows[0].p;
    expect(anon).toBe(false);
  });
});
