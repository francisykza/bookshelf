// 1.250 · Un piso guardado que esta versión no sabe leer nunca se cambia por el de estreno: antes se guardaba encima y los muebles
// colocados se perdían.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const savePiso = vi.hoisted(() => vi.fn(() => Promise.resolve()));
vi.mock('../service', () => ({ savePiso, repartoLocal: () => null, loadEdificio: vi.fn() }));

import { adoptMyPiso } from '../myPiso';
import { cachedMyPiso, forgetMyPiso } from '../myPisoCache';
import { starterRoom } from '../demo';

const portal = (yo) => ({ edificio: 'e', puerta: '2B', vecinos: [{ yo: true, user_id: 'ana', ...yo }] });

beforeEach(() => {
  forgetMyPiso();
  savePiso.mockClear();
});

describe('tu piso al llegar del servidor', () => {
  it('guardado pero ilegible para esta versión: se dice y no se escribe nada', async () => {
    const layout = { ...starterRoom(), suelo: 'un-suelo-del-futuro' };
    expect(() => adoptMyPiso('ana', portal({ layout, room: null }))).toThrow(/sigue guardado/);
    await Promise.resolve();
    expect(savePiso).not.toHaveBeenCalled();
    expect(cachedMyPiso('ana')).toBeNull();
  });

  it('sin piso guardado (cuenta nueva): el de estreno, como siempre', async () => {
    const d = adoptMyPiso('ana', portal({ layout: null, room: null }));
    expect(d.vecinos[0].room.items.length).toBeGreaterThan(0);
    await vi.waitFor(() => expect(savePiso).toHaveBeenCalledTimes(1));
  });

  it('con tu piso, el tuyo y sin guardar', async () => {
    const room = starterRoom();
    expect(adoptMyPiso('ana', portal({ layout: room, room })).vecinos[0].room).toEqual(room);
    await Promise.resolve();
    expect(savePiso).not.toHaveBeenCalled();
  });
});
