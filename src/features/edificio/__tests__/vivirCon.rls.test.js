// 1.250 · Vivir en el edificio de un amigo (20270217120000_vivir_con_un_amigo.sql), en un Postgres real (PGlite): elegir puerta y
// pedirlo, la invitación que muda al momento, contestar, y que el piso no cambie ni un mueble.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../demo';

let db;
let A, B, C, D, E;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params));
const uno = async (u, sql, params) => Object.values((await call(u, sql, params))[0])[0];
const casa = async (u) => (await db.query('select edificio, puerta from edificio_vecinos where user_id = $1', [u])).rows[0];
const piso = async (u) => (await db.query('select * from pisos where user_id = $1', [u])).rows[0];
const seguirse = async (a, b) => {
  await call(a, 'insert into follows (followed) values ($1)', [b]);
  await call(b, 'insert into follows (followed) values ($1)', [a]);
};
const puertas = (u, amigo) => uno(u, 'select edificio_puertas($1)', [amigo]);
const pedir = (u, amigo, p) => uno(u, 'select edificio_vivir_con($1, $2)', [amigo, p]);
const mias = (u) => uno(u, 'select edificio_mis_peticiones()');
const libre = async (u, amigo) => (await puertas(u, amigo)).puertas.find((p) => p.libre).puerta;

