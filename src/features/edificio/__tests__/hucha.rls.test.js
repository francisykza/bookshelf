// 1.208 · La hucha de las obras (20270120120000_hucha.sql), en un Postgres real (PGlite) con todas las migraciones: se echan
// Libocoins de tu saldo, nunca más que el precio de la siguiente obra o reforma (la misma que dice la app), y al romperla se hace
// con su función de siempre. Si falta algo, no se hace nada y la hucha sigue igual.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';
import { ESCALERA, pasoDeMeta, siguientePaso } from '../obras';

let db;
let A;
let B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const poner = (u, campos) => {
  const claves = Object.keys(campos);
  return db.query(`update piso_cuentas set ${claves.map((k, i) => `${k} = $${i + 2}`).join(', ')} where user_id = $1`, [u, ...claves.map((k) => (k === 'series' ? JSON.stringify(campos[k]) : campos[k]))]);
};
const cuenta = (u) => db.query('select tickets, hucha, obras, reformas from piso_cuentas where user_id = $1', [u]).then((r) => r.rows[0]);
const acabadas = (n) => Object.fromEntries(['libreria', 'victoriana', 'barco', 'dragon', 'bar'].slice(0, n).map((s) => [s, 6]));
const echar = (u, n) => call(u, 'select piso_hucha_echar($1) as r', [n]);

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

describe('la meta de la hucha', () => {
  it('es el mismo siguiente paso en el servidor y en la app, en toda la escalera', async () => {
    const casos = [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 2],
      [3, 2],
    ];
    for (const [obras, reformas] of casos) {
      const meta = (await db.query('select piso_hucha_meta($1, $2) as m', [obras, reformas])).rows[0].m;
      const room = { ...starterRoom(), tam: 9 + obras, salas: Object.fromEntries(['terraza', 'galeria'].slice(0, reformas).map((s) => [s, []])) };
      const paso = siguientePaso(room);
      expect(pasoDeMeta(meta), `${obras}/${reformas}`).toBe(paso);
      if (paso) expect(meta).toEqual({ tipo: paso.tipo, n: paso.n, precio: paso.precio, acabadas: paso.acabadas });
    }
    expect(ESCALERA.map((p) => `${p.tipo}${p.n}`)).toEqual(['obra1', 'reforma1', 'reforma2', 'obra2', 'obra3']);
  });
});

describe('echar en la hucha', () => {
  it('sale de tu saldo y no pasa del precio de la siguiente obra', async () => {
    await poner(A, { tickets: 1500, hucha: 0, obras: 0, reformas: 0, series: acabadas(1) });
    const r = await echar(A, 100);
    expect(r).toMatchObject({ hucha: 100, tickets: 1400, echados: 100, meta: { tipo: 'obra', n: 1, precio: 1200 } });
    // De más: solo hasta el precio (1200)
    expect(await echar(A, 1000)).toMatchObject({ hucha: 1100, tickets: 400, echados: 1000 });
    expect(await echar(A, 1000)).toMatchObject({ hucha: 1200, tickets: 300, echados: 100 });
    expect(await rejects(echar(A, 10))).toMatch(/ya está llena/);
  });

  it('no echa lo que no tienes, ni cifras raras', async () => {
    await poner(B, { tickets: 5, hucha: 0, obras: 0, reformas: 0 });
    expect(await echar(B, 10)).toMatchObject({ hucha: 5, tickets: 0, echados: 5 });
    expect(await rejects(echar(B, 10))).toMatch(/Libocoins suficientes/);
    expect(await rejects(echar(B, 0))).toMatch(/no se puede echar/);
    expect(await rejects(echar(B, 5000))).toMatch(/no se puede echar/);
  });

  it('cada uno, la suya: no se puede tocar la hucha a mano', async () => {
    expect(await rejects(as(db, A, (q) => q('update piso_cuentas set hucha = 99999')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select hucha from piso_cuentas')))).toMatch(/permission denied/);
    expect((await cuenta(B)).hucha).toBe(5);
  });
});

describe('romper la hucha', () => {
  it('sin llegar al precio, no se rompe', async () => {
    await poner(B, { tickets: 100, hucha: 500, obras: 0, reformas: 0, series: acabadas(1) });
    expect(await rejects(call(B, 'select piso_hucha_romper() as r'))).toMatch(/faltan 600 Libocoins/);
    expect(await cuenta(B)).toMatchObject({ tickets: 100, hucha: 500, obras: 0 });
  });

  it('sin las miniaturas que pide, no se hace nada y la hucha sigue igual', async () => {
    await poner(B, { tickets: 0, hucha: 1200, obras: 0, reformas: 0, series: {} });
    expect(await rejects(call(B, 'select piso_hucha_romper() as r'))).toMatch(/miniaturas acabadas/);
    expect(await cuenta(B)).toMatchObject({ tickets: 0, hucha: 1200, obras: 0 });
  });

  it('llena (o con tu saldo para lo que falte), hace la obra con sus reglas de siempre', async () => {
    const r = await call(A, 'select piso_hucha_romper() as r');
    expect(r).toMatchObject({ tipo: 'obra', obras: 1, hucha: { hucha: 0, tickets: 300, meta: { tipo: 'reforma', n: 1, precio: 1000 } } });
    expect(r.layout.tam).toBe(10);
    expect(await cuenta(A)).toMatchObject({ tickets: 300, hucha: 0, obras: 1 });
    // La siguiente, una reforma: con 400 en la hucha y el resto de tu saldo
    await poner(A, { tickets: 1050 });
    await echar(A, 400);
    const s = await call(A, 'select piso_hucha_romper() as r');
    expect(s).toMatchObject({ tipo: 'reforma', reformas: 1, sala: 'terraza' });
    expect(await cuenta(A)).toMatchObject({ tickets: 50, hucha: 0, reformas: 1 });
  });

  it('con todo hecho, la hucha se queda quieta', async () => {
    await poner(B, { tickets: 50, hucha: 0, obras: 3, reformas: 2 });
    expect(await call(B, 'select piso_hucha() as r')).toEqual({ hucha: 0, tickets: 50, meta: null, engorde: 0 });
    expect(await rejects(echar(B, 10))).toMatch(/todas las obras/);
    expect(await rejects(call(B, 'select piso_hucha_romper() as r'))).toMatch(/todas las obras/);
  });

  it('el anónimo no llega', async () => {
    expect(await rejects(as(db, null, (q) => q('select piso_hucha()')))).toMatch(/permission denied/);
  });
});
