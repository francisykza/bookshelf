// 1.208 · La hucha de las obras (huchaForma.js): el cerdito de cristal cabe en una casilla encima de la estantería, lo que no es
// cristal se esculpe una sola vez y las monedas de dentro van sueltas, dentro del hueco, y se enseñan más cuanto más llena.
import { describe, expect, it } from 'vitest';
import { CRISTAL, HUCHA, MONEDAS, cajasHucha, cuantasMonedas, llenadoDe } from '../huchaForma';

const limites = (cajas) => cajas.reduce((m, { b }) => [Math.min(m[0], b[0]), Math.min(m[1], b[1]), Math.min(m[2], b[2]), Math.max(m[3], b[3]), Math.max(m[4], b[4]), Math.max(m[5], b[5])], [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);

describe('la hucha de cristal', () => {
  it('cabe en una casilla (también un 25 % más grande, como va en tu cuarto)', () => {
    const [x0, y0, z0, x1, y1, z1] = limites(cajasHucha());
    expect((x1 - x0) * 1.25).toBeLessThan(1);
    expect((y1 - y0) * 1.25).toBeLessThan(1);
    expect(z0).toBeGreaterThan(-0.05);
    expect(z1).toBeLessThanOrEqual(HUCHA.alto + 0.03);
    expect(cajasHucha()).toBe(cajasHucha());
  });

  it('las monedas van sueltas dentro del cuerpo de cristal, de abajo arriba', () => {
    const { c, r } = CRISTAL[0];
    expect(MONEDAS.length).toBeGreaterThan(300);
    for (const { p } of MONEDAS) expect(Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2])).toBeLessThan(1);
    const mitad = MONEDAS.length / 2;
    const media = (l) => l.reduce((s, m) => s + m.p[2], 0) / l.length;
    expect(media(MONEDAS.slice(0, mitad))).toBeLessThan(media(MONEDAS.slice(mitad)));
  });

  it('cuanto más llena, más monedas se ven; vacía, ninguna', () => {
    expect(cuantasMonedas(0)).toBe(0);
    expect(cuantasMonedas(0.001)).toBeGreaterThan(0);
    expect(cuantasMonedas(0.5)).toBeGreaterThan(cuantasMonedas(0.2));
    expect(cuantasMonedas(1)).toBe(MONEDAS.length);
  });

  it('lo lleno es lo echado sobre el precio, entre 0 y 1', () => {
    expect(llenadoDe(600, 1200)).toBe(0.5);
    expect(llenadoDe(2000, 1200)).toBe(1);
    expect(llenadoDe(-5, 1200)).toBe(0);
    expect(llenadoDe(10, 0)).toBe(0);
  });
});
