import { it, expect } from 'vitest';
import { balanceLector } from '../balanceLector';
import { yearSummary, monthSummary } from '../monthSummary';
import { viajeLector } from '../../features/pasaporte/viajeLector';
import { hydrate, reducer } from '../../state/useLibrary';
import { sesionesVigentes, summarize } from '../reading';
const hoy = new Date(2026, 11, 17, 12);
const libro = {
  id: 'a',
  title: 'El faro',
  pageCount: 200,
  status: 'read',
  finishedAt: '2026-12-17',
  pastReads: [{ finishedAt: '2025-12-08' }, { finishedAt: '2026-12-14' }],
};
const e = { id: 's', date: '2026-12-17', bookId: 'a', unit: 'pages', pages: 24, active: true, kind: 'read' };
it('cada finalización cuenta una vez en el reto y el pasaporte distingue títulos', () => {
  const books = [libro];
  const b = balanceLector(books, [e], hoy);
  expect(b.readYear.map((l) => l.ciclo)).toEqual([2, 3]);
  expect(b.readYear.length).toBe(yearSummary({ books, log: [e] }, 2026, hoy).totals.finishedCount);
  expect(b.pagesYear).toBe(24);
  expect(viajeLector(books, [e], '2026-12-17').libros).toBe(1);
});
it('mantiene la lectura anterior durante la relectura y descarta finales sin fecha o futuros', () => {
  const b = { ...libro, status: 'reading', pastReads: [...libro.pastReads, {}, { finishedAt: '2026-12-18' }] };
  expect(balanceLector([b], [], hoy).readYear).toHaveLength(1);
  expect(monthSummary({ books: [b] }, '2026-12', hoy).finishedCount).toBe(1);
  expect(yearSummary({ books: [b] }, 2026, hoy).totals.finishedCount).toBe(1);
});
it('quitar un libro conserva la sesión sin sumar páginas ni racha', () => {
  const s = hydrate({ version: 6, books: [libro], progress: { readingLog: [e] } });
  const {
    books,
    progress: { readingLog: log },
  } = reducer(s, { type: 'removeBook', id: 'a' });
  expect(log).toEqual([e]);
  expect(balanceLector(books, log, hoy)).toMatchObject({ streak: 0, totalPages: 0, weekPages: 0, readYear: [] });
  expect(summarize(log, books).pages).toBe(0);
  expect(sesionesVigentes(books, log, '2026-12-17')).toEqual([]);
});
it('evita rachas con huecos cubiertos por libros eliminados, fechas falsas, correcciones o sesiones inactivas', () => {
  const log = [
    e,
    { ...e, date: '2026-12-16', bookId: 'b' },
    { ...e, date: '2026-12-15' },
    { ...e, date: '2026-12-16', kind: 'correction' },
    { ...e, date: '2026-12-16', active: false },
    { ...e, date: '2026-02-30' },
    { ...e, date: '2026-12-18' },
  ];
  expect(balanceLector([libro], log, hoy)).toMatchObject({ streak: 1, totalPages: 48, weekPages: 48 });
  expect(yearSummary({ books: [libro], log }, 2026, hoy).totals).toMatchObject({ pages: 48, days: 2, sessions: 2 });
});
it('convierte porcentajes con el total histórico y conserva el día sin inventar páginas cuando falta', () => {
  const books = [libro, { id: 'b', title: 'Sin total', pageCount: null }];
  const p = { ...e, pages: 0, unit: 'percent', active: undefined, delta: 10, total: 150 };
  const log = [p, { ...p, bookId: 'b', date: '2026-12-16', total: null }];
  expect(balanceLector(books, log, hoy)).toMatchObject({ streak: 2, totalPages: 15, weekPages: 15, weekPercent: 2 });
  expect(monthSummary({ books, log }, '2026-12', hoy)).toMatchObject({ pages: 15, days: 2, unknown: 1 });
});
it('redondea por mes y distingue el acumulado histórico del anual', () => {
  const log = ['2025-12-01', '2026-11-30', '2026-12-02', '2026-12-03'].map((date) => ({ ...e, date, unit: 'percent', total: 155, delta: 1, pages: 0 }));
  expect(balanceLector([libro], log, hoy)).toMatchObject({ pagesYear: 5, totalPages: 7 });
  expect(yearSummary({ books: [libro], log }, 2026, hoy).totals.pages).toBe(5);
});
