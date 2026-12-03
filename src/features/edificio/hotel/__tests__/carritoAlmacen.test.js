import { describe, expect, it } from 'vitest';
import { CARRITO_VIEJO, cambiarLinea, cambiosDe, claveCarrito, desdeCuando, guardarCarrito, leerCarrito, sanoCarrito } from '../carritoAlmacen';

function almacen(inicial = {}) {
  const m = new Map(Object.entries(inicial));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    m,
  };
}
const existe = (id) => ['mesa', 'sillon', 'sillon-capa'].includes(id);

describe('el carrito del almacén, por cuenta (1.194)', () => {
  it('cada cuenta tiene el suyo', () => {
    const a = almacen();
    guardarCarrito('ana', [{ id: 'mesa', n: 2, desde: '2026-12-03', precio: 16, pct: 20 }], a);
    expect(leerCarrito('ana', existe, 10, a)).toEqual([{ id: 'mesa', n: 2, desde: '2026-12-03', precio: 16, pct: 20 }]);
    expect(leerCarrito('bea', existe, 10, a)).toEqual([]);
    guardarCarrito('ana', [], a);
    expect(a.m.has(claveCarrito('ana'))).toBe(false);
  });

  it('el carrito de antes (del dispositivo) se lo queda la primera cuenta, sin fecha ni precio, y se retira', () => {
    const a = almacen({ [CARRITO_VIEJO]: JSON.stringify([{ id: 'sillon', n: 1 }, { id: 'no-existe', n: 1 }]) });
    expect(leerCarrito('ana', existe, 10, a)).toEqual([{ id: 'sillon', n: 1, desde: null, precio: null, pct: 0 }]);
    expect(a.m.has(CARRITO_VIEJO)).toBe(false);
    expect(leerCarrito('bea', existe, 10, a)).toEqual([]);
    expect(leerCarrito('ana', existe, 10, a)).toHaveLength(1);
  });

  it('limpia lo que no vale', () => {
    expect(sanoCarrito([{ id: 'mesa', n: 40, desde: 'ayer', precio: -1 }, { id: 'mesa', n: 0 }, null], existe, 10)).toEqual([{ id: 'mesa', n: 10, desde: null, precio: null, pct: 0 }]);
  });

  it('una línea nueva apunta el día y el precio; cambiar la cantidad los conserva', () => {
    let c = cambiarLinea([], 'mesa', 1, { hoy: '2026-11-30', precio: 16, pct: 20 });
    c = cambiarLinea(c, 'mesa', 3, { hoy: '2026-12-03', precio: 20, pct: 0 });
    expect(c).toEqual([{ id: 'mesa', n: 3, desde: '2026-11-30', precio: 16, pct: 20 }]);
    expect(cambiarLinea(c, 'mesa', 0, { hoy: '2026-12-03', precio: 20 })).toEqual([]);
  });

  it('dice desde cuándo lo llevas', () => {
    expect(desdeCuando('2026-12-03', '2026-12-03')).toBe('');
    expect(desdeCuando('2026-12-02', '2026-12-03')).toBe('desde ayer');
    expect(desdeCuando('2026-11-30', '2026-12-03')).toBe('desde el lunes');
    expect(desdeCuando('2026-11-20', '2026-12-03')).toBe('desde el 20 de noviembre');
    expect(desdeCuando(null, '2026-12-03')).toBe('de otra visita');
  });

  it('avisa si ha subido (y si es porque acabó su oferta); bajar no es un aviso', () => {
    const l = { id: 'mesa', n: 2, desde: '2026-12-02', precio: 16, pct: 20 };
    expect(cambiosDe(l, 20, '2026-12-03')).toEqual({ sube: true, acabo: true, antes: 16, otroDia: 'desde ayer' });
    expect(cambiosDe({ ...l, pct: 0 }, 20, '2026-12-02')).toEqual({ sube: true, acabo: false, antes: 16, otroDia: '' });
    expect(cambiosDe({ ...l, precio: 20, pct: 0 }, 16, '2026-12-02').sube).toBe(false);
  });
});
