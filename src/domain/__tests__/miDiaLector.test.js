import { it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { diaLector, paisajeDia, progresoMeta, siguienteMeta } from '../miDiaLector';
const today = '2026-12-28',
  books = [{ id: 'a', pageCount: 100 }, { id: 'b', trackBy: 'percent' }];
const sesion = { date: today, bookId: 'a', pages: 5, minutes: 10, unit: 'pages' };
it('agrupa lecturas reales de hoy sin duplicar libros ni contar correcciones', () => {
  const d = diaLector(
    books,
    [
      sesion,
      { ...sesion, minutes: null },
      { ...sesion, kind: 'correction' },
      { ...sesion, active: false },
      { ...sesion, bookId: 'b', unit: 'percent', delta: 1.5, pages: 0, to: 38 },
      { ...sesion, bookId: 'fuera' },
      { ...sesion, date: '2026-12-29' },
      { ...sesion, date: '2026-12-27' },
    ],
    today,
  );
  expect(d).toMatchObject({ minutos: 20, sesiones: 3, sinTiempo: 1 });
  expect(d.grupos.map((g) => [g.pages, g.puntos, g.minutos])).toEqual([
    [10, 0, 10],
    [0, 15, 10],
  ]);
});
it('mantiene los porcentajes de cada libro por separado y admite un día vacío', () => {
  expect(diaLector(books, [], today).grupos).toEqual([]);
  const d = diaLector(
    books,
    books.map((b, i) => ({ bookId: b.id, date: today, unit: 'percent', delta: i + 1, to: 50 })),
    today,
  );
  expect(d.grupos.map((g) => g.puntos)).toEqual([10, 20]);
});
it('mide el avance diario y no la fracción del libro terminada', () => {
  const m = { book: { readingPlan: { start: 36.5, day: today, unit: 'percent' } }, current: 380, target: 395, percent: true };
  expect(progresoMeta(m, today)).toBe(50);
  expect(progresoMeta(m, '2026-12-29')).toBe(0);
  expect(progresoMeta({ ...m, done: true }, today)).toBe(100);
});
it('solo sugiere metas pendientes y no inventa tiempos', () => {
  const m = { book: books[0], current: 10, target: 15 };
  expect(siguienteMeta([{ ...m, done: true }], [], today)).toBeNull();
  expect(siguienteMeta([m], [], today).minutos).toBeUndefined();
  const otra = { book: books[1], current: 300, target: 400, percent: true };
  const digital = { ...sesion, bookId: 'b', unit: 'percent', pages: 0, delta: 2 };
  const log = [digital, sesion, digital, sesion].map((e, i) => ({ ...e, id: String(i) }));
  expect(siguienteMeta([otra, m], log, today)).toMatchObject({ book: books[0], minutos: 10 });
});
it('selecciona las ocho ilustraciones locales de día y noche', () => {
  const rutas = new Set();
  for (const mes of ['01', '04', '07', '10'])
    for (const luz of ['dia', 'noche']) {
      const ruta = paisajeDia('2026-' + mes + '-01', luz);
      expect(existsSync('public' + ruta)).toBe(true);
      rutas.add(ruta);
    }
  expect(rutas.size).toBe(8);
});
