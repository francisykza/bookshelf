import { describe, it, expect } from 'vitest';
import { Vector3 } from 'three';
import { crearLua } from '../lua3d';
function modelo() {
  const lua = crearLua((_, obj) => obj);
  const pieza = (nombre) => lua.raiz.getObjectByName(nombre);
  return { lua, cabeza: pieza('cabeza'), pecho: pieza('pecho'), entrega: pieza('entrega') };
}
const cerca = new Vector3(0, 1, 1);
describe('Lúa en el alféizar', () => {
  it('ladea la cabeza gradualmente y recupera su postura al alejarse', () => {
    const { lua, cabeza } = modelo();
    function angulo(z) {
      lua.orientar(new Vector3(0, 1, z), 0, false);
      return cabeza.rotation.z;
    }
    const lejos = angulo(6),
      medio = angulo(2.6);
    expect(medio).toBeLessThan(lejos);
    expect(angulo(1)).toBeLessThan(medio);
    expect(angulo(6)).toBe(lejos);
  });
  it('respira con las patas inmóviles y recupera el tamaño inicial', () => {
    const { lua, pecho } = modelo();
    const pies = lua.raiz.children.find((o) => o.isMesh);
    const punto = () => pies.localToWorld(new Vector3(0, 0, 0.1));
    const fijo = punto();
    lua.orientar(cerca, 1900, false);
    expect(pecho.scale.z).toBeGreaterThan(1);
    expect(punto()).toEqual(fijo);
    lua.orientar(cerca, 3800, false);
    expect(pecho.scale.z).toBe(1);
  });
  it('ofrece la carta hacia arriba y hacia delante y descansa al volver', () => {
    const { lua, entrega } = modelo();
    const duracion = lua.ofrecer(1000);
    lua.orientar(cerca, 1100, false);
    const parcial = entrega.position.y;
    expect(parcial).toBeGreaterThan(0);
    lua.orientar(cerca, 1000 + duracion - 10, false);
    expect(entrega.position.y).toBeGreaterThan(parcial);
    expect(entrega.position.z).toBeGreaterThan(0);
    lua.orientar(cerca, 1000 + duracion, false);
    expect(entrega.position.length()).toBe(0);
  });
  it('sin movimiento evita los tres gestos y conserva la orientación', () => {
    const { lua, entrega, cabeza, pecho } = modelo();
    lua.ofrecer(1740);
    lua.orientar(cerca, 1900, true);
    expect(entrega.position.length()).toBe(0);
    expect(pecho.scale.y).toBe(1);
    expect(cabeza.rotation.z).toBeCloseTo(-0.147);
  });
});
