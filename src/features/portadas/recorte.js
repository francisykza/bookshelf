// 1.223 · El encuadre de la foto de una portada: un marco 2:3 (como una portada) sobre la foto, que se mueve arrastrándolo y
// se agranda o encoge desde sus esquinas sin perder la proporción ni salirse de la foto. Todo en píxeles de la foto.
export const PROPORCION = 2 / 3;
/** El marco más pequeño, en píxeles de la foto: por debajo ya no se distingue nada. */
export const MINIMO = 120;
/** Lo que se guarda: 600 × 900 (unos 70 KB), lo bastante para la ficha y la estantería. */
export const SALIDA = { ancho: 600, alto: 900 };

const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

/** El marco de partida: el mayor 2:3 que cabe, al 86 %, centrado. */
export function marcoInicial(ancho, alto) {
  const w0 = Math.min(ancho, alto * PROPORCION) * 0.86;
  const w = Math.max(Math.min(MINIMO, ancho), w0);
  const h = w / PROPORCION;
  return { x: (ancho - w) / 2, y: (alto - h) / 2, w, h };
}

/** Arrastrar el marco entero, sin salirse. */
export function moverMarco(m, dx, dy, ancho, alto) {
  return { ...m, x: limitar(m.x + dx, 0, ancho - m.w), y: limitar(m.y + dy, 0, alto - m.h) };
}

/**
 * Arrastrar una esquina ('ni' noroeste, 'ne', 'so', 'se'): la contraria se queda quieta y el marco sigue siendo 2:3. Manda el
 * movimiento más largo de los dos (horizontal o vertical, pasado a ancho).
 */
export function moverEsquina(m, esquina, dx, dy, ancho, alto) {
  const izq = esquina === 'ni' || esquina === 'so';
  const arriba = esquina === 'ni' || esquina === 'ne';
  const fijoX = izq ? m.x + m.w : m.x;
  const fijoY = arriba ? m.y + m.h : m.y;
  const porX = izq ? -dx : dx;
  const porY = (arriba ? -dy : dy) * PROPORCION;
  let w = m.w + (Math.abs(porX) >= Math.abs(porY) ? porX : porY);
  const maxW = Math.min(izq ? fijoX : ancho - fijoX, (arriba ? fijoY : alto - fijoY) * PROPORCION);
  w = limitar(w, Math.min(MINIMO, maxW), maxW);
  const h = w / PROPORCION;
  return { x: izq ? fijoX - w : fijoX, y: arriba ? fijoY - h : fijoY, w, h };
}

/** La foto girada 90° a la derecha: el marco gira con ella y vuelve a caber. */
export function girarMarco(m, ancho, alto) {
  // (x, y) de la foto vieja pasa a (alto - y, x) en la nueva, que mide alto × ancho
  const cx = alto - (m.y + m.h / 2);
  const cy = m.x + m.w / 2;
  const nuevo = marcoInicial(alto, ancho);
  return moverMarco({ ...nuevo, x: cx - nuevo.w / 2, y: cy - nuevo.h / 2 }, 0, 0, alto, ancho);
}
