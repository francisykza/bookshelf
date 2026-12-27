// La lista solo guarda identificadores privados, nunca modifica la posición pública de un libro.
export function proximas(books, ids) {
  if (!Array.isArray(ids) || !ids.length) return [];
  const wanted = new Set(ids);
  const byId = new Map();
  for (const b of books) if (b.status === 'want' && wanted.has(b.id)) byId.set(b.id, b);
  return [...wanted]
    .filter((id) => byId.has(id))
    .slice(0, 3)
    .map((id) => byId.get(id));
}

export function limpiarProximas(state) {
  const ids = state.settings?.nextReadingIds;
  if (!ids?.length) return state;
  const valid = proximas(state.books, ids).map((b) => b.id);
  if (valid.length === ids.length) return state;
  return { ...state, settings: { ...state.settings, nextReadingIds: valid } };
}

// Inicio y deshacer son atómicos. Si cambió el libro o la selección, no se pisa la edición posterior.
export function aplicarLista(state, { previous, ids, from, to, current }) {
  if (state.settings.nextReadingIds !== previous) return state;
  if (from && (!state.books.includes(from) || from.id !== to.id)) return state;
  if (from?.status === 'reading' && state.settings.currentBookId !== from.id) return state;
  const books = from ? state.books.map((b) => (b === from ? to : b)) : state.books;
  if (proximas(books, ids).length !== ids.length) return state;
  return { ...state, books, settings: { ...state.settings, nextReadingIds: ids, ...(from ? { currentBookId: current } : {}) } };
}
