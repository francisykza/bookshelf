// 1.168 · El «me gusta» de las reseñas públicas y las sugerencias de Lectores (docs/qa/comunidad-amigos.md, bloque 3; migración
// supabase/migrations/20270104120000_lectores_destacados.sql; reglas de verdad en
// src/features/social/__tests__/lectoresDestacados.rls.test.js). Los «me gusta» de las reseñas que se ven a la vez se piden en una
// sola llamada. Sin la migración, no hay «me gusta» (el botón no sale) ni sugerencias, y lo demás sigue igual.
import { client, fail } from './community';

const rpc = async (nombre, args) => {
  const sb = await client();
  const { data, error } = await sb.rpc(nombre, args);
  fail(error);
  return data;
};

const sabidos = new Map(); // reseña → { total, mio } o null (no se puede ver)
const esperando = new Map(); // reseña → [resolve]
let sinMigracion = false;
let lote = null;

/** Vacía lo guardado (cambio de cuenta). */
export function olvidarMeGusta() {
  sabidos.clear();
  sinMigracion = false;
}

async function pedirLote() {
  const avisos = [...esperando.entries()];
  const ids = avisos.map(([id]) => id);
  esperando.clear();
  lote = null;
  try {
    for (let i = 0; i < ids.length; i += 100) {
      const trozo = ids.slice(i, i + 100);
      const filas = await rpc('resenas_megusta', { ids: trozo });
      const recibidos = new Map((filas ?? []).map((f) => [f.id, { total: Number(f.total) || 0, mio: Boolean(f.mio) }]));
      for (const id of trozo) sabidos.set(id, recibidos.get(id) ?? null);
    }
  } catch (e) {
    if (e?.code === 'unavailable' || e?.code === 'off') sinMigracion = true;
  }
  for (const [id, resolvers] of avisos) for (const r of resolvers) r(sinMigracion ? null : (sabidos.get(id) ?? null));
}

/** Los «me gusta» de una reseña: { total, mio }, o null si no hay (sin la migración o sin poder verla). */
export function pedirMeGusta(reviewId) {
  if (!reviewId || sinMigracion) return Promise.resolve(null);
  if (sabidos.has(reviewId)) return Promise.resolve(sabidos.get(reviewId));
  return new Promise((resolve) => {
    if (!esperando.has(reviewId)) esperando.set(reviewId, []);
    esperando.get(reviewId).push(resolve);
    lote ??= setTimeout(pedirLote, 30);
  });
}

/** Lo ya sabido, sin pedir nada (undefined si aún no se ha preguntado). */
export const meGustaSabido = (reviewId) => (sinMigracion ? null : sabidos.get(reviewId));

/** Dar o quitar tu «me gusta»: { megusta, total }. */
export async function darMeGusta(reviewId, dar) {
  const r = await rpc('resena_megusta', { resena: reviewId, dar });
  const nuevo = { total: Number(r?.total) || 0, mio: Boolean(r?.megusta) };
  sabidos.set(reviewId, nuevo);
  return nuevo;
}

/** Las sugerencias de Lectores: { resenas, cafes } (listas vacías sin la migración). */
export async function lectoresDestacados() {
  try {
    const d = await rpc('lectores_destacados');
    return { resenas: Array.isArray(d?.resenas) ? d.resenas : [], cafes: Array.isArray(d?.cafes) ? d.cafes : [] };
  } catch (e) {
    if (e?.code === 'unavailable') return { resenas: [], cafes: [], sinMigracion: true };
    throw e;
  }
}
