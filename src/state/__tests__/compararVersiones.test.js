import { it, expect } from 'vitest';
import { comparar } from '../copias';
const b = { id: 'a', title: 'Puerto', status: 'reading', currentPage: 15, pageCount: 40 };
const plan = { day: '2026-12-23', end: '2026-12-31', days: Array(7).fill(true), start: 15, unit: 'pages' };
const diff = (a, c) => comparar({ books: [a] }, { books: [c] }, false, true);
it('Detecta descansos y pausas aunque la página sea idéntica', () => {
  const a = { ...b, readingPlan: plan };
  expect(diff(a, { ...a, readingPlan: { ...plan, restDate: plan.day } })[0].tipos).toContain('Plan de lectura');
  expect(diff(a, { ...a, pausedAt: plan.day })[0].tipos).toContain('Plan de lectura');
  expect(diff(a, { ...a, readingPlan: { ...plan } })).toEqual([]);
});
it('Separa las versiones y omite los textos de citas y reseñas', () => {
  const rows = diff({ ...b, currentPage: 18, review: 'secreto' }, { ...b, quotes: [{ text: 'secreto' }] });
  expect(rows[0].device.citas).toBe(1);
  expect(rows[0].cloud.currentPage).toBe(18);
  expect(JSON.stringify(rows)).not.toContain('secreto');
});
it('Distingue dos ediciones incluso si coinciden los títulos', () => {
  const rows = diff(b, { ...b, id: 'b' });
  expect(rows[0].device).toBeNull();
  expect(rows[1].cloud).toBeNull();
});
