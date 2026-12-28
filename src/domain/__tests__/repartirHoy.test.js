import { it, expect } from 'vitest';
import { nuevoPlan, repartirHoy, repartoPlan } from '../planLectura';
import { semanaLectora } from '../semanaLectora';
import { withPosition } from '../books';
const today = '2026-12-23';
const plan = (fields = {}, days = '1010111', end = '2027-01-05') => {
  const b = { id: 'a', status: 'reading', currentPage: 180, pageCount: 330, ...fields };
  return {
    ...b,
    readingPlan: nuevoPlan(
      b,
      end,
      [...days].map((d) => d === '1'),
      today,
    ),
  };
};
it('Mueve solo la meta de hoy sin alterar los días habituales ni las otras lecturas', () => {
  const b = plan(),
    other = plan({ id: 'b' });
  const { plan: next, preview, amount } = repartirHoy(b, today);
  expect(amount).toBe(15);
  expect(next).toEqual({ ...b.readingPlan, restDate: today });
  expect(preview.rows[0]).toEqual({ date: '2026-12-25', target: 197, amount: 17 });
  expect(preview.rows.at(-1).target).toBe(330);
  expect(preview.rows.some((r) => r.date === '2026-12-30')).toBe(true);
  const moved = { ...b, readingPlan: next };
  expect(semanaLectora([moved, other], today).days[0].items.map((i) => i.book.id)).toEqual(['b']);
  expect(repartirHoy(moved, today).plan).toEqual(b.readingPlan);
  expect(repartoPlan(moved, next, '2026-12-24')).toEqual(repartoPlan(b, b.readingPlan, '2026-12-24'));
});
it('Solo distribuye el resto tras un registro parcial y no revierte lecturas al deshacer', () => {
  const b = withPosition(plan(), 187, today + 'T12:00:00Z');
  const result = repartirHoy(b, today);
  expect(result.amount).toBe(8);
  expect(result.preview.rows.reduce((n, x) => n + x.amount, 0)).toBe(143);
  const later = withPosition({ ...b, readingPlan: result.plan }, 191, today + 'T13:00:00Z');
  expect(repartoPlan(later, repartirHoy(later, today).plan, today).rows[0]).toMatchObject({ amount: 4, target: 195 });
});
it('Reparte décimas para eBook hasta el 100 % sin perder precisión', () => {
  const b = plan({ trackBy: 'percent', pageCount: null, currentPercent: 36.5 }, '1111111');
  const { preview, amount } = repartirHoy(b, today);
  expect(amount).toBe(46);
  expect(preview.rows[0]).toMatchObject({ target: 414, date: '2026-12-24' });
  expect(preview.rows.reduce((n, x) => n + x.amount, 0)).toBe(635);
  expect(preview.rows.at(-1).target).toBe(1000);
});
it('Protege pausas, descansos, metas cumplidas, vencidas o sin huecos y préstamos', () => {
  const b = plan();
  for (const x of [plan({ pausedAt: today }), plan({}, '1000000'), { ...b, currentPage: 195 }, plan({}, '1111111', today), plan({}, '1111111', '2026-12-22')])
    expect(repartirHoy(x, today).error).toBeTruthy();
  const loan = { bookId: b.id, side: 'in', due: '2027-01-04' };
  expect(repartirHoy(b, today, loan).error).toContain('devolución');
  expect(repartirHoy(b, today, { ...loan, due: '2027-01-05' }).plan).toBeTruthy();
});
it('Permite recuperar una lectura semanal sin otra meta visible en los próximos siete días', () => {
  const b = plan({}, '0010000');
  const moved = { ...b, readingPlan: repartirHoy(b, today).plan };
  expect(semanaLectora([moved], today).days.every((d) => !d.items.length)).toBe(true);
  expect(repartirHoy(moved, today).undo).toBe(true);
});
