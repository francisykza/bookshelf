import { it, expect } from 'vitest';
import { ultimaPagina } from '../ultimaPagina';
const today = '2026-04-04';
const book = { id: 'a', status: 'read', startedAt: '2026-04-02T10:00:00', finishedAt: '2026-04-03' };
const entry = { bookId: 'a', date: '2026-04-02', pages: 2, minutes: 5 };
it('solo resume libros terminados y no anticipa una fecha futura', () => {
  for (const patch of [{ status: 'reading' }, { finishedAt: '2026-04-05' }]) expect(ultimaPagina({ ...book, ...patch }, [], today)).toBeNull();
});
it('excluye correcciones, fechas fuera del ciclo y otros libros', () => {
  const log = [
    entry,
    { ...entry, minutes: undefined },
    ...[{ date: '2026-04-04' }, { date: '2026-04-01' }, { date: 'xxx' }, { bookId: 'b' }, { kind: 'correction' }].map((e) => ({ ...entry, ...e })),
  ];
  expect(ultimaPagina(book, log, today)).toMatchObject({ count: 2, minutes: 5 });
});
it('en relecturas exige hora fiable el primer día y no mezcla ciclos', () => {
  const second = { ...book, pastReads: [{ startedAt: '2026-02-01' }] };
  const log = [entry, { ...entry, createdAt: '2026-04-02T09:00:00' }, { ...entry, createdAt: '2026-04-02T13:00:00' }, { ...entry, date: '2026-04-03' }];
  expect(ultimaPagina(second, log, today).count).toBe(2);
  expect(ultimaPagina({ ...second, startedAt: null }, log, today).count).toBe(0);
});
it('no inventa fechas ni citas y admite porcentajes', () => {
  expect(
    ultimaPagina({ id: 'a', status: 'read', quotes: [{ text: '  ' }, { text: 'Sol' }] }, [{ ...entry, pages: 0, unit: 'percent', delta: 2 }], today),
  ).toEqual({ start: null, end: null, count: 1, minutes: 5, quotes: [{ text: 'Sol' }] });
});
