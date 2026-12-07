// 1.222 · Las colecciones nuevas del almacén, C2 (20270130120000_colecciones_abuela_escritor.sql), en un Postgres real (PGlite) con
// todas las migraciones: los dos talleres nuevos, iguales en el servidor y en la app; sus diez muebles cuestan el doble y nunca se
// rebajan; la mecedora y la radio salen de la reforma, se compran y se colocan; y la migración se puede volver a ejecutar.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers } from '../../social/__tests__/supabaseHarness';
import { catalogItem } from '../catalog';
import { starterRoom } from '../demo';
import { HABITACIONES_ESPECIALES, TIENDA, precioDe, rarezaOf, sinRebajas } from '../economy';
import { RETIRADOS } from '../retirados';
import { TALLERES, placaDe, tallerDe } from '../talleres';

const MIGRACION = join(import.meta.dirname, '..', '..', '..', '..', 'supabase', 'migrations', '20270130120000_colecciones_abuela_escritor.sql');
const FONDO = ['abuela', 'escritor'];
const MUEBLES = TALLERES.filter((t) => FONDO.includes(t.id)).flatMap((t) => t.muebles);

let db;
let A;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const K = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const comprar = (u, clave, articulos, esperado) => call(u, 'select piso_almacen_comprar($1::uuid, $2::jsonb, $3, $4)', [clave, JSON.stringify(articulos), esperado, true]);
const guardar = (u, items) => as(db, u, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify({ ...starterRoom(), items }), u]));

beforeAll(async () => {
  db = await createDatabase();
  [A] = await createUsers(db, 1);
  await as(db, A, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ('Lectora', 'gato-lector', true)"));
  await as(db, A, (q) => q('select asignar_edificio()'));
  await as(db, A, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
  await as(db, A, (q) => q('select piso_mi_inventario()'));
}, 60000);

describe('los dos talleres del fondo del ala', () => {
  it('son los mismos en el servidor y en la app, y la mecedora y la radio pasan a la abuela', async () => {
    const { rows } = await db.query('select piso_talleres() as t');
    expect(rows[0].t).toEqual(TALLERES.map((t) => ({ id: t.id, muebles: t.muebles })));
    expect(MUEBLES).toHaveLength(10);
    expect(tallerDe('mecedora').id).toBe('abuela');
    expect(tallerDe('radio').id).toBe('abuela');
  });

  it('sus diez muebles y sus dos placas están en el catálogo del servidor como en catalog.js', async () => {
    const ids = [...MUEBLES, ...FONDO.map(placaDe)];
    const { rows } = await db.query('select id, capa, w, d, sup, tonos, rareza from piso_catalogo where id = any($1)', [ids]);
    expect(rows.map((r) => r.id).sort()).toEqual([...ids].sort());
    for (const r of rows) {
      const c = catalogItem(r.id);
      expect([r.capa, r.w, r.d, r.sup == null ? null : Number(r.sup), r.tonos, r.rareza], r.id).toEqual([c.capa, c.w, c.capa === 'pared' ? null : c.d, c.sup ?? null, c.tonos.length, rarezaOf(c)]);
    }
  });

  it('cuestan el doble (común 40, poco común 80), nunca se rebajan y se venden en el almacén', async () => {
    expect(HABITACIONES_ESPECIALES).toEqual(expect.arrayContaining(FONDO));
    for (const id of MUEBLES) {
      const { rows } = await db.query('select piso_precio_mueble($1) as precio, piso_de_habitacion_especial($1) as especial', [id]);
      expect(rows[0].precio, id).toBe(precioDe(id));
      expect(rows[0].precio, id).toBe(rarezaOf(catalogItem(id)) === 'poco-comun' ? 80 : 40);
      expect(rows[0].especial, id).toBe(true);
      expect(sinRebajas(id), id).toBe(true);
      expect(
        TIENDA.some((c) => c.id === id),
        id,
      ).toBe(true);
    }
  });
});

describe('la mecedora y la radio, rehechas', () => {
  it('salen de la reforma en el servidor y en la app', async () => {
    const { rows } = await db.query('select piso_retirados() as r');
    for (const id of ['mecedora', 'radio']) {
      expect(rows[0].r, id).not.toContain(id);
      expect(RETIRADOS.has(id), id).toBe(false);
    }
  });

  it('se compran en el almacén a su precio de colección y la mecedora se coloca', async () => {
    await call(A, 'select piso_almacen_estado()');
    await db.query('update piso_cuentas set tickets = 500 where user_id = $1', [A]);
    await call(A, "select piso_almacen_empezar('rapido')");
    await db.query("update piso_almacen_dia set marcas = '[true, true, true]'::jsonb, empezado_en = now() - interval '20 seconds' where user_id = $1", [A]);
    const articulos = [
      { id: 'mecedora', n: 1 },
      { id: 'costurero', n: 1 },
    ];
    expect(await comprar(A, K(1), articulos, 120)).toMatchObject({
      subtotal: 120,
      descuento: 0,
      total: 120,
    });
    expect((await call(A, 'select piso_mi_inventario()')).copias).toMatchObject({ mecedora: 1, costurero: 1 });
    const items = starterRoom().items.map((i) => (i.id === 'lampara-pie' ? { ...i, id: 'mecedora', tono: 0 } : i));
    await guardar(A, items);
  });
});

describe('la migración', () => {
  it('se puede volver a ejecutar sin cambiar nada', async () => {
    const antes = await db.query('select piso_talleres() as t, piso_retirados() as r');
    await db.exec(readFileSync(MIGRACION, 'utf8'));
    const despues = await db.query('select piso_talleres() as t, piso_retirados() as r');
    expect(despues.rows).toEqual(antes.rows);
  });
});
