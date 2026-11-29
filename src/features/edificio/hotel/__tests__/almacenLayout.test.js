// La red de pasillos del Almacén del Puerto con sus dos plantas (2.ª ampliación, 10-11-2026): las escaleras mecánicas
// solo van en su sentido, en ellas no se para nadie y cada planta tiene sus pasillos.
import { describe, expect, it } from 'vitest';
import { ARTICULOS, BAJO, EXPOSITORES, GABINETE, NODOS, SECCIONES, dentro, enPuertaGabinete, ladoDeX, onNet, route, zEscalera } from '../almacenLayout';

const ruta = (a, b) => route(onNet(...a), onNet(...b));

describe('almacenLayout · dos plantas', () => {
  it('cada punto cae en la red de su planta', () => {
    expect(onNet(15.5, 22, 0).z).toBe(0);
    const abajo = onNet(11.6, 15, BAJO.z);
    expect(abajo.z).toBe(BAJO.z);
    expect(abajo.x).toBeCloseTo(11.5);
  });
  it('en la escalera no se para nadie', () => {
    const p = onNet(16.5, 15, 0);
    expect(p.x).toBeCloseTo(15.5);
  });
  it('se baja por la de bajada y se sube por la de subida', () => {
    const baja = ruta([15.5, 23.6, 0], [11.5, 15, BAJO.z]);
    expect(baja.some((p) => p[0] === NODOS.eb2[0] && p[1] === NODOS.eb2[1])).toBe(true);
    expect(baja.some((p) => p[0] === NODOS.es2[0])).toBe(false);
    expect(baja.filter((p) => p[3]).length).toBe(3);
    const sube = ruta([11.5, 15, BAJO.z], [15.5, 23.6, 0]);
    expect(sube.some((p) => p[0] === NODOS.es2[0] && p[1] === NODOS.es2[1])).toBe(true);
    expect(sube.some((p) => p[0] === NODOS.eb2[0])).toBe(false);
    expect(sube.at(-1)[2]).toBe(0);
  });
  it('dentro de la planta de abajo, menos bajo las escaleras', () => {
    expect(dentro(10, 10, BAJO.z)).toBe(true);
    expect(dentro(17, 15, BAJO.z)).toBe(false);
    expect(dentro(22, 10, BAJO.z)).toBe(false);
    expect(dentro(22, 10, 0)).toBe(true);
  });
  it('la altura de la escalera va de la nave a la planta de abajo', () => {
    expect(zEscalera(19.5)).toBe(0);
    expect(zEscalera(11)).toBe(BAJO.z);
    expect(zEscalera(15.2)).toBeCloseTo(BAJO.z / 2, 1);
  });
});

// 1.176 · El Gabinete de las Miniaturas, pasada la puerta del fondo de la placita
describe('almacenLayout · el Gabinete de las Miniaturas', () => {
  it('se llega andando desde la entrada, por el pasillo 4 y la puerta de la placita', () => {
    const r = ruta([15.5, 23.6, 0], [35.8, 17, 0]);
    expect(r.some((p) => p[0] === NODOS.pz[0] && p[1] === NODOS.pz[1])).toBe(true);
    expect(r.some((p) => p[0] === NODOS.gp[0] && p[1] === NODOS.gp[1])).toBe(true);
    expect(ladoDeX(r.at(-1)[0])).toBe(2);
  });
  it('cada lado de las paredes tiene su red: no se cruza una pared', () => {
    // Desde la habitación de superhéroes (junto a su pared) no se salta al Gabinete, ni desde el Gabinete a la sala
    expect(ladoDeX(onNet(29.3, 14.0).x)).toBe(1);
    expect(ladoDeX(onNet(30.0, 14.0).x)).toBe(2);
    // El paso de la pared derecha y el pasillo 4 siguen igual
    expect(onNet(23.5, 10).x).toBeCloseTo(23.5);
    expect(onNet(12, 4.2).y).toBeCloseTo(4.2);
  });
  it('dentro del Gabinete, menos su pared (salvo por la puerta) y la vitrina grande del centro', () => {
    const cy = (GABINETE.puerta.y0 + GABINETE.puerta.y1) / 2;
    expect(dentro(31, 15, 0)).toBe(true);
    expect(dentro(29.5, cy, 0)).toBe(true);
    expect(dentro(29.5, 14.5, 0)).toBe(false);
    expect(dentro(29.4, 14.5, 0)).toBe(false);
    expect(dentro(29.4, 12.0, 0)).toBe(true);
    expect(dentro(33.3, 17.1, 0)).toBe(false);
    expect(dentro(38, 17, 0)).toBe(false);
    expect(enPuertaGabinete(cy, 2.9)).toBe(true);
    expect(enPuertaGabinete(GABINETE.puerta.y0 + 0.05, 2.9)).toBe(false);
  });
  it('enseña los tres expositores de las miniaturas: el aparador y la torre a la venta, la vitrina de regalo', () => {
    const aqui = EXPOSITORES.filter((e) => e.zona === 'gabinete');
    expect(aqui.map((e) => e.id).sort()).toEqual(['aparador-miniaturas', 'torre-miniaturas', 'vitrina-miniaturas']);
    expect(aqui.find((e) => e.id === 'vitrina-miniaturas').regalo).toBe(true);
    expect(ARTICULOS.some((a) => a.id === 'vitrina-miniaturas')).toBe(false);
    for (const id of ['aparador-miniaturas', 'torre-miniaturas']) expect(EXPOSITORES[ARTICULOS.find((a) => a.id === id).expositor].seccion).toBe('gabinete');
    expect(SECCIONES.find((s) => s.id === 'gabinete').nombre).toBe('Gabinete de las Miniaturas');
  });
});
