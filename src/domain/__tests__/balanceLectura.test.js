import { it, expect } from 'vitest';
import { metaBalance } from '../balanceLectura';
const day = '2026-12-23';
const plan = { day, start: 180, unit: 'pages', end: '2026-12-30', days: Array(7).fill(true) };
const book = { pageCount: 340, currentPage: 190, readingPlan: plan };
const entry = { kind: 'read', date: day, unit: 'pages', from: 190, to: 195, delta: 5 };
it('usa la salida del día en registros parciales y conserva la meta superada', () => {
  expect(metaBalance(book, entry, day)).toEqual({ start: 180, target: 200, remaining: 5, progress: 75 });
  expect(metaBalance({ ...book, currentPage: 205 }, { ...entry, from: 205, to: 210 }, day)).toMatchObject({ progress: 100, remaining: 0, target: 200 });
});
it('parte de la posición previa cuando el plan es de otro día', () => {
  expect(metaBalance({ ...book, readingPlan: { ...plan, day: '2026-12-22' } }, entry, day)).toEqual({ start: 190, target: 209, remaining: 14, progress: 26 });
});
it('calcula décimas de punto sin dar por terminada una meta del 99,9 %', () => {
  const ebook = { trackBy: 'percent', currentPercent: 36.4, readingPlan: { ...plan, start: 36.4, unit: 'percent' } };
  expect(metaBalance(ebook, { ...entry, unit: 'percent', to: 39.5 }, day)).toEqual({ start: 36.4, target: 44.4, remaining: 4.9, progress: 39 });
  const largo = { pageCount: 2000, currentPage: 1, readingPlan: { ...plan, start: 0, end: day } };
  expect(metaBalance(largo, { ...entry, to: 1999 }, day)).toMatchObject({ progress: 99, remaining: 1 });
});
it('omite metas ausentes, aplazadas, de otro día y correcciones', () => {
  for (const b of [
    { ...book, readingPlan: null },
    { ...book, pausedAt: 123 },
    { ...book, readingPlan: { ...plan, restDate: day } },
  ])
    expect(metaBalance(b, entry, day)).toBeNull();
  for (const e of [
    { ...entry, date: '2026-12-22' },
    { ...entry, kind: 'correction' },
    { ...entry, to: null },
  ])
    expect(metaBalance(book, e, day)).toBeNull();
});
