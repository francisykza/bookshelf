import { describe, it, expect } from 'vitest';
import { ritmoLibro, prevision } from '../tiempoLectura';
const book = { id: 'a', pageCount: 330 };
const today = '2026-12-23';
const row = (day, extra = {}) => ({ bookId: 'a', date: '2026-12-' + day, unit: 'pages', pages: 15, minutes: 30, ...extra });
describe('Tiempo de lectura', () => {
  it('solo usa las cuatro últimas sesiones válidas y pondera por minutos', () => {
    const log = [
      row(22, { pages: 25, minutes: 40 }),
      row(19, { pages: 99 }),
      row(20, { pages: 5, minutes: 20 }),
      row(21),
      row(23),
      row(24),
      row(23, { minutes: 0 }),
      row(23, { kind: 'correction' }),
      row(23, { bookId: 'b' }),
      row(23, { active: false }),
      row(23, { pages: 0 }),
      row(23, { unit: 'percent', delta: 9 }),
    ];
    const ritmo = ritmoLibro(book, log, today);
    expect(ritmo).toEqual({ count: 4, amount: 60, minutes: 120 });
    expect(prevision(ritmo, 180, 330, 195, 20)).toEqual({ remaining: 300, goalTime: 30, target: 190 });
  });
  it('descarta la lectura anterior y horas ambiguas al releer', () => {
    const b = { ...book, pastReads: [{}], startedAt: '2026-12-21T12:00:00' };
    const log = [row(20), row(21), row(21, { createdAt: '2026-12-21T10:00:00' }), row(22)];
    expect(ritmoLibro(b, log, today)).toBeNull();
    expect(ritmoLibro(b, [...log, row(21, { createdAt: '2026-12-21T13:00:00' })], today)?.count).toBe(2);
  });
  it('trabaja en décimas para ebook y limita el avance al final', () => {
    const ritmo = ritmoLibro(
      { id: 'a' },
      [4.6, 4.5].map((delta) => row(20, { unit: 'percent', delta, pages: 0 })),
      today,
    );
    expect(prevision(ritmo, 545, 1000, 591, 10)).toEqual({ target: 560, remaining: 300, goalTime: 31 });
    expect(prevision(ritmo, 999, 1000, null, 45)).toEqual({ target: 1000, remaining: 1, goalTime: null });
  });
});
