import { it, expect } from 'vitest';
import { MISSIONS } from '../../../../domain/missions';
import { cartaSemanal } from '../cartaSemanal';
const hoy = '2026-12-31';
const libro = { id: 'a', status: 'reading', pageCount: 300, currentPage: 130 };
const plan = { day: hoy, end: '2027-01-11', start: 130, days: Array(7).fill(true), unit: 'pages' };
function carta(books, hechos = [], enSesion = false) {
  return cartaSemanal(
    { books, settings: { currentBookId: 'a' }, progress: { readingLog: [] } },
    hoy,
    MISSIONS.map((m) => ({ ...m, value: 0, done: hechos.includes(m.id) })),
    enSesion,
  );
}
it('diferencia la meta diaria de las 150 páginas semanales', () => {
  const c = carta([{ ...libro, readingPlan: plan }]);
  expect(c.ideas.pages.texto).toContain('15 páginas');
  expect(c.destacada.target).toBe(150);
});
it('respeta pausa y descanso', () => {
  const c = carta([
    { ...libro, pausedAt: hoy },
    { ...libro, id: 'b', readingPlan: { ...plan, restDate: hoy } },
  ]);
  expect(c.destacada).toBeUndefined();
});
it('mantiene la lectura del café durante una sesión', () => {
  const books = [libro, { ...libro, id: 'b', readingPlan: plan }];
  expect(carta(books).ideas.pages.book.id).toBe('b');
  expect(carta(books, [], true).ideas.pages.book.id).toBe('a');
});
it('sugiere terminar el ebook avanzado o guardar una cita sin inventar páginas', () => {
  const ebook = { ...libro, trackBy: 'percent', currentPercent: 89 };
  expect(carta([ebook]).destacada.id).toBe('finish');
  const c = carta([ebook], ['finish']);
  expect(c.destacada.id).toBe('quotes');
  expect(c.ideas.pages).toBeUndefined();
});
it('ofrece reseñar solo lecturas terminadas sin reseña', () => {
  const leido = { ...libro, status: 'read' };
  expect(carta([leido]).destacada.id).toBe('review');
  expect(carta([{ ...leido, review: 'Bien' }]).destacada).toBeUndefined();
  expect(carta([]).destacada).toBeUndefined();
});
