// 1.184 · Los libros de ejemplo (docs/qa/app-intuitiva.md §6; Francisco, 1-12-2026, «Sí, así»). Quien empieza tiene 14 libros
// de ejemplo (`src/data/sampleBooks.js`, `source: 'sample'`) y unas lecturas apuntadas de ellos, para ver cómo queda todo. Se
// avisa en la estantería y «Empezar con los míos» los quita: solo los de ejemplo y lo que se apuntó de ellos, nunca nada tuyo.
// Puro, sin React ni almacenamiento (salvo `ejemplosDejados`, que mira el dispositivo).

export const esEjemplo = (book) => book?.source === 'sample';

/** Cuántos libros de ejemplo quedan. */
export const cuantosEjemplos = (books) => (books ?? []).filter(esEjemplo).length;

/** El estado de la biblioteca sin los libros de ejemplo ni sus lecturas; lo demás, igual (el mismo objeto si no había ninguno). */
export function sinEjemplos(state) {
  const fuera = new Set((state.books ?? []).filter(esEjemplo).map((b) => b.id));
  if (!fuera.size) return state;
  const s = state.settings ?? {};
  const log = state.progress?.readingLog ?? [];
  return {
    ...state,
    books: state.books.filter((b) => !fuera.has(b.id)),
    progress: { ...state.progress, readingLog: log.filter((e) => !fuera.has(e.bookId)) },
    settings: {
      ...s,
      ...(s.viajesCerrados ? { viajesCerrados: s.viajesCerrados.filter(v => !fuera.has(v.bookId)) } : null),
      ...(s.viajes ? { viajes: s.viajes.filter(v => !fuera.has(v.bookId)) } : null),
      ...(fuera.has(s.currentBookId) ? { currentBookId: null } : null),
      ...(fuera.has(s.roomFeaturedId) ? { roomFeaturedId: null } : null),
    },
  };
}

/** «Dejarlos por ahora»: el aviso de la estantería no vuelve a salir en este dispositivo. */
export const EJEMPLOS_KEY = 'bookshelf:ejemplos-dejados';
export function ejemplosDejados(storage = globalThis.localStorage) {
  try {
    return storage?.getItem(EJEMPLOS_KEY) === '1';
  } catch {
    return false;
  }
}
export function dejarEjemplos(storage = globalThis.localStorage) {
  try {
    storage?.setItem(EJEMPLOS_KEY, '1');
  } catch {
    // Sin almacenamiento, el aviso vuelve a salir la próxima vez: no pasa nada
  }
}
