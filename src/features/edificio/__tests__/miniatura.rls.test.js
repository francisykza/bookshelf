// 1.171 · La librería en miniatura, por piezas, y las Plumas de las misiones del día (docs/qa/miniatura-libreria.md), en un
// Postgres real (PGlite) con todas las migraciones: cada misión del día da 10 Plumas (una vez), a las 90 llega una pieza sola,
// como mucho seis; cada pieza cambia tu copia por la de la fase siguiente, también la que está colocada o aparcada; es especial
// (no se compra, no se regala, no se recicla) y las Plumas no las escribe nadie más que el servidor.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { CATALOG, isEspecial } from '../catalog';
import { PLUMAS_LEER, PLUMAS_MISION, PLUMAS_PIEZA, missionsOf } from '../dailyMissions';
import { starterRoom } from '../demo';
import { idMiniatura, faseDe, miniaturaAlDia } from '../miniatura';

let db;
let A, B, H;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const dia = (k) => db.query("select to_char(current_date + $1::integer, 'YYYY-MM-DD') as d", [k]).then((r) => r.rows[0].d);
const misiones = async (k) => {
  const d = await dia(k);
  return { d, ids: missionsOf(d).map((m) => m.id) };
};
const contar = (u, mision, d) => call(u, 'select piso_mision_diaria($1, $2::date)', [mision, d]);
const cuenta = (u) => db.query('select plumas, miniatura from piso_cuentas where user_id = $1', [u]).then((r) => r.rows[0] ?? { plumas: 0, miniatura: 0 });
const copias = (u) =>
  db
    .query("select mueble, copias from piso_inventario where user_id = $1 and mueble like 'libreria-miniatura%' and copias > 0", [u])
    .then((r) => Object.fromEntries(r.rows.map((x) => [x.mueble, x.copias])));
const piso = (u) => db.query('select layout from pisos where user_id = $1', [u]).then((r) => r.rows[0].layout);
// Para no esperar días: lo hecho se borra y las Plumas o la fase se ponen a mano (como superusuario)
const olvidar = (u) => db.query('delete from piso_diarias where user_id = $1', [u]);
const poner = (u, plumas, fase) => db.query("update piso_cuentas set plumas = $2, miniatura = $3::integer, series = jsonb_build_object('libreria', greatest(0, least(6, $3::integer)), 'victoriana', greatest(0, least(6, $3::integer - 6)), 'barco', greatest(0, least(6, $3::integer - 12)), 'dragon', greatest(0, least(6, $3::integer - 18)), 'bar', greatest(0, least(6, $3::integer - 24))), elegida = null where user_id = $1", [u, plumas, fase]);
const tener = async (u, fase) => {
  await db.query("update piso_inventario set copias = 0 where user_id = $1 and mueble like 'libreria-miniatura%'", [u]);
  await db.query('insert into piso_inventario (user_id, mueble, copias) values ($1, $2, 1) on conflict (user_id, mueble) do update set copias = 1', [u, idMiniatura(fase)]);
};
const FASES = CATALOG.filter((c) => c.serie === 'libreria');

beforeAll(async () => {
  db = await createDatabase();
  [A, B, H] = await createUsers(db, 3);
  for (const [i, u] of [A, B, H].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', $2)", [`Lectora ${i}`, u !== H]));
    if (u !== H) await as(db, u, (q) => q('select asignar_edificio()'));
  }
  // A coloca la miniatura en la mesa baja en cuanto la tiene; antes, su piso de partida sin los libros de la mesa
  const room = starterRoom();
  room.items = room.items.filter((i) => i.id !== 'libros');
  await as(db, A, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(room)]));
  await as(db, A, (q) => q('select piso_mi_inventario()'));
}, 60000);

