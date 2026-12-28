import { isbnKey, normalizeText, ownedMatch } from './bookSearch';

const edicion = (b) => (b.editionRef?.source === 'openlibrary' ? b.editionRef.id : b.editionKey);

export function librosAusentes(actuales, copia) {
  const ids = new Set(actuales.map((b) => b.id));
  const ediciones = new Set(actuales.map(edicion).filter(Boolean));
  const isbn = new Set(actuales.map((b) => isbnKey(b.isbn)).filter(Boolean));
  const titulos = new Map();
  for (const b of actuales) {
    const t = normalizeText(b.title);
    if (!titulos.has(t)) titulos.set(t, []);
    titulos.get(t).push(b);
  }
  return copia.filter(
    (b) =>
      !b.cartaLua && !ids.has(b.id) && !ediciones.has(edicion(b)) && !isbn.has(isbnKey(b.isbn)) && !ownedMatch(b, titulos.get(normalizeText(b.title)) ?? []),
  );
}

export function conLibroRecuperado(actual, libro) {
  if (!librosAusentes(actual.books, [libro]).length) throw new Error('El libro ya está en la biblioteca o pertenece a un préstamo temporal.');
  return { ...actual, books: [...actual.books, libro] };
}
