import { it, expect } from 'vitest';
import { cerrarViaje, duracionViaje, historialValido, avisoViaje, avisosViajes, validarViaje, planViaje, sinViaje } from '../viajeros';
const v = { id: 'a', bookId: 'i', who: 'Biblioteca', side: 'in', from: '2026-12-01', due: '2027-01-03' };
const book = { id: 'i', status: 'reading', pageCount: 248, currentPage: 108 };
const today = '2026-12-27';
it('Lúa avisa a tres días, la víspera, el día de entrega y al vencer', () => {
  expect(['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'].map((d) => avisoViaje(v, d))).toEqual([
    'en 3 días',
    '',
    'mañana',
    'hoy',
    'pendiente',
  ]);
  expect(avisosViajes([{ ...v, due: '' }], today)).toEqual([]);
});
it('un préstamo por ejemplar, datos válidos y limpieza al retirar el libro', () => {
  expect(validarViaje(v, [v], today)).toBe('');
  for (const p of [{ who: ' ' }, { id: 'b' }, { from: '2027-01-01' }, { due: '2026-11-30' }, { due: '2027-02-31' }])
    expect(validarViaje({ ...v, ...p }, [v], today)).toBeTruthy();
  expect(sinViaje({ viajes: [v] }, 'i').viajes).toEqual([]);
});
it('el plan llega antes de la devolución en páginas o porcentaje', () => {
  const p = planViaje(book, v, today);
  expect(p.rows[0].target).toBe(128);
  expect(p.rows.at(-1)).toMatchObject({ date: '2027-01-02', target: 248 });
  expect(planViaje({ ...book, trackBy: 'percent', currentPercent: 30 }, v, today).rows[0].target).toBe(400);
  expect(planViaje({ ...book, pausedAt: today }, v, today)).toBeNull();
  expect(planViaje(book, { ...v, side: 'out' }, today)).toBeNull();
  expect(planViaje(book, v, v.due)).toBeNull();
});

it('El archivo solo conserva campos elegidos y elimina el recorrido al borrar el ejemplar', () => {
  const r = cerrarViaje(v, today, 'lua', '  Una tarde  ');
  expect(r).toEqual({ id: 'a', bookId: 'i', side: 'in', from: v.from, returned: today, seal: 'lua', memory: 'Una tarde' });
  expect(duracionViaje(r)).toBe(26);
  expect(duracionViaje({ ...r, from: today })).toBe(0);
  expect(cerrarViaje(v, today, null, '', true).who).toBe('Biblioteca');
  expect(historialValido([null, { ...r, returned: '2025-01-01' }, r, r])).toEqual([r]);
  expect(sinViaje({ viajesCerrados: [r] }, 'i')).toEqual({ viajesCerrados: [] });
});
