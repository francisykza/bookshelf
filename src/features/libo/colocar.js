// Dónde poner la tarjeta de Libo junto al control que señala (su guía, LiboRincon.jsx, y su señal, SenalLibo.jsx)
export const MARGEN = 12;

/** Dónde poner la tarjeta de un paso: junto a su control (arriba si cabe, si no debajo), siempre dentro del contenedor. */
export function colocar(caja, objetivo, tarjeta) {
  const ancho = Math.min(tarjeta.w, caja.w - MARGEN * 2);
  if (!objetivo) return { x: (caja.w - ancho) / 2, y: Math.max(MARGEN, (caja.h - tarjeta.h) / 2 - 40), ancho, arriba: true };
  const cx = objetivo.x + objetivo.w / 2;
  const x = Math.min(Math.max(MARGEN, cx - ancho / 2), caja.w - ancho - MARGEN);
  const arriba = objetivo.y - tarjeta.h - 18 >= MARGEN;
  const y = arriba ? objetivo.y - tarjeta.h - 18 : Math.min(objetivo.y + objetivo.h + 18, caja.h - tarjeta.h - MARGEN);
  return { x, y, ancho, arriba, flecha: Math.min(Math.max(16, cx - x), ancho - 16) };
}
