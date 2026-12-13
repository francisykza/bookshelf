// 1.248 · «Mejoras del local» en un Postgres real (PGlite) con todas las migraciones: cada nivel cuesta lo aprobado y sube de uno en
// uno (un doble toque no compra dos), sin granos no se compra, y el molinillo y el sello suman aparte de la base, sin que «Buena
// mano» los multiplique ni cuenten los libros del catálogo.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { premio, recetaPide } from '../cafe/cafeClientes';
import { MEJORAS } from '../cafe/cafeMejoras';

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

const mejorar = (u, m, n) => call(u, 'select cafe_equipo_mejorar($1, $2)', [m, n]);
const granos = (u, n) => db.query('update cafe_locales set granos = $2 where user_id = $1', [u, n]);

describe('las mejoras del local', () => {
  it('cada nivel cuesta lo que dice la app, y se compra de uno en uno', async () => {
    for (const m of MEJORAS)
      for (const n of [0, 1, 2, 3, 4]) expect((await db.query('select cafe_equipo_precio($1, $2) p', [m.id, n])).rows[0].p).toBe(m.precios[n - 1] ?? null);
    expect(MEJORAS.flatMap((m) => m.precios).reduce((a, b) => a + b)).toBe(1530);
    await granos(A, 1000);
    const antes = (await dia(A, hoy)).cafe;
    expect(antes.equipo).toEqual({ tetera_cobre: 0, espumador_laton: 0, sello_lacre: 0, molinillo_artesanal: 0 });
    const r = await mejorar(A, 'molinillo_artesanal', 1);
    expect(r.cafe).toMatchObject({ granos: 940, equipo: { tetera_cobre: 0, molinillo_artesanal: 1 } });
    // El doble toque: el nivel 1 ya está, y saltarse uno tampoco vale
    expect(await rejects(mejorar(A, 'molinillo_artesanal', 1))).toMatch(/cafe:equipo/);
    expect(await rejects(mejorar(A, 'molinillo_artesanal', 3))).toMatch(/cafe:equipo/);
    expect(await rejects(mejorar(A, 'cafetera', 1))).toMatch(/cafe:equipo/);
    expect((await dia(A, hoy)).cafe.granos).toBe(940);
    await mejorar(A, 'molinillo_artesanal', 2);
    await mejorar(A, 'molinillo_artesanal', 3);
    expect(await rejects(mejorar(A, 'molinillo_artesanal', 4))).toMatch(/cafe:equipo/);
    await mejorar(A, 'sello_lacre', 1);
    expect((await dia(A, hoy)).cafe).toMatchObject({ granos: 1000 - 370 - 70, equipo: { sello_lacre: 1, molinillo_artesanal: 3 } });
    await granos(B, 54);
    expect(await rejects(mejorar(B, 'espumador_laton', 1))).toMatch(/cafe:granos/);
    expect((await dia(B, hoy)).cafe).toMatchObject({ granos: 54, equipo: { espumador_laton: 0 } });
  });

  it('el molinillo y el sello se cobran aparte: «Buena mano» no los multiplica y no tocan la reputación', async () => {
    const d = await dia(A, hoy);
    const [c1, c2, c3] = d.dia.clientes;
    const p = premio('cliente', 3);
    const r1 = await despachar(A, hoy, 1, recetaPide(c1), 'b1', OK, 1);
    expect(r1.dado).toMatchObject({ base: p.granos, extra: 6, propina: 2, molinillo: 6, sello: 2, granos: p.granos + 6 + 2 + 6 + 2, reputacion: p.reputacion });
    expect(r1.cafe.granos).toBe(d.cafe.granos + r1.dado.granos);
    await despachar(A, hoy, 2, recetaPide(c2), 'b1', OK);
    const raro = premio('excentrico', 3);
    const r3 = await despachar(A, hoy, 3, recetaPide(c3), 'b1', OK);
    expect(r3.dado).toMatchObject({ base: raro.granos, buena_mano: Math.ceil(raro.granos / 2), molinillo: 6, sello: 2, reputacion: raro.reputacion });
    const filas = (await db.query('select granos, equipo from cafe_servicios where user_id = $1 and dia = $2 order by cliente', [A, hoy])).rows;
    expect(filas.map((f) => f.equipo)).toEqual([8, 8, 8]);
    expect(filas[0].granos).toBe(r1.dado.granos);
  });

  it('sin libro tuyo no hay sello, y sin mejoras todo paga igual que antes', async () => {
    const d = await dia(A, ayer);
    const r = await despachar(A, ayer, 1, recetaPide(d.dia.clientes[0]));
    expect(r.dado).toMatchObject({ molinillo: 6, sello: 0 });
    const e = await dia(B, hoy);
    expect((await despachar(B, hoy, 1, recetaPide(e.dia.clientes[0]), 'b1', OK)).dado).toMatchObject({ molinillo: 0, sello: 0, granos: premio('cliente', 3).granos + 6 });
    await db.query("insert into cafe_libros (user_id, clave, titulo, genero, caja, balda) values ($1, 'cat:prueba', 'Del catálogo', 'fantasia', 0, 2) on conflict do nothing", [A]);
    const c = await despachar(A, ayer, 2, recetaPide(d.dia.clientes[1]), 'cat:prueba', OK);
    expect(c.dado).toMatchObject({ molinillo: 6, sello: 0 });
  });

  it('sin sesión no se compra, y los precios no se llaman desde fuera', async () => {
    const p = (await db.query("select has_function_privilege('anon', 'public.cafe_equipo_mejorar(text, integer)', 'execute') a, has_function_privilege('authenticated', 'public.cafe_equipo_precio(text, integer)', 'execute') b, has_function_privilege('authenticated', 'public.cafe_equipo_mejorar(text, integer)', 'execute') c")).rows[0];
    expect(p).toEqual({ a: false, b: false, c: true });
  });
});
