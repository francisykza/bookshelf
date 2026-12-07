// 1.219 · Las otras mesitas y las otras estanterías (20270129120000_variantes_lectura.sql), en un Postgres real (PGlite) con todas
// las migraciones: las mismas fichas, precios e hitos que la app; las de pago nunca se rebajan ni salen en sobres; las de las obras
// llegan envueltas una vez (también a quien ya había hecho la obra) y entran en el inventario al abrirlas.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { catalogItem } from '../catalog';
import { starterRoom } from '../demo';
import { SOBRES, TIENDA, precioDe, sinRebajas } from '../economy';
import { FICHAS_LECTURA, HITOS_LECTURA, PIEZAS_LECTURA } from '../variantesLectura';

let db;
let A;
let B;
let C;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const poner = (u, campos) => {
  const claves = Object.keys(campos);
  return db.query(`update piso_cuentas set ${claves.map((k, i) => `${k} = $${i + 2}`).join(', ')} where user_id = $1`, [u, ...claves.map((k) => campos[k])]);
};
const mios = (u) => call(u, 'select piso_mis_regalos_obra() as r');
const abrir = (u, id) => call(u, 'select piso_abrir_regalo_obra($1) as r', [id]);
const K = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const comprar = (u, clave, articulos, esperado, usar = false) => call(u, 'select piso_almacen_comprar($1::uuid, $2::jsonb, $3, $4)', [clave, JSON.stringify(articulos), esperado, usar]);
const guardar = (u, items) => as(db, u, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify({ ...starterRoom(), items }), u]));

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

describe('las fichas y los precios', () => {
  it('las doce, iguales en el servidor y en la app', async () => {
    expect(FICHAS_LECTURA).toHaveLength(12);
    for (const f of FICHAS_LECTURA) {
      const k = (await db.query('select capa, w, d, sup, tonos, rareza, saga from piso_catalogo where id = $1', [f.id])).rows[0];
      expect(k, f.id).toMatchObject({ capa: f.capa, w: f.w, d: f.d, tonos: f.tonos.length, rareza: f.rareza, saga: null });
      expect(k.sup, f.id).toBeCloseTo(f.sup, 4);
      expect(catalogItem(f.id), f.id).toMatchObject({ id: f.id, rol: f.rol });
    }
  });

  it('los precios aprobados, y solo se venden las ocho', async () => {
    expect(PIEZAS_LECTURA).toEqual({ 'velador-marmol': 300, 'mesita-costura': 450, 'libreria-nogal': 600, 'estanteria-arco': 900, kotatsu: 500, 'estanteria-santuario': 1000, 'mesa-raices': 500, 'libreria-bosque': 1000 });
    for (const f of FICHAS_LECTURA) {
      const precio = (await db.query('select piso_precio_mueble($1) as p', [f.id])).rows[0].p;
      expect(precio, f.id).toBe(PIEZAS_LECTURA[f.id] ?? null);
      expect(precioDe(f.id), f.id).toBe(precio);
      expect(TIENDA.some((c) => c.id === f.id), f.id).toBe(f.id in PIEZAS_LECTURA);
    }
  });

  it('ni sobres, ni ofertas, ni deseados', async () => {
    for (const id of Object.keys(PIEZAS_LECTURA)) {
      expect(sinRebajas(id)).toBe(true);
      expect((await db.query('select piso_de_habitacion_especial($1) as e', [id])).rows[0].e).toBe(true);
      for (const s of SOBRES) expect(s.muebles, s.id).not.toContain(id);
    }
    for (let k = 0; k < 60; k += 1) expect(Object.keys(PIEZAS_LECTURA)).not.toContain((await db.query("select piso_al_azar('raro', null) as m")).rows[0].m);
    for (let d = 0; d < 40; d += 1) {
      const dia = new Date(Date.UTC(2026, 11, 7 + d)).toISOString().slice(0, 10);
      for (const o of (await db.query('select piso_almacen_ofertas_de($1::date) as o', [dia])).rows[0].o) expect(Object.keys(PIEZAS_LECTURA)).not.toContain(o.id);
    }
  });

  it('se compran en el almacén a su precio, sin el descuento del albarán, y se colocan', async () => {
    await call(A, 'select piso_almacen_estado()');
    await poner(A, { tickets: 1000 });
    await call(A, "select piso_almacen_empezar('rapido')");
    await db.query("update piso_almacen_dia set marcas = '[true, true, true]'::jsonb, empezado_en = now() - interval '20 seconds' where user_id = $1", [A]);
    expect(await rejects(comprar(A, K(1), [{ id: 'kotatsu', n: 1 }], 450, true))).toMatch(/almacen:precio/);
    expect(await comprar(A, K(1), [{ id: 'kotatsu', n: 1 }], 500, true)).toMatchObject({ subtotal: 500, descuento: 0, total: 500 });
    expect(await rejects(comprar(A, K(2), [{ id: 'baul-viaje', n: 1 }], 0))).toBeTruthy();
    expect(await rejects(comprar(A, K(3), [{ id: 'estanteria-arco', n: 1 }], 900))).toBeTruthy();
    const items = starterRoom().items;
    const cambiado = items.map((i) => (i.id === 'mesa-baja' ? { ...i, id: 'kotatsu', tono: 0 } : i));
    expect(cambiado).not.toEqual(items);
    await guardar(A, cambiado);
    expect(await rejects(guardar(A, items.map((i) => (i.id === 'mesa-baja' ? { ...i, id: 'mesa-raices', tono: 0 } : i))))).toBeTruthy();
  });
});

