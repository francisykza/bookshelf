import { it, expect } from 'vitest';
import { hydrate, reducer } from '../useLibrary';
import { cambiarPausa, planRetomado } from '../../domain/pausa';
import { semanaLectora } from '../../domain/semanaLectora';
import { currentBook } from '../../domain/books';
const today = '2026-03-27';
const plan = { start: 15, unit: 'pages', day: today, days: Array(7).fill(true), end: '2026-04-04' };
const data = () =>
  hydrate({
    version: 8,
    settings: { currentBookId: 'x' },
    books: [
      { id: 'x', title: 'Uno', status: 'reading', pageCount: 200, currentPage: 20, readingPlan: plan },
      { id: 'y', title: 'Dos', status: 'reading', trackBy: 'percent', currentPercent: 36.5 },
    ],
  });
it('mantiene historial y posición, suspende metas y persiste al recargar', () => {
  const s = data(),
    p = cambiarPausa(s, s.books[0], today);
  expect(p.progress).toBe(s.progress);
  expect(currentBook(p.books, p.settings).id).toBe('y');
  const reload = hydrate(JSON.parse(JSON.stringify(p)));
  expect(reload.books[0].pausedAt).toBe(today);
  expect(semanaLectora(reload.books, today).planned).toBe(0);
  const r = cambiarPausa(reload, reload.books[0], '2026-03-30');
  expect(r.books[0].currentPage).toBe(20);
  expect(r.books[0].readingPlan.end).toBe('2026-04-07');
  expect(semanaLectora(r.books, '2026-03-30').planned).toBe(1);
  expect(r.settings.currentBookId).toBe('x');
});
it('sin lecturas activas y al volver al ebook conserva el porcentaje', () => {
  const s = data(),
    p = cambiarPausa(s, s.books[0], today),
    q = cambiarPausa(p, p.books[1], today);
  expect(currentBook(q.books, q.settings)).toBeUndefined();
  expect(cambiarPausa(q, q.books[1], today).books[1].currentPercent).toBe(36.5);
  expect(cambiarPausa(q, p.books[1], today)).toBe(q);
});
it('mantiene la meta acumulada si vuelve el mismo día y limpia al abandonar', () => {
  const s = data(),
    p = cambiarPausa(s, s.books[0], today);
  expect(cambiarPausa(p, p.books[0], today).books[0].readingPlan).toEqual(plan);
  const r = reducer(p, { type: 'updateBook', id: 'x', patch: { status: 'abandoned' } });
  expect(r.books[0].pausedAt).toBeUndefined();
});
it('respeta días elegidos y no revive planes vencidos', () => {
  const b = { pausedAt: today, readingPlan: { ...plan, end: today, days: [false, false, false, false, true, false, false] } };
  expect(planRetomado(b, '2026-03-28').end).toBe('2026-04-03');
  expect(planRetomado({ ...b, pausedAt: '2026-03-28' }, '2026-04-01').end).toBe(today);
});
