import { it, expect } from 'vitest';
import { reducer, hydrate } from '../../state/useLibrary';
import { quickUpdate, buildEntry, planEditar, puedeRetroceder, editEntry } from '../reading';
const book = { id: 'a', title: 'Libro', author: 'A', status: 'reading', pageCount: 100, currentPage: 90, trackBy: 'pages', quotes: [] };
const a = {
  id: 'a1',
  date: '2026-03-01',
  bookId: 'a',
  mode: 'page',
  kind: 'read',
  from: 0,
  to: 50,
  total: 100,
  delta: 50,
  pages: 50,
  unit: 'pages',
  active: true,
  source: 'form',
};
const b = { ...a, id: 'b', date: '2026-03-03', mode: 'added', from: 50, to: 90, delta: 40, pages: 40 };
const estado = (log = [a, b]) => hydrate({ version: 8, books: [book], settings: {}, progress: { readingLog: log } });
const editar = (sessionId, text) => ({ type: 'editSession', sessionId, text });
it('rechaza la página 130 sin cambiar el estado', () => {
  const s = estado([{ ...b, from: 80, pages: 10, delta: 10 }]);
  expect(reducer(s, editar('b', '50'))).toBe(s);
  expect(reducer(s, editar('b', '20')).books[0].currentPage).toBe(100);
});
it('ajusta el tramo siguiente sin mover su destino ni mutar los originales', () => {
  const s = reducer(estado(), editar('a1', '60'));
  expect(s.progress.readingLog.map((e) => e.pages)).toEqual([60, 30]);
  expect(s.books[0].currentPage).toBe(90);
  expect(b.from).toBe(50);
});
it('ordena sesiones del mismo día por fecha de alta', () => {
  const x = { ...a, date: b.date, createdAt: b.date + 'T09:00:00Z' },
    y = { ...b, createdAt: b.date + 'T12:00:00Z' };
  expect(planEditar([y, x], book, x, '45').ajuste.delta).toBe(45);
});
it('no absorbe una sesión posterior', () => {
  for (const t of ['90', '91']) expect(planEditar([a, b], book, a, t).error).toBeTruthy();
});
it('reserva las correcciones para retrocesos', () => {
  const corr = { ...b, mode: 'page', kind: 'correction', to: 30, delta: -20, pages: 0, active: false };
  expect(planEditar([a, corr], book, a, '29').error).toBeTruthy();
  expect(planEditar([a, corr], book, a, '55').ajuste).toMatchObject({ delta: -25, pages: 0, active: false });
});
it('conserva la conversión histórica y los decimales', () => {
  const p = { ...a, unit: 'percent', total: 200, pages: 0 };
  expect(editEntry(p, book, '81').entry).toMatchObject({ to: 40.5, entered: { page: 81 }, pages: 0 });
  expect(editEntry({ ...p, mode: 'percent' }, book, '100,1').error).toBeTruthy();
});
it('no mueve un marcador independiente o de otra lectura', () => {
  for (const bk of [
    { ...book, currentPage: 80 },
    { ...book, pastReads: [{ startedAt: '2026-01-01' }], startedAt: '2026-03-05' },
  ]) {
    expect(planEditar([a, b], bk, b, '35').position).toBeNull();
    expect(puedeRetroceder(bk, [a, b], b)).toBe(false);
  }
});
it('solo vuelve al origen de la última sesión vinculada bajo petición', () => {
  const s = estado();
  const borrar = (sessionId, retroceder) => reducer(s, { type: 'removeSession', sessionId, retroceder });
  expect(borrar('a1', true)).toBe(s);
  expect(borrar('b', false).books[0].currentPage).toBe(90);
  expect(borrar('b', true).books[0].currentPage).toBe(50);
});
it('restaura los dos tramos si falla el guardado retrospectivo', () => {
  const s = estado();
  const draft = buildEntry(book, s.progress.readingLog, { date: '2026-03-02', mode: 'page', text: '60', id: 'n' });
  const next = reducer(s, { type: 'logReading', ...draft });
  expect(next.progress.readingLog.map((e) => e.pages)).toEqual([50, 30, 10]);
  expect(reducer(next, { type: 'revertLog', entryId: 'n', book, figures: s.progress.figures, original: draft.original }).progress.readingLog).toEqual(
    s.progress.readingLog,
  );
});

