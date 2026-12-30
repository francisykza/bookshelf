import { describe, it, expect } from 'vitest';
import { estadoBalcon } from '../balcon338';
const hoy = '2026-12-31';
const plan = { start: 0, day: hoy, unit: 'pages', end: '2027-01-01', days: Array(7).fill(true) };
const papel = { id: 'a', pageCount: 100, currentPage: 50, status: 'reading', readingPlan: plan };
const ebook = { id: 'b', trackBy: 'percent', currentPercent: 49.9, status: 'reading', readingPlan: { ...plan, unit: 'percent' } };
const entrada = { bookId: 'a', date: hoy, pages: 50 };
const digital = { bookId: 'b', date: hoy, unit: 'percent', delta: 49.9, to: 49.9 };
describe('El balcón de hoy', () => {
  it('sin sesiones no confunde el progreso antiguo, correcciones ni registros huérfanos con una lectura', () => {
    expect(
      estadoBalcon(
        [papel],
        [
          { ...entrada, date: '2026-12-30' },
          { ...entrada, kind: 'correction' },
          { ...entrada, bookId: 'otra' },
          { ...entrada, active: false },
        ],
        hoy,
      ),
    ).toBe('cerrado');
  });
  it('sin plan abre el libro pero no concede la meta vacía', () => {
    expect(estadoBalcon([{ ...ebook, readingPlan: null }], [digital], hoy)).toBe('abierto');
  });
  it('exige todos los planes de hoy, con décimas y páginas', () => {
    expect(estadoBalcon([papel, ebook], [entrada, digital], hoy)).toBe('abierto');
    expect(estadoBalcon([papel, { ...ebook, currentPercent: 50 }], [entrada, { ...digital, to: 50, delta: 50 }], hoy)).toBe('barco');
  });
  it('no exige los objetivos en pausa, descanso o vencidos', () => {
    for (const extra of [
      { pausedAt: hoy },
      { readingPlan: { ...ebook.readingPlan, restDate: hoy } },
      { readingPlan: { ...ebook.readingPlan, end: '2026-12-30' } },
    ]) {
      expect(estadoBalcon([papel, { ...ebook, ...extra }], [entrada], hoy)).toBe('barco');
    }
  });
  it('mantiene la meta de un libro terminado hoy y se reinicia al día siguiente', () => {
    const final = { ...papel, status: 'read', currentPage: 100, finishedAt: hoy };
    expect(estadoBalcon([final], [entrada], hoy)).toBe('barco');
    expect(estadoBalcon([final], [entrada], '2027-01-01')).toBe('cerrado');
  });
});