describe('las fases', () => {
  it('son seis, las mismas en el servidor y en catalog.js, todas especiales y de «encima»', async () => {
    expect(FASES.map((c) => c.id)).toEqual([
      'libreria-miniatura-uno',
      'libreria-miniatura-dos',
      'libreria-miniatura-tres',
      'libreria-miniatura-cuatro',
      'libreria-miniatura-cinco',
      'libreria-miniatura',
    ]);
    const { rows } = await db.query("select id, capa, w, d, tonos, rareza from piso_catalogo where id like 'libreria-miniatura%' order by id");
    expect(rows).toHaveLength(6);
    for (const c of FASES) {
      expect(isEspecial(c)).toBe(true);
      expect(rows.find((r) => r.id === c.id)).toEqual({ id: c.id, capa: 'encima', w: 1, d: 1, tonos: c.tonos.length, rareza: 'especial' });
      expect(idMiniatura(c.miniatura)).toBe(c.id);
      expect(faseDe(c.id)).toBe(c.miniatura);
    }
  });
});

describe('las Plumas', () => {
  it('se empieza sin Plumas ni piezas', async () => {
    expect(await call(A, 'select piso_mi_armario(current_date)')).toMatchObject({ plumas: 0, piezas: 0 });
    expect(await copias(A)).toEqual({});
  });

  // 1.217: la de leer da 20 (Francisco, 7-12-2026); las otras, 10
  it('cada misión del día da 10 (la de leer, 20), una vez; las tres siguen dando la prenda', async () => {
    const { d, ids } = await misiones(0);
    expect(ids[0]).toBe('leer');
    let r = await contar(A, ids[0], d);
    expect(r).toMatchObject({ plumas: PLUMAS_LEER, piezas: 0, pieza: null });
    expect(r.inventario).toBeUndefined();
    r = await contar(A, ids[0], d);
    expect(r.plumas).toBe(PLUMAS_LEER);
    await contar(A, ids[1], d);
    r = await contar(A, ids[2], d);
    expect(r).toMatchObject({ plumas: PLUMAS_LEER + 2 * PLUMAS_MISION, pieza: null });
    expect(r.nueva).toBeTruthy();
  });

  it('a las 90 llega la primera pieza sola (fase 1), con el inventario nuevo', async () => {
    // Ayer y mañana (lo que el servidor admite): seis misiones más; al pasar de 90 llega la pieza y sobra lo demás
    let r;
    for (const k of [-1, 1]) {
      const { d, ids } = await misiones(k);
      for (const m of ids) {
        const x = await contar(A, m, d);
        if (x.pieza) r = x;
      }
    }
    expect(PLUMAS_PIEZA).toBe(9 * PLUMAS_MISION);
    const sobran = 3 * PLUMAS_LEER + 6 * PLUMAS_MISION - PLUMAS_PIEZA;
    expect(r).toMatchObject({ piezas: 1, pieza: 'libreria-miniatura-uno' });
    expect(r.inventario.copias['libreria-miniatura-uno']).toBe(1);
    expect(await copias(A)).toEqual({ 'libreria-miniatura-uno': 1 });
    expect(await cuenta(A)).toEqual({ plumas: sobran, miniatura: 1 });
  });

  it('colocada, pasa a la fase siguiente en el piso con la pieza nueva', async () => {
    const layout = await piso(A);
    const mesa = layout.items.find((i) => i.id === 'mesa-baja');
    layout.items.push({ uid: 99, id: 'libreria-miniatura-uno', x: mesa.x, y: mesa.y, rot: 2, tono: 1 });
    await as(db, A, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify(layout), A]));
    await olvidar(A);
    await poner(A, PLUMAS_PIEZA - PLUMAS_MISION, 1);
    const { d, ids } = await misiones(0);
    const r = await contar(A, ids[1], d);
    expect(r).toMatchObject({ plumas: 0, piezas: 2, pieza: 'libreria-miniatura-dos' });
    expect(await copias(A)).toEqual({ 'libreria-miniatura-dos': 1 });
    const ahora = await piso(A);
    expect(ahora.items.find((i) => i.uid === 99)).toEqual({ uid: 99, id: 'libreria-miniatura-dos', x: mesa.x, y: mesa.y, rot: 2, tono: 1 });
    // El resto del piso, igual y en el mismo orden
    expect(ahora.items.map((i) => i.uid)).toEqual(layout.items.map((i) => i.uid));
  });

  it('con la fase vieja ya no se puede guardar (no quedan copias de ella)', async () => {
    const layout = await piso(A);
    const viejo = { ...layout, items: layout.items.map((i) => (i.uid === 99 ? { ...i, id: 'libreria-miniatura-uno' } : i)) };
    expect(await rejects(as(db, A, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify(viejo), A])))).toBeTruthy();
    // La app la pone al día antes de guardar
    const alDia = miniaturaAlDia(viejo, 'libreria-miniatura-dos');
    await as(db, A, (q) => q('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify(alDia), A]));
    expect((await piso(A)).items.find((i) => i.uid === 99).id).toBe('libreria-miniatura-dos');
  });

  it('de la quinta a la sexta, también la que está aparcada en ocultos', async () => {
    await tener(A, 5);
    await olvidar(A);
    await poner(A, PLUMAS_PIEZA - PLUMAS_MISION, 5);
    const layout = await piso(A);
    const sin = { ...layout, items: layout.items.filter((i) => i.uid !== 99), ocultos: [{ uid: 99, id: 'libreria-miniatura-cinco', x: 0, y: 0, rot: 2, tono: 1 }] };
    await db.query('update pisos set layout = $1::jsonb where user_id = $2', [JSON.stringify(sin), A]);
    const { d, ids } = await misiones(0);
    const r = await contar(A, ids[2], d);
    expect(r).toMatchObject({ plumas: 0, piezas: 6, pieza: 'libreria-miniatura' });
    expect((await piso(A)).ocultos).toEqual([{ uid: 99, id: 'libreria-miniatura', x: 0, y: 0, rot: 2, tono: 1 }]);
    expect(await copias(A)).toEqual({ 'libreria-miniatura': 1 });
  });

  it('acabada, se queda: la pieza siguiente es la primera de la casa victoriana (1.172)', async () => {
    await poner(A, PLUMAS_PIEZA - PLUMAS_MISION, 6);
    const { d, ids } = await misiones(0);
    const r = await contar(A, ids[1], d);
    expect(r).toMatchObject({ plumas: 0, piezas: 7, pieza: 'casa-victoriana-miniatura-uno' });
    expect(await copias(A)).toEqual({ 'libreria-miniatura': 1 });
    expect(r.inventario.copias['casa-victoriana-miniatura-uno']).toBe(1);
    // La librería acabada sigue aparcada donde estaba
    expect((await piso(A)).ocultos).toEqual([{ uid: 99, id: 'libreria-miniatura', x: 0, y: 0, rot: 2, tono: 1 }]);
  });
});

