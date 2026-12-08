// 1.224 · Los suelos nuevos (20270201120000_suelos.sql), en un Postgres real (PGlite) con todas las migraciones: se compran una vez
// en el almacén con los precios de la app, como las paredes; el piso guarda el suelo y su tono, pero solo los suelos que tienes.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { SUELOS } from '../catalog';
import { starterRoom } from '../demo';
import { TONOS_SUELO } from '../suelos';

let db;
let A;
let B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const saldo = (u, tickets) => db.query('update piso_cuentas set tickets = $2 where user_id = $1', [u, tickets]);
const mias = (u) => call(u, 'select piso_mis_paredes() as r');
const comprar = (u, id) => call(u, 'select piso_comprar_pared($1) as r', [id]);
const guardar = (u, cambios) => as(db, u, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify({ ...starterRoom(), ...cambios }), u]));
const guardado = (u) => db.query('select layout from pisos where user_id = $1', [u]).then((r) => r.rows[0].layout);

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

describe('los suelos nuevos', () => {
  it('se compran una vez, con los precios de la app, y salen con tus paredes', async () => {
    await saldo(A, 300);
    expect(await comprar(A, 'espiga')).toMatchObject({ comprada: 'espiga', precio: 120, tickets: 180, paredes: ['espiga'], envueltas: [] });
    expect(await rejects(comprar(A, 'espiga'))).toMatch(/ya es tuya/);
    expect(await rejects(comprar(A, 'tablas'))).toMatch(/no está a la venta/);
    await saldo(A, 50);
    expect(await rejects(comprar(A, 'hidraulico'))).toMatch(/Libocoins suficientes/);
    await saldo(A, 200);
    await comprar(A, 'rayas');
    expect((await mias(A)).paredes).toEqual(['espiga', 'rayas']);
    // Los precios y la lista del servidor, los de catalog.js; los de siempre, gratis
    for (const s of SUELOS) {
      const { rows } = await db.query('select piso_pared_precio($1) as p, piso_pared_es($1) as es', [s.id]);
      expect(rows[0].p ?? 0, s.id).toBe(s.precio ?? 0);
      expect(rows[0].es, s.id).toBe(s.precio ? 'suelo' : null);
      expect(Boolean(TONOS_SUELO[s.id]), s.id).toBe(Boolean(s.precio));
    }
  });

  it('el piso guarda el suelo y su tono, solo si es tuyo', async () => {
    await guardar(A, { suelo: 'espiga' });
    await guardar(A, { suelo: 'espiga', sueloTono: 2 });
    expect(await guardado(A)).toMatchObject({ suelo: 'espiga', sueloTono: 2 });
    expect(await rejects(guardar(A, { suelo: 'terrazo' }))).toMatch(/Ese suelo aún no es tuyo/);
    expect(await rejects(guardar(B, { suelo: 'espiga' }))).toMatch(/Ese suelo aún no es tuyo/);
    // El tono: 1 o 2, solo en un suelo nuevo (el primero no se guarda)
    for (const malo of [{ suelo: 'espiga', sueloTono: 3 }, { suelo: 'espiga', sueloTono: 0 }, { suelo: 'espiga', sueloTono: '1' }, { suelo: 'tablas', sueloTono: 1 }, { suelo: 'marmol' }]) {
      expect(await rejects(guardar(A, malo)), JSON.stringify(malo)).toMatch(/no es válido/);
    }
    // Las paredes siguen igual: el revestimiento comprado vale con el suelo nuevo
    await guardar(A, { suelo: 'espiga', sueloTono: 1, revest: 'rayas' });
    expect(await rejects(guardar(A, { suelo: 'espiga', revest: 'ladrillo' }))).toMatch(/Esa pared aún no es tuya/);
    // Los de siempre, de todo el mundo
    await guardar(B, { suelo: 'barro' });
  });

  it('desde fuera, nada', async () => {
    expect(await rejects(as(db, null, (q) => q("select piso_comprar_pared('espiga')")))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q("insert into piso_paredes (user_id, id, origen) values (auth.uid(), 'terrazo', 'compra')")))).toMatch(/permission denied/);
  });
});
