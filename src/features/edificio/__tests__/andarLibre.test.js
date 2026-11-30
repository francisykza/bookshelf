// 1.178 · «Donde toques vayas»: el plano de lo que se pisa y el camino por él (andarLibre.js).
import { describe, expect, it } from 'vitest';
import { cajasDeKit, camino, crearPlano, libreEn, taparCajas, taparRect } from '../andarLibre';

// Una sala de 10 × 10 con un tabique en x = 5 de y = 0 a y = 8 (el paso queda arriba, de y = 8 a 10)
function sala() {
  const p = crearPlano({ x0: 0, y0: 0, x1: 10, y1: 10, paso: 0.2, radio: 0.3, pisa: (x, y) => x > 0 && x < 10 && y > 0 && y < 10 });
  taparRect(p, 4.9, 0, 5.1, 8);
  return p;
}
// Una caja como las de pushBox: 36 vértices en coordenadas de Three (x, z arriba, y)
function cajaKit([x0, y0, z0, x1, y1, z1]) {
  const v = [];
  for (let k = 0; k < 36; k += 1) v.push(k % 2 ? x1 : x0, k % 3 ? z1 : z0, k % 5 ? y1 : y0);
  return v;
}

describe('andarLibre', () => {
  it('llega justo al punto tocado si está libre, en línea recta si se ve', () => {
    const r = camino(sala(), [1, 1], [3, 4]);
    expect(r.exacto).toBe(true);
    expect(r.llega).toEqual([3, 4]);
    expect(r.pts).toEqual([[3, 4]]);
  });

  it('rodea un tabique por su paso, sin atravesarlo', () => {
    const p = sala();
    const r = camino(p, [2, 2], [8, 2]);
    expect(r.exacto).toBe(true);
    expect(r.llega).toEqual([8, 2]);
    // Algún punto del camino pasa por encima del tabique (y > 8)
    expect(r.pts.some(([, y]) => y > 8)).toBe(true);
    // Y ningún tramo cruza celdas tapadas
    let [ax, ay] = [2, 2];
    for (const [bx, by] of r.pts) {
      for (let k = 0; k <= 50; k += 1) expect(libreEn(p, ax + ((bx - ax) * k) / 50, ay + ((by - ay) * k) / 50)).toBe(true);
      [ax, ay] = [bx, by];
    }
  });

  it('si en el punto hay un mueble, lleva al sitio libre más cercano', () => {
    const p = sala();
    taparRect(p, 7, 3, 8, 4);
    const r = camino(p, [8, 8.5], [7.5, 3.5]);
    expect(r.exacto).toBe(false);
    expect(libreEn(p, ...r.llega)).toBe(true);
    expect(Math.hypot(r.llega[0] - 7.5, r.llega[1] - 3.5)).toBeLessThan(1.1);
  });

  it('al otro lado de una pared sin paso, hasta lo más cerca de tu lado; lejos de todo, null', () => {
    const p = crearPlano({ x0: 0, y0: 0, x1: 10, y1: 10, paso: 0.2, radio: 0.3, pisa: (x, y) => x > 0 && x < 10 && y > 0 && y < 10 && !(x > 4.8 && x < 5.2) });
    const r = camino(p, [1, 5], [6, 5]);
    expect(r.exacto).toBe(false);
    expect(r.llega[0]).toBeLessThan(4.8);
    expect(r.llega[0]).toBeGreaterThan(4);
    // A más de 6 m de lo que se alcanza desde donde estás no hay sitio cercano: no se va a ninguna parte
    const q = crearPlano({ x0: 0, y0: 0, x1: 20, y1: 4, paso: 0.2, radio: 0.3, pisa: (x, y) => y > 0 && y < 4 && (x < 3 || x > 12) });
    expect(camino(q, [1, 2], [19, 2])).toBeNull();
  });

  it('las cajas de un kit se leen en el mundo de la app y solo estorba lo que está a la altura del cuerpo', () => {
    const pos = [...cajaKit([2, 2, 0, 3, 3, 1]), ...cajaKit([6, 6, 0, 7, 7, 0.05]), ...cajaKit([6, 2, 2.5, 7, 3, 3])];
    const cajas = cajasDeKit(pos);
    expect(cajas[0]).toEqual([2, 2, 0, 3, 3, 1]);
    const p = crearPlano({ x0: 0, y0: 0, x1: 10, y1: 10, paso: 0.2, radio: 0.3 });
    taparCajas(p, cajas);
    expect(libreEn(p, 2.5, 2.5)).toBe(false); // un mueble
    expect(libreEn(p, 6.5, 6.5)).toBe(true); // una alfombra
    expect(libreEn(p, 6.5, 2.5)).toBe(true); // una lámpara colgada
  });

  it('con una matriz, las cajas giradas y movidas', () => {
    // Medio giro sobre el eje vertical de Three y llevada a (5, 0, 5)
    const m = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 5, 0, 5, 1];
    const [c] = cajasDeKit(cajaKit([0, 0, 0, 1, 2, 1]), m);
    expect(c.map((v) => Math.round(v * 100) / 100)).toEqual([4, 3, 0, 5, 5, 1]);
  });
});
