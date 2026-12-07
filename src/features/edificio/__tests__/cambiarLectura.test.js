// 1.219 · Cambiar tu estantería y tu mesita por otro modelo (esenciales.js), en Decorar → Esenciales y al sacarlas de su caja.
import { describe, expect, it } from 'vitest';
import { mainShelf, readingTable } from '../../pisoLab/essentials';
import { catalogItem } from '../catalog';
import { starterRoom } from '../demo';
import { CAMBIABLES, GUARDIA, MESITA, ROLES, faltan, hacerPrincipal, itemsDeRol, opcionesDe, sustituir, zonaLibro } from '../esenciales';
import { regaloDePaso, ESCALERA } from '../obras';
import { itemsOn, rectOf } from '../room';
import { ESTANTERIAS_LECTURA, HITOS_LECTURA, MESITAS_LECTURA } from '../variantesLectura';

const ESTANTERIA = ROLES.find((r) => r.id === 'estanteria');
const casa = (cambia = (items) => items) => {
  const r = starterRoom();
  return { ...r, items: cambia(r.items), guard: GUARDIA };
};
const inv = (copias) => ({ copias, acabados: {} });

describe('cambiar tu estantería y tu mesita', () => {
  it('la mesita se cambia pero no es obligatoria; la estantería, sí', () => {
    expect(CAMBIABLES).toContain(MESITA);
    expect(ROLES).not.toContain(MESITA);
    expect(faltan(casa((l) => l.filter((i) => !MESITA.modelos.includes(i.id)))).map((r) => r.id)).not.toContain('mesita');
    expect(GUARDIA.keeps(casa(), itemsDeRol(casa(), ESTANTERIA)[0])).toBe(true);
  });

  it('cualquiera de las de autor, en el mismo sitio, con el mismo giro y lo que hay encima', () => {
    const room = casa();
    const shelf = mainShelf(room);
    const mesa = readingTable(room);
    const encima = itemsOn(room, mesa.uid).map((i) => i.uid);
    for (const id of ESTANTERIAS_LECTURA) {
      const r = sustituir(room, shelf.uid, { id });
      expect(r.error, id).toBeUndefined();
      expect(mainShelf(r.room), id).toMatchObject({ uid: shelf.uid, id, rot: shelf.rot });
      if (catalogItem(id).w === 2) expect(r.item).toMatchObject({ x: shelf.x, y: shelf.y });
      expect(r.room.items).toHaveLength(room.items.length);
    }
    for (const id of MESITAS_LECTURA) {
      const r = sustituir(room, mesa.uid, { id });
      expect(r.error, id).toBeUndefined();
      expect(readingTable(r.room), id).toMatchObject({ uid: mesa.uid, id, x: mesa.x, y: mesa.y });
      expect(r.room.items).toHaveLength(room.items.length);
      // La mesa de atril deja libre la celda del libro (lo que había ahí pasa a otra superficie); las demás no tocan nada
      if (catalogItem(id).atril) expect(zonaLibro(r.room).invasores, id).toEqual([]);
      else expect(itemsOn(r.room, mesa.uid).map((i) => i.uid), id).toEqual(encima);
    }
    // Una estantería no se cambia por una mesita
    expect(sustituir(room, shelf.uid, { id: 'kotatsu' }).error).toBe('desconocido');
  });

  it('el atril se pone de cara a tu asiento', () => {
    for (const rot of [0, 1, 2, 3]) {
      const libre = { ...casa(), items: [{ uid: 1, id: 'mesa-baja', x: 4, y: 4, rot, tono: 0 }, { uid: 2, id: 'sillon', x: rot % 2 ? 6 : 4, y: rot % 2 ? 4 : 6, rot: 0, tono: 0 }] };
      const { item } = sustituir(libre, 1, { id: 'mesa-atril' });
      const [m, s] = [rectOf(item), rectOf(libre.items[1])];
      const [fx, fy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][item.rot];
      expect(fx * (s.x0 + s.x1 - m.x0 - m.x1) + fy * (s.y0 + s.y1 - m.y0 - m.y1), `giro ${rot}`).toBeGreaterThan(0);
    }
  });

  it('con dos puestas manda la que lleva más tiempo, y la otra puede pasar a ser la tuya sin moverse', () => {
    const room = casa((l) => [...l, { uid: 900, id: 'estanteria-arco', x: 4, y: 7, rot: 0, tono: 1 }]);
    const antes = mainShelf(room);
    expect(itemsDeRol(room, ESTANTERIA).map((i) => i.uid)).toEqual([antes.uid, 900]);
    const r = hacerPrincipal(room, antes.uid, 900);
    expect(mainShelf(r.room)).toMatchObject({ id: 'estanteria-arco', x: 4, y: 7, tono: 1 });
    expect(r.room.items.find((i) => i.uid === 900)).toMatchObject({ id: antes.id, x: antes.x, y: antes.y });
    expect(hacerPrincipal(room, antes.uid, readingTable(room).uid).error).toBe('desconocido');
  });

  it('se ofrecen las que tienes en la balda, no las que no son tuyas', () => {
    const room = casa();
    const shelf = mainShelf(room);
    expect(opcionesDe(inv({ estanteria: 1, 'libreria-nogal': 1 }), room, ESTANTERIA, shelf).map((o) => o.id)).toEqual(['libreria-nogal']);
    expect(opcionesDe(inv({ 'mesa-baja': 1, kotatsu: 1 }), room, MESITA, readingTable(room)).map((o) => o.id)).toEqual(['kotatsu']);
  });

  it('cada regalo, con su paso de la escalera', () => {
    expect(ESCALERA.map(regaloDePaso)).toEqual(['baul-viaje', null, 'mesa-atril', 'libreria-emplomada', 'gran-libreria']);
    expect(ESCALERA.map(regaloDePaso).filter(Boolean).sort()).toEqual(HITOS_LECTURA.map((h) => h.id).sort());
  });
});
