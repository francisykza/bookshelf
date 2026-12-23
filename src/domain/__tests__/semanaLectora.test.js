import { it, expect } from 'vitest';
import { semanaLectora } from '../semanaLectora';
import { nuevoPlan, repartoPlan, fechaPlan } from '../planLectura';
import { withPosition } from '../books';
const today = '2026-12-29',
  end = fechaPlan(today, 14);
const a = { id: 'a', status: 'reading', currentPage: 180, pageCount: 330 },
  b = { id: 'b', status: 'reading', trackBy: 'percent', currentPercent: 36.5 };
const plan = (book, days = Array(7).fill(true)) => ({ ...book, readingPlan: nuevoPlan(book, end, days, today) });
it('mantiene siete días locales entre años y las metas de la ficha', () => {
  const books = [plan(a), plan(b)],
    { days } = semanaLectora(books, today);
  expect(days[6].date).toBe('2027-01-04');
  for (const [i, book] of books.entries())
    for (const [j, row] of repartoPlan(book, book.readingPlan, today).rows.slice(0, 7).entries()) expect(days[j].items[i]).toMatchObject(row);
  expect(days[0].items[1]).toMatchObject({ percent: true, target: 411, amount: 46 });
});
it('incluye avances parciales y metas cumplidas sin trasladar la siguiente meta a hoy', () => {
  const partial = withPosition(plan(a), 185, '2026-12-29T12:00:00Z');
  expect(semanaLectora([partial], today).days[0].items[0]).toMatchObject({ target: 191, amount: 6, done: false });
  const done = withPosition(partial, 200, '2026-12-29T12:01:00Z');
  const week = semanaLectora([done], today);
  expect(week.days[0].items).toHaveLength(1);
  expect(week.days[0].items[0].done).toBe(true);
  expect(week.days[1].items[0].target).toBe(210);
});
it('excluye planes inválidos, separa caducados y no inventa sesiones en días libres', () => {
  const valid = plan(a, [false, false, true, false, false, false, false]);
  const expired = plan(b);
  expired.readingPlan.end = '2026-12-27';
  const week = semanaLectora([valid, expired, b, { ...plan(b), status: 'abandoned' }, { ...a, readingPlan: {} }], today);
  expect(week.expired).toBe(1);
  expect(week.planned).toBe(2);
  expect(week.days.map((d) => d.items.length)).toEqual([0, 1, 0, 0, 0, 0, 0]);
});
it('la finalización se queda en el día en que se registra', () => {
  const finished = withPosition(plan(a), 330, '2026-12-29T12:00:00Z');
  expect(semanaLectora([finished], today).days[0].items[0].done).toBe(true);
  expect(semanaLectora([finished], '2026-12-30').planned).toBe(0);
});
