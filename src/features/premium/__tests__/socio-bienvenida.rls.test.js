// 1.235 · LiboPremium, fase 1, bloque 4: el regalo de bienvenida. Con un plan, una estantería o una mesita (una vez); con
// LiboPremium+, además, una miniatura entera entre la librería, la casa victoriana y el barco (una vez; no si ya la tienes), sin
// gastar tus Plumas ni cambiar la que montas. «Volver a empezar la prueba»: se puede volver a elegir y lo recibido se queda.
// En un Postgres real (PGlite) con todas las migraciones.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../../edificio/demo';

let db;
let F, B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const copias = async (u, id) => (await db.query('select copias from piso_inventario where user_id = $1 and mueble = $2', [u, id])).rows[0]?.copias ?? 0;
const cuenta = async (u) => (await db.query('select plumas, series, elegida from piso_cuentas where user_id = $1', [u])).rows[0];
const recoger = (u, mueble = null, miniatura = null) => call(u, 'select socio_recoger($1, $2)', [mueble, miniatura]);

beforeAll(async () => {
  db = await createDatabase(Infinity);
  [F, B] = await createUsers(db, 2);
  for (const [i, u] of [F, B].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
    await call(u, 'select piso_mi_inventario()');
  }
  await db.query('insert into socio_probadores (user_id) values ($1), ($2)', [F, B]);
  // F monta la casa de baños con 2 piezas y tiene la victoriana a medias (3) y 40 Plumas
  await db.query(`update piso_cuentas set plumas = 40, elegida = 'banos', series = '{"banos": 2, "victoriana": 3}'::jsonb where user_id = $1`, [F]);
  // B ya tiene el barco acabado
  await db.query(`update piso_cuentas set series = '{"barco": 6}'::jsonb where user_id = $1`, [B]);
}, 60000);

describe('el regalo de bienvenida', () => {
  it('sin plan no hay regalo', async () => {
    expect(await rejects(recoger(F, 'kotatsu'))).toMatch(/socio:plan/);
    expect(await call(F, 'select socio_mi_estado()')).toMatchObject({ regalo: { mueble: null, miniatura: null }, acabadas: [] });
    expect(await call(B, 'select socio_mi_estado()')).toMatchObject({ acabadas: ['barco'] });
  });

  it('con LiboPremium, el mueble una vez; la miniatura, solo con +', async () => {
    await call(F, "select socio_probar('premium')");
    const antes = await copias(F, 'kotatsu');
    const r = await recoger(F, 'kotatsu');
    expect(r).toMatchObject({ regalo: { mueble: 'kotatsu', miniatura: null }, recibido: { mueble: 'kotatsu', pieza: null } });
    expect(r.inventario).toBeTruthy();
    expect(await copias(F, 'kotatsu')).toBe(antes + 1);
    expect(await rejects(recoger(F, 'mesita-costura'))).toMatch(/socio:mueble-ya/);
    expect(await rejects(recoger(F, null, 'victoriana'))).toMatch(/socio:plus/);
    expect(await rejects(recoger(F, 'chester-terciopelo'))).toMatch(/socio:mueble(?!-)/);
    expect(await rejects(recoger(F))).toMatch(/socio:nada/);
  });

  it('con LiboPremium+, la miniatura entera: lo que falta, sin gastar Plumas ni cambiar la que montas', async () => {
    await call(F, "select socio_probar('plus')");
    expect(await rejects(recoger(F, null, 'dragon'))).toMatch(/socio:miniatura/);
    const r = await recoger(F, null, 'victoriana');
    expect(r).toMatchObject({
      regalo: { mueble: 'kotatsu', miniatura: 'victoriana' },
      recibido: { mueble: null, pieza: 'casa-victoriana-miniatura', desde: 3 },
      acabadas: ['victoriana'],
    });
    const c = await cuenta(F);
    expect(c.plumas).toBe(40);
    expect(c.elegida).toBe('banos');
    expect(c.series).toMatchObject({ banos: 2, victoriana: 6 });
    expect(await copias(F, 'casa-victoriana-miniatura')).toBe(1);
    expect(await copias(F, 'casa-victoriana-miniatura-tres')).toBe(0);
    expect(await rejects(recoger(F, null, 'barco'))).toMatch(/socio:miniatura-ya/);
  });

  it('la que ya tienes acabada no se puede elegir', async () => {
    await call(B, "select socio_probar('plus')");
    expect(await rejects(recoger(B, null, 'barco'))).toMatch(/socio:miniatura-tienes/);
    // Y el fallo no se lleva nada a medias: el mueble que pedía a la vez tampoco
    expect(await rejects(recoger(B, 'estanteria-arco', 'barco'))).toMatch(/socio:miniatura-tienes/);
    expect(await copias(B, 'estanteria-arco')).toBe(0);
    expect((await recoger(B, 'estanteria-arco', 'libreria')).recibido).toMatchObject({ mueble: 'estanteria-arco', pieza: 'libreria-miniatura', desde: 0 });
    expect((await cuenta(B)).series).toMatchObject({ barco: 6, libreria: 6 });
  });

  it('volver a empezar: se puede elegir otra vez y lo recibido se queda', async () => {
    expect(await call(F, 'select socio_volver_a_empezar()')).toMatchObject({ regalo: { mueble: null, miniatura: null } });
    expect(await copias(F, 'kotatsu')).toBeGreaterThan(0);
    expect(await copias(F, 'casa-victoriana-miniatura')).toBe(1);
    expect((await recoger(F, 'mesa-raices')).regalo.mueble).toBe('mesa-raices');
    expect(await rejects(recoger(F, null, 'victoriana'))).toMatch(/socio:miniatura-tienes/);
  });

  it('nadie toca lo recogido a mano; quien no prueba no vuelve a empezar; el anónimo, sin permiso', async () => {
    expect(await rejects(as(db, F, (q) => q('select * from socio_regalos')))).toMatch(/permission denied/);
    expect(await rejects(as(db, F, (q) => q('delete from socio_regalos')))).toMatch(/permission denied/);
    expect(await rejects(as(db, F, (q) => q('select socio_bienvenida_muebles()')))).toMatch(/permission denied/);
    await db.query('delete from socio_probadores where user_id = $1', [B]);
    expect(await rejects(call(B, 'select socio_volver_a_empezar()'))).toMatch(/socio:probador/);
    expect(await rejects(recoger(B, 'kotatsu'))).toMatch(/socio:plan/);
    for (const sql of ["select socio_recoger('kotatsu', null)", 'select socio_volver_a_empezar()']) {
      expect(await rejects(as(db, null, (q) => q(sql)))).toMatch(/permission denied/);
    }
  });
});
