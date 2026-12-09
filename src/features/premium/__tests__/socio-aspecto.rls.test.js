// 1.236 · LiboPremium, fase 1, bloque 5: los retratos de gala y los marcos de LiboPremium+, solo de aspecto. Solo se eligen con +;
// los demás los ven mientras tengas + (con las reglas de la comunidad); al dejarlo, se guardan para cuando vuelvas.
// En un Postgres real (PGlite) con todas las migraciones.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';

let db;
let F, B, C;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);
const elegir = (u, retrato = null, marco = null) => call(u, 'select socio_elegir_aspecto($1, $2)', [retrato, marco]);
const aspectos = (u, ids) => call(u, 'select socio_aspectos($1::uuid[])', [ids]);
const probar = (u, plan) => call(u, 'select socio_probar($1)', [plan]);

beforeAll(async () => {
  db = await createDatabase(Infinity);
  [F, B, C] = await createUsers(db, 3);
  for (const [i, u] of [F, B, C].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lectora ${i}`]));
  }
  await db.query('insert into socio_probadores (user_id) values ($1), ($2)', [F, B]);
}, 60000);

describe('socio_aspecto (1.236)', () => {
  it('sin LiboPremium+ no se elige; con LiboPremium tampoco', async () => {
    expect(await rejects(elegir(F, 'libo-rey', 'grimorio'))).toMatch(/socio:plus/);
    await probar(F, 'premium');
    expect(await rejects(elegir(F, 'libo-rey', 'grimorio'))).toMatch(/socio:plus/);
    expect(await call(F, 'select socio_mi_aspecto()')).toEqual({ retrato: null, marco: null });
  });

  it('con +, se elige, se valida y lo ven los demás de la comunidad', async () => {
    await probar(F, 'plus');
    expect(await elegir(F, 'libo-rey', 'grimorio')).toEqual({ retrato: 'libo-rey', marco: 'grimorio' });
    expect(await rejects(elegir(F, 'dragon', null))).toMatch(/socio:retrato/);
    expect(await rejects(elegir(F, null, 'laton'))).toMatch(/socio:marco/);
    expect(await aspectos(C, [F, B, C])).toEqual([{ user_id: F, retrato: 'libo-rey', marco: 'grimorio' }]);
    expect(await aspectos(F, [F])).toEqual([{ user_id: F, retrato: 'libo-rey', marco: 'grimorio' }]);
    // Solo el marco: el busto de siempre con su marco
    expect(await elegir(F, null, 'noche')).toEqual({ retrato: null, marco: 'noche' });
    expect(await aspectos(C, [F])).toEqual([{ user_id: F, retrato: null, marco: 'noche' }]);
  });

  it('al dejar el plan no se ve, pero se guarda para cuando vuelvas', async () => {
    await elegir(F, 'celestino', 'sakura');
    await call(F, 'select socio_dejar_de_probar()');
    expect(await aspectos(C, [F])).toEqual([]);
    expect(await call(F, 'select socio_mi_aspecto()')).toEqual({ retrato: 'celestino', marco: 'sakura' });
    await probar(F, 'plus');
    expect(await aspectos(C, [F])).toEqual([{ user_id: F, retrato: 'celestino', marco: 'sakura' }]);
  });

  it('quien no participa en la comunidad o está bloqueado no lo ve', async () => {
    await db.query('update profiles set community_enabled = false where user_id = $1', [C]);
    expect(await aspectos(C, [F])).toEqual([]);
    await db.query('update profiles set community_enabled = true where user_id = $1', [C]);
    await as(db, C, (q) => q('insert into blocks (blocked) values ($1)', [F]));
    expect(await aspectos(C, [F])).toEqual([]);
  });

  it('sin permisos directos; el anónimo no llama a nada', async () => {
    expect(await rejects(as(db, F, (q) => q('select * from socio_aspecto')))).toMatch(/permission denied/);
    expect(await rejects(as(db, null, (q) => q('select socio_mi_aspecto()')))).toMatch(/permission denied/);
    expect(await rejects(as(db, null, (q) => q("select socio_elegir_aspecto('olmo', null)")))).toMatch(/permission denied/);
    expect(await rejects(as(db, null, (q) => q('select socio_aspectos(array[]::uuid[])')))).toMatch(/permission denied/);
  });
});
