// 1.218 · Los revestimientos de pared: cada uno pinta algo distinto del liso, en cualquier color, y el piso los guarda.
import { describe, expect, it } from 'vitest';
import { createRaster } from '../../minigames/libreria-puerto/raster';
import { PAREDES, REVESTIMIENTOS } from '../../edificio/catalog';
import { createRoom, setRevest, validateRoom } from '../../edificio/room';
import { revestimiento } from '../revestimientos';

const r = createRaster({ W: 2, H: 2, S: 1, yaw: 0, ox: 0, oy: 0 });
const W = 4;
const H = 4;
const PX = 32;

/** Los píxeles de una pared de 4 × 4 celdas, a 32 px por celda como en la casa. */
function pared(id, tono) {
  const pinta = revestimiento(id, tono, r);
  const out = [];
  for (let y = 0; y < H * PX; y += 1)
    for (let x = 0; x < W * PX; x += 1)
      out.push(
        pinta
          ? pinta({
              x,
              y,
              s: (x + 0.5) / PX,
              z: (y + 0.5) / PX,
              w: W,
              h: H,
              luz: 0,
            })
          : null,
      );
  return out;
}

describe('los revestimientos de pared', () => {
  it('liso no pinta nada: queda el enlucido de siempre', () => {
    expect(revestimiento('liso', PAREDES[0].color, r)).toBeNull();
    expect(revestimiento(undefined, PAREDES[0].color, r)).toBeNull();
  });

  it('los otros diez, en cada color, pintan con más de un tono y sin huecos raros', () => {
    for (const { id } of REVESTIMIENTOS.filter((x) => x.id !== 'liso'))
      for (const { color } of PAREDES) {
        const px = pared(id, color);
        const pintados = px.filter((p) => p !== null);
        expect(pintados.length, id).toBeGreaterThan(px.length * 0.03); // los ramitos son pocos píxeles sobre el liso
        expect(
          pintados.every((p) => Number.isInteger(p) && p >>> 24 === 255),
          id,
        ).toBe(true);
        expect(new Set(pintados).size, id).toBeGreaterThan(1);
      }
  });

  it('cinco se compran y cinco son regalos de la hucha, uno por paso', () => {
    expect(REVESTIMIENTOS.filter((x) => x.precio > 0).map((x) => x.precio)).toEqual([60, 90, 120, 150, 150]);
    expect(REVESTIMIENTOS.filter((x) => x.hito).map((x) => x.hito)).toEqual([1, 2, 3, 4, 5]);
  });

  it('el piso guarda el revestimiento y rechaza uno que no existe', () => {
    const room = setRevest(createRoom(), 'ladrillo');
    expect(room.revest).toBe('ladrillo');
    expect(setRevest(room, 'liso').revest).toBeUndefined();
    expect(setRevest(room, 'oro macizo')).toBe(room);
    expect(validateRoom(JSON.parse(JSON.stringify(room)))?.revest).toBe('ladrillo');
    expect(validateRoom({ ...createRoom(), revest: 'oro macizo' })).toBeNull();
    expect(validateRoom(createRoom())?.revest).toBeUndefined();
  });
});
