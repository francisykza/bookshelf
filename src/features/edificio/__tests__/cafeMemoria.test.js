// 1.249 · La memoria de lector, sin servidor: quién vuelve tal como llega, lo que dice y lo que pide.
import { describe, expect, it } from 'vitest';
import { clientesDelDia } from '../cafe/cafeClientes';
import { pedidosLibro } from '../cafe/cafeLibreria';
import { cierreDe, saludoVuelve, tituloCorto, vuelveDe } from '../cafe/cafeMemoria';

const V = { clave: 'b1', titulo: 'El nombre del viento', genero: 'fantasia', cara: 4242 };
const BALDA = [
  { clave: 'b1', title: 'El nombre del viento', genero: 'fantasia', paginas: 800, ejemplares: 1 },
  { clave: 'b2', title: 'La bruja del faro', genero: 'fantasia', paginas: 200, ejemplares: 1 },
  { clave: 'b3', title: 'Crimen en la lonja', genero: 'misterio', paginas: 280, ejemplares: 1 },
];
const dia = (vuelve) => ({ dia: '2026-12-13', clientes: [0, 1, 2].map((k) => ({ n: k + 1, semilla: 1000 + k, vuelve: k === 1 ? vuelve : null, excentrico: k === 2, quien: 0 })), habituales: [], virales: [] });

describe('el lector que vuelve', () => {
  it('se comprueba lo que llega', () => {
    expect(vuelveDe(V)).toEqual(V);
    expect(vuelveDe(null)).toBeNull();
    expect(vuelveDe({ clave: 'x', titulo: ' ' })).toBeNull();
  });

  it('pide otro de su género, nunca prometiendo el mismo; los demás piden como siempre', () => {
    const antes = pedidosLibro(dia(null), BALDA);
    const con = pedidosLibro(dia(V), BALDA);
    expect(con[2]).toMatchObject({ id: 'libro', genero: 'fantasia', extension: 'corto' });
    expect(con[1]).toEqual(antes[1]);
    // Si de su género solo queda el mismo libro, pide lo que haya y no promete «algo parecido»
    const p = pedidosLibro(dia(V), BALDA.filter((b) => b.clave !== 'b2'))[2];
    expect(p.id).toBe('libro');
  });

  it('el saludo nombra el libro y solo busca «algo parecido» si lo pide', () => {
    expect(saludoVuelve(V, { id: 'libro', genero: 'fantasia' }, 0)).toBe('¡Me encantó «El nombre del viento» la última vez! Hoy busco algo parecido para acompañar mi taza.');
    for (const s of [0, 1, 2, 3]) expect(saludoVuelve(V, { id: 'libro', genero: 'misterio' }, s)).not.toMatch(/parecido|estilo/);
    expect(saludoVuelve(V, { id: 'nada' })).toBe('¡Hola otra vez! Me encantó «El nombre del viento».');
    const largo = tituloCorto('El extraordinario viaje del faquir que se quedó atrapado en un armario de Ikea');
    expect(largo.length).toBeLessThanOrEqual(49);
    expect(largo.endsWith('…')).toBe(true);
  });

  it('es la misma persona, y el excéntrico nunca vuelve', () => {
    const [, b, c] = clientesDelDia(dia(V), {});
    const [otra] = clientesDelDia({ clientes: [{ n: 1, semilla: V.cara }] }, {});
    expect(b.aspecto).toEqual(otra.aspecto);
    expect(b.vuelve).toEqual(V);
    expect(c.vuelve).toBeNull();
  });
});

it('el resumen del turno', () => {
  expect(cierreDe({ clientes: 3, racha: 2, granos: 40, reputacion: 60, bono: 15, nuevo: true })).toEqual({ clientes: 3, racha: 2, granos: 40, reputacion: 60, bono: 15, nuevo: true });
  expect(cierreDe(null)).toBeNull();
});