it('previsualiza la reparación de un solapamiento antiguo sin modificarlo al abrir', () => {
  const antes = { ...a, to: 60, delta: 60, pages: 60 };
  const plan = planEditar([antes, b], book, antes, '60');
  expect(plan.ajuste).toMatchObject({ from: 60, to: 90, pages: 30 });
  expect(plan.avisoAjuste).toContain('30 páginas');
  expect(b.from).toBe(50);
});
it('no toma como origen retrospectivo la última página de la lectura anterior', () => {
  const bk = { ...book, pastReads: [{ startedAt: '2026-01-01' }], startedAt: '2026-03-02' };
  const plan = buildEntry(bk, [a, b], { date: '2026-03-02', mode: 'page', text: '35', id: 'n' });
  expect(plan.entry).toMatchObject({ from: null, to: 35, pages: 0 });
});

it('Deshacer conserva cambios posteriores del libro, las sesiones o los sellos', () => {
  const s = estado();
  const control = { book: s.books[0], log: s.progress.readingLog, figures: s.progress.figures };
  const undo = { type: 'revertLog', entryId: 'b', book: { ...book, currentPage: 50 }, figures: control.figures, control, previo: 'otro' };
  const guardado = { ...s, settings: { ...s.settings, currentBookId: 'a' } };
  const restaurado = reducer(guardado, undo);
  expect(restaurado.settings.currentBookId).toBe('otro');
  expect(restaurado.books[0].currentPage).toBe(50);
  expect(restaurado.progress.readingLog).toHaveLength(1);
  for (const cambiado of [
    { ...s, books: [{ ...s.books[0], title: 'Otra edición' }] },
    { ...s, progress: { ...s.progress, readingLog: [...control.log, { ...b, id: 'otro' }] } },
    { ...s, progress: { ...s.progress, figures: { ...control.figures } } },
  ]) expect(reducer(cambiado, undo)).toBe(cambiado);
});

it('no agrupa registros rápidos de dos lecturas del mismo día ni retrocede sin hora fiable', () => {
  const bk = { ...book, pastReads: [{ startedAt: null }], startedAt: '2026-03-03T12:00:00Z' };
  const previa = { ...b, source: 'quick', createdAt: '2026-03-03T09:00:00Z' };
  expect(quickUpdate(bk, [previa], 95, { date: b.date, now: '2026-03-03T17:00:00Z' }).log).toHaveLength(2);
  expect(puedeRetroceder(bk, [b], b)).toBe(false);
  expect(planEditar([previa], bk, previa, '35').position).toBeNull();
  const actual = { ...b, createdAt: '2026-03-03T16:00:00Z' };
  expect(planEditar([actual], bk, actual, '35').position).toBe(85);
});
it('la inversa de una corrección restaura ambos tramos y rechaza cambios posteriores', () => {
  const s = estado();
  const nuevo = reducer(s, editar('a1', '60'));
  const undo = { type: 'aplicarHistorial', previo: { libro: nuevo.books[0], log: nuevo.progress.readingLog }, libro: s.books[0], log: s.progress.readingLog };
  expect(reducer(nuevo, undo).progress.readingLog).toEqual(s.progress.readingLog);
  const conCambio = reducer(nuevo, editar('b', '23'));
  expect(reducer(conCambio, undo)).toBe(conCambio);
  const conLibro = { ...nuevo, books: [{ ...nuevo.books[0], title: 'Otro' }] };
  expect(reducer(conLibro, undo)).toBe(conLibro);
});
