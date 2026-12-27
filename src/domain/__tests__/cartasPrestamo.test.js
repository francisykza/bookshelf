import { it, expect } from 'vitest';
import { conciliarCartas, recuperarDevuelto } from '../cartasPrestamo';
const c = { id: 'a', estado: 'activo', titulo: 'La luna', autor: 'Inés', paginas: 200, alias: 'Vera', inicio: '2026-12-01' };
const base = { books: [], settings: {}, progress: { readingLog: [{ bookId: 'visita-a', note: 'Mi lectura' }] } };
const close = { ...c, estado: 'cerrado', fin: '2026-12-27' };
it('Conserva notas, sesiones y progreso sin reabrir el préstamo ni guardar el alias', () => {
  expect(conciliarCartas(base, [{ ...c, estado: 'pendiente' }])).toBe(base);
  const s = conciliarCartas(base, [c]);
  expect(conciliarCartas(s, [c])).toBe(s);
  const own = { ...s.books[0], currentPage: 45, quotes: [{ text: 'Mi nota' }] };
  const read = { ...s, books: [own] };
  expect(conciliarCartas(read, [{ ...c, estado: 'devolucion' }])).toBe(read);
  const closed = conciliarCartas(read, [close]);
  expect(closed.books).toHaveLength(0);
  expect(closed.settings.devueltosLua).toEqual([own]);
  expect(closed.settings.viajesCerrados[0]).not.toHaveProperty('who');
  expect(closed.progress).toBe(base.progress);
  expect(conciliarCartas(closed, [close])).toBe(closed);
  expect(conciliarCartas(closed, [c])).toBe(closed);
  const restored = recuperarDevuelto(closed, own.id);
  expect(restored.books[0]).toMatchObject({ currentPage: 45, quotes: own.quotes });
  expect(restored.books[0]).not.toHaveProperty('cartaLua');
});
it('El ejemplar propio queda intacto si coinciden título y autor', () => {
  const b = { id: '1', title: 'La Luna', author: 'Ines', currentPage: 12 };
  const s = conciliarCartas({ ...base, books: [b] }, [c]);
  expect(s.books).toEqual([b]);
  expect(conciliarCartas(s, [close]).books[0]).toBe(b);
});
