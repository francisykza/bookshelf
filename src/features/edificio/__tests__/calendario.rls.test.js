// 1.209 · El calendario de visitas y lo que se gana leyendo (20270121120000_calendario_visitas.sql), en un Postgres real (PGlite)
// con todas las migraciones: una casilla por día, sin racha; las cifras, las mismas que la app (calendario.js); la miniatura,
// una sola vez; y nadie toca las tablas ni las funciones sin sesión.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';
import { CASILLAS, LEYENDO, MINIATURA_CALENDARIO, premioDe } from '../calendario';
import { CATALOG } from '../catalog';

let db;
let A;
let B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const hoy = () => db.query('select current_date::text as d').then((r) => r.rows[0].d);
const masDias = (dia, n) => db.query('select ($1::date + $2::integer)::text as d', [dia, n]).then((r) => r.rows[0].d);
const lunes = () => db.query("select (current_date - (extract(isodow from current_date)::integer - 1))::text as d").then((r) => r.rows[0].d);
const cuenta = (u) => db.query('select tickets, visitas, visita_dia::text as dia from piso_cuentas where user_id = $1', [u]).then((r) => r.rows[0]);
const copias = (u, m) => db.query('select coalesce(sum(copias), 0)::integer as n from piso_inventario where user_id = $1 and mueble = $2', [u, m]).then((r) => r.rows[0].n);
const marcar = (u, dia) => call(u, 'select piso_calendario_marcar($1::date) as r', [dia]);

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

describe('lo que da cada casilla', () => {
  it('es lo mismo en el servidor y en la app, en dos vueltas', async () => {
    for (const vuelta of [1, 2]) {
      for (let n = 1; n <= CASILLAS; n += 1) {
        const p = (await db.query('select piso_calendario_premio($1, $2) as p', [n, vuelta])).rows[0].p;
        expect({ tickets: p.tickets, mueble: p.mueble ?? null }, `${n}/${vuelta}`).toEqual(premioDe(n, vuelta));
      }
    }
    // Más cada semana, las de cada siete algo mejor y la última, la miniatura
    expect([1, 6, 7, 8, 14, 21, 22, 27].map((n) => premioDe(n).tickets)).toEqual([20, 20, 80, 25, 100, 120, 35, 35]);
    expect(premioDe(28)).toEqual({ tickets: 150, mueble: MINIATURA_CALENDARIO });
    expect(premioDe(28, 2)).toEqual({ tickets: 300, mueble: null });
  });

  it('la miniatura está en el catálogo, única y de suelo, como en la app', async () => {
    const fila = (await db.query('select capa, w, d, rareza from piso_catalogo where id = $1', [MINIATURA_CALENDARIO])).rows[0];
    const app = CATALOG.find((c) => c.id === MINIATURA_CALENDARIO);
    expect(fila).toEqual({ capa: app.capa, w: app.w, d: app.d, rareza: 'especial' });
  });
});

describe('marcar la visita', () => {
  it('una casilla al día, sin tener que ser seguidos, con su premio', async () => {
    const d0 = await hoy();
    expect(await call(A, 'select piso_calendario($1::date) as r', [d0])).toMatchObject({ visitas: 0, marcadas: 0, vuelta: 1, puede: true });
    const antes = (await cuenta(A)).tickets;
    const r = await marcar(A, d0);
    expect(r).toMatchObject({ visitas: 1, marcadas: 1, casilla: 1, puede: false, premio: { tickets: 20, mueble: null } });
    expect(r.inventario.tickets).toBe(antes + 20);
    // El mismo día, no
    expect(await rejects(as(db, A, (q) => q('select piso_calendario_marcar($1::date)', [d0])))).toMatch(/ya has marcado/);
    // Ayer tampoco (es anterior a lo último marcado), ni un día lejano
    const ayer = await masDias(d0, -1);
    const lejos = await masDias(d0, 5);
    expect(await rejects(as(db, A, (q) => q('select piso_calendario_marcar($1::date)', [ayer])))).toMatch(/ya has marcado|no se puede/);
    expect(await rejects(as(db, A, (q) => q('select piso_calendario_marcar($1::date)', [lejos])))).toMatch(/no se puede marcar/);
  });

  it('saltarse días no quita nada: la siguiente es la casilla 2', async () => {
    // Como si la última visita fuera de hace una semana
    await db.query("update piso_cuentas set visita_dia = current_date - 7 where user_id = $1", [A]);
    const r = await marcar(A, await hoy());
    expect(r).toMatchObject({ visitas: 2, marcadas: 2, casilla: 2, premio: { tickets: 20 } });
  });

  it('la casilla 28 trae la miniatura una vez; la vuelta siguiente empieza de nuevo y su 28 da Libocoins', async () => {
    await db.query("update piso_cuentas set visitas = 27, visita_dia = current_date - 1 where user_id = $1", [A]);
    const antes = (await cuenta(A)).tickets;
    const r = await marcar(A, await hoy());
    expect(r).toMatchObject({ visitas: 28, marcadas: 28, vuelta: 1, casilla: 28, premio: { tickets: 150, mueble: MINIATURA_CALENDARIO } });
    expect((await cuenta(A)).tickets).toBe(antes + 150);
    expect(await copias(A, MINIATURA_CALENDARIO)).toBe(1);
    // La siguiente visita abre la segunda vuelta
    await db.query("update piso_cuentas set visita_dia = current_date - 1 where user_id = $1", [A]);
    expect(await marcar(A, await hoy())).toMatchObject({ visitas: 29, marcadas: 1, vuelta: 2, casilla: 1 });
    // Y su casilla 28, sin miniatura repetida
    await db.query("update piso_cuentas set visitas = 55, visita_dia = current_date - 1 where user_id = $1", [A]);
    expect(await marcar(A, await hoy())).toMatchObject({ visitas: 56, casilla: 28, vuelta: 2, premio: { tickets: 300, mueble: null } });
    expect(await copias(A, MINIATURA_CALENDARIO)).toBe(1);
  });

  it('la miniatura no se repite aunque ya la tuvieras', async () => {
    await db.query("update piso_cuentas set visitas = 27, visita_dia = current_date - 1 where user_id = $1", [A]);
    const r = await marcar(A, await hoy());
    expect(r.premio).toEqual({ tickets: 150, mueble: null });
    expect(await copias(A, MINIATURA_CALENDARIO)).toBe(1);
  });
});

