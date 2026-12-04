// 1.197 · Las obras de tu piso (docs/qa/obras-piso.md), en un Postgres real (PGlite) con todas las migraciones: tres obras, de 10 × 10
// a 12 × 12, cada una con su precio en Libocoins y sus miniaturas acabadas; el piso guarda su lado (`tam`) y el servidor mide con él
// y no deja guardar un piso más grande que tus obras. Las mismas cifras y la misma validación que en la app (room.js).
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';
import { OBRAS, ROOM, addItem, ladoDe, medidas, siguienteObra, validateRoom } from '../room';

let db;
let A;
let B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const valido = (layout) => db.query('select piso_valido($1::jsonb) as ok', [JSON.stringify(layout)]).then((r) => r.rows[0].ok);
const poner = (u, campos) => {
  const claves = Object.keys(campos);
  return db.query(`update piso_cuentas set ${claves.map((k, i) => `${k} = $${i + 2}`).join(', ')} where user_id = $1`, [u, ...claves.map((k) => (k === 'series' ? JSON.stringify(campos[k]) : campos[k]))]);
};
const guardar = (u, layout) => as(db, u, (q) => q('update pisos set layout = $1::jsonb where user_id = auth.uid()', [JSON.stringify(layout)]));
const piso = (u) => db.query('select layout from pisos where user_id = $1', [u]).then((r) => r.rows[0].layout);
/** Un piso con una planta en la esquina de delante a la derecha de un piso de `lado`. */
const conEsquina = (lado) => {
  const base = { ...starterRoom(), ...(lado > 9 ? { tam: lado } : null) };
  const uid = Math.max(...base.items.map((i) => i.uid)) + 1;
  return { ...base, items: [...base.items, { uid, id: 'planta-grande', x: lado - 1, y: lado - 1, rot: 0, tono: 0 }] };
};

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

describe('las cifras', () => {
  it('tres obras, las mismas en el servidor y en la app', async () => {
    expect(OBRAS.map((o) => [o.lado, o.muebles, o.precio, o.acabadas, o.premio ?? null])).toEqual([[10, 46, 1200, 1, null], [11, 52, 2800, 3, 'maestro-miniatura'], [12, 60, 6000, 5, null]]);
    for (const o of OBRAS) {
      const { rows } = await db.query('select piso_muebles_de($1) as m, piso_obra_precio($2) as p, piso_obra_acabadas($2) as a, piso_obra_premio($2) as pr', [o.lado, o.n]);
      expect(rows[0]).toEqual({ m: o.muebles, p: o.precio, a: o.acabadas, pr: o.premio ?? null });
    }
    expect(medidas(starterRoom())).toBe(ROOM);
    expect(medidas({ tam: 11 })).toMatchObject({ w: 11, d: 11, maxItems: 52, wallH: ROOM.wallH });
    expect(ladoDe({ tam: 13 })).toBe(9);
    expect(siguienteObra({ tam: 10 })).toMatchObject({ n: 2, lado: 11 });
    expect(siguienteObra({ tam: 12 })).toBeNull();
  });
});

describe('el lado del piso', () => {
  it('lo de la esquina cabe con su obra y no sin ella; lo mismo en la app y en el servidor', async () => {
    for (const [layout, ok] of [
      [conEsquina(9), true],
      [conEsquina(12), true],
      [{ ...conEsquina(12), tam: undefined }, false],
      [{ ...conEsquina(10), tam: 11 }, true],
      [{ ...starterRoom(), tam: 13 }, false],
      [{ ...starterRoom(), tam: 10.5 }, false],
      [{ ...starterRoom(), tam: '10' }, false],
    ]) {
      const limpio = JSON.parse(JSON.stringify(layout));
      expect(await valido(limpio), JSON.stringify(limpio.tam)).toBe(ok);
      expect(Boolean(validateRoom(limpio)), JSON.stringify(limpio.tam)).toBe(ok);
    }
  });

  it('con obras caben más muebles: 46 en un 10 × 10 (y no 47)', async () => {
    // Lleno de plantas hasta el tope (en un 10 × 10 caben de sobra)
    let room = { ...starterRoom(), tam: 10 };
    while (room.items.length < 46) {
      const r = addItem(room, 'planta-grande');
      if (r.error) break;
      room = r.room;
    }
    expect(room.items.length).toBe(46);
    expect(addItem(room, 'planta-grande').error).toBe('lleno');
    expect(await valido(room)).toBe(true);
    const de47 = { ...room, items: [...room.items, { ...room.items.at(-1), uid: 999 }] };
    expect(await valido(de47)).toBe(false);
  });
});

