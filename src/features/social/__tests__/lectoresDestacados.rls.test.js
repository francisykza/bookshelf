// 1.168 · El buscador de gente (docs/qa/comunidad-amigos.md, bloque 3), en un Postgres real (PGlite) con todas las migraciones:
// un «me gusta» por persona en las reseñas públicas (nunca en la tuya, ni en una que no puedes ver) y las sugerencias de Lectores,
// por «me gusta» recibidos en 30 días y por el nivel del café, de toda la comunidad, sin bloqueos ni quien la tiene apagada.
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDatabase, createUsers, rejects } from './supabaseHarness';

let db;
let A, B, C, D, E;
const rbs = {};

const call = (u, sql, args = []) => as(db, u, (q) => q(sql, args)).then((r) => Object.values(r[0])[0]);
const megusta = (u, resena, dar = true) => call(u, 'select resena_megusta($1, $2)', [resena, dar]);
const destacados = (u) => call(u, 'select lectores_destacados()');
const obra = (u, titulo) => as(db, u, (q) => q("insert into works (kind, title, author) values ('local', $1, 'Autora') returning id", [titulo])).then((r) => r[0].id);
const resena = async (u, titulo) => {
  const w = await obra(u, titulo);
  return (await as(db, u, (q) => q("insert into public_reviews (work_id, rating_quarters, body) values ($1, 16, 'Me encantó') returning id", [w])))[0].id;
};

beforeAll(async () => {
  db = await createDatabase(Infinity);
  [A, B, C, D, E] = await createUsers(db, 5);
  for (const [i, u] of [A, B, C, D, E].entries()) {
    await as(db, u, (q) => q("insert into profiles (alias, avatar_id, community_enabled) values ($1, 'gato-lector', true)", [`Lector ${i}`]));
  }
  rbs.B = await resena(B, 'Circe');
  rbs.C = await resena(C, 'Rebeca');
  rbs.A = await resena(A, 'Drácula');
  // Cafés: B nivel 3, C nivel 2, D nivel 4 (A y E no abren)
  for (const u of [B, C, D]) {
    await call(u, 'select asignar_edificio()');
    await call(u, 'select cafe_mio()');
    await call(u, 'select cafe_inaugurar($1)', ['Taza y Lomo']);
  }
  await db.query('update cafe_locales set nivel = 3, reputacion = 2000 where user_id = $1', [B]);
  await db.query('update cafe_locales set nivel = 2, reputacion = 900 where user_id = $1', [C]);
  await db.query('update cafe_locales set nivel = 4, reputacion = 5000 where user_id = $1', [D]);
}, 90000);

describe('el «me gusta» de una reseña', () => {
  it('uno por persona: darlo dos veces cuenta uno, y se puede quitar', async () => {
    expect(await megusta(A, rbs.B)).toEqual({ megusta: true, total: 1 });
    expect(await megusta(A, rbs.B)).toEqual({ megusta: true, total: 1 });
    expect(await megusta(D, rbs.B)).toEqual({ megusta: true, total: 2 });
    expect(await megusta(D, rbs.B, false)).toEqual({ megusta: false, total: 1 });
  });

  it('nunca a tu propia reseña ni a una que no puedes ver', async () => {
    expect(await rejects(megusta(A, rbs.A))).toMatch(/tu propia reseña/);
    await as(db, C, (q) => q('insert into blocks (blocked) values ($1)', [E]));
    expect(await rejects(megusta(E, rbs.C))).toMatch(/ya no está disponible/);
    await as(db, C, (q) => q('delete from blocks where blocked = $1', [E]));
  });

  it('sin la comunidad activada, no se da', async () => {
    await as(db, E, (q) => q('update profiles set community_enabled = false where user_id = auth.uid()'));
    expect(await rejects(megusta(E, rbs.B))).toMatch(/Activa la comunidad/);
    await as(db, E, (q) => q('update profiles set community_enabled = true where user_id = auth.uid()'));
  });

  it('varias a la vez: cuántos tiene cada una y si es tuyo; las que no ves no salen', async () => {
    await megusta(E, rbs.C);
    const l = await call(A, 'select resenas_megusta($1)', [[rbs.B, rbs.C, rbs.A]]);
    const de = Object.fromEntries(l.map((x) => [x.id, x]));
    expect(de[rbs.B]).toMatchObject({ total: 1, mio: true });
    expect(de[rbs.C]).toMatchObject({ total: 1, mio: false });
    expect(de[rbs.A]).toMatchObject({ total: 0, mio: false });
    await as(db, A, (q) => q('insert into blocks (blocked) values ($1)', [C]));
    expect((await call(A, 'select resenas_megusta($1)', [[rbs.C]]))).toEqual([]);
    await as(db, A, (q) => q('delete from blocks where blocked = $1', [C]));
  });

  it('la tabla no se lee ni se escribe directamente, y el anónimo no llama a nada', async () => {
    expect(await rejects(as(db, A, (q) => q('select * from public_review_likes')))).toMatch(/permission denied/);
    expect(await rejects(as(db, A, (q) => q('insert into public_review_likes (review_id, user_id) values ($1, $2)', [rbs.C, A])))).toMatch(/permission denied/);
    for (const f of ['resena_megusta(uuid, boolean)', 'resenas_megusta(uuid[])', 'lectores_destacados()', 'resena_visible(uuid)']) {
      const { rows } = await db.query(`select has_function_privilege('anon', 'public.${f}', 'execute') as puede`);
      expect(rows[0].puede, f).toBe(false);
    }
    const { rows } = await db.query(`select has_function_privilege('authenticated', 'public.resena_visible(uuid)', 'execute') as puede`);
    expect(rows[0].puede).toBe(false);
  });
});

