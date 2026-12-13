// 1.248 · Las mejoras del local, sin servidor: lo que cambian en los gestos y lo que enseñan (SPEC §248).
import { describe, expect, it } from 'vitest';
import { MEJORAS, ajusteDe, algunaMejora, equipoDe, estadoMejora, proximoDesbloqueo } from '../cafe/cafeMejoras';
import { MANTENER_MS, ZONAS, crearGesto, zonaDe } from '../cafe/cafeGestos';

const TODO = { tetera_cobre: 3, espumador_laton: 3, sello_lacre: 3, molinillo_artesanal: 3 };
/** Mantener hasta llegar a `meta` (en pasos de 10 ms): cuántos ms tarda. */
function hasta(tipo, meta, equipo, ya = 0) {
  const g = crearGesto(tipo, { equipo });
  // La tetera se vierte alzándola; la palanca, bajándola
  g.abajo(200, 300, 0);
  g.mover(200, tipo === 'tetera' ? 150 : 450, 0);
  let [desde, t] = [0, 0];
  while (t < 5000) {
    const p = g.paso(t).progreso;
    if (ya && !desde && p >= ya) desde = t;
    if (p >= meta) return t - desde;
    t += 10;
  }
  return Infinity;
}
/** Vueltas enteras de manivela hasta acabar, en pasos de 10°. */
function vueltas(equipo) {
  const g = crearGesto('manivela', { equipo, centro: { x: 200, y: 300 } });
  g.abajo(260, 300, 0);
  for (let k = 1; k < 200; k += 1) if (g.mover(200 + Math.cos((k * Math.PI) / 18) * 60, 300 + Math.sin((k * Math.PI) / 18) * 60, k * 16).progreso >= 0.999) return k / 36;
  return Infinity;
}

describe('las mejoras del local', () => {
  it('la Zona Dorada crece desde su centro y nunca llega al final', () => {
    expect(zonaDe('palanca')).toEqual(ZONAS.palanca);
    const [a, b] = zonaDe('palanca', { espumador_laton: 3 });
    expect(a).toBeCloseTo(0.64);
    expect(b).toBeCloseTo(0.96);
    for (const tipo of Object.keys(ZONAS)) expect(zonaDe(tipo, TODO)[1]).toBeLessThan(1);
    expect(zonaDe('manivela', TODO)).toBe(null);
  });
  it('la tetera va más deprisa hasta la zona y, dentro, al ritmo de siempre', () => {
    const z = ZONAS.tetera;
    const normal = hasta('tetera', z[0], null);
    const cobre = hasta('tetera', z[0], { tetera_cobre: 3 });
    expect(cobre / normal).toBeGreaterThan(0.5);
    expect(cobre / normal).toBeLessThan(0.6);
    const dentro = (z[1] - z[0]) * MANTENER_MS.tetera;
    expect(Math.abs(hasta('tetera', z[1], { tetera_cobre: 3 }, z[0]) - dentro)).toBeLessThanOrEqual(20);
    expect(hasta('palanca', 0.7, TODO)).toBe(hasta('palanca', 0.7, { espumador_laton: 3 }));
  });
  it('el molinillo acorta la manivela de vuelta y media a una', () => {
    expect(vueltas(null)).toBeCloseTo(1.5, 1);
    expect(vueltas({ molinillo_artesanal: 3 })).toBeCloseTo(1, 1);
  });
  it('sin mejoras nada cambia; el precio, el botón y el puntito', () => {
    for (const t of ['tetera', 'colador', 'manivela', 'palanca']) expect(ajusteDe(t, null)).toEqual({ menos: 1, ancho: 1 });
    expect(equipoDe(undefined)).toBe(null);
    expect(equipoDe({ tetera_cobre: 9, sello_lacre: 'x' })).toEqual({ tetera_cobre: 3, espumador_laton: 0, sello_lacre: 0, molinillo_artesanal: 0 });
    expect(estadoMejora(MEJORAS[0], equipoDe({}), 60)).toEqual({ nivel: 0, precio: 60, llega: true });
    expect(estadoMejora(MEJORAS[0], TODO, 9999)).toEqual({ nivel: 3, precio: null, llega: false });
    expect([algunaMejora(equipoDe({}), 54), algunaMejora(equipoDe({}), 55), algunaMejora(TODO, 9999), algunaMejora(null, 999)]).toEqual([false, true, false, false]);
  });
  it('el próximo desbloqueo, en todos los niveles', () => {
    for (let n = 1; n < 8; n += 1) expect(proximoDesbloqueo(n, 0)).toMatchObject({ nivel: n + 1, texto: expect.stringMatching(/\S/) });
    expect(proximoDesbloqueo(8, 21000)?.texto).toBeTruthy();
    expect(proximoDesbloqueo(8, 99999)).toBe(null);
  });
});