describe('lo que se gana leyendo', () => {
  it('el primer día que lees, 10, una vez por día', async () => {
    const d0 = await hoy();
    const antes = (await cuenta(B)).tickets;
    expect(await call(B, 'select piso_cobrar_lectura($1::date) as r', [d0])).toMatchObject({ ganados: LEYENDO.dia });
    expect(await call(B, 'select piso_cobrar_lectura($1::date) as r', [d0])).toMatchObject({ ganados: 0 });
    expect((await cuenta(B)).tickets).toBe(antes + LEYENDO.dia);
    expect(await call(B, 'select piso_ganado_leyendo($1::date, $2::date) as r', [d0, await lunes()])).toMatchObject({ leer_hoy: true, libros_semana: 0 });
    const viejo = await masDias(d0, -9);
    expect(await rejects(as(db, B, (q) => q('select piso_cobrar_lectura($1::date)', [viejo])))).toMatch(/no se puede contar/);
  });

  it('cada libro terminado, 40, una vez por libro y hasta 3 por semana', async () => {
    const semana = await lunes();
    const antes = (await cuenta(B)).tickets;
    const libro = (id) => call(B, 'select piso_cobrar_libro($1, $2::date) as r', [id, semana]);
    expect(await libro('b-uno')).toMatchObject({ ganados: LEYENDO.libro });
    expect(await libro('b-uno')).toMatchObject({ ganados: 0 });
    expect(await libro('b-dos')).toMatchObject({ ganados: LEYENDO.libro });
    expect(await libro('b-tres')).toMatchObject({ ganados: LEYENDO.libro });
    expect(await libro('b-cuatro')).toMatchObject({ ganados: 0 });
    expect((await cuenta(B)).tickets).toBe(antes + 3 * LEYENDO.libro);
    expect(await call(B, 'select piso_ganado_leyendo(current_date, $1::date) as r', [semana])).toMatchObject({ libros_semana: 3 });
    expect(await rejects(as(db, B, (q) => q("select piso_cobrar_libro('x; drop', $1::date)", [semana])))).toMatch(/no se puede contar/);
    expect(await rejects(as(db, B, (q) => q("select piso_cobrar_libro('b-cinco', current_date - 30)")))).toMatch(/no se puede contar/);
  });
});

describe('quién puede', () => {
  it('nadie lee ni escribe las tablas a mano', async () => {
    expect(await rejects(as(db, A, (q) => q('select * from piso_ganados')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q("insert into piso_ganados (user_id, clave, tickets) values (auth.uid(), 'leer:2026-01-01', 999)")))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('update piso_cuentas set visitas = 27')))).toMatch(/permission denied|row-level/);
  });

  it('sin sesión, ninguna función', async () => {
    for (const sql of ['select piso_calendario()', 'select piso_calendario_marcar(current_date)', 'select piso_cobrar_lectura(current_date)', "select piso_cobrar_libro('b-x', current_date)", 'select piso_ganado_leyendo(current_date, current_date)', 'select piso_calendario_premio(1, 1)']) {
      expect(await rejects(as(db, null, (q) => q(sql))), sql).toMatch(/permission denied/);
    }
  });
});