describe('los regalos de las obras', () => {
  it('los hitos aprobados: primera, segunda y tercera obra, y la galería', () => {
    expect(HITOS_LECTURA).toEqual([{ id: 'baul-viaje', obras: 1 }, { id: 'mesa-atril', reformas: 2 }, { id: 'libreria-emplomada', obras: 2 }, { id: 'gran-libreria', obras: 3 }]);
  });

  it('llegan envueltos al hacer la obra y entran en el inventario al abrirlos, una vez', async () => {
    await poner(B, { obras: 0, reformas: 1 });
    expect(await mios(B)).toEqual({ envueltos: [], abiertos: [] });
    await poner(B, { obras: 1 });
    expect(await mios(B)).toEqual({ envueltos: ['baul-viaje'], abiertos: [] });
    expect((await call(B, 'select piso_mi_inventario()')).copias['baul-viaje']).toBeUndefined();
    const r = await abrir(B, 'baul-viaje');
    expect(r).toMatchObject({ abierto: 'baul-viaje', envueltos: [], abiertos: ['baul-viaje'] });
    expect(r.inventario.copias['baul-viaje']).toBe(1);
    expect(await rejects(abrir(B, 'baul-viaje'))).toMatch(/ningún regalo/);
    expect(await rejects(abrir(B, 'gran-libreria'))).toMatch(/ningún regalo/);
    expect((await mios(B)).envueltos).toEqual([]);
    expect((await call(B, 'select piso_mi_inventario()')).copias['baul-viaje']).toBe(1);
  });

  it('a quien ya tenía la casa hecha le llegan los cuatro, en orden', async () => {
    await poner(C, { obras: 3, reformas: 2 });
    expect((await mios(C)).envueltos).toEqual(['baul-viaje', 'mesa-atril', 'libreria-emplomada', 'gran-libreria']);
  });

  it('son premios (no se regalan ni se reciclan), y desde fuera, nada', async () => {
    expect((await db.query("select bool_and(rareza = 'especial') as e from piso_catalogo where id = any($1)", [HITOS_LECTURA.map((h) => h.id)])).rows[0].e).toBe(true);
    expect(await rejects(as(db, null, (q) => q('select piso_mis_regalos_obra()')))).toMatch(/permission denied/);
    expect(await rejects(as(db, null, (q) => q("select piso_abrir_regalo_obra('baul-viaje')")))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select * from piso_regalos_obra')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q("insert into piso_regalos_obra (user_id, id) values (auth.uid(), 'gran-libreria')")))).toMatch(/permission denied/);
  });
});
