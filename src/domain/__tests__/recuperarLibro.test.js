import { it, expect } from 'vitest';
import { librosAusentes, conLibroRecuperado } from '../recuperarLibro';
const libro = {
  id: 'a',
  title: 'El faro',
  author: 'Alba Lago',
  isbn: '0306406152',
  editionRef: { source: 'openlibrary', id: 'OL1M' },
  quotes: [{ text: 'Mi cita' }],
};
it('omite coincidencias de identidad, ISBN equivalente, edición y título con autor', () => {
  for (const b of [
    { id: 'a' },
    { isbn: '9780306406157' },
    { editionRef: libro.editionRef },
    { title: 'EL FÁRO', author: 'Lago, Alba' },
    { title: 'El faro' },
  ]) {
    expect(librosAusentes([b], [libro])).toEqual([]);
    expect(() => conLibroRecuperado({ books: [b] }, libro)).toThrow();
  }
});
it('permite homónimos de distinto autor y excluye fichas temporales', () => {
  expect(librosAusentes([{ title: 'El faro', author: 'Ana Gil' }], [libro, { ...libro, id: 'otro', cartaLua: 'c1' }])).toEqual([libro]);
});
it('solo añade una ficha sin importar ajustes, sesiones ni otra biblioteca', () => {
  const actual = { settings: { currentBookId: 'b' }, progress: { readingLog: [{ id: 'uno' }] }, books: [{ id: 'b', currentPage: 65 }] };
  const siguiente = conLibroRecuperado(actual, libro);
  expect(siguiente.books).toEqual([...actual.books, libro]);
  expect(siguiente.settings).toBe(actual.settings);
  expect(siguiente.progress).toBe(actual.progress);
  expect(actual.books).toHaveLength(1);
  expect(() => conLibroRecuperado(siguiente, libro)).toThrow();
});
