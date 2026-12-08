// 1.230 · La hora de cada aviso («Hoy, 18:42», «Ayer, 9:05», «3 dic, 18:42») y quitarlos de la lista en este aparato.
import { describe, expect, it } from 'vitest';
import { avisosDe, horaDe } from '../avisos';
import { avisosQuitados, quitarAviso } from '../useAvisos';

const AHORA = new Date(2026, 11, 8, 20, 15).getTime();
const a = (y, m, d, h, min) => new Date(y, m, d, h, min).getTime();

describe('la hora de un aviso', () => {
  it('hoy, ayer, otro día y otro año', () => {
    expect(horaDe(a(2026, 11, 8, 18, 42), AHORA)).toBe('Hoy, 18:42');
    expect(horaDe(a(2026, 11, 8, 0, 5), AHORA)).toBe('Hoy, 0:05');
    expect(horaDe(a(2026, 11, 7, 9, 5), AHORA)).toBe('Ayer, 9:05');
    expect(horaDe(a(2026, 11, 7, 23, 59), AHORA)).toBe('Ayer, 23:59');
    expect(horaDe(a(2026, 11, 3, 18, 42), AHORA)).toBe('3 dic, 18:42');
    expect(horaDe(a(2026, 8, 14, 7, 0), AHORA)).toBe('14 sept, 7:00');
    expect(horaDe(a(2025, 0, 2, 10, 30), AHORA)).toBe('2 ene 2025, 10:30');
  });
  it('sin fecha, nada', () => {
    expect(horaDe(0, AHORA)).toBe('');
    expect(horaDe(Infinity, AHORA)).toBe('');
    expect(horaDe(NaN, AHORA)).toBe('');
  });
});

describe('cada aviso con su hora', () => {
  it('de todo lo que llega, la hora a la que se dejó', () => {
    const t = (m) => new Date(AHORA - m * 60000).toISOString();
    const lista = avisosDe({
      porRestaurar: { id: 9, titulo: 'Rebeca', creado: t(5), amigo: { de: 'a', alias: 'Ana' } },
      restaurados: [{ id: 3, titulo: 'Emma', hecho: t(10), por: 'b', alias: 'Bea', visto: false }],
      regalos: [{ id: 1, de: 'c', alias: 'Ciro', creado: t(20) }],
      recibidas: [{ id: 'n1', sender_id: 'd', alias: 'Dani', created_at: t(30) }],
      amigos: {
        solicitudes: [{ user_id: 'e', alias: 'Elena', desde: t(40) }],
        llaves: [{ codigo: 'K', de: 'f', alias: 'Fran', creada: t(50) }],
        juntos: [{ id: 2, con: 'g', alias: 'Gema', estado: 'invitada', propuse: false, titulo: 'Rebeca', creada: t(60) }],
        recomendaciones: [{ id: 4, de: 'h', alias: 'Hugo', titulo: 'Emma', creada: t(70), vista: false }],
      },
    });
    expect(lista).toHaveLength(8);
    for (const x of lista) expect(x.t).toBeGreaterThan(0);
    expect(Object.fromEntries(lista.map((x) => [x.tipo, Math.round((AHORA - x.t) / 60000)]))).toEqual({
      porRestaurar: 5,
      restaurado: 10,
      regalo: 20,
      postit: 30,
      amigo: 40,
      llave: 50,
      juntos: 60,
      recomendacion: 70,
    });
  });
  it('sin fecha (lo de antes de la migración), sin hora pero en la lista', () => {
    const [x] = avisosDe({ amigos: { llaves: [{ codigo: 'K', de: 'f', alias: 'Fran' }] } });
    expect(x.t).toBe(0);
    expect(horaDe(x.t)).toBe('');
  });
});

describe('quitar un aviso', () => {
  const almacen = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
  };
  it('se guarda por cuenta y no vuelve a la lista', () => {
    const s = almacen();
    quitarAviso('u1', 'regalo:1', s);
    quitarAviso('u1', 'regalo:1', s);
    expect([...avisosQuitados('u1', s)]).toEqual(['regalo:1']);
    expect(avisosQuitados('u2', s).size).toBe(0);
    const lista = avisosDe({
      regalos: [
        { id: 1, alias: 'Ciro', creado: '2026-12-08T10:00:00Z' },
        { id: 2, alias: 'Dani', creado: '2026-12-08T11:00:00Z' },
      ],
      quitados: avisosQuitados('u1', s),
    });
    expect(lista.map((x) => x.id)).toEqual(['regalo:2']);
  });
  it('sin cuenta o sin almacenamiento, no pasa nada', () => {
    expect(() => quitarAviso('', 'x')).not.toThrow();
    expect(avisosQuitados('', almacen()).size).toBe(0);
    const roto = {
      getItem: () => '{',
      setItem: () => {
        throw new Error('lleno');
      },
    };
    expect(avisosQuitados('u1', roto).size).toBe(0);
    expect(() => quitarAviso('u1', 'x', roto)).not.toThrow();
  });
});
