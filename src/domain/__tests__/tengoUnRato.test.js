import { it, expect } from 'vitest';
import { metasPendientes, opcionesRato } from '../tengoUnRato';
const day = '2026-12-23';
const plan = { start: 180, day, unit: 'pages', days: [true, false, true, false, true, true, true], end: '2027-01-05' };
const a = { id: 'a', pageCount: 330, currentPage: 180, status: 'reading', readingPlan: plan };
const b = {
  id: 'b',
  trackBy: 'percent',
  currentPercent: 36.5,
  status: 'reading',
  readingPlan: { ...plan, start: 36.4, unit: 'percent', days: Array(7).fill(true), end: '2027-01-12' },
};
const log = [20, 21].flatMap((d) =>
  [a, b].map((x) => ({ date: '2026-12-' + d, bookId: x.id, minutes: 10, pages: x === a ? 10 : 0, unit: x.readingPlan.unit, delta: x === a ? 10 : 3 })),
);
it('elige la meta que mejor cabe y limita la proyección a la meta', () => {
  const m = metasPendientes([a, b], log, day);
  expect(opcionesRato(m, 20)[0]).toMatchObject({ book: a, target: 195, goalTime: 15, fits: true });
  expect(opcionesRato(m, 10)[0]).toMatchObject({ book: b, target: 395, goalTime: 10, fits: true });
  expect(opcionesRato(m, 45)[0].target).toBe(195);
});
it('si no cabe ninguna destaca la más cercana y no avanza por encima del ritmo', () => {
  const m = metasPendientes([a, b], log, day);
  expect(opcionesRato(m, 5).map((x) => x.target)).toEqual([380, 185]);
  expect(opcionesRato(m, 5)[0].fits).toBe(false);
});
it('descarta pausas, descansos, otros estados, planes vencidos y metas cumplidas', () => {
  for (const patch of [
    { pausedAt: day },
    { status: 'read' },
    { readingPlan: null },
    { readingPlan: { ...plan, restDate: day } },
    { readingPlan: { ...plan, end: '2026-12-22' } },
    { currentPage: 195 },
  ]) {
    expect(metasPendientes([{ ...a, ...patch }], log, day)).toEqual([]);
  }
});
it('no inventa un ritmo ni usa sesiones de otro ejemplar', () => {
  const m = metasPendientes([a], log.slice(1), day);
  expect(m[0].ritmo).toBeNull();
  expect(opcionesRato(m, 10)).toEqual([]);
});
it('conserva una meta parcial y el orden en empates', () => {
  const m = metasPendientes([{ ...a, currentPage: 185 }, b], log, day);
  expect(opcionesRato(m, 10).map((x) => x.target)).toEqual([195, 395]);
});
