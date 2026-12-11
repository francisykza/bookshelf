// 1.244 · LiboPremium+, la serie de socio: «El puente de los jinetes», la primera pieza al unirte y otra cada mes de socio; lo
// montado se queda. No cuenta en el total de las de Plumas, tiene su sitio en la galería y se puede girar en su peana.
// En un Postgres real (PGlite) con todas las migraciones.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../../edificio/demo';

let db;
let F, B;
let hoy;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const copias = async (u, id) => (await db.query('select copias from piso_inventario where user_id = $1 and mueble = $2', [u, id])).rows[0]?.copias ?? 0;
const cuenta = async (u) => (await db.query('select plumas, series, miniatura from piso_cuentas where user_id = $1', [u])).rows[0];
const alDia = (u) => call(u, 'select socio_al_dia($1::date)', [hoy]);
// Pasa un mes de socio: el mes de los Libocoins empezó hace 30 días
const pasaUnMes = async (u) => {
  await db.query('update socio_cobros set mes_desde = mes_desde - 30, dia = dia - 1 where user_id = $1', [u]);
  await db.query('update socio_serie set mes = mes - 30 where user_id = $1', [u]);
};
const ids = ['uno', 'dos', 'tres', 'cuatro', 'cinco'].map((n) => `puente-jinetes-miniatura-${n}`).concat('puente-jinetes-miniatura');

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
  hoy = (await db.query("select to_char(socio_hoy(), 'YYYY-MM-DD') as d")).rows[0].d;
  // F lleva la librería acabada y 2 piezas de la casa de baños (8 en total de las de Plumas)
  await db.query(`update piso_cuentas set series = '{"libreria": 6, "banos": 2}'::jsonb, miniatura = 8, elegida = 'banos' where user_id = $1`, [F]);
}, 60000);

describe('la serie de socio', () => {
  it('con LiboPremium no llega; al pasar a +, la primera pieza al momento, una sola vez', async () => {
    const p = await call(F, "select socio_probar('premium')");
    expect(p.serie).toBeUndefined();
    expect((await cuenta(F)).series.puente).toBeUndefined();
    const r = await call(F, "select socio_probar('plus')");
    expect(r.serie).toEqual({ pieza: 'puente-jinetes-miniatura-uno', desde: 0 });
    expect(r.inventario).toBeTruthy();
    expect(await copias(F, 'puente-jinetes-miniatura-uno')).toBe(1);
    const c = await cuenta(F);
    expect(c.series).toMatchObject({ libreria: 6, banos: 2, puente: 1 });
    // Al entrar ese mismo día, nada más
    expect((await alDia(F)).serie).toBeUndefined();
    // Dejarlo y volver dentro del mismo mes no da otra
    await call(F, 'select socio_dejar_de_probar()');
    expect((await call(F, "select socio_probar('plus')")).serie).toBeUndefined();
    expect((await cuenta(F)).series.puente).toBe(1);
  });

  it('cada mes de socio, la siguiente: la fase de antes se cambia también en tu piso', async () => {
    // F tiene la primera fase aparcada en su piso
    const { rows } = await db.query('select layout from pisos where user_id = $1', [F]);
    const layout = rows[0].layout;
    layout.ocultos = [...(layout.ocultos ?? []), { uid: 999, id: 'puente-jinetes-miniatura-uno', x: 0, y: 0, rot: 0 }];
    await db.query('update pisos set layout = $2::jsonb where user_id = $1', [F, JSON.stringify(layout)]);
    await pasaUnMes(F);
    const r = await alDia(F);
    expect(r.serie).toEqual({ pieza: 'puente-jinetes-miniatura-dos', desde: 1 });
    expect(r.cobrado.mes).toBe(500);
    expect(await copias(F, 'puente-jinetes-miniatura-uno')).toBe(0);
    expect(await copias(F, 'puente-jinetes-miniatura-dos')).toBe(1);
    const despues = (await db.query('select layout from pisos where user_id = $1', [F])).rows[0].layout;
    expect(despues.ocultos.find((i) => i.uid === 999).id).toBe('puente-jinetes-miniatura-dos');
  });

  it('si la da otra llamada (el tique del día), espera apuntada hasta la siguiente', async () => {
    await pasaUnMes(F);
    await call(F, 'select piso_hoy($1::date)', [hoy]);
    expect((await cuenta(F)).series.puente).toBe(3);
    expect((await alDia(F)).serie).toEqual({ pieza: 'puente-jinetes-miniatura-tres', desde: 2 });
    expect((await alDia(F)).serie).toBeUndefined();
  });

  it('no cuenta en el total de las de Plumas, y al acabarla no llegan más', async () => {
    // Una pieza de Plumas: el total sigue contando solo las suyas (8 + 1)
    await db.query('update piso_cuentas set plumas = 150 where user_id = $1', [F]);
    expect(await db.query('select piso_miniatura_una($1) as p', [F]).then((r) => r.rows[0].p)).toBe('casa-banos-miniatura-tres');
    expect((await cuenta(F)).miniatura).toBe(9);
    for (let k = 4; k <= 6; k += 1) {
      await pasaUnMes(F);
      expect((await alDia(F)).serie.pieza).toBe(ids[k - 1]);
    }
    expect(await copias(F, 'puente-jinetes-miniatura')).toBe(1);
    await pasaUnMes(F);
    expect((await alDia(F)).serie).toBeUndefined();
    expect((await cuenta(F)).series.puente).toBe(6);
    // Lo montado se queda al dejarlo
    await call(F, 'select socio_dejar_de_probar()');
    expect(await copias(F, 'puente-jinetes-miniatura')).toBe(1);
  });

  it('tiene su sitio en la galería y se gira en su peana', async () => {
    expect((await db.query("select piso_sala_paso_tapado('galeria', 2, 6, 1, 1) as t")).rows[0].t).toBe(true);
    const layout = { ...starterRoom(), giros: { puente: 2 } };
    expect((await db.query('select piso_valido($1::jsonb) as v', [JSON.stringify(layout)])).rows[0].v).toBe(true);
  });

  it('nadie toca la serie a mano; el anónimo, sin permiso', async () => {
    expect(await rejects(as(db, B, (q) => q('select * from socio_serie')))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select socio_serie_pieza($1)', [B])))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select socio_serie_al_dia($1, current_date)', [B])))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select socio_serie_entregar($1)', [B])))).toMatch(/permission denied/);
    expect((await cuenta(B)).series.puente).toBeUndefined();
  });
});
