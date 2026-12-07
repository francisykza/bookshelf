// Banco de pruebas de autorización (SPEC §25.0): un Postgres 17 real embebido (PGlite) con lo mínimo de Supabase
// —`auth.users`, `auth.uid()` leyendo la identidad de la petición y los roles `anon` y `authenticated`— para
// aplicar el esquema y las migraciones tal cual y probar las peticiones directas cuenta contra cuenta.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const ROOT = join(import.meta.dirname, '..', '..', '..', '..');

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  -- 1.223 · Lo mínimo del almacén de archivos de Supabase (storage): sus dos tablas, con RLS como allí, y storage.foldername
  create schema storage;
  create table storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text, owner uuid default auth.uid(), created_at timestamptz default now(), unique (bucket_id, name));
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema storage to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
  grant select on storage.buckets to anon, authenticated;
  grant execute on function storage.foldername(text) to anon, authenticated;
`;

/** Base de datos con el esquema base y las migraciones indicadas (por prefijo de nombre, en orden). */
/**
 * La reestructuración de muebles (9-11-2026) cierra los sobres y lo retirado no se compra ni se mueve. Las pruebas de
 * esas reglas (para cuando se reabran) cargan todo menos esta migración, con `{ sin: [REFORMA_MUEBLES] }`; la reforma
 * se prueba en edificio/__tests__/reforma.rls.test.js.
 */
export const REFORMA_MUEBLES = '20261123120000_muebles_reforma.sql';
/** 1.198 · La Lonja, cerrada por ahora: sus pruebas (para cuando se rescate) cargan todo menos esta migración. */
export const LONJA_CERRADA = '20270113120000_lonja_cerrada.sql';

export async function createDatabase(upTo = Infinity, { sin = [] } = {}) {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  await db.exec(readFileSync(join(ROOT, 'supabase', 'schema.sql'), 'utf8'));
  const dir = join(ROOT, 'supabase', 'migrations');
  const files = readdirSync(dir).filter((f) => f.endsWith('.sql') && !sin.includes(f)).sort();
  for (const [i, f] of files.entries()) if (i < upTo) await db.exec(readFileSync(join(dir, f), 'utf8'));
  // Desde la 1.106 la tienda pregunta si un mueble está retirado: sin la reforma, nada lo está
  if (sin.includes(REFORMA_MUEBLES)) await db.exec("create or replace function public.piso_retirado(mueble text) returns boolean language sql immutable set search_path = '' as $$ select false $$");
  return db;
}

/** Crea usuarios en `auth.users` (como lo haría Supabase Auth) y devuelve sus ids. */
export async function createUsers(db, n) {
  const ids = [];
  for (let i = 0; i < n; i += 1) {
    const { rows } = await db.query('insert into auth.users (id) values (gen_random_uuid()) returning id');
    ids.push(rows[0].id);
  }
  return ids;
}

/**
 * Ejecuta `fn(q)` con la identidad de `userId` (rol `authenticated`), o como `anon` si `userId` es null, igual que
 * una petición directa a la API con ese token. `q(sql, params)` devuelve las filas. Vuelve después a superusuario.
 */
export async function as(db, userId, fn) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId ?? '']);
  await db.exec(`set role ${userId ? 'authenticated' : 'anon'}`);
  try {
    return await fn(async (sql, params) => (await db.query(sql, params)).rows);
  } finally {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
  }
}

/**
 * Desde la 1.151 cada cuenta estrena su propio edificio y los vecinos se juntan con llaves. Las pruebas escritas con el reparto
 * de antes (los seis primeros juntos, la séptima en otro) lo recuperan con esto, como superusuario: de seis en seis, cada grupo
 * en el edificio del primero, con las puertas en orden. Llamarlo después de `asignar_edificio` de todas.
 */
export async function juntarComoAntes(db, users) {
  const puertas = ['1A', '1B', '2A', '2B', '3A', '3B'];
  for (let g = 0; g < users.length; g += 6) {
    const grupo = users.slice(g, g + 6);
    const { rows } = await db.query('select edificio from edificio_vecinos where user_id = $1', [grupo[0]]);
    if (!rows.length) continue;
    for (const u of grupo) await db.query('delete from edificio_vecinos where user_id = $1', [u]);
    for (const [i, u] of grupo.entries()) await db.query('insert into edificio_vecinos (user_id, edificio, puerta) values ($1, $2, $3)', [u, rows[0].edificio, puertas[i]]);
  }
}

/** ¿Falla la operación? (devuelve el mensaje, o null si no ha fallado) */
export async function rejects(promise) {
  try {
    await promise;
    return null;
  } catch (e) {
    return e.message;
  }
}
