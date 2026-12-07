// 1.218 · Las paredes (20270128120000_paredes.sql), en un Postgres real (PGlite) con todas las migraciones: se compran una vez en el
// almacén con los precios de la app; las de regalo llegan envueltas al pasar la mitad de cada paso de la escalera (y a quien ya
// lo había pasado); el piso guarda el revestimiento y los colores nuevos, pero solo los que tienes y ya has abierto.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { PAREDES, REVESTIMIENTOS } from '../catalog';
import { starterRoom } from '../demo';

let db;
let A;
let B;
let C;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const poner = (u, campos) => {
  const claves = Object.keys(campos);
  return db.query(`update piso_cuentas set ${claves.map((k, i) => `${k} = $${i + 2}`).join(', ')} where user_id = $1`, [u, ...claves.map((k) => campos[k])]);
};
const mias = (u) => call(u, 'select piso_mis_paredes() as r');
const comprar = (u, id) => call(u, 'select piso_comprar_pared($1) as r', [id]);
const abrir = (u, id) => call(u, 'select piso_abrir_pared($1) as r', [id]);
const guardar = (u, cambios) => as(db, u, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify({ ...starterRoom(), ...cambios }), u]));
const precioMeta = (obras, reformas) => db.query('select (piso_hucha_meta($1, $2) ->> $3)::integer as p', [obras, reformas, 'precio']).then((r) => r.rows[0].p);

beforeAll(async () => {
  db = await createDatabase();
  [A, B, C] = await createUsers(db, 3);
  for (const [i, u] of [A, B, C].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
    await as(db, u, (q) => q('select piso_mi_inventario()'));
  }
}, 60000);

describe('comprar paredes en el almacén', () => {
  it('con los precios de la app, una sola vez y con tu saldo', async () => {
    await poner(A, { tickets: 200 });
    const r = await comprar(A, 'rayas');
    expect(r).toMatchObject({
      comprada: 'rayas',
      precio: 60,
      tickets: 140,
      paredes: ['rayas'],
      envueltas: [],
    });
    expect(await rejects(comprar(A, 'rayas'))).toMatch(/ya es tuya/);
    expect(await rejects(comprar(A, 'mapas'))).toMatch(/no está a la venta/);
    expect(await rejects(comprar(A, 'liso'))).toMatch(/no está a la venta/);
    await poner(A, { tickets: 100 });
    expect(await rejects(comprar(A, 'ladrillo'))).toMatch(/Libocoins suficientes/);
    expect((await mias(A)).tickets).toBe(100);
    // Los precios del servidor, los de catalog.js
    for (const p of [...REVESTIMIENTOS, ...PAREDES]) {
      const { rows } = await db.query('select piso_pared_precio($1) as p', [p.id]);
      expect(rows[0].p ?? 0, p.id).toBe(p.precio ?? 0);
    }
  });

  it('el piso guarda el revestimiento y los colores nuevos, solo los tuyos', async () => {
    await guardar(A, { revest: 'rayas' });
    expect((await db.query('select layout ->> $2 as r from pisos where user_id = $1', [A, 'revest'])).rows[0].r).toBe('rayas');
    expect(await rejects(guardar(A, { revest: 'ladrillo' }))).toMatch(/aún no es tuya/);
    expect(await rejects(guardar(A, { pared: 'terracota' }))).toMatch(/aún no es tuya/);
    expect(await rejects(guardar(A, { revest: 'oro macizo' }))).toMatch(/no es válido/);
    expect(await rejects(guardar(A, { revest: 3 }))).toMatch(/no es válido/);
    await comprar(A, 'terracota');
    await guardar(A, { pared: 'terracota', revest: 'rayas' });
    // Sin revestimiento, liso, como siempre
    await guardar(A, { pared: 'salvia' });
  });

  it('desde fuera, nada', async () => {
    expect(await rejects(as(db, null, (q) => q("select piso_comprar_pared('rayas')")))).toMatch(/permission denied/);
    expect(await rejects(as(db, null, (q) => q('select piso_mis_paredes()')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select * from piso_paredes')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q("insert into piso_paredes (user_id, id, origen) values (auth.uid(), 'mural', 'compra')")))).toMatch(/permission denied/);
  });
});

describe('los regalos de la hucha', () => {
  it('al llegar a la mitad del paso, su pared llega envuelta; envuelta no se puede poner, abierta sí', async () => {
    await poner(B, { obras: 0, reformas: 0, hucha: 0 });
    expect(await mias(B)).toMatchObject({ paredes: [], envueltas: [] });
    const precio = await precioMeta(0, 0);
    await poner(B, { hucha: Math.ceil(precio / 2) - 1 });
    expect((await mias(B)).envueltas).toEqual([]);
    await poner(B, { hucha: Math.ceil(precio / 2) });
    expect(await mias(B)).toMatchObject({ paredes: [], envueltas: ['mapas'] });
    expect(await rejects(guardar(B, { revest: 'mapas' }))).toMatch(/aún no es tuya/);
    expect(await abrir(B, 'mapas')).toMatchObject({
      abierta: 'mapas',
      paredes: ['mapas'],
      envueltas: [],
    });
    expect(await rejects(abrir(B, 'mapas'))).toMatch(/ningún regalo/);
    await guardar(B, { revest: 'mapas' });
    // Vaciar la hucha no lo quita
    await poner(B, { hucha: 0 });
    expect((await mias(B)).paredes).toEqual(['mapas']);
  });

  it('a quien ya había pasado pasos le llegan todos al entrar, uno por paso, en orden', async () => {
    await poner(C, { obras: 2, reformas: 2, hucha: 0 });
    expect((await mias(C)).envueltas).toEqual(['mapas', 'biblioteca', 'estrellas', 'terciopelo']);
    await poner(C, { hucha: Math.ceil((await precioMeta(2, 2)) / 2) });
    expect((await mias(C)).envueltas).toEqual(['mapas', 'biblioteca', 'estrellas', 'terciopelo', 'mural']);
    // Con la casa entera, los cinco y ninguno más
    await poner(C, { obras: 3, reformas: 2, hucha: 0 });
    expect((await mias(C)).envueltas).toHaveLength(5);
  });
});
