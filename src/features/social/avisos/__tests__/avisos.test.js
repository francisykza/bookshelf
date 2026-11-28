// 1.169 · Las reglas de los avisos del ordenador (docs/qa/comunidad-amigos.md, bloque 4).
import { describe, expect, it } from 'vitest';
import { avisosDe, cuandoDe, fraseDe } from '../avisos';

const AHORA = Date.parse('2026-11-28T12:00:00.000Z');
const hace = (h) => new Date(AHORA - h * 3600000).toISOString();

describe('avisosDe', () => {
  it('junta lo pendiente de las tres fuentes y deja fuera lo ya hecho', () => {
    const lista = avisosDe({
      regalos: [{ id: 7, de: 'b', alias: 'Bruno', mueble: 'sillon', creado: hace(2) }],
      recibidas: [
        { id: 'n1', sender_id: 'c', alias: 'Carla', body: 'Hola', created_at: hace(1), read_at: null },
        { id: 'n2', sender_id: 'd', alias: 'Dani', dibujo: [{ c: 0, p: [1, 2] }], created_at: hace(5), read_at: null },
        { id: 'n3', sender_id: 'c', alias: 'Carla', created_at: hace(3), read_at: hace(2) },
        { id: 'n4', sender_id: 'c', alias: 'Carla', created_at: hace(3), read_at: null, withdrawn_at: hace(1) },
      ],
      amigos: {
        llaves: [{ codigo: 'BRUNWK3Y', de: 'b', alias: 'Bruno' }],
        juntos: [
          { id: 'j1', con: 'c', alias: 'Carla', titulo: 'Rebeca', estado: 'invitada', propuse: false },
          { id: 'j2', con: 'b', alias: 'Bruno', titulo: 'Drácula', estado: 'invitada', propuse: true },
          { id: 'j3', con: 'b', alias: 'Bruno', titulo: 'Circe', estado: 'activa', propuse: false },
        ],
        recomendaciones: [
          { id: 'r1', de: 'b', alias: 'Bruno', titulo: 'Orgullo y prejuicio', creada: hace(4), vista: false },
          { id: 'r2', de: 'b', alias: 'Bruno', titulo: 'Emma', creada: hace(4), vista: true },
        ],
      },
    });
    expect(lista.map((a) => a.id)).toEqual(['llave:BRUNWK3Y', 'juntos:j1', 'postit:n1', 'regalo:7', 'recomendacion:r1', 'dibujo:n2']);
    expect(lista.map((a) => a.destino)).toEqual(['amigos', 'amigos', 'tablon', 'piso', 'amigos', 'tablon']);
  });

  it('sin una fuente (sin su migración o sin respuesta), sigue con las demás', () => {
    expect(avisosDe({ regalos: null, recibidas: null, amigos: null })).toEqual([]);
    expect(avisosDe({ regalos: [{ id: 1, alias: 'Bruno', creado: hace(1) }] }).map((a) => a.tipo)).toEqual(['regalo']);
  });

  it('de una cuenta borrada o sin alias, «Alguien»', () => {
    expect(avisosDe({ recibidas: [{ id: 'n', sender_id: null, created_at: hace(1) }] })[0].alias).toBe('Alguien');
  });
});

describe('las frases', () => {
  it('dicen qué es y dónde está', () => {
    expect(fraseDe({ tipo: 'regalo' })).toBe('te ha dejado un regalo envuelto en tu piso.');
    expect(fraseDe({ tipo: 'dibujo' })).toBe('te ha dejado un dibujo en tu tablón.');
    expect(fraseDe({ tipo: 'recomendacion', titulo: 'Emma' })).toBe('te recomienda «Emma».');
    expect(fraseDe({ tipo: 'juntos', titulo: 'Rebeca' })).toBe('te propone leer «Rebeca» a la vez.');
    expect(fraseDe({ tipo: 'llave' })).toBe('te ha dado la llave de su edificio.');
  });

  it('cuándo, en palabras', () => {
    expect(cuandoDe(AHORA - 10 * 60000, AHORA)).toBe('hace un rato');
    expect(cuandoDe(AHORA - 3 * 3600000, AHORA)).toBe('hace 3 horas');
    expect(cuandoDe(AHORA - 30 * 3600000, AHORA)).toBe('ayer');
    expect(cuandoDe(AHORA - 4 * 86400000, AHORA)).toBe('hace 4 días');
    expect(cuandoDe(Infinity, AHORA)).toBe('');
  });
});
