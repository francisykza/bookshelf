// En un Postgres real (PGlite): el piso de otro lector solo llega si vive en tu edificio o le sigues, con comunidad activa y sin bloqueo.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, juntarComoAntes } from '../../social/__tests__/supabaseHarness';
import { createRoom } from '../room';

const DIR = join(import.meta.dirname, '..', '..', '..', '..', 'supabase', 'migrations');
const FILES = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();

let db;
let A, B, C;
const ver = async (yo, lector) => {
  let piso;
  await as(db, yo, async (q) => {
    piso = (await q('select piso_visita($1) as piso', [lector]))[0].piso;
  });
  return piso;
};

beforeAll(async () => {
  db = await createDatabase(FILES.length);
  [A, B, C] = await createUsers(db, 3);
  for (const [i, u] of [A, B, C].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lector ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(createRoom())]));
  }
  await juntarComoAntes(db, [A, B, C]);
  await db.query('with nuevo as (insert into edificios default values returning id) update edificio_vecinos set edificio = (select id from nuevo) where user_id = $1', [C]);
}, 60000);

describe('piso_visita', () => {
  it('una vecina se ve; alguien de otro edificio, solo si le sigues; nunca devuelve su biblioteca', async () => {
    const vecina = await ver(A, B);
    expect(vecina.user_id).toBe(B);
    // 1.172: y cuántas piezas de las miniaturas lleva (sus vitrinas las enseñan)
    // 1.195: y lo que lleva de cada una (`series`)
    expect(Object.keys(vecina).sort()).toEqual(['alias', 'avatar_id', 'layout', 'miniaturas', 'puerta', 'series', 'user_id']);
    expect(await ver(A, C)).toBeNull();
    await as(db, A, (q) => q('insert into follows (followed) values ($1)', [C]));
    expect((await ver(A, C)).user_id).toBe(C);
    // Seguir no es recíproco
    expect(await ver(C, A)).toBeNull();
  });

  it('sin comunidad activa o con bloqueo, no llega', async () => {
    await db.query('update profiles set community_enabled = false where user_id = $1', [C]);
    expect(await ver(A, C)).toBeNull();
    await db.query('update profiles set community_enabled = true where user_id = $1', [C]);
    await as(db, C, (q) => q('insert into blocks (blocked) values ($1)', [A]));
    expect(await ver(A, C)).toBeNull();
  });
});

// 1.212 · Lo que ve quien te visita (20270123120000_huerto_perfecta_y_visitas.sql): lo llena que está tu hucha (no lo que hay
// dentro) y las plantas de tu terracita, con los mismos permisos que piso_visita
describe('piso_visita_casa', () => {
  const casa = async (yo, lector) => {
    let r;
    await as(db, yo, async (q) => {
      r = (await q('select piso_visita_casa($1) as r', [lector]))[0].r;
    });
    return r;
  };

  it('una vecina ve tu hucha (de 0 a 1) y tus plantas; sin terracita, ninguna', async () => {
    await as(db, B, (q) => q('select piso_mi_inventario()'));
    await db.query('update piso_cuentas set reformas = 0, obras = 0, hucha = 0 where user_id = $1', [B]);
    expect(await casa(A, B)).toEqual({ hucha: 0, huerto: { terraza: false, macetas: [] } });
    await db.query('update piso_cuentas set reformas = 1, hucha = 7 where user_id = $1', [B]);
    await db.query("insert into piso_huerto (user_id, maceta, planta, fase, riegos, mimo, plantada, regada, perfecta) values ($1, 2, 'girasol', 6, 6, 18, current_date - 6, current_date, true)", [B]);
    const precio = (await db.query("select (piso_hucha_meta(obras, reformas) ->> 'precio')::numeric as p from piso_cuentas where user_id = $1", [B])).rows[0].p;
    const r = await casa(A, B);
    expect(r.hucha).toBeCloseTo(precio ? Math.round((7 / Number(precio)) * 100) / 100 : 0, 5);
    expect(r.huerto.terraza).toBe(true);
    expect(r.huerto.macetas).toEqual([{ maceta: 2, planta: 'girasol', fase: 6, riegos: 6, mimo: 18, perfecta: true, regada: true, recogida: false }]);
    // Nunca lo que hay dentro ni tu saldo
    expect(Object.keys(r).sort()).toEqual(['hucha', 'huerto']);
  });

  it('a ti mismo, a quien no es vecino ni seguido, o con bloqueo, nada', async () => {
    expect(await casa(B, B)).toBeNull();
    expect(await casa(C, B)).toBeNull();
    expect(await casa(A, C)).toBeNull();
    await db.query('update piso_cuentas set reformas = 1 where user_id = $1', [A]);
    expect(await casa(B, A)).not.toBeNull();
    await as(db, A, (q) => q('insert into blocks (blocked) values ($1)', [B]));
    expect(await casa(B, A)).toBeNull();
    expect(await casa(A, B)).toBeNull();
  });
});
