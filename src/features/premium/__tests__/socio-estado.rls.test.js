// 1.232 · LiboPremium, fase 1, bloque 2: las cuentas de prueba activan un plan para probarlo y lo dejan cuando quieren; con él,
// `piso_es_suscriptor()` dice que sí (la colección premium al 40 %). Lo premium no se regala. En un Postgres real (PGlite) con
// todas las migraciones.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, juntarComoAntes, REFORMA_MUEBLES, rejects } from '../../social/__tests__/supabaseHarness';
import { starterRoom } from '../../edificio/demo';

let db;
let F, B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const estado = (u) => call(u, 'select socio_mi_estado()');
// El precio lo pregunta el servidor por dentro (piso_precio_mueble no se llama desde la app): como superusuario, con la cuenta puesta
const precioChester = async (u) => {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [u]);
  try {
    return (await db.query("select piso_precio_mueble('chester-terciopelo') as p")).rows[0].p;
  } finally {
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
  }
};

beforeAll(async () => {
  // Las reglas de regalar sin la reforma de los muebles (si no, todo lo que no está rehecho sale «en reforma»; ver supabaseHarness)
  db = await createDatabase(Infinity, { sin: [REFORMA_MUEBLES] });
  [F, B] = await createUsers(db, 2);
  for (const [i, u] of [F, B].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(starterRoom())]));
    await call(u, 'select piso_mi_inventario()');
  }
  await juntarComoAntes(db, [F, B]);
  // Como el guion `socio_probador.sql`: a mano, solo F
  await db.query('insert into socio_probadores (user_id) values ($1)', [F]);
}, 60000);

describe('probar LiboPremium', () => {
  it('sin plan, nadie es socio y lo premium cuesta lo de siempre', async () => {
    expect(await estado(F)).toMatchObject({ probador: true, plan: null });
    expect(await estado(B)).toMatchObject({ probador: false, plan: null });
    expect(await call(F, 'select piso_es_suscriptor()')).toBe(false);
    expect(await precioChester(F)).toBe(600);
  });

  it('la cuenta de prueba activa LiboPremium, cambia a + y es socia; las demás no pueden', async () => {
    expect(await call(F, "select socio_probar('premium')")).toMatchObject({ probador: true, plan: 'premium' });
    expect(await call(F, 'select piso_es_suscriptor()')).toBe(true);
    expect(await precioChester(F)).toBe(240);
    expect(await call(F, "select socio_probar('plus')")).toMatchObject({ probador: true, plan: 'plus' });
    expect(await rejects(call(F, "select socio_probar('oro')"))).toMatch(/socio:plan/);
    expect(await rejects(call(B, "select socio_probar('premium')"))).toMatch(/socio:probador/);
    expect(await call(B, 'select piso_es_suscriptor()')).toBe(false);
    expect(await precioChester(B)).toBe(600);
  });

  it('nadie lee ni toca el estado a mano; el anónimo no pregunta ni activa', async () => {
    expect(await rejects(as(db, F, (q) => q('select * from socio_estado')))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q("insert into socio_estado (user_id, plan) values ($1, 'plus')", [B])))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select socio_plan_de($1)', [F])))).toMatch(/permission denied/);
    for (const sql of ['select socio_mi_estado()', "select socio_probar('premium')", 'select socio_dejar_de_probar()', 'select piso_es_suscriptor()']) {
      expect(await rejects(as(db, null, (q) => q(sql)))).toMatch(/permission denied/);
    }
  });

  it('lo de la colección premium no se regala, aunque tengas dos', async () => {
    await db.query(
      "insert into piso_inventario (user_id, mueble, copias) values ($1, 'chester-terciopelo', 2) on conflict (user_id, mueble) do update set copias = 2",
      [F],
    );
    expect(await rejects(call(F, "select piso_regalar($1, 'chester-terciopelo')", [B]))).toMatch(/colección premium no se regala/);
    // Lo demás se sigue regalando como siempre
    await db.query("insert into piso_inventario (user_id, mueble, copias) values ($1, 'puf', 2) on conflict (user_id, mueble) do update set copias = 2", [F]);
    expect((await call(F, "select piso_regalar($1, 'puf')", [B])).copias.puf).toBe(1);
  });

  it('al dejarlo, o si la cuenta deja de ser de prueba, ya no es socia', async () => {
    expect(await call(F, 'select socio_dejar_de_probar()')).toMatchObject({ probador: true, plan: null });
    expect(await call(F, 'select piso_es_suscriptor()')).toBe(false);
    await call(F, "select socio_probar('plus')");
    await db.query('delete from socio_probadores where user_id = $1', [F]);
    expect(await estado(F)).toMatchObject({ probador: false, plan: null });
    expect(await call(F, 'select piso_es_suscriptor()')).toBe(false);
    expect(await precioChester(F)).toBe(600);
  });
});
