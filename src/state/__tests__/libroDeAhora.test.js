// 1.212 · El libro de ahora (Francisco, 6-12-2026: «En la biblioteca no sale la lectura que estas leyendo, sale siempre la misma
// aunque la cambies»): apuntar lectura de otro libro que lees, o empezarlo, lo hace el de ahora; reordenar la balda o
// valorarlo, no.
import { describe, expect, it } from 'vitest';
import { currentBook } from '../../domain/books';
import { hydrate, reducer } from '../useLibrary.jsx';

const book = (id, extra = {}) => ({ id, title: `Libro ${id}`, author: 'Autora', status: 'reading', totalPages: 300, currentPage: 10, updatedAt: '2026-12-01T10:00:00.000Z', ...extra });
const base = () => {
  const s = hydrate({ version: 99, books: [book('a'), book('b'), book('c', { status: 'pending' })] });
  return { ...s, settings: { ...s.settings, currentBookId: 'a' } };
};
const ahora = (s) => currentBook(s.books, s.settings)?.id;

describe('el libro de ahora', () => {
  it('apuntar la página de otro libro que lees lo hace el de ahora', () => {
    const s = reducer(base(), { type: 'setPage', id: 'b', page: 40, source: 'timer' });
    expect(s.settings.currentBookId).toBe('b');
    expect(ahora(s)).toBe('b');
  });

  it('registrar una lectura de otro libro también', () => {
    const entry = { id: 'e1', bookId: 'b', date: '2026-12-06', pages: 12, createdAt: '2026-12-06T09:00:00.000Z' };
    const s = reducer(base(), { type: 'logReading', entry });
    expect(s.progress.readingLog.some((e) => e.id === 'e1')).toBe(true);
    expect(s.settings.currentBookId).toBe('b');
  });

  it('empezar un pendiente (pasarlo a «leyendo») lo hace el de ahora', () => {
    const s = reducer(base(), { type: 'moveBook', id: 'c', status: 'reading', beforeId: null });
    expect(s.settings.currentBookId).toBe('c');
  });

  it('reordenar o editar uno que ya leías no cambia el de ahora', () => {
    expect(reducer(base(), { type: 'moveBook', id: 'b', status: 'reading', beforeId: 'a' }).settings.currentBookId).toBe('a');
    expect(reducer(base(), { type: 'updateBook', id: 'b', patch: { rating: 4 } }).settings.currentBookId).toBe('a');
  });

  it('apuntar en el que ya es el de ahora no toca nada más', () => {
    const s0 = base();
    const s = reducer(s0, { type: 'setPage', id: 'a', page: 50 });
    expect(s.settings).toBe(s0.settings);
  });
});
