import { it, expect } from 'vitest';
import { fechaPlan, nuevoPlan, repartoPlan, planValido } from '../planLectura';
import { startReread, withPosition, withTracking } from '../books';
const today = '2026-12-23',
  book = { id: 'a', status: 'reading', pageCount: 330, currentPage: 180, trackBy: 'pages' },
  days = [true, false, true, false, true, true, true];
const plan = nuevoPlan(book, fechaPlan(today, 14), days, today);
it('reparte hasta el final en fechas locales, incluso al cambiar de año', () => {
  expect(plan.end).toBe('2027-01-05');
  const { rows } = repartoPlan(book, plan, today);
  expect(rows.length).toBe(10);
  expect(rows[0].target).toBe(195);
  expect(rows.at(-1)).toMatchObject({ date: '2027-01-04', target: 330 });
  expect(fechaPlan('2028-02-28', 2)).toBe('2028-02-29');
});
it('mantiene la meta de hoy con registros parciales y reparte lo pendiente al avanzar o descansar', () => {
  const partial = withPosition({ ...book, readingPlan: plan }, 190, new Date(2026, 11, 23, 12).toISOString());
  expect(repartoPlan(partial, plan, today).rows[0]).toMatchObject({ target: 195, amount: 5 });
  const ahead = withPosition(partial, 205, new Date(2026, 11, 23, 15).toISOString());
  const next = repartoPlan(ahead, plan, today);
  expect(next.completed).toBe(true);
  expect(next.rows[0].date).toBe('2026-12-25');
  expect(next.rows[0].target).toBe(219);
  const missed = repartoPlan(partial, plan, '2026-12-26');
  expect(missed.rows[0].target).toBe(208);
  const second = withPosition(partial, 198, new Date(2026, 11, 26, 10).toISOString());
  expect(repartoPlan(second, second.readingPlan, '2026-12-26').rows[0].target).toBe(208);
});
it('conserva exactamente el avance en décimas y evita sesiones vacías', () => {
  for (const currentPercent of [36.5, 99.9, 0, 85.4])
    for (const n of [1, 7, 30, 365]) {
      const b = { ...book, currentPercent, trackBy: 'percent', pageCount: null };
      const r = repartoPlan(
        b,
        nuevoPlan(
          b,
          fechaPlan(today, n),
          days.map(() => true),
          today,
        ),
        today,
      );
      expect(r.rows.at(-1).target).toBe(1000);
      expect(r.rows.every((x) => x.amount > 0)).toBe(true);
      expect(r.rows.reduce((v, x) => v + x.amount, r.current)).toBe(1000);
    }
});
it('adapta cambios de unidad y no reutiliza el plan de una lectura terminada', () => {
  const b = withTracking({ ...book, readingPlan: plan }, 'percent');
  expect(repartoPlan(b, plan, today).percent).toBe(true);
  expect(startReread({ ...book, status: 'read', readingPlan: plan }).readingPlan).toBeNull();
});
it('rechaza fechas inválidas, vencidas o sin días elegibles', () => {
  expect(planValido({ end: [today], days })).toBe(false);
  expect(planValido({ end: '2026-02-30', days })).toBe(false);
  expect(repartoPlan(book, plan, '2027-01-06').error).toBeTruthy();
  expect(repartoPlan(book, { ...plan, days: days.map(() => false) }, today).error).toBeTruthy();
});
