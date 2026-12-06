// 1.212 · La planta perfecta, de adorno en tu piso (Francisco, 6-12-2026: «la puedas traspasar a tu hogar [...] aparte de ser
// decorativa»). La misma maceta de barro, la misma planta hecha y el mismo dorado que en la jardinera de la terracita
// (huertoForma.js), algo más grande para que luzca en el suelo; las chispitas se encienden de tarde.
//
// huertoForma.js mide desde el centro de la base y la planta mira hacia -y; aquí, como los muebles (furniture.js), la casilla va
// de 0 a 1 y el frente mira hacia y = 1: se escala, se lleva al centro de la casilla y se le da la vuelta.
import { PLANTAS } from './huerto';
import { SUELO_MACETA, cajasMaceta, cajasPerfecta, cajasPlanta } from '../pisoLab/huertoForma';

const ESCALA = 1.35;

/** Lleva una caja de huertoForma (origen en el centro, cara hacia -y) a la casilla de un mueble; `alto`, lo que sube su origen. */
function aCasilla({ b: [x0, y0, z0, x1, y1, z1], c, plano, glow }, alto = 0) {
  const s = ESCALA;
  return { b: [0.5 + x0 * s, 0.5 - y1 * s, (z0 + alto) * s, 0.5 + x1 * s, 0.5 - y0 * s, (z1 + alto) * s], c, ...(plano ? { plano: true } : null), ...(glow ? { glow: true } : null) };
}

/** La planta perfecta de `planta` ('albahaca', 'fresas' o 'girasol'), hecha y con su fruto, en su maceta con el aro de latón. */
export function plantaPerfecta(planta) {
  const p = PLANTAS[planta];
  if (!p) return [];
  return [...cajasMaceta(7).map((x) => aCasilla(x)), ...[...cajasPlanta({ planta: p.id, fase: p.fases, recogida: false }), ...cajasPerfecta()].map((x) => aCasilla(x, SUELO_MACETA))];
}
