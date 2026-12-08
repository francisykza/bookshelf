// 1.233 · LiboPremium, fase 1, bloque 3: los Libocoins de cada plan. Cada mes, 200 o 500 (en vez de 200; al subir, la diferencia);
// cada día, +15 o +30 la primera vez que entras. Dejarlo y volver no los da otra vez. En un Postgres real (PGlite) con todas las
// migraciones; el paso de los días se simula moviendo lo cobrado hacia atrás.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../../edificio/demo';

let db;
let F, B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const hoy = async () => (await db.query("select to_char((now() at time zone 'Europe/Madrid')::date, 'YYYY-MM-DD') as d")).rows[0].d;
const masDias = async (n) => (await db.query(`select to_char((now() at time zone 'Europe/Madrid')::date + ${n}, 'YYYY-MM-DD') as d`)).rows[0].d;
const saldo = async (u) => (await db.query('select tickets from piso_cuentas where user_id = $1', [u])).rows[0].tickets;
const alDia = (u, dia) => call(u, 'select socio_al_dia($1::date)', [dia]);
// «Han pasado n días»: lo cobrado se mueve hacia atrás
const atras = (u, n) => db.query(`update socio_cobros set mes_desde = mes_desde - ${n}, dia = dia - ${n} where user_id = $1`, [u]);

beforeAll(async () => {
  db = await createDatabase(Infinity);
  [F, B] = await createUsers(db, 2);
  for (const [i, u] of [F, B].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
    await call(u, 'select piso_mi_inventario()');
  }
  await db.query('insert into socio_probadores (user_id) values ($1)', [F]);
}, 60000);

describe('los Libocoins de LiboPremium', () => {
  it('sin plan no llega nada, ni al entrar ni en el tique', async () => {
    const antes = await saldo(F);
    const r = await alDia(F, await hoy());
    expect(r).toMatchObject({ probador: true, plan: null, mes: null, cobrado: { mes: 0, dia: 0 }, tickets: antes });
    const t = await call(F, 'select piso_hoy($1::date)', [await hoy()]);
    expect(t.lineas).toMatchObject({ socio: 0, socio_mes: 0 });
    expect(await alDia(B, await hoy())).toMatchObject({ probador: false, plan: null, cobrado: { mes: 0, dia: 0 } });
  });

  it('al activar LiboPremium, 200 al momento; al entrar, +15 una sola vez al día', async () => {
    const antes = await saldo(F);
    const r = await call(F, "select socio_probar('premium')");
    expect(r).toMatchObject({ plan: 'premium', cobrado: { mes: 200, dia: 0 }, tickets: antes + 200, mes: { pagado: 200, siguiente: await masDias(30) } });
    expect((await alDia(F, await hoy())).cobrado).toEqual({ mes: 0, dia: 15 });
    expect((await alDia(F, await hoy())).cobrado).toEqual({ mes: 0, dia: 0 });
    // Ni con el día de ayer (la fecha del aparato no da más)
    expect((await alDia(F, await masDias(-1))).cobrado).toEqual({ mes: 0, dia: 0 });
    expect(await saldo(F)).toBe(antes + 215);
    const t = await call(F, 'select piso_hoy($1::date)', [await hoy()]);
    expect(t.lineas).toMatchObject({ socio: 15, socio_mes: 200 });
  });

  it('al subir a LiboPremium+, la diferencia del mes (300) y del día (15), nunca dos veces; al bajar, nada', async () => {
    const antes = await saldo(F);
    expect((await call(F, "select socio_probar('plus')")).cobrado).toEqual({ mes: 300, dia: 0 });
    expect((await alDia(F, await hoy())).cobrado).toEqual({ mes: 0, dia: 15 });
    expect((await call(F, "select socio_probar('plus')")).cobrado).toEqual({ mes: 0, dia: 0 });
    expect((await call(F, "select socio_probar('premium')")).cobrado).toEqual({ mes: 0, dia: 0 });
    expect((await call(F, "select socio_probar('plus')")).cobrado).toEqual({ mes: 0, dia: 0 });
    expect(await saldo(F)).toBe(antes + 315);
  });

  it('dejarlo y volver a activarlo no da el mes otra vez', async () => {
    const antes = await saldo(F);
    await call(F, 'select socio_dejar_de_probar()');
    expect((await alDia(F, await hoy())).cobrado).toEqual({ mes: 0, dia: 0 });
    expect((await call(F, "select socio_probar('plus')")).cobrado).toEqual({ mes: 0, dia: 0 });
    expect(await saldo(F)).toBe(antes);
  });

  it('al día siguiente, +30; los días que no entras no se acumulan; a los 30 días, otro mes', async () => {
    await atras(F, 1);
    expect((await alDia(F, await hoy())).cobrado).toEqual({ mes: 0, dia: 30 });
    await atras(F, 5);
    expect((await alDia(F, await hoy())).cobrado).toEqual({ mes: 0, dia: 30 });
    await atras(F, 30);
    const antes = await saldo(F);
    expect((await alDia(F, await hoy())).cobrado).toEqual({ mes: 500, dia: 30 });
    expect(await saldo(F)).toBe(antes + 530);
  });

  it('nadie toca lo cobrado a mano ni cobra por otro; el anónimo, sin permiso', async () => {
    expect(await rejects(as(db, F, (q) => q('select * from socio_cobros')))).toMatch(/permission denied/);
    expect(await rejects(as(db, F, (q) => q('update socio_cobros set mes_desde = null')))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select socio_cobrar($1, current_date)', [F])))).toMatch(/permission denied/);
    expect(await rejects(as(db, F, (q) => q("select socio_monedas('plus')")))).toMatch(/permission denied/);
    expect(await rejects(alDia(F, '2020-01-01'))).toMatch(/no se puede ver/);
    for (const sql of ["select socio_al_dia('2026-12-08')", 'select socio_mi_estado()', "select socio_probar('plus')"]) {
      expect(await rejects(as(db, null, (q) => q(sql)))).toMatch(/permission denied/);
    }
  });

  it('si la cuenta deja de ser de prueba, no cobra nada más', async () => {
    await atras(F, 31);
    await db.query('delete from socio_probadores where user_id = $1', [F]);
    const antes = await saldo(F);
    expect(await alDia(F, await hoy())).toMatchObject({ plan: null, mes: null, cobrado: { mes: 0, dia: 0 } });
    expect(await saldo(F)).toBe(antes);
  });
});