describe('las sugerencias de Lectores', () => {
  it('reseñas más valoradas: por «me gusta» de los últimos 30 días, sin ti, con su reseña y si le sigues', async () => {
    // C: 2 (A y E); B: 1 (A)
    await megusta(A, rbs.C);
    const d = await destacados(D);
    expect(d.resenas.map((x) => x.user_id)).toEqual([C, B]);
    expect(d.resenas[0]).toEqual({ user_id: C, alias: 'Lector 2', avatar_id: 'gato-lector', megusta: 2, titulo: 'Rebeca', sigo: false });
    // A no se ve a sí misma, aunque nadie le haya dado «me gusta»
    expect((await destacados(C)).resenas.map((x) => x.user_id)).toEqual([B]);
    // Seguir se refleja
    await as(db, D, (q) => q('insert into follows (followed) values ($1)', [B]));
    expect((await destacados(D)).resenas.find((x) => x.user_id === B).sigo).toBe(true);
  });

  it('los «me gusta» de hace más de 30 días ya no cuentan', async () => {
    await db.query("update public_review_likes set created_at = now() - interval '31 days' where review_id = $1", [rbs.C]);
    expect((await destacados(D)).resenas.map((x) => x.user_id)).toEqual([B]);
    await db.query("update public_review_likes set created_at = now() where review_id = $1", [rbs.C]);
  });

  it('mejores cafés: por nivel y reputación, solo inaugurados y nunca el tuyo', async () => {
    const d = await destacados(A);
    expect(d.cafes.map((x) => x.user_id)).toEqual([D, B, C]);
    expect(d.cafes[0]).toEqual({ user_id: D, alias: 'Lector 3', avatar_id: 'gato-lector', cafe: 'Taza y Lomo', nivel: 4, reputacion: 5000, sigo: false });
    expect((await destacados(D)).cafes.map((x) => x.user_id)).toEqual([B, C]);
  });

  it('sin bloqueos, sin quien apaga la comunidad y sin cuentas borradas', async () => {
    await as(db, A, (q) => q('insert into blocks (blocked) values ($1)', [D]));
    expect((await destacados(A)).cafes.map((x) => x.user_id)).toEqual([B, C]);
    await as(db, A, (q) => q('delete from blocks where blocked = $1', [D]));
    await as(db, C, (q) => q('update profiles set community_enabled = false where user_id = auth.uid()'));
    const d = await destacados(A);
    expect(d.resenas.map((x) => x.user_id)).not.toContain(C);
    expect(d.cafes.map((x) => x.user_id)).not.toContain(C);
    await as(db, C, (q) => q('update profiles set community_enabled = true where user_id = auth.uid()'));
    // Una reseña retirada deja de contar
    await as(db, C, (q) => q("update public_reviews set status = 'withdrawn' where user_id = auth.uid()"));
    expect((await destacados(D)).resenas.map((x) => x.user_id)).toEqual([B]);
  });

  it('quien no tiene la comunidad activada recibe las listas vacías', async () => {
    await as(db, E, (q) => q('update profiles set community_enabled = false where user_id = auth.uid()'));
    expect(await destacados(E)).toEqual({ resenas: [], cafes: [] });
  });
});
