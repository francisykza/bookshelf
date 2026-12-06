// 1.215 · Los carteles que flotan sobre la escena de tu piso (la hucha, el calendario, el huerto y «Toca para registrar») nunca
// se meten debajo de «Al edificio» ni del mapa de Libo. Arriba, donde están esos botones, hay una zona prohibida: si el cartel la
// pisaría, baja hasta su borde; si lo que señala está debajo de los botones, se desvanece y no se puede tocar.

/** Lo más arriba que puede empezar un cartel debajo de los botones de arriba (en px desde arriba de la pantalla). */
export const ZONA_HUD = 110;
/** Aire entre los botones de arriba y el cartel. */
const AIRE = 12;

/**
 * La zona de los botones de arriba en las coordenadas del contenedor del cartel ({ izq, der, abajo }), o null si no hay.
 * Solo cuenta lo que se ve: si el piso no tiene barra arriba (o está oculta), no hay zona.
 */
export function zonaDelHud(el) {
  const sala = el.closest(".plab-room");
  const barra = sala?.querySelector(":scope > .plab-bar");
  const base = el.offsetParent?.getBoundingClientRect();
  if (!barra || !base) return null;
  let izq = Infinity;
  let der = -Infinity;
  let abajo = -Infinity;
  for (const hijo of barra.children) {
    const r = hijo.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    izq = Math.min(izq, r.left);
    der = Math.max(der, r.right);
    abajo = Math.max(abajo, r.bottom);
  }
  if (abajo === -Infinity) return null;
  return {
    izq: izq - AIRE - base.left,
    der: der + AIRE - base.left,
    abajo: Math.max(ZONA_HUD, abajo + AIRE) - base.top,
  };
}

/**
 * Coloca un cartel colgado (su punta abajo, en el punto `p` de la escena) sin salirse por los lados ni por arriba (`arriba`)
 * ni por abajo (`abajo`), y fuera de la zona de los botones de arriba. `p`: { x, y, width, height, dentro }.
 */
export function colocarCartel(el, p, { arriba, abajo }) {
  el.hidden = !p?.dentro;
  if (!p?.dentro) return;
  const mitad = Math.ceil(el.offsetWidth / 2) + 6;
  const x = Math.round(Math.max(mitad, Math.min(p.width - mitad, p.x)));
  let y = Math.round(Math.max(arriba, Math.min(p.height - abajo, p.y)));
  let tapado = false;
  const zona = zonaDelHud(el);
  if (zona && x - mitad < zona.der && x + mitad > zona.izq) {
    if (p.y < zona.abajo) tapado = true;
    else y = Math.round(Math.max(y, zona.abajo + el.offsetHeight));
  }
  if (el.hasAttribute("data-tapado") !== tapado) {
    el.toggleAttribute("data-tapado", tapado);
    el.inert = tapado;
  }
  el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
}
