// 1.229 · El encargo de un amigo (cafe-libreria.md §16.4 y §16.8): lo que paga (la mitad), cómo se pinta el libro que llega (su
// palabra en la tapa, el color de su lomo en el café y el adorno de su género) y la carta del buzón cuando vuelve restaurado.
import { describe, expect, it } from 'vitest';
import { ADORNO_GENERO, AMIGO_DICE, AMIGO_N, DANOS, PREMIO_AMIGO, PREMIO_TALLER, encargoAmigoDe, premioAmigo, tapaDe } from '../cafe/cafeTaller';
import { colorDe } from '../cafe/cafeMuebles';
import { lineaPorRestaurar, lineasRestaurados } from '../correo';

describe('lo que paga el libro de un amigo', () => {
  it('la mitad que el de un cliente, redondeando como se aprobó', () => {
    expect(PREMIO_AMIGO).toEqual({ 1: [3, 8], 2: [5, 11], 3: [6, 15] });
    for (const e of [1, 2, 3]) {
      expect(PREMIO_AMIGO[e][0]).toBe(Math.ceil(PREMIO_TALLER[e][0] / 2));
      expect(premioAmigo(e)).toEqual({ granos: PREMIO_AMIGO[e][0], reputacion: PREMIO_AMIGO[e][1] });
    }
    // Fuera de rango, al borde
    expect(premioAmigo(0)).toEqual(premioAmigo(1));
    expect(premioAmigo(9)).toEqual(premioAmigo(3));
  });
});

describe('la tapa del libro de un amigo', () => {
  it('la primera palabra con peso, en mayúsculas, sin tildes pero con la Ñ, y hasta 9 letras', () => {
    expect(tapaDe('El nombre del viento')).toBe('NOMBRE');
    expect(tapaDe('La sombra del viento')).toBe('SOMBRA');
    expect(tapaDe('Cañas y barro')).toBe('CAÑAS');
    expect(tapaDe('Éxodo')).toBe('EXODO');
    expect(tapaDe('Cien años de soledad')).toBe('CIEN');
    expect(tapaDe('Los años')).toBe('AÑOS');
    expect(tapaDe('Supercalifragilístico')).toBe('SUPERCALI');
    expect(tapaDe('¡El niño!')).toBe('NIÑO');
    expect(tapaDe('1984')).toBe('LIBRO');
    expect(tapaDe('')).toBe('LIBRO');
  });

  it('llega como un encargo más del banco, con su amigo y sin texto libre', () => {
    const e = encargoAmigoDe({
      id: 41,
      titulo: 'La sombra del faro',
      genero: 'misterio',
      danos: ['esquinas', 'desgarro', 'nada'],
      de: 'u-bea',
      alias: 'Bea',
      llega: '2026-12-08',
    });
    expect(e).toMatchObject({
      n: AMIGO_N + 41,
      id: 41,
      amigo: { de: 'u-bea', alias: 'Bea', avatar_id: null },
      // Los daños, en el orden en que se trabajan, y solo los que existen
      danos: ['desgarro', 'esquinas'],
      llega: '2026-12-08',
      primero: false,
      titulo: 'La sombra del faro',
      autor: 'De la balda de Bea',
      tapa: 'SOMBRA',
      adorno: ADORNO_GENERO.misterio,
      cliente: { quien: 'Bea', dice: AMIGO_DICE },
    });
    // La tela, del mismo color que su lomo en el café de Bea
    expect(e.tela).toEqual(colorDe('La sombra del faro'));
    // Siempre el mismo dibujo para el mismo libro
    expect(encargoAmigoDe({ id: 7, titulo: 'La sombra del faro', danos: ['polvo'] }).libro).toBe(e.libro);
    expect(e.libro).toBeGreaterThanOrEqual(0);
    expect(e.libro).toBeLessThan(997);
    // Sin género conocido, la flor; sin alias, «Un amigo»
    expect(encargoAmigoDe({ id: 1, titulo: 'X', danos: ['polvo'] })).toMatchObject({ adorno: 'flor', autor: 'De la balda de Un amigo' });
  });

  it('lo que no se entiende, fuera', () => {
    expect(encargoAmigoDe(null)).toBeNull();
    expect(encargoAmigoDe({ id: 0, titulo: 'A', danos: ['polvo'] })).toBeNull();
    expect(encargoAmigoDe({ id: 2, titulo: '  ', danos: ['polvo'] })).toBeNull();
    expect(encargoAmigoDe({ id: 2, titulo: 'A', danos: ['nada'] })).toBeNull();
    expect(Object.keys(ADORNO_GENERO)).toHaveLength(10);
    expect(DANOS).toHaveLength(8);
  });
});

describe('la carta del buzón', () => {
  it('quién te lo devolvió, con sus estrellas; las cinco últimas', () => {
    const r = (id, alias, estrellas) => ({ id, alias, titulo: `Libro ${id}`, estrellas });
    expect(lineasRestaurados([r(1, 'Bea', 3)])).toEqual(['Bea te ha devuelto «Libro 1» restaurado en su taller (★★★). Lleva su franja dorada en el lomo.']);
    expect(lineasRestaurados([r(1, null, 1)])[0]).toMatch(/^Un amigo te ha devuelto «Libro 1» restaurado en su taller \(★\)/);
    expect(lineasRestaurados(Array.from({ length: 8 }, (_, k) => r(k + 1, 'Bea', 2)))).toHaveLength(5);
    expect(lineasRestaurados(null)).toEqual([]);
    // Y el que te espera en el banco, mientras espera
    const e = encargoAmigoDe({ id: 41, titulo: 'La sombra del faro', danos: ['polvo'], alias: 'Bea' });
    expect(lineaPorRestaurar(e)).toEqual(['Bea te ha mandado «La sombra del faro» para que se lo restaures. Te espera en el banco de tu taller.']);
    expect(lineaPorRestaurar(null)).toEqual([]);
  });
});