beforeAll(async () => {
  db = await createDatabase();
  [A, B, C, D, E] = await createUsers(db, 5);
  for (const [i, u] of [A, B, C, D, E].entries()) {
    await call(u, "insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]);
    await call(u, 'select asignar_edificio()');
    await call(u, 'insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]);
  }
  await seguirse(A, B);
  await seguirse(A, C);
  await seguirse(B, C);
}, 60000);

describe('vivir con un amigo', () => {
  it('se ven sus puertas y quién vive; sin ser amigos, nada', async () => {
    const v = await puertas(B, A);
    expect(v.motivo).toBeNull();
    expect(v.invitado).toBe(false);
    expect(v.puertas).toHaveLength(6);
    expect(v.puertas[0].puerta).toBe('3A');
    expect(v.puertas.filter((p) => !p.libre)).toEqual([{ puerta: (await casa(A)).puerta, libre: false, alias: 'Lectora 0' }]);
    expect(await puertas(D, A)).toEqual({ motivo: 'amigo' });
    expect(await rejects(pedir(D, A, '1A'))).toMatch(/Solo con amigos/);
    expect(await rejects(puertas(null, A))).toMatch(/permission denied/);
    expect(await rejects(call(A, 'select * from edificio_peticiones'))).toMatch(/permission denied/);
    expect(await rejects(call(A, 'select edificio_mover($1, $2, $3)', [B, (await casa(A)).edificio, '1A']))).toMatch(/permission denied/);
  });

  it('pedirlo no mueve a nadie; con el sí, se muda a su puerta con el piso idéntico', async () => {
    const antes = await casa(B);
    const pisoAntes = await piso(B);
    const quiere = await libre(B, A);
    expect(await pedir(B, A, quiere)).toEqual({ mudado: false, puerta: quiere });
    expect(await casa(B)).toEqual(antes);
    expect((await puertas(B, A)).pedida).toBe(quiere);
    const [r] = (await mias(A)).recibidas;
    expect(r).toMatchObject({ de: B, alias: 'Lectora 1', puerta: quiere });
    // Solo contesta a quien se lo han pedido
    expect(await rejects(call(C, 'select edificio_responder($1, true)', [r.id]))).toMatch(/ya no está/);
    expect(await rejects(call(B, 'select edificio_responder($1, true)', [r.id]))).toMatch(/ya no está/);
    expect(await uno(A, 'select edificio_responder($1, true)', [r.id])).toEqual({ mudado: true, puerta: quiere });
    expect(await casa(B)).toEqual({ edificio: (await casa(A)).edificio, puerta: quiere });
    expect(await piso(B)).toEqual(pisoAntes);
    expect((await mias(B)).hecha).toMatchObject({ alias: 'Lectora 0', puerta: quiere });
    await call(B, 'select edificio_peticion_quitar($1)', [(await mias(B)).hecha.id]);
    expect((await mias(B)).hecha).toBeNull();
    expect((await puertas(B, A)).motivo).toBe('ya_vives');
  });

  it('volver a vivir por su cuenta: el piso, otra vez igual', async () => {
    const pisoAntes = await piso(B);
    await call(B, 'select edificio_irse()');
    expect((await casa(B)).edificio).not.toBe((await casa(A)).edificio);
    expect(await piso(B)).toEqual(pisoAntes);
  });

  it('si ya te había invitado, te mudas al momento a la puerta que elijas y la invitación se gasta', async () => {
    await call(A, 'select amigos_dar_llave($1)', [B]);
    expect((await puertas(B, A)).invitado).toBe(true);
    const quiere = await libre(B, A);
    expect(await pedir(B, A, quiere)).toEqual({ mudado: true, puerta: quiere });
    expect((await casa(B)).puerta).toBe(quiere);
    await call(B, 'select edificio_irse()');
    expect((await puertas(B, A)).invitado).toBe(false);
  });

  it('si te mudas por otro camino, lo que habías pedido se retira', async () => {
    await pedir(B, A, await libre(B, A));
    const [r] = (await mias(A)).recibidas;
    await call(C, 'select amigos_dar_llave($1)', [B]);
    await pedir(B, C, await libre(B, C));
    const donde = await casa(B);
    expect((await mias(A)).recibidas).toEqual([]);
    expect(await rejects(call(A, 'select edificio_responder($1, true)', [r.id]))).toMatch(/ya no está/);
    await pedir(B, A, await libre(B, A));
    await call(B, 'select edificio_irse()');
    expect((await mias(B)).enviada).toBeNull();
    expect((await casa(B)).edificio).not.toBe(donde.edificio);
  });

  it('una petición viva: pedir otra retira la anterior; se puede retirar, y tras un no hay que esperar', async () => {
    await pedir(C, A, await libre(C, A));
    await pedir(C, B, await libre(C, B));
    expect((await mias(A)).recibidas).toEqual([]);
    expect((await mias(C)).enviada.para).toBe(B);
    await call(C, 'select edificio_peticion_quitar($1)', [(await mias(C)).enviada.id]);
    expect((await mias(B)).recibidas).toEqual([]);
    await pedir(C, A, await libre(C, A));
    const casaC = await casa(C);
    await call(A, 'select edificio_responder($1, false)', [(await mias(A)).recibidas[0].id]);
    expect(await casa(C)).toEqual(casaC);
    expect((await mias(C)).enviada).toBeNull();
    expect(await rejects(pedir(C, A, await libre(C, A)))).toMatch(/hace poco/);
  });

  it('si la puerta se ocupa mientras tanto, va a otra; con un bloqueo dentro, no se puede', async () => {
    const quiere = await libre(C, B);
    await pedir(C, B, quiere);
    const ed = (await casa(B)).edificio;
    await db.query('update edificio_vecinos set edificio = $1, puerta = $2 where user_id = $3', [ed, quiere, E]);
    expect(await rejects(pedir(A, B, quiere))).toMatch(/ya no está libre/);
    const r = await uno(B, 'select edificio_responder($1, true)', [(await mias(B)).recibidas[0].id]);
    expect(r.mudado).toBe(true);
    expect(r.puerta).not.toBe(quiere);
    await call(E, 'insert into blocks (blocked) values ($1)', [A]);
    expect(await puertas(A, B)).toEqual({ motivo: 'no_se_puede' });
  });

  it('con las tres plantas llenas enseña la cuarta; con diez vecinos, lleno', async () => {
    const extra = await createUsers(db, 10);
    const ed = (await casa(A)).edificio;
    await db.query('delete from edificio_vecinos where edificio = $1 and user_id <> $2', [ed, A]);
    const suya = (await casa(A)).puerta;
    const otras = ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B', '5A', '5B'].filter((p) => p !== suya);
    const meter = async (i) => db.query('insert into edificio_vecinos (user_id, edificio, puerta) values ($1, $2, $3)', [extra[i], ed, otras[i]]);
    for (let i = 0; i < 5; i += 1) await meter(i);
    expect((await puertas(B, A)).puertas.filter((p) => p.libre).map((p) => p.puerta)).toEqual(['4A', '4B']);
    for (let i = 5; i < 9; i += 1) await meter(i);
    expect((await puertas(B, A)).motivo).toBe('lleno');
  });
});
