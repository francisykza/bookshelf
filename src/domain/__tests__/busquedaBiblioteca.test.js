import { it, expect } from 'vitest';
import { filterLibrary, sugerenciasBiblioteca as propuestas } from '../library';
const sugerenciasBiblioteca = (books, query) => propuestas(books,query).map(p=>p.texto);
const books = [
  { id: 1, title: 'La canción del puerto', author: 'Vera del Mar', status: 'read', isbn: '0-306-40615-2' },
  { id: 2, title: 'Vera y la luz', author: 'Inés Puerto', status: 'want' },
  { id: 3, title: 'Luna llena', author: 'Lola Mar', status: 'reading' },
];
const buscar = (query) => filterLibrary(books, { query }).map((b) => b.id);
it('permite limitar por autor y título y conservar el orden', () => {
  expect(buscar('Vera')).toEqual([1, 2]);
  expect(buscar('AUTOR: Vera')).toEqual([1]);
  expect(buscar('título: vera')).toEqual([2]);
  expect(buscar('titulo : puerto cancion')).toEqual([1]);
  expect(buscar('Vera canción')).toEqual([1]);
  expect(buscar('ISBN 9780306406157')).toEqual([1]);
  expect(buscar('autor: puerto')).toEqual([2]);
});
it('propone una sola errata, con inserción, supresión, sustitución o intercambio', () => {
  for (const palabra of ['cancionm', 'cancionx', 'canion', 'cancian', 'cancoin']) {
    expect(sugerenciasBiblioteca(books, palabra + ' vera')).toContain('canción vera');
  }
  expect(sugerenciasBiblioteca(books, 'autor: puetro')).toEqual(['autor: Puerto']);
  expect(sugerenciasBiblioteca(books.slice(1), 'cancoin')).toEqual([]);
});
it('no modifica automáticamente números, códigos, palabras breves o dos erratas', () => {
  for (const q of ['9780306406158', 'ISBN 0-306-40615-1', 'cancoin 2', 'ver', 'puetro cancoin', 'vera', ''])
    expect(sugerenciasBiblioteca(books, q)).toEqual([]);
  expect(buscar('cancoin')).toEqual([]);
});
it('actualiza el índice al editar y limita las sugerencias a tres distintas', () => {
  expect(buscar('cancion')).toEqual([1]);
  expect(filterLibrary([{ ...books[0], title: 'Otra obra' }], { query: 'cancion' })).toHaveLength(0);
  expect(
    sugerenciasBiblioteca(
      ['pato', 'pato', 'palo', 'paso', 'paro'].map((title) => ({ title })),
      'pazo',
    ),
  ).toEqual(['pato', 'palo', 'paso']);
});
