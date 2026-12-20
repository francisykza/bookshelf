import { describe, it, expect } from 'vitest';
import { entregaDesde, siguienteCarta, cartasValidas } from '../cartasFuturas';
import { hydrate, reducer } from '../../../state/useLibrary';
import { dayKey } from '../../../domain/dates';
describe('Cartas al futuro', () => {
  const carta = { id: 'a', fecha: '2026-01-31', entrega: '2026-02-28', libro: 'Circe', texto: 'Recuerda' };
  it.each([
    ['2026-01-31', 1, '2026-02-28'],
    ['2024-01-31', 1, '2024-02-29'],
    ['2024-02-29', 12, '2025-02-28'],
    ['2026-08-31', 6, '2027-02-28'],
    ['2026-12-20', 6, '2027-06-20'],
  ])('ajusta %s al fin de mes cuando corresponde', (d, n, r) => expect(entregaDesde(d, n)).toBe(r));
  it('no muestra cartas antes de tiempo ni repite las leídas', () => {
    expect(siguienteCarta([carta], '2026-02-27')).toBeUndefined();
    expect(siguienteCarta([{ ...carta, entrega: '2026-03-01' }, carta], '2026-03-01')).toBe(carta);
    expect(siguienteCarta([{ ...carta, leida: true }], '2026-02-28')).toBeUndefined();
  });
  it('ignora registros incompletos sin bloquear otros', () => expect(cartasValidas([null, {}, carta, { ...carta, fecha: '2026-02-31' }])).toEqual([carta]));
  it('conserva el título y el acuse al recargar la biblioteca', () => {
    const base = hydrate({ version: 8, books: [], progress: {}, settings: {} });
    const hoy = { ...carta, entrega: dayKey() };
    const conCarta = reducer(base, { type: 'sellarCarta', carta: hoy });
    const leida = reducer(conCarta, { type: 'abrirCarta', id: 'a' });
    expect(hydrate(JSON.parse(JSON.stringify(leida))).progress.futureLetters).toEqual([{ ...hoy, leida: true }]);
    expect(base.progress.futureLetters).toBeUndefined();
  });
});
