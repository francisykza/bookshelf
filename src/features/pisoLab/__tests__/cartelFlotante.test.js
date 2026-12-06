// 1.215 · Los carteles flotantes del piso no se meten bajo «Al edificio» ni el mapa (cartelFlotante.js). Sin DOM: piezas de
// mentira con lo justo (rectángulos, ancho y alto del cartel, atributos).
import { describe, expect, it } from "vitest";
import { ZONA_HUD, colocarCartel, zonaDelHud } from "../cartelFlotante";

const rect = (left, top, width, height) => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
});

/** Un cartel de 120 × 45 dentro de la escena (que empieza arriba del todo) y, arriba, «Al edificio» y el mapa. */
function montar({ conBarra = true } = {}) {
  const botones = [rect(12, 12, 131, 48), rect(153, 12, 48, 48)];
  const barra = conBarra
    ? { children: botones.map((r) => ({ getBoundingClientRect: () => r })) }
    : null;
  const sala = { querySelector: () => barra };
  const attrs = new Set();
  return {
    hidden: true,
    inert: false,
    offsetWidth: 120,
    offsetHeight: 45,
    style: {},
    offsetParent: { getBoundingClientRect: () => rect(0, 0, 390, 844) },
    closest: () => sala,
    hasAttribute: (n) => attrs.has(n),
    toggleAttribute: (n, on) => (on ? attrs.add(n) : attrs.delete(n)),
  };
}
const punto = (x, y) => ({ x, y, width: 390, height: 844, dentro: true });
const yDe = (el) =>
  Number(/translate\((-?\d+)px, (-?\d+)px\)/.exec(el.style.transform)[2]);
const OPC = { arriba: 70, abajo: 170 };

describe("los carteles flotantes del piso", () => {
  it("la zona de arriba llega, como poco, a 110 px y cubre los dos botones con su aire", () => {
    expect(ZONA_HUD).toBe(110);
    expect(zonaDelHud(montar())).toEqual({ izq: 0, der: 213, abajo: 110 });
    expect(zonaDelHud(montar({ conBarra: false }))).toBeNull();
  });

  it("lejos de los botones, el cartel cuelga donde está lo que señala", () => {
    const el = montar();
    colocarCartel(el, punto(300, 90), OPC);
    expect(el.hidden).toBe(false);
    expect(yDe(el)).toBe(90);
    expect(el.hasAttribute("data-tapado")).toBe(false);
  });

  it("debajo de los botones, baja hasta el borde de la zona sin pisarla", () => {
    const el = montar();
    colocarCartel(el, punto(80, 140), OPC);
    // su borde de arriba (y − alto) queda en 110, no en 95
    expect(yDe(el) - el.offsetHeight).toBe(110);
    expect(el.hasAttribute("data-tapado")).toBe(false);
    expect(el.inert).toBe(false);
  });

  it("si lo que señala queda bajo los botones, se desvanece y no se toca; al salir, vuelve", () => {
    const el = montar();
    colocarCartel(el, punto(80, 60), OPC);
    expect(el.hasAttribute("data-tapado")).toBe(true);
    expect(el.inert).toBe(true);
    colocarCartel(el, punto(80, 200), OPC);
    expect(el.hasAttribute("data-tapado")).toBe(false);
    expect(el.inert).toBe(false);
    expect(yDe(el)).toBe(200);
  });

  it("fuera de la escena, oculto", () => {
    const el = montar();
    el.hidden = false;
    colocarCartel(el, { ...punto(80, 200), dentro: false }, OPC);
    expect(el.hidden).toBe(true);
  });
});
