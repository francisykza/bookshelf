// 1.231 · LiboPremium, fase 1: solo las cuentas de `socio_probadores` (añadidas a mano) ven la ficha. En un Postgres real (PGlite)
// con todas las migraciones: nadie lee ni se añade a la lista, el anónimo no pregunta, y la suscripción sigue diciendo que no.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from '../../social/__tests__/supabaseHarness';

let db;
let F, B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params)).then((r) => Object.values(r[0])[0]);

beforeAll(async () => {
  db = await createDatabase();
  [F, B] = await createUsers(db, 2);
  // Como el script `socio_probador.sql`: a mano
  await db.query('insert into socio_probadores (user_id) values ($1)', [F]);
}, 60000);

describe('probadores de LiboPremium', () => {
  it('solo quien está en la lista prueba; nadie lee ni se añade; el anónimo no pregunta', async () => {
    expect(await call(F, 'select socio_soy_probador()')).toBe(true);
    expect(await call(B, 'select socio_soy_probador()')).toBe(false);
    expect(await rejects(as(db, B, (q) => q('insert into socio_probadores (user_id) values ($1)', [B])))).toMatch(/permission denied/);
    expect(await rejects(as(db, B, (q) => q('select * from socio_probadores')))).toMatch(/permission denied/);
    expect(await rejects(as(db, null, (q) => q('select socio_soy_probador()')))).toMatch(/permission denied/);
  });

  it('probar no hace a nadie suscriptor', async () => {
    expect(await call(F, 'select piso_es_suscriptor()')).toBe(false);
  });
});
