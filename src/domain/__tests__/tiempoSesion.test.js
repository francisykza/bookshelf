import { it, expect } from 'vitest';
import { reducer } from '../../state/useLibrary';
const entry = { id: 's', bookId: 'a', kind: 'read', date: '2026-12-28', unit: 'percent', from: 36.5, to: 38, delta: 1.5, active: true };
const other = { ...entry, id: 't', minutes: 10 };
const state = { books: [{ id: 'a', currentPercent: 38 }], progress: { readingLog: [entry, other], figures: {} }, settings: {} };
const edit = (s, e, minutes) => reducer(s, { type: 'minutosSesion', entry: e, minutes });
it('solo cambia minutos y permite retirarlos sin tocar el libro ni otra sesión', () => {
  const next = edit(state, entry, 1440);
  expect(next.books).toBe(state.books);
  expect(next.progress.figures).toBe(state.progress.figures);
  expect(next.progress.readingLog[1]).toBe(other);
  expect(next.progress.readingLog[0]).toEqual({ ...entry, minutes: 1440 });
  expect(edit(next, next.progress.readingLog[0], null)).toEqual(state);
  expect(edit(next, entry, 10)).toBe(next);
});
it('rechaza tiempos inválidos, sesiones ambiguas y correcciones', () => {
  for (const value of [-1, 0, 1.5, 1441, NaN, '15', undefined]) expect(edit(state, entry, value)).toBe(state);
  const correction = { ...entry, kind: 'correction' };
  for (const readingLog of [[correction], [entry, { ...entry }]]) {
    const s = { ...state, progress: { readingLog } };
    expect(edit(s, readingLog[0], 10)).toBe(s);
  }
});
it('la inversa no pisa un historial que cambió después', () => {
  const next = edit(state, entry, 1);
  const changed = edit(next, other, 30);
  const libro = state.books[0];
  const undo = { type: 'aplicarHistorial', previo: { libro, log: next.progress.readingLog }, libro, log: state.progress.readingLog };
  expect(reducer(next, undo)).toEqual(state);
  expect(reducer(changed, undo)).toBe(changed);
});
