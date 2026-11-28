// 1.166 · Regalos a amigos y regalos envueltos (docs/qa/comunidad-amigos.md, bloque 1), en un Postgres real (PGlite) con todas
// las migraciones: se regala a un amigo de otro edificio o a un vecino, nunca a un desconocido; el regalo espera envuelto hasta
// que quien lo recibe lo abre, y solo lo abre él.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, juntarComoAntes, rejects } from '../../social/__tests__/supabaseHarness';
import { createRoom } from '../room';

let db;
let A, V, B, C;
let MUEBLE;

const call = (u, sql, args = []) => as(db, u, (q) => q(sql, args)).then((r) => Object.values(r[0])[0]);
const dar = (u, mueble, copias) => db.query('insert into piso_inventario (user_id, mueble, copias) values ($1, $2, $3) on conflict (user_id, mueble) do update set copias = excluded.copias', [u, mueble, copias]);
const copias = (u, mueble) => db.query('select copias from piso_inventario where user_id = $1 and mueble = $2', [u, mueble]).then((r) => r.rows[0]?.copias ?? 0);
const seguir = (u, otro) => as(db, u, (q) => q('insert into follows (followed) values ($1)', [otro]));
const porAbrir = (u) => call(u, 'select piso_regalos_por_abrir()');
// El límite de uno al día: se olvida el de ayer para seguir probando
const otroDia = () => db.query("update piso_regalos set creado = creado - interval '2 days'");

beforeAll(async () => {
  db = await createDatabase();
  const users = await createUsers(db, 8);
  // Seis por edificio (como antes de la 1.151): A y V, vecinos; B (amigo de A) y C (desconocido), en otro
  [A, V, , , , , B, C] = users;
  for (const [i, u] of users.entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lector ${i}`]));
    await as(db, u, (q) => q('select asignar_edificio()'));
    await as(db, u, (q) => q('insert into pisos (layout) values ($1::jsonb)', [JSON.stringify(createRoom())]));
    await call(u, 'select piso_mi_inventario()');
  }
  await juntarComoAntes(db, users);
  await seguir(A, B);
  await seguir(B, A);
  await seguir(A, C);
  MUEBLE = (await db.query("select id from piso_catalogo where rareza = 'comun' and saga is null and not piso_retirado(id) order by id limit 1")).rows[0].id;
  await dar(A, MUEBLE, 5);
}, 60000);

describe('a quién se regala', () => {
  it('a un amigo de otro edificio, sí; le llega envuelto y ya es suyo', async () => {
    expect(await call(A, 'select piso_puedo_regalar($1)', [B])).toBe(true);
    const antes = await copias(B, MUEBLE);
    await call(A, 'select piso_regalar($1, $2)', [B, MUEBLE]);
    expect(await copias(B, MUEBLE)).toBe(antes + 1);
    const envueltos = await porAbrir(B);
    expect(envueltos).toHaveLength(1);
    expect(envueltos[0]).toMatchObject({ de: A, alias: 'Lector 0', mueble: MUEBLE, acabado: null });
  });

  it('a quien sigues pero no te sigue, no', async () => {
    await otroDia();
    expect(await call(A, 'select piso_puedo_regalar($1)', [C])).toBe(false);
    expect(await rejects(call(A, 'select piso_regalar($1, $2)', [C, MUEBLE]))).toMatch(/amigo o a un vecino/);
  });

  it('a un vecino, como siempre', async () => {
    expect(await call(A, 'select piso_puedo_regalar($1)', [V])).toBe(true);
    await call(A, 'select piso_regalar($1, $2)', [V, MUEBLE]);
    expect(await porAbrir(V)).toHaveLength(1);
  });

  it('a un amigo bloqueado, no', async () => {
    await otroDia();
    await as(db, B, (q) => q('insert into blocks (blocked) values ($1)', [A]));
    expect(await call(A, 'select piso_puedo_regalar($1)', [B])).toBe(false);
    expect(await rejects(call(A, 'select piso_regalar($1, $2)', [B, MUEBLE]))).toMatch(/amigo o a un vecino/);
    // Bloquear deja de seguir en los dos sentidos: al desbloquear, vuelven a ser amigos solo si se siguen otra vez
    await as(db, B, (q) => q('delete from blocks where blocked = $1', [A]));
    expect(await call(A, 'select piso_puedo_regalar($1)', [B])).toBe(false);
    await seguir(A, B);
    await seguir(B, A);
    expect(await call(A, 'select piso_puedo_regalar($1)', [B])).toBe(true);
  });

  it('las reglas de siempre siguen: uno al día', async () => {
    await otroDia();
    await call(A, 'select piso_regalar($1, $2)', [B, MUEBLE]);
    expect(await rejects(call(A, 'select piso_regalar($1, $2)', [V, MUEBLE]))).toMatch(/regalo de hoy/);
  });
});

describe('abrirlo', () => {
  it('solo lo abre quien lo recibe, y una vez', async () => {
    const [primero] = await porAbrir(B);
    // A no puede abrir el de B
    await call(A, 'select piso_regalo_abrir($1)', [primero.id]);
    expect(await porAbrir(B)).toHaveLength(2);
    const quedan = await call(B, 'select piso_regalo_abrir($1)', [primero.id]);
    expect(quedan).toHaveLength(1);
    expect(await call(B, 'select piso_regalo_abrir($1)', [primero.id])).toHaveLength(1);
    // Abrirlo no cambia sus copias
    const antes = await copias(B, MUEBLE);
    await call(B, 'select piso_regalo_abrir($1)', [quedan[0].id]);
    expect(await porAbrir(B)).toEqual([]);
    expect(await copias(B, MUEBLE)).toBe(antes);
  });

  it('la tabla sigue sin poder leerse directamente', async () => {
    expect(await rejects(as(db, B, (q) => q('select * from piso_regalos')))).toMatch(/permission denied/);
  });

  it('el anónimo no puede llamar a nada de esto', async () => {
    for (const f of ['piso_puedo_regalar(uuid)', 'piso_regalos_por_abrir()', 'piso_regalo_abrir(bigint)', 'piso_regalar(uuid, text, text)']) {
      const { rows } = await db.query(`select has_function_privilege('anon', 'public.${f}', 'execute') as puede`);
      expect(rows[0].puede, f).toBe(false);
    }
  });
});
