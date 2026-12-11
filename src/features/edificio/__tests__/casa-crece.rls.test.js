// 1.204 · La casa crece (docs/qa/casa-crece.md), en un Postgres real (PGlite) con todas las migraciones: la terracita y la galería,
// cada una con su reforma (Libocoins, miniaturas acabadas y la obra de antes), sus medidas y su lista en `layout.salas`. El servidor
// valida las salas igual que la app (room.js, salas.js), cuenta las copias en toda la casa y no deja guardar una sala sin su reforma.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';
import { validateRoom } from '../room';
import { REFORMAS, REFORMAS_DE_OBRA, SALAS, salasDe } from '../salas';

let db;
let A;
let B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const valido = (layout) => db.query('select piso_valido($1::jsonb) as ok', [JSON.stringify(layout)]).then((r) => r.rows[0].ok);
const poner = (u, campos) => {
  const claves = Object.keys(campos);
  return db.query(`update piso_cuentas set ${claves.map((k, i) => `${k} = $${i + 2}`).join(', ')} where user_id = $1`, [u, ...claves.map((k) => (k === 'series' ? JSON.stringify(campos[k]) : campos[k]))]);
};
const copias = (u, mueble, n) => db.query('insert into piso_inventario (user_id, mueble, copias) values ($1, $2, $3) on conflict (user_id, mueble) do update set copias = $3', [u, mueble, n]);
const guardar = (u, layout) => as(db, u, (q) => q('update pisos set layout = $1::jsonb where user_id = auth.uid()', [JSON.stringify(layout)]));
const piso = (u) => db.query('select layout from pisos where user_id = $1', [u]).then((r) => r.rows[0].layout);
const acabadas = (n) => Object.fromEntries(['libreria', 'victoriana', 'barco', 'dragon', 'bar'].slice(0, n).map((s) => [s, 6]));
const suelo = (uid, id, x, y) => ({ uid, id, x, y, rot: 0, tono: 0 });
const colgado = (uid, id, pared, a) => ({ uid, id, pared, a, tono: 0 });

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
  it('las mismas salas y reformas en el servidor y en la app', async () => {
    for (const s of Object.values(SALAS)) {
      const { rows } = await db.query('select piso_sala_ancho($1) as w, piso_sala_fondo($1) as d, piso_sala_muebles($1) as m, piso_sala_hueco($1) as h', [s.id]);
      expect(rows[0], s.id).toEqual({ w: s.w, d: s.d, m: s.muebles, h: s.hueco.a });
    }
    for (const r of REFORMAS) {
      const { rows } = await db.query('select piso_reforma_sala($1) as s, piso_reforma_precio($1) as p, piso_reforma_acabadas($1) as a, piso_reforma_obras($1) as o, piso_sala_reforma(piso_reforma_sala($1)) as n', [r.n]);
      expect(rows[0], String(r.n)).toEqual({ s: r.sala, p: r.precio, a: r.acabadas, o: r.obras, n: r.n });
    }
    for (const [n, reformas] of Object.entries(REFORMAS_DE_OBRA)) {
      expect((await db.query('select piso_obra_reformas($1) as r', [Number(n)])).rows[0].r).toBe(reformas);
    }
  });
});

