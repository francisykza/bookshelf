// 1.249 · El cierre de caja y los lectores que vuelven en un Postgres real (PGlite) con todas las migraciones: el bono se cobra una
// vez y solo con todos atendidos, el resumen suma lo ganado, y quien vuelve lo hace por uno de tus leídos servido con 3 estrellas,
// con la misma cara, y deja +4 granos que «Buena mano» no multiplica.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { premio, recetaPide } from '../cafe/cafeClientes';
import { BONO_TURNO, FIEL, HISTORIAL } from '../cafe/cafeMemoria';

let db, A, B, hoy, ayer;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const dia = (u, d) => call(u, 'select cafe_dia($1::date)', [d]);
const cierre = (u, d) => call(u, 'select cafe_cierre($1::date)', [d]);
const despachar = (u, d, n, receta, libro = null, ok = null, punto = 0) => call(u, 'select cafe_despachar($1::date, $2, $3::text[], $4, $5::boolean[], $6)', [d, n, receta, libro, ok, punto]);
const OK = [true, true, true];
const vuelve = async (u, d, n) => (await db.query('select cafe_vuelve($1, $2::date, $3) v', [u, d, n])).rows[0].v;
const semilla = async (u, d, h) => (await db.query('select cafe_semilla($1, $2::date, $3) v', [u, d, h])).rows[0].v;

beforeAll(async () => {
  db = await createDatabase();
  [A, B] = await createUsers(db, 2);
  [hoy, ayer] = Object.values((await db.query('select cafe_hoy()::text as h, (cafe_hoy() - 1)::text as a')).rows[0]);
  for (const [i, u] of [A, B].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await call(u, 'select cafe_mio()');
    await call(u, 'select cafe_inaugurar($1)', ['Taza y Lomo']);
    await db.query("insert into cafe_libros (user_id, clave, titulo, genero, caja, balda) values ($1, 'b1', 'El nombre del viento', 'fantasia', 0, 40), ($1, 'b2', 'Diez negritos', 'misterio', 0, 40), ($1, 'cat:x', 'Del catálogo', 'fantasia', 0, 40) on conflict (user_id, clave) do update set balda = 40", [u]);
  }
}, 60000);

describe('el cierre de caja', () => {
  it('con alguien esperando no se cierra; con todos atendidos, el resumen y el bono, una sola vez', async () => {
    const d = await dia(A, ayer);
    expect(d.dia.cerrado).toBe(false);
    expect(await rejects(cierre(A, ayer))).toMatch(/cafe:pendientes/);
    const cs = d.dia.clientes;
    const r = [];
    for (const c of cs) r.push(await despachar(A, ayer, c.n, recetaPide(c), c.n === 1 ? 'b1' : 'cat:x', OK, 1));
    const antes = r.at(-1).cafe.granos;
    const x = await cierre(A, ayer);
    expect(x.cierre).toEqual({
      clientes: cs.length,
      racha: cs.length,
      granos: r.reduce((a, y) => a + y.dado.granos, 0),
      reputacion: r.reduce((a, y) => a + y.dado.reputacion, 0),
      bono: BONO_TURNO,
      nuevo: true,
    });
    expect(x.cafe.granos).toBe(antes + BONO_TURNO);
    expect(x.dia.cerrado).toBe(true);
    const otra = await cierre(A, ayer);
    expect(otra.cierre).toMatchObject({ bono: BONO_TURNO, nuevo: false });
    expect(otra.cafe.granos).toBe(antes + BONO_TURNO);
  });

  it('la mejor racha se corta con menos de 3 estrellas', async () => {
    const d = await dia(B, ayer);
    await despachar(B, ayer, 1, recetaPide(d.dia.clientes[0]), 'cat:x', OK);
    await despachar(B, ayer, 2, recetaPide(d.dia.clientes[1]));
    await despachar(B, ayer, 3, recetaPide(d.dia.clientes[2]), 'cat:x', OK);
    expect((await cierre(B, ayer)).cierre).toMatchObject({ clientes: 3, racha: 1 });
  });

  it('sin sesión no se cierra, y lo de dentro no se llama desde fuera', async () => {
    const p = (await db.query("select has_function_privilege('anon', 'public.cafe_cierre(date)', 'execute') a, has_function_privilege('authenticated', 'public.cafe_vuelve(uuid, date, integer)', 'execute') b, has_function_privilege('authenticated', 'public.cafe_recomendados(uuid, date)', 'execute') c, has_function_privilege('authenticated', 'public.cafe_cierre(date)', 'execute') d")).rows[0];
    expect(p).toEqual({ a: false, b: false, c: false, d: true });
  });
});

