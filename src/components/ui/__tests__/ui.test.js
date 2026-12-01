// 1.185 · Libotown Design System, Fase 1 (docs/DESIGN_SYSTEM.md): las divisas (nombre, dibujo, cifra y su línea) y el registro
// de diálogos abiertos (el «isAnyModalOpen» de la especificación). Sin DOM: el registro recibe un elemento simulado.
import { describe, expect, it } from 'vitest';
import { DIVISAS, divisa, etiquetaCantidad, formatoCantidad } from '../divisas.js';
import { ATRIBUTO, crearRegistro } from '../modalesAbiertos.js';

describe('Design System · divisas', () => {
  it('están las siete, cada una con su nombre, su dibujo y su línea', () => {
    expect(Object.keys(DIVISAS)).toEqual(['libocoins', 'granos', 'reputacion', 'fichas', 'garbanzos', 'sellos', 'plumas']);
    for (const d of Object.values(DIVISAS)) {
      expect(d.titulo).toBeTruthy();
      expect(d.nombre).toBeTruthy();
      expect(d.icono.base || d.icono.filas).toBeTruthy();
      // Una línea en la nota (unos 300 px a 14 px): cómo se gana y dónde se gasta, sin párrafos
      expect(d.explica.length).toBeLessThanOrEqual(120);
      expect(d.explica).toMatch(/\.$/);
    }
  });

  it('los dibujos de píxel tienen todas sus letras en la paleta', () => {
    for (const d of Object.values(DIVISAS)) {
      if (!d.icono.filas) continue;
      const letras = new Set(d.icono.filas.join('').replace(/\./g, ''));
      for (const l of letras) expect(d.icono.paleta[l], `${d.id}: «${l}» sin color`).toBeTruthy();
    }
  });

  it('una divisa que no existe es un error, no una cápsula a medias', () => {
    expect(() => divisa('doblones')).toThrow(/desconocida/);
  });

  it('las cifras llevan punto de millares desde 1.000', () => {
    expect(formatoCantidad(0)).toBe('0');
    expect(formatoCantidad(999)).toBe('999');
    expect(formatoCantidad(6313)).toBe('6.313');
    expect(formatoCantidad(1234567)).toBe('1.234.567');
    expect(formatoCantidad(12.9)).toBe('12');
    expect(formatoCantidad(-1500)).toBe('−1.500');
    expect(formatoCantidad(undefined)).toBe('0');
  });

  it('el lector de pantalla oye la cifra y el nombre', () => {
    expect(etiquetaCantidad('libocoins', 6313)).toBe('6.313 Libocoins');
    expect(etiquetaCantidad('reputacion', 2886)).toBe('2.886 de reputación');
  });
});

describe('Design System · diálogos abiertos', () => {
  const elemento = () => {
    const attrs = new Map();
    return { setAttribute: (k, v) => attrs.set(k, v), removeAttribute: (k) => attrs.delete(k), get: (k) => attrs.get(k) };
  };

  it('marca el html mientras haya uno abierto y lo quita con el último', () => {
    const el = elemento();
    const r = crearRegistro(el);
    expect(r.hayAbierto()).toBe(false);
    const cerrarA = r.abrir();
    const cerrarB = r.abrir();
    expect(el.get(ATRIBUTO)).toBe('2');
    cerrarA();
    expect(r.hayAbierto()).toBe(true);
    expect(el.get(ATRIBUTO)).toBe('1');
    cerrarB();
    expect(r.hayAbierto()).toBe(false);
    expect(el.get(ATRIBUTO)).toBeUndefined();
  });

  it('cerrar dos veces el mismo no resta dos', () => {
    const r = crearRegistro(elemento());
    const cerrarA = r.abrir();
    r.abrir();
    cerrarA();
    cerrarA();
    expect(r.cuantos()).toBe(1);
  });

  it('avisa a quien escucha en cada cambio, y deja de avisar al soltarlo', () => {
    const r = crearRegistro(elemento());
    const oido = [];
    const soltar = r.escuchar((v) => oido.push(v));
    const cerrar = r.abrir();
    cerrar();
    soltar();
    r.abrir();
    expect(oido).toEqual([true, false]);
  });

  it('sin documento (el servidor de pruebas) no falla', () => {
    const r = crearRegistro(() => null);
    expect(() => r.abrir()()).not.toThrow();
  });
});
