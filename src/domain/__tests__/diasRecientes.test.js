import { it, expect } from 'vitest';
import { ultimosSieteDias } from '../miDiaLector';
const books = [{ id: 'a' }];
const sesion = { date: '2026-12-29', bookId: 'a', pages: 5, minutes: 12, unit: 'pages' };
it('incluye ambos extremos del intervalo local y solo actividad vigente', () => {
  const dias = ultimosSieteDias(
    books,
    [
      sesion,
      { ...sesion, date: '2026-12-28' },
      { ...sesion, date: '2027-01-05' },
      { ...sesion, kind: 'correction' },
      { ...sesion, active: false },
      { ...sesion, bookId: 'b' },
      { ...sesion, date: '2027-01-04', minutes: null },
    ],
    '2027-01-04',
  );
  expect(dias).toHaveLength(7);
  expect(dias[0]).toMatchObject({ date: '2026-12-29', minutos: 12, sesiones: 1 });
  expect(dias.at(-1)).toMatchObject({ date: '2027-01-04', minutos: 0, sesiones: 1, sinTiempo: 1 });
  expect(dias.filter((d) => d.sesiones)).toHaveLength(2);
});
it.each(['2026-03-31', '2026-10-28', '2028-03-02'])('siete días naturales diferentes hasta %s', (today) => {
  const dias = ultimosSieteDias([], [], today);
  expect(new Set(dias.map((d) => d.date)).size).toBe(7);
  expect(dias.at(-1).date).toBe(today);
  expect(dias[0].date).toBe({ '2026-03-31': '2026-03-25', '2026-10-28': '2026-10-22', '2028-03-02': '2028-02-25' }[today]);
});