describe('hacer una obra', () => {
  it('pide su logro y sus Libocoins; hecha, el piso es más grande y lo que había no se mueve', async () => {
    const antes = await piso(A);
    await poner(A, { tickets: 5000, series: {} });
    expect(await rejects(call(A, 'select piso_obra()'))).toMatch(/1 miniaturas acabadas: llevas 0/);
    await poner(A, { tickets: 1100, series: { libreria: 6, bar: 3 } });
    expect(await rejects(call(A, 'select piso_obra()'))).toMatch(/Libocoins suficientes/);
    await poner(A, { tickets: 1300 });
    const r = await call(A, 'select piso_obra()');
    expect(r).toMatchObject({ obras: 1, premio: null });
    expect(r.inventario.tickets).toBe(100);
    expect(r.layout).toEqual({ ...antes, tam: 10 });
    expect(await piso(A)).toEqual({ ...antes, tam: 10 });
    // La segunda pide tres acabadas (y, desde la 1.204, las dos reformas)
    await poner(A, { tickets: 9000, reformas: 2 });
    expect(await rejects(call(A, 'select piso_obra()'))).toMatch(/3 miniaturas acabadas: llevas 1/);
  });

  it('se guarda con lo nuevo, pero nunca un piso más grande que tus obras', async () => {
    await db.query("insert into piso_inventario (user_id, mueble, copias) values ($1, 'planta-grande', 2) on conflict (user_id, mueble) do update set copias = 2", [A]);
    await guardar(A, conEsquina(10));
    expect((await piso(A)).items.some((i) => i.x === 9 && i.y === 9)).toBe(true);
    expect(await rejects(guardar(A, conEsquina(11)))).toMatch(/más grande que tus obras/);
    expect(await rejects(guardar(B, conEsquina(10)))).toMatch(/más grande que tus obras/);
  });

  it('las tres y ninguna más', async () => {
    // 1.204: la segunda y la tercera, después de la terracita y la galería (casa-crece.rls.test.js)
    await poner(A, { tickets: 9000, series: { libreria: 6, victoriana: 6, barco: 6, dragon: 6, bar: 6 }, reformas: 2 });
    // 1.201: la segunda trae la miniatura única, El maestro y el alumno, a tu inventario; la tercera, nada
    const dos = await call(A, 'select piso_obra()');
    expect(dos).toMatchObject({ obras: 2, layout: { tam: 11 }, premio: 'maestro-miniatura' });
    expect(dos.inventario.copias['maestro-miniatura']).toBe(1);
    const tres = await call(A, 'select piso_obra()');
    expect(tres).toMatchObject({ obras: 3, layout: { tam: 12 }, inventario: { tickets: 200 }, premio: null });
    expect(tres.inventario.copias['maestro-miniatura']).toBe(1);
    expect(await rejects(call(A, 'select piso_obra()'))).toMatch(/todas las obras/);
  });

  it('la estatua es un premio: no se regala ni se compra', async () => {
    const { rows } = await db.query("select rareza, capa, w, d from piso_catalogo where id = 'maestro-miniatura'");
    expect(rows[0]).toEqual({ rareza: 'especial', capa: 'suelo', w: 2, d: 2 });
    // A y B, amigos (se siguen los dos): lo único que lo impide es que es un premio
    await db.query('insert into follows (follower, followed) values ($1, $2), ($2, $1) on conflict do nothing', [A, B]);
    expect(await rejects(call(A, "select piso_regalar($1, 'maestro-miniatura')", [B]))).toMatch(/no se puede regalar/);
    expect((await call(A, 'select piso_mi_inventario()')).copias['maestro-miniatura']).toBe(1);
  });

  it('nadie se pone obras a mano ni llama a lo de dentro', async () => {
    expect(await rejects(as(db, B, (q) => q('update piso_cuentas set obras = 3 where user_id = $1', [B])))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select piso_obra_precio(1)')))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select piso_obra_premio(2)')))).toMatch(/permission denied/);
  });
});