describe('las salas en el guardado', () => {
  it('lo mismo en la app y en el servidor', async () => {
    const base = starterRoom();
    const casos = [
      [{ ...base, salas: { terraza: [], galeria: [] } }, true],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 2, 5)] } }, false],
      // 1.205: la galería, de 9 × 9 (crece hacia fuera desde el arco); 1.225: de 12 × 10
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 5, 5)] } }, true],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 10, 5)] } }, true],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 11, 5)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'planta-grande', 5, 9)] } }, true],
      // 1.206: la galería, un museo: los sitios de las miniaturas no se pisan (galeriaMuseo.js); 1.225: ni los bancos ni las plantas
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 3, 6)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 3, 7)] } }, true],
      [{ ...base, salas: { galeria: [suelo(50, 'planta-grande', 0, 9)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 7, 8)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 6, 2)] } }, true],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 9, 3)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 2, 1)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'planta-grande', 8, 0)] } }, true],
      [{ ...base, salas: { galeria: [suelo(50, 'planta-grande', 9, 0)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'planta-grande', 11, 6)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 9, 9)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 7, 9)] } }, false],
      [{ ...base, salas: { terraza: [suelo(50, 'mesa-baja', 4, 2)] } }, false],
      [{ ...base, salas: { galeria: [colgado(50, 'cuadro', 'fondo', 0)] } }, false],
      [{ ...base, salas: { azotea: [] } }, false],
      [{ ...base, salas: [] }, false],
      [{ ...base, salas: { galeria: [suelo(1, 'mesa-baja', 0, 0)] } }, false],
      // Detrás del paso de cada sala no va nada de suelo (la galería: su primera columna, casillas 3 y 4; la terracita: su primera
      // fila, casillas 1 y 2)
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 0, 3)] } }, false],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 0, 2)] } }, true],
      [{ ...base, salas: { galeria: [suelo(50, 'mesa-baja', 1, 3)] } }, true],
      [{ ...base, salas: { terraza: [suelo(50, 'mesa-baja', 2, 0)] } }, false],
      [{ ...base, salas: { terraza: [suelo(50, 'mesa-baja', 3, 0)] } }, true],
      [{ ...base, salas: { terraza: [suelo(50, 'mesa-baja', 1, 1)] } }, true],
      // El paso a la galería (pared de la derecha, casillas 3 y 4) y a la terracita (la de delante, 1 y 2)
      [{ ...base, items: [...base.items, colgado(50, 'reloj', 'der', 4)] }, true],
      [{ ...base, items: [...base.items, colgado(50, 'reloj', 'der', 4)], salas: { galeria: [] } }, false],
      [{ ...base, items: [...base.items, colgado(50, 'reloj', 'der', 5)], salas: { galeria: [] } }, true],
      [{ ...base, items: [...base.items, colgado(50, 'cuadro', 'frente', 0)], salas: { terraza: [] } }, false],
      [{ ...base, items: [...base.items, colgado(50, 'cuadro', 'frente', 3)], salas: { terraza: [] } }, true],
    ];
    for (const [layout, ok] of casos) {
      const limpio = JSON.parse(JSON.stringify(layout));
      const cual = JSON.stringify(limpio.salas ?? limpio.items.at(-1));
      expect(await valido(limpio), cual).toBe(ok);
      expect(Boolean(validateRoom(limpio)), cual).toBe(ok);
    }
  });

  it('una sala sin su reforma no se guarda', async () => {
    expect(await rejects(guardar(B, { ...starterRoom(), salas: { terraza: [] } }))).toMatch(/aún no es tuya/);
  });
});

