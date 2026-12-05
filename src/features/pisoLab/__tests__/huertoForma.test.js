// 1.210 · La forma del huerto (huertoForma.js): cada planta se dibuja en todas sus fases y crece, el fruto se va al recogerlo, y la
// jardinera y sus seis macetas caben a lo largo de la terracita.
import { describe, expect, it } from 'vitest';
import { MACETAS, PLANTAS } from '../../edificio/huerto';
import { SALAS } from '../../edificio/salas';
import { MACETA, cajasJardinera, cajasMaceta, cajasPlanta, cajasRegadera, cajasSobre, xDeMaceta } from '../huertoForma';

// Los frutos rojos (la etiqueta de las fresas, también roja, es algo más clara)
const rojos = (cajas) => cajas.filter(({ c }) => c[0] > 190 && c[1] < 50).length;

describe('las plantas', () => {
  it('se dibujan en todas sus fases, cada una distinta de la anterior, y hecha es la más frondosa', () => {
    for (const p of Object.values(PLANTAS)) {
      let antes = null;
      const cuantas = [];
      for (let fase = 1; fase <= p.fases; fase += 1) {
        const cajas = cajasPlanta({ planta: p.id, fase, recogida: false });
        expect(cajas.length, `${p.id} ${fase}`).toBeGreaterThan(0);
        for (const { b } of cajas) expect(b[3] >= b[0] && b[4] >= b[1] && b[5] >= b[2], `${p.id} ${fase}`).toBe(true);
        expect(JSON.stringify(cajas), `${p.id} ${fase}`).not.toBe(antes);
        antes = JSON.stringify(cajas);
        cuantas.push(cajas.length);
      }
      expect(cuantas.at(-1), p.id).toBe(Math.max(...cuantas));
    }
  });
  it('el fruto de las fresas solo sale hechas, y se va al recogerlas', () => {
    expect(rojos(cajasPlanta({ planta: 'fresas', fase: 4 }))).toBe(0);
    expect(rojos(cajasPlanta({ planta: 'fresas', fase: 5 }))).toBeGreaterThan(5);
    expect(rojos(cajasPlanta({ planta: 'fresas', fase: 5, recogida: true }))).toBe(0);
    // La albahaca recogida, con menos hojas
    expect(cajasPlanta({ planta: 'albahaca', fase: 4, recogida: true }).length).toBeLessThan(cajasPlanta({ planta: 'albahaca', fase: 4 }).length);
  });
  it('una maceta vacía o una planta que no existe no dibujan nada', () => {
    expect(cajasPlanta({ planta: null })).toEqual([]);
    expect(cajasPlanta({ planta: 'tomate', fase: 2 })).toEqual([]);
  });
});

describe('la jardinera', () => {
  it('sus seis macetas caben a lo largo de la terracita, sin tocarse', () => {
    const w = SALAS.terraza.w;
    for (let k = 1; k <= MACETAS; k += 1) {
      expect(xDeMaceta(k) - MACETA.r1).toBeGreaterThan(0.12);
      expect(xDeMaceta(k) + MACETA.r1).toBeLessThan(w - 0.12);
      if (k > 1) expect(xDeMaceta(k) - xDeMaceta(k - 1)).toBeGreaterThan(MACETA.r1 * 2 + 0.06);
    }
    for (const { b } of cajasJardinera(w)) {
      expect(b[0]).toBeGreaterThanOrEqual(0);
      expect(b[3]).toBeLessThanOrEqual(w);
    }
  });
  it('la maceta, la regadera y el sobre tienen su forma', () => {
    expect(cajasMaceta(1).length).toBeGreaterThan(50);
    expect(cajasMaceta(1, { humeda: true })).not.toEqual(cajasMaceta(1));
    expect(cajasRegadera().length).toBeGreaterThan(20);
    expect(cajasSobre('girasol').length).toBe(4);
  });
});
