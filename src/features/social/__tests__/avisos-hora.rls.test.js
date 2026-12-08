// 1.230 · La hora de cada aviso (Francisco, 8-12-2026), en un Postgres real (PGlite) con todas las migraciones: `amigos_panel()`
// trae ahora cuándo te propusieron leer a la vez (`creada`) y cuándo te dieron la llave (`creada`), y `cafe_amigo_de` cuándo te
// mandaron el libro al taller (`creado`, que lee `cafe_por_restaurar`). Lo demás del panel, igual; y el anónimo sigue sin poder.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from './supabaseHarness';

let db;
let A, B;
const call = (u, sql, params) => as(db, u, (q) => q(sql, params));
const uno = async (u, sql, params) => Object.values((await call(u, sql, params))[0])[0];
const panel = (u) => uno(u, 'select amigos_panel()');
const esHora = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v));

beforeAll(async () => {
  db = await createDatabase();
  [A, B] = await createUsers(db, 2);
  for (const [i, u] of [A, B].entries()) {
    await call(u, "insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [['Ana', 'Bruno'][i]]);
    await call(u, 'select asignar_edificio()');
  }
  await call(A, 'insert into follows (followed) values ($1)', [B]);
  await call(B, 'insert into follows (followed) values ($1)', [A]);
}, 60000);

describe('la hora de los avisos (1.230)', () => {
  it('la propuesta de leer a la vez y la llave traen cuándo se dejaron', async () => {
    await uno(A, "select amigos_juntos_proponer($1, 'Rebeca', 'Daphne du Maurier')", [B]);
    const p = await panel(B);
    expect(p.juntos[0]).toMatchObject({ alias: 'Ana', estado: 'invitada', titulo: 'Rebeca' });
    expect(esHora(p.juntos[0].creada)).toBe(true);
    const llave = await uno(A, 'select amigos_dar_llave($1)', [B]);
    const q = await panel(B);
    const suya = q.llaves.find((k) => k.codigo === llave.codigo);
    expect(suya).toBeTruthy();
    expect(esHora(suya.creada)).toBe(true);
    // Lo de antes sigue: amigos y llaves dadas
    expect(q.amigos.map((x) => x.alias)).toEqual(['Ana']);
    expect((await panel(A)).llaves_dadas).toEqual([B]);
  });

  it('el libro que te mandan al taller trae cuándo te lo mandaron', async () => {
    await db.query(
      "insert into cafe_envios (de, para, dia, clave, titulo, genero, danos) values ($1, $2, current_date, 'b1', 'Rebeca', 'misterio', array['polvo'])",
      [A, B],
    );
    const e = (await db.query('select public.cafe_amigo_de($1) e', [B])).rows[0].e;
    expect(e).toMatchObject({ titulo: 'Rebeca', de: A, alias: 'Ana' });
    expect(esHora(e.creado)).toBe(true);
    const visto = await uno(B, 'select cafe_por_restaurar()');
    expect(esHora(visto.creado)).toBe(true);
  });

  it('el anónimo sigue sin poder', async () => {
    expect(await rejects(as(db, null, (q) => q('select amigos_panel()')))).toMatch(/permission denied/);
    expect(await rejects(as(db, null, (q) => q('select cafe_por_restaurar()')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('select cafe_amigo_de($1::uuid)', [B])))).toMatch(/permission denied/);
  });
});
