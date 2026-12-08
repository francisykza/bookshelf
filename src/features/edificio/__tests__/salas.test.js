// 1.204 · La casa crece (docs/qa/casa-crece.md): las salas de la casa en las reglas del piso (room.js, salas.js, inventory.js).
import { describe, expect, it } from 'vitest';
import { addItem, check, medidas, origenSala, validateRoom } from '../room';
import { conSala, huecoEn, salaComoPiso, salasDe, siguienteReforma, todosLosMuebles } from '../salas';
import { freeCopies, missingCopy } from '../inventory';

const base = (extra = {}) => ({ v: 1, pared: 'yeso', suelo: 'tablas', items: [{ uid: 1, id: 'sillon', x: 2, y: 2, rot: 0, tono: 0 }], ...extra });

describe('las salas de la casa', () => {
  it('un piso sin salas se queda igual', () => {
    const r = validateRoom(base());
    expect(r.salas).toBeUndefined();
    expect(salasDe(r)).toEqual([]);
  });

  it('valida cada sala con sus medidas y solo lo de suelo', () => {
    const ok = validateRoom(base({ salas: { galeria: [{ uid: 2, id: 'mesa-baja', x: 1, y: 5, rot: 0, tono: 0 }], terraza: [] } }));
    expect(ok.salas.galeria).toHaveLength(1);
    expect(ok.salas.terraza).toEqual([]);
    expect(salasDe(ok)).toEqual(['terraza', 'galeria']);
    // Fuera de la terracita (5 × 3)
    expect(validateRoom(base({ salas: { terraza: [{ uid: 2, id: 'mesa-baja', x: 4, y: 2, rot: 0, tono: 0 }] } }))).toBeNull();
    // Nada colgado en una sala
    expect(validateRoom(base({ salas: { galeria: [{ uid: 2, id: 'cuadro', pared: 'fondo', a: 0, tono: 0 }] } }))).toBeNull();
    // Una sala que no existe
    expect(validateRoom(base({ salas: { azotea: [] } }))).toBeNull();
  });

  it('no repite identificadores en toda la casa', () => {
    expect(validateRoom(base({ salas: { galeria: [{ uid: 1, id: 'mesa-baja', x: 0, y: 0, rot: 0, tono: 0 }] } }))).toBeNull();
  });

  it('el paso a una sala no deja colgar nada en ese trozo de pared', () => {
    const r = validateRoom(base({ salas: { galeria: [] } }));
    expect(huecoEn(r, 'der')).toEqual({ sala: 'galeria', a0: 3, a1: 5 });
    expect(check(r, { uid: 9, id: 'cuadro', pared: 'der', a: 4, tono: 0 }).reason).toBe('hueco');
    expect(check(r, { uid: 9, id: 'cuadro', pared: 'der', a: 0, tono: 0 }).ok).toBe(true);
    // Sin la terracita, la pared de delante es toda tuya
    expect(check(r, { uid: 9, id: 'cuadro', pared: 'frente', a: 1, tono: 0 }).ok).toBe(true);
  });

  it('decorar una sala: sus medidas, identificadores nuevos y vuelta a la casa', () => {
    const casa = validateRoom(base({ salas: { galeria: [] } }));
    const sala = salaComoPiso(casa, 'galeria');
    expect(medidas(sala)).toMatchObject({ w: 12, d: 10, maxItems: 40 });
    const { room, item } = addItem(sala, 'mesa-baja');
    expect(item.uid).toBe(2);
    const otra = conSala(casa, 'galeria', room);
    expect(todosLosMuebles(otra).map((i) => i.uid)).toEqual([1, 2]);
    expect(validateRoom(otra)).not.toBeNull();
  });

  it('las copias cuentan en toda la casa', () => {
    const inv = { copias: { 'mesa-baja': 1, sillon: 1 } };
    const casa = validateRoom(base({ salas: { galeria: [{ uid: 2, id: 'mesa-baja', x: 1, y: 5, rot: 0, tono: 0 }] } }));
    expect(freeCopies(inv, casa, 'mesa-baja')).toBe(0);
    expect(freeCopies(inv, salaComoPiso(casa, 'terraza'), 'mesa-baja')).toBe(0);
    expect(missingCopy({ copias: { sillon: 1 } }, casa)).toBe('mesa-baja');
  });

  it('dónde empieza cada sala, con las obras', () => {
    expect(origenSala({}, 'galeria')).toEqual({ x: 9.14, z: 0 });
    expect(origenSala({ tam: 11 }, 'terraza')).toEqual({ x: 0, z: 11.14 });
  });

  it('la siguiente reforma va después de la primera obra', () => {
    expect(siguienteReforma(base(), 0)).toBeNull();
    expect(siguienteReforma(base(), 1).sala).toBe('terraza');
    expect(siguienteReforma(base({ salas: { terraza: [] } }), 1).sala).toBe('galeria');
    expect(siguienteReforma(base({ salas: { terraza: [], galeria: [] } }), 3)).toBeNull();
  });
});
