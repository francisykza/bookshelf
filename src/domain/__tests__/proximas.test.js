import { it, expect } from 'vitest';
import { proximas } from '../proximas';
import { withStatus } from '../books';
import { reducer } from '../../state/useLibrary';
const books = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, status: id === 'e' ? 'reading' : 'want', currentPage: 0, pageCount: 200 }));
const ids = ['a', 'b', 'c'];
const state = { books, settings: { nextReadingIds: ids, currentBookId: 'e' }, progress: { readingLog: [] } };
it('limita, deduplica y descarta ejemplares ausentes o ya empezados', () => {
  expect(proximas(books, ['b', 'b', 'x', 'e', 'c', 'a', 'd']).map((b) => b.id)).toEqual(['b', 'c', 'a']);
  expect(proximas(books, null)).toEqual([]);
});
it('ordenar no toca los libros ni la lectura actual', () => {
  const next = reducer(state, { type: 'proximas', change: { previous: ids, ids: ['b', 'a', 'c'] } });
  expect(next.books).toBe(books);
  expect(next.settings.currentBookId).toBe('e');
  expect(next.settings.nextReadingIds).toEqual(['b', 'a', 'c']);
});
it('inicia, conserva las demás lecturas y solo permite deshacer sin cambios posteriores', () => {
  const from = books[0],
    to = withStatus(from, 'reading');
  const next = reducer(state, { type: 'proximas', change: { previous: ids, ids: ['b', 'c'], from, to, current: 'a' } });
  expect(next.settings.currentBookId).toBe('a');
  expect(next.books[4]).toBe(books[4]);
  expect(next.books[0].startedAt).toBeTruthy();
  const undo = { type: 'proximas', change: { previous: next.settings.nextReadingIds, ids, from: to, to: from, current: 'e' } };
  expect(reducer(next, undo)).toEqual(state);
  const changed = reducer(next, { type: 'updateBook', id: 'a', patch: { currentPage: 12 } });
  expect(reducer(changed, undo)).toBe(changed);
});
it('quita de la lista los libros iniciados por otra vía o borrados', () => {
  const next = reducer(state, { type: 'updateBook', id: 'c', patch: { status: 'reading' } });
  expect(next.settings.nextReadingIds).toEqual(['a', 'b']);
  expect(reducer(next, { type: 'removeBook', id: 'b' }).settings.nextReadingIds).toEqual(['a']);
});
