import { describe, it, expect } from 'vitest';
import { viajeLector } from '../viajeLector';
const libro = { id: 'a', title: 'La isla', status: 'read', finishedAt: '2026-03-10' };
const entrada = { bookId: 'a', date: '2026-01-01', pages: 5, active: true, kind: 'read' };
const viaje = (books, log = []) => viajeLector(books, log, '2026-12-20');
describe('Pasaporte lector', () => {
  it('parte vacío y excluye la biblioteca de muestra y los registros huérfanos', () => {
    const r = viaje([{ ...libro, source: 'sample' }], [entrada]);
    expect(r.hitos).toEqual([]);
    expect(r.sellos.every((s) => !s.obtenido)).toBe(true);
  });
  it('cuenta títulos distintos aun en relectura y conserva la primera fecha', () => {
    const r = viaje([
      { ...libro, pastReads: [{ finishedAt: '2025-01-02' }] },
      { ...libro, id: 'b', status: 'reading', pastReads: [{ finishedAt: '2026-02-01' }] },
    ]);
    expect(r.libros).toBe(2);
    expect(r.sellos[0].fecha).toBe('2025-01-02');
  });
  it('respeta importados sin fecha y no atribuye fechas ficticias a las notas', () => {
    const r = viaje([{ ...libro, finishedAt: null, quotes: [{ text: 'Mi nota' }] }]);
    for (const i of [0, 2]) expect(r.sellos[i]).toMatchObject({ obtenido: true, fecha: null });
  });
  it('descarta correcciones, fechas imposibles, futuras y sesiones inactivas', () => {
    const r = viaje(
      [libro],
      [
        entrada,
        entrada,
        { ...entrada, active: false },
        { ...entrada, date: '2026-02-30' },
        { ...entrada, date: '2028-01-01' },
        { ...entrada, kind: 'correction' },
      ],
    );
    expect(r.dias).toBe(1);
    expect(r.paginas).toBe(10);
  });
  it('usa totales de porcentajes y redondea por mes sin sumar porcentajes desconocidos', () => {
    const p = { ...entrada, pages: null, unit: 'percent', delta: 50 };
    const r = viaje([libro], [{ ...entrada, date: '2026-03-01', pages: 998 }, { ...p, total: 3 }, { ...p, date: '2026-02-02', total: 3 }, p]);
    expect(r.paginas).toBe(1002);
    expect(r.sellos[3].fecha).toBe('2026-03-01');
  });
  it('reconoce los seis sellos anteriores en orden cronológico sin exigir rachas', () => {
    const books = Array.from({ length: 25 }, (_, i) => ({ ...libro, id: i ? 'b' + i : 'a', quotes: [{ text: 'Mi cita', createdAt: '2026-01-01' }] }));
    const log = Array.from({ length: 100 }, (_, i) => ({
      ...entrada,
      pages: 10,
      date: new Date(Date.UTC(2026, 0, i * 2 + 1)).toISOString().slice(0, 10),
    })).reverse();
    const r = viaje(books, log);
    expect(r.sellos.every((s) => s.obtenido)).toBe(true);
    expect(r.proximo).toBeUndefined();
    expect(r.sellos[1].fecha).toBe('2026-01-13');
    expect(r.sellos[5].fecha).toBe(log[0].date);
  });
});
