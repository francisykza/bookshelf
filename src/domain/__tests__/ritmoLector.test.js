import { describe, it, expect } from 'vitest';
import { ritmoLector } from '../ritmoLector';
const today = new Date(2026, 11, 23);
const books = [{ id: 'a', pageCount: 150 }, { id: 'b' }];
const e = { bookId: 'a', date: '2026-12-23', pages: 8, minutes: 12 };
const run = (entries, weeks = 1) => ritmoLector(books, entries, weeks, today);
describe('Ritmo lector', () => {
  it('solo suma sesiones vigentes y cuenta fechas distintas', () => {
    const r = run([
      e,
      { ...e, minutes: null },
      { ...e, kind: 'correction' },
      { ...e, active: false },
      { ...e, bookId: 'z' },
      ...['2026-12-24', '2026-12-16', '2026-11-31', '2026-12-17'].map((date) => ({ ...e, date })),
    ]);
    expect(r.total).toMatchObject({ days: 2, sessions: 3, pages: 24, minutes: 24 });
    expect(r.timed).toBe(2);
    expect(r.days[2].sessions).toBe(2);
  });
  it('mantiene el redondeo y distingue los porcentajes sin total', () => {
    const p = { bookId: 'a', unit: 'percent', date: e.date, delta: 1 };
    const r = run([p, { ...p, date: '2026-12-22' }, { ...p, date: '2026-12-21', bookId: 'b' }]);
    expect(r.total).toMatchObject({ converted: 3, pages: 3, unknown: 1, sessions: 3 });
    expect(r.days.reduce((n, g) => n + g.pages, 0)).toBe(3);
    expect(r.days[0].known).toBe(false);
    expect(r.timed).toBe(0);
  });
  it('agrupa relecturas y respeta el límite de doce semanas', () => {
    const empty = run([], 12);
    expect(empty.total.days).toBe(0);
    expect(empty.dates).toHaveLength(84);
    const r = run([e, { ...e, date: '2026-12-16' }, { ...e, date: empty.dates[0] }, { ...e, date: '2026-09-30' }], 12);
    expect(r.days[2].days).toBe(2);
    expect(r.total.days).toBe(3);
  });
});