describe('es especial y es tuya', () => {
  it('no se compra, no se regala y no se recicla', async () => {
    expect(await rejects(call(A, 'select piso_comprar($1)', ['libreria-miniatura']))).toBeTruthy();
    expect(await rejects(call(A, 'select piso_reciclar($1)', ['libreria-miniatura']))).toMatch(/no se puede reciclar/);
    const { rows } = await db.query("select count(*)::integer as n from piso_catalogo where id like 'libreria-miniatura%' and rareza <> 'especial'");
    expect(rows[0].n).toBe(0);
  });

  it('las Plumas no se escriben ni se gastan desde fuera', async () => {
    expect(await rejects(as(db, B, (q) => q('update piso_cuentas set plumas = 9000 where user_id = $1', [B])))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select piso_miniatura_avanzar($1)', [B])))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select piso_miniatura_id(6)')))).toMatch(/permission denied/);
    expect(await call(B, 'select piso_mi_armario(current_date)')).toMatchObject({ plumas: 0, piezas: 0 });
  });

  it('nadie cuenta por otro, ni sin comunidad, ni sin sesión', async () => {
    const { d, ids } = await misiones(0);
    expect(await rejects(contar(H, ids[0], d))).toMatch(/Activa la comunidad/);
    await contar(B, ids[0], d);
    expect((await cuenta(B)).plumas).toBe(PLUMAS_LEER);
    await db.query('set role anon');
    try {
      expect(await rejects(db.query("select piso_mision_diaria('leer', current_date)"))).toMatch(/permission denied/);
    } finally {
      await db.query('reset role');
    }
  });
});
