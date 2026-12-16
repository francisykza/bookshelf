import { describe, expect, it } from 'vitest';
import { estacionDelMes, lecturasDelDia } from '../calendario';
const grupo = (id, entries) => ({ book: { id, title: id }, entries });
const porcentaje = (from, to) => ({ kind: 'read', active: true, unit: 'percent', from, to, pages: 0 });
describe('Calendario del barrio', () => {
  it('cambia la escena según el mes consultado', () => {
    expect(Array.from({ length: 12 }, (_, i) => estacionDelMes(i))).toEqual([
      'invierno',
      'invierno',
      'primavera',
      'primavera',
      'primavera',
      'verano',
      'verano',
      'verano',
      'otono',
      'otono',
      'otono',
      'invierno',
    ]);
  });
  it('no inventa lecturas en un día vacío', () => expect(lecturasDelDia([])).toMatchObject({ sesiones: 0, paginas: 0, porcentajes: [] }));
  it('cuenta varias sesiones del mismo título y omite correcciones e inactivas', () =>
    expect(
      lecturasDelDia([grupo('A', [{ pages: 15 }, { pages: 7 }, { kind: 'correction', pages: 90, active: true }, { pages: 0, active: false }])]),
    ).toMatchObject({ sesiones: 2, paginas: 22, detalle: '2 sesiones · 22 páginas' }));
  it('conserva los avances de cada libro con su unidad', () => {
    const d = lecturasDelDia([
      grupo('A', [{ pages: 1 }]),
      grupo('B', [porcentaje(10, 12.5), porcentaje(12.5, 15)]),
      grupo('C', [porcentaje(20, 21.3)]),
    ]);
    expect(d.detalle).toBe('4 sesiones · 1 página · B +5 % · C +1,3 %');
  });
  it('muestra la posición final si falta el punto de partida', () => {
    expect(lecturasDelDia([grupo('D', [porcentaje(null, 42)])]).detalle).toBe('1 sesión · D hasta el 42 %');
  });
});