describe('hacer una reforma', () => {
  it('la segunda obra va después de la galería', async () => {
    await poner(A, { obras: 1, tickets: 9000, series: acabadas(3) });
    expect(await rejects(call(A, 'select piso_obra()'))).toMatch(/reforma de la terracita/);
  });

  it('pide la obra de antes, su logro y sus Libocoins', async () => {
    await poner(A, { obras: 0, tickets: 5000, series: {} });
    expect(await rejects(call(A, 'select piso_reforma()'))).toMatch(/la obra de tu cuarto/);
    await poner(A, { obras: 1 });
    expect(await rejects(call(A, 'select piso_reforma()'))).toMatch(/1 miniaturas acabadas: llevas 0/);
    await poner(A, { tickets: 900, series: acabadas(1) });
    expect(await rejects(call(A, 'select piso_reforma()'))).toMatch(/Libocoins suficientes/);
  });

  it('la terracita: lo colgado donde va su puerta vuelve a tu balda y lo demás no se mueve', async () => {
    await copias(A, 'reloj', 2);
    const antes = { ...starterRoom(), items: [...starterRoom().items, colgado(50, 'reloj', 'frente', 2), colgado(51, 'reloj', 'frente', 6)] };
    await guardar(A, antes);
    await poner(A, { tickets: 1200 });
    const r = await call(A, 'select piso_reforma()');
    expect(r).toMatchObject({ reformas: 1, sala: 'terraza', quitados: 1 });
    expect(r.inventario.tickets).toBe(200);
    expect(r.layout).toEqual({ ...antes, items: antes.items.filter((i) => i.uid !== 50), salas: { terraza: [] } });
    expect(await piso(A)).toEqual(r.layout);
    // La app lo lee igual
    expect(salasDe(validateRoom(r.layout))).toEqual(['terraza']);
  });

  it('la galería, con dos acabadas; y ninguna más', async () => {
    await poner(A, { tickets: 1500 });
    expect(await rejects(call(A, 'select piso_reforma()'))).toMatch(/2 miniaturas acabadas: llevas 1/);
    await poner(A, { series: acabadas(2) });
    const r = await call(A, 'select piso_reforma()');
    expect(r).toMatchObject({ reformas: 2, sala: 'galeria', quitados: 0, layout: { salas: { terraza: [], galeria: [] } }, inventario: { tickets: 0 } });
    await poner(A, { tickets: 9000 });
    expect(await rejects(call(A, 'select piso_reforma()'))).toMatch(/todas las reformas/);
  });
});

describe('con las salas hechas', () => {
  it('las copias cuentan en toda la casa', async () => {
    await copias(A, 'planta-grande', 2);
    const casa = await piso(A);
    // El cuarto ya tiene una planta: cabe otra en la galería, pero no dos
    await guardar(A, { ...casa, salas: { ...casa.salas, galeria: [suelo(60, 'planta-grande', 0, 1)] } });
    expect((await piso(A)).salas.galeria).toHaveLength(1);
    expect(await rejects(guardar(A, { ...casa, salas: { ...casa.salas, galeria: [suelo(60, 'planta-grande', 0, 1), suelo(61, 'planta-grande', 6, 6)] } }))).toMatch(/copias suficientes/);
  });

  it('una versión anterior de la app guarda sin salas y no se las lleva', async () => {
    const casa = await piso(A);
    const { salas, ...sinSalas } = casa;
    await guardar(A, { ...sinSalas, pared: 'salvia' });
    expect(await piso(A)).toEqual({ ...casa, pared: 'salvia' });
    // Ni aunque llegue con una sola: la otra sigue
    await guardar(A, { ...casa, salas: { terraza: [] } });
    expect((await piso(A)).salas).toEqual(salas);
  });

  it('la miniatura que montas cambia de fase también en una sala', async () => {
    await copias(A, 'mesa-baja', 2);
    await copias(A, 'libreria-miniatura-dos', 1);
    const casa = await piso(A);
    await guardar(A, { ...casa, salas: { ...casa.salas, galeria: [...casa.salas.galeria, suelo(70, 'mesa-baja', 2, 4), suelo(71, 'libreria-miniatura-dos', 2, 4)] } });
    await poner(A, { plumas: 1000, elegida: 'libreria', series: { libreria: 2, victoriana: 6 } });
    expect((await db.query('select piso_miniatura_una($1) as n', [A])).rows[0].n).toBe('libreria-miniatura-tres');
    expect((await piso(A)).salas.galeria.find((i) => i.uid === 71).id).toBe('libreria-miniatura-tres');
  });

  it('nadie se pone reformas a mano ni llama a lo de dentro', async () => {
    expect(await rejects(as(db, B, (q) => q('update piso_cuentas set reformas = 2 where user_id = $1', [B])))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select piso_reforma_precio(1)')))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q("select piso_colocados('{}'::jsonb)")))).toMatch(/permission denied/);
  });
});
