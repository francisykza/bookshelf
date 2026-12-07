// 1.223 · La búsqueda semanal: los libros sin portada (o con una que no carga) y con ISBN se vuelven a buscar solos una vez a la
// semana, unos pocos cada día, y solo por su ISBN. Si aparece la portada de SU edición, se pone (y se avisa); la de otra edición
// nunca se pone sola. Cuándo se buscó cada libro se apunta en este dispositivo, no en el libro: buscar no cambia la biblioteca.
import { isbnKey } from '../../domain/bookSearch';
import { buscarPortadaDeEdicion } from '../../services/portadas';

export const SEMANA_MS = 7 * 24 * 60 * 60 * 1000;
/** Como mucho tantos libros al día: Google Books sin clave tiene una cuota compartida. */
export const POR_DIA = 5;
/** Y como mucho tantas portadas comprobadas al día (cargar una imagen para ver si existe también cuesta). */
const COMPROBAR = 20;
/** Las que pueden no existir: ninguna, o la de Open Library por ISBN que ponen las importaciones (`?default=false`, 404 si no hay). */
export const dudosa = (b) => !b.cover || /covers\.openlibrary\.org\/b\/isbn\/.*default=false/.test(b.cover);
const CLAVE = 'bookshelf:portadas-buscadas';

export function leerBuscadas(storage = globalThis.localStorage) {
  try {
    return JSON.parse(storage?.getItem(CLAVE) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function apuntarBuscada(id, cuando, storage = globalThis.localStorage) {
  try {
    const todas = leerBuscadas(storage);
    todas[id] = cuando;
    storage?.setItem(CLAVE, JSON.stringify(todas));
  } catch {
    // Sin sitio en este dispositivo: se volverá a buscar antes, nada más
  }
}

/**
 * Los que tocan hoy: con ISBN, que no se buscaron en la última semana (los nunca buscados, primero) y que no tienen su portada
 * puesta a mano (`coverOrigen`): una foto o una elegida no se cambia sola. Si ya tienen dirección de portada, `sinPortada`
 * decide si de verdad falta (no carga).
 */
export function candidatos(books, buscadas, ahora = Date.now()) {
  return books
    .filter((b) => isbnKey(b.isbn) && !b.coverOrigen && dudosa(b))
    .filter((b) => !buscadas[b.id] || ahora - Date.parse(buscadas[b.id]) >= SEMANA_MS)
    .sort((a, b) => (buscadas[a.id] ?? '').localeCompare(buscadas[b.id] ?? ''));
}

/**
 * Una pasada: busca la portada de su edición de hasta POR_DIA libros que no la tienen. Devuelve los libros a los que se les ha
 * puesto ([{ id, title, cover }]); quien llama guarda el cambio y avisa.
 *   sinPortada(book) → Promise<boolean>: si a ese libro le falta la portada (sin dirección, o no carga).
 *   carga(url) → Promise<boolean>: si la portada encontrada se ve de verdad.
 */
export async function buscarSemanal(books, { sinPortada, carga, buscar = buscarPortadaDeEdicion, storage = globalThis.localStorage, ahora = Date.now(), signal } = {}) {
  const buscadas = leerBuscadas(storage);
  const puestas = [];
  let hechos = 0;
  let mirados = 0;
  for (const b of candidatos(books, buscadas, ahora)) {
    if (hechos >= POR_DIA || mirados >= COMPROBAR || signal?.aborted) break;
    mirados += 1;
    // Mirado hoy, tenga o no portada: no se vuelve a mirar hasta dentro de una semana
    apuntarBuscada(b.id, new Date(ahora).toISOString(), storage);
    if (!(await sinPortada(b))) continue;
    hechos += 1;
    const encontrada = await buscar(b, { signal }).catch(() => null);
    if (encontrada?.url && encontrada.url !== b.cover && (await carga(encontrada.url))) puestas.push({ id: b.id, title: b.title, cover: encontrada.url });
  }
  return puestas;
}
