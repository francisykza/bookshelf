import { describe, expect, it } from 'vitest';
import { BASE, LUGARES, ZOOM_FOTO, dondeEstoy, eleccionInicial, encuadreFoto, lugar, lugaresConAviso, nombreDe } from '../lugares';
import { mensajeLlegada } from '../../edificio/llegada';

describe('1.188 · los sitios del mapa de Libotown', () => {
  it('son los seis, sin la azotea ni la sala de lectura, y cada uno dentro del lienzo', () => {
    expect(LUGARES.map((l) => l.id)).toEqual(['piso', 'vecinos', 'cafe', 'hotel', 'almacen', 'casino']);
    for (const l of LUGARES) {
      expect(l.x).toBeGreaterThan(10);
      expect(l.x).toBeLessThan(90);
      expect(l.y).toBeGreaterThan(8);
      expect(l.y).toBeLessThan(94);
      expect(l.descripcion.length).toBeGreaterThan(10);
    }
  });

  it('los carteles de un mismo edificio no se pisan (cada columna, a más de un cartel de distancia)', () => {
    for (const x of [24, 76]) {
      const ys = LUGARES.filter((l) => l.x === x)
        .map((l) => l.y)
        .sort((a, b) => a - b);
      for (let i = 1; i < ys.length; i += 1) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(14);
    }
  });

  it('el camino de cada sitio es el de ir andando desde tu piso', () => {
    expect(BASE.panel).toMatchObject({ type: 'pisoLab' });
    expect(lugar('piso').pasos).toEqual([]);
    expect(lugar('vecinos').pasos).toEqual([{ view: 'room', panel: { type: 'edificio' } }]);
    expect(lugar('cafe').pasos.at(-1).panel).toEqual({ type: 'edificio', id: 'tienda' });
    expect(lugar('hotel').pasos.at(-1).panel).toEqual({ type: 'edificio', id: 'hotel', from: 'mapa' });
    // Las salas son una capa del hotel: su entrada es la del hotel con la sala, sin el modo «directo» de Libo o del ordenador
    expect(lugar('casino').pasos).toHaveLength(2);
    expect(lugar('casino').pasos[1].panel).toEqual({ type: 'edificio', id: 'hotel', section: 'casino', from: 'mapa' });
    expect(lugar('almacen').pasos[1].panel).toEqual({ type: 'edificio', id: 'hotel', section: 'lonja', from: 'mapa' });
  });

  it('1.227 · la miniatura del pie se centra en el trozo del dibujo de cada sitio, sin salirse', () => {
    // El centro que queda a la vista con una posición p: p + (50 − p) / ZOOM_FOTO
    const centro = (p, z) => p + (50 - p) / z;
    for (const l of LUGARES) {
      const { x, y } = encuadreFoto(l);
      for (const v of [x, y]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
      expect(centro(x, ZOOM_FOTO.x)).toBeCloseTo(l.foto[0], 0);
      expect(centro(y, ZOOM_FOTO.y)).toBeCloseTo(l.foto[1], 0);
    }
    // El café enseña su escaparate, más abajo que su cartel
    expect(lugar('cafe').foto[1]).toBeGreaterThan(lugar('cafe').y);
    // Un punto en el borde no saca el dibujo de la caja
    expect(encuadreFoto({ foto: [2, 99] })).toEqual({ x: 0, y: 100 });
  });

  it('el café lleva el nombre que elegiste', () => {
    expect(nombreDe(lugar('cafe'), 'La Última Página')).toBe('La Última Página');
    expect(nombreDe(lugar('cafe'))).toBe('Tu café');
    expect(nombreDe(lugar('hotel'), 'La Última Página')).toBe('Gran Hotel');
  });

  it('sabe dónde estás, también dentro del hotel', () => {
    expect(dondeEstoy({ panel: { type: 'pisoLab', id: 'mio' } })).toBe('piso');
    expect(dondeEstoy({ panel: { type: 'edificio' } })).toBe('vecinos');
    expect(dondeEstoy({ panel: { type: 'edificio', id: 'tienda' } })).toBe('cafe');
    expect(dondeEstoy({ panel: { type: 'edificio', id: 'tienda' } }, { cafeAjeno: true })).toBeNull();
    expect(dondeEstoy({ panel: { type: 'edificio', id: 'hotel' } })).toBe('hotel');
    expect(dondeEstoy({ panel: { type: 'edificio', id: 'hotel' } }, { salaHotel: 'casino' })).toBe('casino');
    expect(dondeEstoy({ panel: { type: 'edificio', id: 'hotel' } }, { salaHotel: 'lonja' })).toBe('almacen');
    expect(dondeEstoy({ panel: { type: 'edificio', id: 'hotel' } }, { salaHotel: 'cafe' })).toBe('hotel');
    expect(dondeEstoy({ panel: { type: 'edificio', id: 'u-123' } })).toBeNull();
    expect(dondeEstoy({ panel: { type: 'social' } })).toBeNull();
    expect(dondeEstoy({ panel: null })).toBeNull();
  });

  it('los avisos salen de lo que ya sabe la app (lo de Libo)', () => {
    expect([...lugaresConAviso()]).toEqual([]);
    const avisos = [{ id: 'correo' }, { id: 'almacen' }, { id: 'cafe' }, { id: 'otra' }];
    expect([...lugaresConAviso({ avisos })].sort()).toEqual(['almacen', 'cafe', 'vecinos']);
    expect(lugaresConAviso({ hoy: { casino: { quedan: 2, mesas: [] } } }).has('casino')).toBe(true);
    expect(lugaresConAviso({ hoy: { casino: { quedan: 0, mesas: [] }, ruleta: { giro: true } } }).has('casino')).toBe(false);
    expect(lugaresConAviso({ hoy: { ruleta: { giro: null } } }).has('casino')).toBe(true);
    const hoy = { armario: { hechas: ['leer'] }, misiones: ['leer', 'albaran', 'visita'] };
    expect([...lugaresConAviso({ hoy })].sort()).toEqual(['almacen', 'vecinos']);
    // Sin saber qué está hecho (sin la migración), los encargos no avisan
    expect(lugaresConAviso({ hoy: { armario: null, misiones: ['albaran'] } }).size).toBe(0);
  });

  it('al abrir, elige lo primero pendiente que no sea donde estás', () => {
    expect(eleccionInicial('piso', new Set(['casino', 'piso']))).toBe('casino');
    expect(eleccionInicial('hotel', new Set())).toBe('hotel');
    expect(eleccionInicial(null, new Set())).toBe('piso');
  });

  it('bajando al casino, la pantalla de carga lo dice', () => {
    expect(mensajeLlegada('hotel', 'casino')).toBe('Bajando al casino…');
    expect(mensajeLlegada('hotel', 'lonja')).toBe('Abriendo el portón del almacén…');
  });
});

describe('1.188 · el nombre de tu café para el mapa', () => {
  const memoria = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
  };
  it('se apunta por cuenta al entrar y se lee después; sin nombre, nada', async () => {
    const { apuntarNombreCafe, nombreCafeApuntado } = await import('../nombreCafe');
    const s = memoria();
    expect(nombreCafeApuntado('u1', s)).toBeNull();
    apuntarNombreCafe('u1', '  La Última Página ', s);
    expect(nombreCafeApuntado('u1', s)).toBe('La Última Página');
    expect(nombreCafeApuntado('u2', s)).toBeNull();
    apuntarNombreCafe('u1', '   ', s);
    expect(nombreCafeApuntado('u1', s)).toBe('La Última Página');
    expect(nombreCafeApuntado(null, s)).toBeNull();
  });
});
