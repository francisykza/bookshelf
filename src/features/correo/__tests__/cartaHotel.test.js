import { it, expect } from 'vitest';
import { premiosCarta } from '../useCartaHotel';
const fecha = '2026-12-31';
const state = { books: [], progress: { readingLog: [{ date: fecha, pages: 150 }], pomodoros: [{ at: fecha }, { at: fecha }], claimed: {} } };
const inv = { tienda: true, reclamadas: [] };
it('agrupa encargos listos sin sumar los ya cobrados', () => {
  expect(premiosCarta(state, fecha, inv)).toEqual(['pages', 'pomodoro']);
  expect(premiosCarta(state, fecha, { ...inv, reclamadas: ['mision:pages:2026-12-28'] })).toEqual(['pomodoro']);
});
it('no muestra saldos sin inventario ni tienda', () => {
  expect(premiosCarta(state, fecha, null)).toEqual([]);
  expect(premiosCarta(state, fecha, { ...inv, tienda: false })).toEqual([]);
});
it('usa la semana del lunes local también en año nuevo', () => {
  expect(premiosCarta(state, '2027-01-03', inv)).toHaveLength(2);
  expect(premiosCarta(state, '2027-01-04', inv)).toEqual([]);
});
