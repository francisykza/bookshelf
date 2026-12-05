// 1.207 · Las ventanas, a la vista: en Decorar no se pone nada alto delante de una ventana; lo guardado sigue cargando.
import { describe, expect, it } from 'vitest';
import { createRoom, moveItem, reasonText, validateRoom } from '../room';
import { GUARDIA } from '../esenciales';
import { ALTO_CRISTAL, altoDe, ventanaTapada } from '../ventanaLibre';

const piso = (...mas) => ({
  ...createRoom({ pared: 'yeso', suelo: 'tablas' }),
  guard: GUARDIA,
  items: [
    { uid: 1, id: 'sillon', tono: 0, x: 4, y: 6, rot: 2 },
    { uid: 2, id: 'mesa-baja', tono: 0, x: 4, y: 4, rot: 0 },
    { uid: 3, id: 'escritorio', tono: 0, x: 0, y: 6, rot: 3 },
    { uid: 4, id: 'estanteria', tono: 0, x: 6, y: 0, rot: 0 },
    { uid: 5, id: 'ventana', tono: 0, pared: 'fondo', a: 2 },
    { uid: 6, id: 'ventana', tono: 0, pared: 'izq', a: 2 },
    ...mas,
  ],
});
const macetas = (x, y, rot = 0) => ({ uid: 9, id: 'escalera-macetas', tono: 0, x, y, rot });

describe('las ventanas, a la vista', () => {
  it('mide lo alto de cada mueble por su dibujo', () => {
    expect(altoDe('escalera-macetas')).toBeGreaterThan(ALTO_CRISTAL);
    expect(altoDe('estanteria')).toBeGreaterThan(ALTO_CRISTAL);
    expect(altoDe('mesa-baja')).toBeLessThan(ALTO_CRISTAL);
    expect(altoDe('escritorio')).toBeLessThan(ALTO_CRISTAL);
  });

  it('no deja poner la escalera de macetas pegada a la pared delante de la ventana del fondo', () => {
    const room = piso(macetas(7, 3));
    // justo delante, o solapando solo una casilla de la ventana
    expect(moveItem(room, 9, { x: 2, y: 0 }).error).toBe('ventana');
    expect(moveItem(room, 9, { x: 1, y: 0 }).error).toBe('ventana');
    expect(moveItem(room, 9, { x: 3, y: 0 }).error).toBe('ventana');
    expect(reasonText('ventana')).toMatch(/taparía la ventana/);
  });

  it('sí la deja al lado de la ventana, una fila más adelante o en otra pared', () => {
    const room = piso(macetas(7, 3));
    expect(moveItem(room, 9, { x: 4, y: 0 }).error).toBeUndefined();
    expect(moveItem(room, 9, { x: 2, y: 1 }).error).toBeUndefined();
    expect(moveItem(room, 9, { x: 7, y: 5 }).error).toBeUndefined();
  });

  it('también en la ventana de la pared izquierda, girada a lo largo de ella', () => {
    const room = piso(macetas(7, 3));
    expect(moveItem(room, 9, { x: 0, y: 2, rot: 1 }).error).toBe('ventana');
    expect(moveItem(room, 9, { x: 0, y: 4, rot: 1 }).error).toBeUndefined();
  });

  it('lo bajo (por debajo del alféizar) sí cabe delante de la ventana', () => {
    const room = piso({ uid: 9, id: 'mesa-baja', tono: 0, x: 7, y: 3, rot: 0 });
    expect(moveItem(room, 9, { x: 2, y: 0 }).error).toBeUndefined();
  });

  it('tampoco se cuelga una ventana detrás de algo alto', () => {
    const room = piso();
    expect(moveItem(room, 5, { a: 6 }).error).toBe('ventana');
    expect(moveItem(room, 5, { a: 3 }).error).toBeUndefined();
  });

  it('lo que ya estaba delante de una ventana sigue cargando y se puede apartar', () => {
    const layout = { v: 1, pared: 'yeso', suelo: 'tablas', items: piso(macetas(2, 0)).items };
    const room = validateRoom(layout);
    expect(room).not.toBeNull();
    const conGuarda = { ...room, guard: GUARDIA };
    expect(ventanaTapada(conGuarda, conGuarda.items.find((i) => i.uid === 9))?.uid).toBe(5);
    expect(moveItem(conGuarda, 9, { x: 2, y: 2 }).error).toBeUndefined();
  });
});