describe('los lectores que vuelven', () => {
  it('el historial: solo tus leídos con 3 estrellas de otros días (ni catálogo, ni el excéntrico), sin repetir y con tope', async () => {
    const de = async (u, d) => (await db.query('select * from cafe_recomendados($1, $2::date)', [u, d])).rows;
    expect((await de(A, hoy)).map((r) => [r.clave, r.titulo, r.cara])).toEqual([['b1', 'El nombre del viento', await semilla(A, ayer, 'c1')]]);
    expect(await de(A, ayer)).toEqual([]);
    expect(await de(B, hoy)).toEqual([]);
    // Doce títulos más en días anteriores: quedan los 8 últimos
    await db.query('begin');
    await db.query("insert into cafe_dias (user_id, dia, clientes) select $1, cafe_hoy() - 20 + k, 3 from generate_series(1, 12) k", [B]);
    await db.query("insert into cafe_libros (user_id, clave, titulo, genero, balda) select $1, 't' || k, 'Título ' || k, 'novela', 1 from generate_series(1, 12) k", [B]);
    await db.query("insert into cafe_servicios (user_id, dia, cliente, receta, aciertos, encaja, estrellas, granos, reputacion, libro) select $1, cafe_hoy() - 20 + k, 1, '{cafe,suave,sin,nada}', 4, true, 3, 5, 14, 't' || k from generate_series(1, 12) k", [B]);
    expect((await de(B, hoy)).map((r) => r.clave)).toEqual(Array.from({ length: HISTORIAL }, (_, k) => `t${12 - k}`));
    await db.query('rollback');
  });

  it('1 de cada 4 vuelve, nunca el excéntrico; es la misma persona y con 3 estrellas deja +4 aparte', async () => {
    // Un día inventado en el que el primer cliente vuelve (la semilla manda)
    let d = null;
    let vuelven = 0;
    for (let k = 1; k <= 200; k += 1) {
      const x = (await db.query("select (date '3000-01-01' + $1::integer)::text d", [k])).rows[0].d;
      if ((await semilla(A, x, 'v1')) % 4 === 0) {
        vuelven += 1;
        d ??= x;
      }
    }
    expect(vuelven).toBeGreaterThan(30);
    expect(vuelven).toBeLessThan(70);
    await db.query('insert into cafe_probadores (user_id, jornada) values ($1, $2::date) on conflict (user_id) do update set jornada = excluded.jornada', [A, d]);
    const x = await dia(A, d);
    const c = x.dia.clientes[0];
    expect(c.vuelve).toEqual({ clave: 'b1', titulo: 'El nombre del viento', genero: 'fantasia', cara: await semilla(A, ayer, 'c1') });
    expect(x.dia.clientes.at(-1)).toMatchObject({ excentrico: true, vuelve: null });
    // Con un solo libro en el historial, como mucho vuelve uno
    expect(x.dia.clientes.filter((y) => y.vuelve)).toHaveLength(1);
    const r = await despachar(A, d, 1, recetaPide(c), 'b2', OK);
    expect(r.dado).toMatchObject({ estrellas: 3, fidelidad: FIEL, granos: premio('cliente', 3).granos + 6 + FIEL, reputacion: premio('cliente', 3).reputacion });
    expect(r.cafe.granos).toBe(x.cafe.granos + r.dado.granos);
    // Los demás, sin bono
    expect((await despachar(A, d, 2, recetaPide(x.dia.clientes[1]), 'b2', OK)).dado.fidelidad).toBe(0);
    // Y la próxima vez que vuelva por «Diez negritos», sigue siendo la misma persona (o la del segundo, que se llevó el último)
    const caras = (await db.query("select cara from cafe_servicios where user_id = $1 and dia = $2::date order by cliente", [A, d])).rows.map((f) => f.cara);
    expect(caras).toEqual([c.vuelve.cara, null]);
  });

  it('con menos de 3 estrellas no hay bono', async () => {
    const d = (await db.query('select jornada::text j from cafe_probadores where user_id = $1', [A])).rows[0].j;
    await db.query('delete from cafe_servicios where user_id = $1 and dia = $2::date', [A, d]);
    const x = await dia(A, d);
    expect(await vuelve(A, d, 1)).not.toBeNull();
    expect((await despachar(A, d, 1, recetaPide(x.dia.clientes[0]))).dado).toMatchObject({ estrellas: 2, fidelidad: 0 });
  });
});
