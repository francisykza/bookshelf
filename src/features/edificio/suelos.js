// Los suelos nuevos (Francisco, 8-12-2026: «suelos nuevos para acompañar las paredes nuevas»; eligió maderas y baldosas, solo
// en el almacén, con dos o tres tonos cada uno y a precio de pared). Cada suelo es un dibujo de píxel que se pinta una vez para
// toda la habitación, a 32 px por celda como el de siempre (`floorColor` de render.js), con las rampas de tonos de la casa. Sin
// imágenes: todo sale de aquí. La lista (nombres, precios y tonos), en catalog.js: SUELOS.
import { createRaster, hash, noise } from '../minigames/libreria-puerto/raster';

const nivel = (v) => Math.max(0, Math.min(4, Math.floor(v)));
const frac = (v) => v - Math.floor(v);
const mezcla = (a, b, k) => a.map((v, i) => Math.round(v * (1 - k) + b[i] * k));

/** Los tonos de cada suelo nuevo: el primero es el de la muestra. */
export const TONOS_SUELO = Object.freeze({
  espiga: [
    { nombre: 'Roble claro', c: [[214, 176, 128]] },
    { nombre: 'Miel', c: [[196, 140, 82]] },
    { nombre: 'Nogal', c: [[132, 88, 58]] },
  ],
  nogal: [
    { nombre: 'Nogal', c: [[122, 80, 52]] },
    { nombre: 'Caoba', c: [[138, 70, 50]] },
    { nombre: 'Ébano', c: [[78, 56, 44]] },
  ],
  encalada: [
    { nombre: 'Blanco roto', c: [[230, 222, 204]] },
    { nombre: 'Gris perla', c: [[196, 196, 190]] },
    { nombre: 'Salvia', c: [[178, 192, 166]] },
  ],
  hidraulico: [
    { nombre: 'Azul y crema', c: [[232, 222, 198], [72, 100, 142], [198, 152, 78]] },
    { nombre: 'Verde y terracota', c: [[232, 222, 198], [86, 118, 92], [178, 98, 72]] },
    { nombre: 'Negro y granate', c: [[230, 220, 200], [64, 60, 62], [150, 62, 56]] },
  ],
  hexagonal: [
    { nombre: 'Barro', c: [[192, 112, 78]] },
    { nombre: 'Miel', c: [[206, 152, 94]] },
    { nombre: 'Ceniza', c: [[160, 144, 128]] },
  ],
  terrazo: [
    { nombre: 'Crema', c: [[228, 218, 198]] },
    { nombre: 'Rosa', c: [[226, 198, 186]] },
    { nombre: 'Gris', c: [[188, 186, 182]] },
  ],
});

export const esSueloNuevo = (id) => Object.prototype.hasOwnProperty.call(TONOS_SUELO, id);
/** El tono que vale para ese suelo (el primero si no viene o no existe). */
export const tonoDeSuelo = (id, tono) => (Number.isInteger(tono) && tono >= 0 && tono < (TONOS_SUELO[id]?.length ?? 0) ? tono : 0);

const LECHADA = [214, 200, 176];
const LATON = [196, 156, 76];
const ESQUIRLAS = [[112, 110, 108], [178, 104, 76], [104, 128, 104], [236, 232, 222], [150, 120, 92]];

/** Distancia hexagonal: celdas de un panal con lados planos arriba y abajo, de `lado` celdas de radio. */
function panal(x, y, lado) {
  const q = ((2 / 3) * x) / lado;
  const r = ((-1 / 3) * x + (Math.sqrt(3) / 3) * y) / lado;
  // Redondeo cúbico: el hexágono que contiene el punto
  let cx = Math.round(q);
  let cz = Math.round(r);
  const cy = Math.round(-q - r);
  const dx = Math.abs(cx - q);
  const dy = Math.abs(cy - (-q - r));
  const dz = Math.abs(cz - r);
  if (dx > dy && dx > dz) cx = -cy - cz;
  else if (dy <= dz) cz = -cx - cy;
  const centroX = lado * 1.5 * cx;
  const centroY = lado * Math.sqrt(3) * (cz + cx / 2);
  const ox = Math.abs(x - centroX) / lado;
  const oy = Math.abs(y - centroY) / lado;
  // 1 en el borde del hexágono, 0 en su centro
  const borde = Math.max(oy / (Math.sqrt(3) / 2), (ox + oy / Math.sqrt(3)));
  return { cx, cz, borde };
}

/**
 * Prepara el suelo `id` en su tono. Devuelve `pinta(x, y, ix, iy)` (celdas y píxeles) con el color empaquetado, o null si no
 * es un suelo nuevo. `rampOf` y `bayerAt`, los del tramado de la casa.
 */
export function pintaSuelo(id, tono, { rampOf, bayerAt }) {
  if (!esSueloNuevo(id)) return null;
  const colores = TONOS_SUELO[id][tonoDeSuelo(id, tono)].c;
  const rampa = rampOf(colores[0]);
  const tramado = (ix, iy) => (bayerAt(ix, iy) - 0.5) * 0.4;

  if (id === 'espiga') {
    // Espiga: columnas de medio metro con las tablillas a 45°, una columna sube y la de al lado baja; cada tablilla, su tono
    const COL = 0.5;
    const ANCHO = 0.17;
    return (x, y, ix, iy) => {
      const c = Math.floor(x / COL);
      const lx = x - c * COL;
      const v = y + (c % 2 ? COL - lx : lx);
      const t = Math.floor(v / ANCHO);
      const dentro = frac(v / ANCHO);
      const junta = lx < 0.025 || dentro < 0.09;
      const veta = noise(x * 2 + t * 7, (v - lx) * 14 + c) - 0.5;
      let l = 3 + (hash(c, t) - 0.5) * 1.1 + veta * 0.7 + tramado(ix, iy);
      if (junta) l -= 1.4;
      else if (dentro > 0.86) l -= 0.35;
      return rampa[nivel(l)];
    };
  }

  if (id === 'nogal') {
    // Tarima ancha: tablas de casi una celda, juntas de testa al azar, veta larga y un brillo de cera que va a lo largo
    const ANCHO = 0.82;
    return (x, y, ix, iy) => {
      const t = Math.floor(y / ANCHO);
      const dentro = frac(y / ANCHO);
      const largo = 2.4 + hash(t, 5) * 1.6;
      const desfase = hash(t, 11) * largo;
      const pieza = Math.floor((x + desfase) / largo);
      const enPieza = frac((x + desfase) / largo) * largo;
      const junta = dentro < 0.05 || enPieza < 0.035;
      const veta = noise(x * 0.9 + t * 5 + pieza * 3, y * 9) - 0.5;
      const fina = noise(x * 3 + pieza, y * 26) - 0.5;
      const cera = noise(x * 0.35 + 4, y * 0.6 + t) > 0.72 && !junta ? 0.7 : 0;
      let l = 2.7 + (hash(t, pieza) - 0.5) * 0.7 + veta * 1.3 + fina * 0.5 + cera + tramado(ix, iy);
      if (junta) l -= 1.5;
      return rampa[nivel(l)];
    };
  }

  if (id === 'encalada') {
    // Tablas estrechas pintadas a la cal: la pintura casi lisa, con la madera asomando en las juntas y algún roce
    const madera = rampOf(mezcla([150, 112, 78], colores[0], 0.3));
    const ANCHO = 1 / 2.2;
    return (x, y, ix, iy) => {
      const t = Math.floor(y / ANCHO);
      const dentro = frac(y / ANCHO);
      const largo = 3 + hash(t, 2) * 2;
      const enPieza = frac((x + hash(t, 8) * largo) / largo) * largo;
      if (dentro < 0.07 || enPieza < 0.03) return madera[1];
      const roce = noise(x * 1.6 + t * 9, y * 4) > 0.86 && noise(x * 9, y * 9 + t) > 0.68;
      if (roce) return madera[3];
      const veta = noise(x * 1.2 + t * 4, y * 18) - 0.5;
      return rampa[nivel(3.1 + veta * 0.55 + (hash(t, 4) - 0.5) * 0.3 + tramado(ix, iy) * 0.6 - (dentro > 0.9 ? 0.5 : 0))];
    };
  }

  if (id === 'hidraulico') {
    // Baldosa hidráulica de una celda: una flor de cuatro pétalos en el centro y cuartos de círculo en las esquinas, que de
    // cuatro en cuatro forman otra flor; lechada fina y cada baldosa con su desgaste
    const fondo = rampa;
    const dibujo = rampOf(colores[1]);
    const acento = rampOf(colores[2]);
    const LADO = 1;
    return (x, y, ix, iy) => {
      const bx = Math.floor(x / LADO);
      const by = Math.floor(y / LADO);
      const u = frac(x / LADO) - 0.5;
      const v = frac(y / LADO) - 0.5;
      if (Math.abs(u) > 0.465 || Math.abs(v) > 0.465) return rampOf(LECHADA)[2];
      const gasto = (noise(x * 3 + bx, y * 3 + by) - 0.5) * 0.5 + (hash(bx, by) - 0.5) * 0.3 + tramado(ix, iy) * 0.7;
      const au = Math.abs(u);
      const av = Math.abs(v);
      const r = Math.hypot(u, v);
      const esquina = Math.hypot(0.5 - au, 0.5 - av);
      if (r < 0.07) return acento[nivel(3 + gasto)];
      const petalo = (au < 0.075 && av < 0.3) || (av < 0.075 && au < 0.3) || (Math.abs(au - av) < 0.05 && r < 0.2);
      if (petalo) return dibujo[nivel(3 + gasto)];
      if (esquina < 0.16) return acento[nivel(3 + gasto)];
      if (esquina < 0.24) return dibujo[nivel(3 + gasto)];
      if (Math.abs(r - 0.36) < 0.022 && esquina > 0.24) return dibujo[nivel(2.6 + gasto)];
      return fondo[nivel(3.2 + gasto)];
    };
  }

  if (id === 'hexagonal') {
    // Barro en hexágonos de algo más de media celda, cada pieza cocida a su manera, con la lechada clara
    const lechada = rampOf(mezcla(LECHADA, colores[0], 0.15));
    const LADO = 0.3;
    return (x, y, ix, iy) => {
      const { cx, cz, borde } = panal(x, y, LADO);
      if (borde > 0.9) return lechada[2];
      const pieza = (hash(cx, cz) - 0.5) * 1.2;
      const mancha = (noise(x * 4 + cx, y * 4 + cz) - 0.5) * 0.45;
      return rampa[nivel(3 + pieza + mancha + tramado(ix, iy) - (borde > 0.8 ? 0.4 : 0))];
    };
  }

  // Terrazo: el fondo con esquirlas de mármol de varios colores y un junquillo de latón cada dos celdas
  const esquirlas = ESQUIRLAS.map((c) => rampOf(mezcla(c, colores[0], 0.25)));
  const laton = rampOf(LATON);
  const GRANO = 1 / 11;
  return (x, y, ix, iy) => {
    if (frac(x / 2) < 0.012 || frac(y / 2) < 0.012) return laton[3];
    const gx = Math.floor(x / GRANO);
    const gy = Math.floor(y / GRANO);
    const h = hash(gx, gy);
    if (h > 0.62) {
      const ux = frac(x / GRANO) - 0.5 - (hash(gy, gx) - 0.5) * 0.3;
      const uy = frac(y / GRANO) - 0.5 - (hash(gx + 3, gy) - 0.5) * 0.3;
      const tam = 0.18 + hash(gx, gy + 7) * 0.24;
      if (Math.abs(ux) + Math.abs(uy) * 1.2 < tam) {
        const e = esquirlas[Math.floor(hash(gx + 9, gy + 1) * esquirlas.length)];
        return e[nivel(3 + (hash(gx, gy + 2) - 0.5) + tramado(ix, iy))];
      }
    }
    return rampa[nivel(3.2 + (noise(x * 1.5, y * 1.5) - 0.5) * 0.5 + tramado(ix, iy) * 0.6)];
  };
}

// Solo por sus rampas de tonos y su tramado, como en materials.js
let sonda = null;
const raster = () => (sonda ??= createRaster({ W: 2, H: 2, S: 1, yaw: 0, ox: 0, oy: 0 }));
const muestras = new Map();

/**
 * La muestra de un suelo nuevo (para Decorar y el muestrario del almacén): un trozo de 2 × 2 celdas visto desde arriba, en su
 * tono. Devuelve la dirección de la imagen, o null si no es un suelo nuevo (se guarda: se pide muchas veces).
 */
export function muestraSuelo(id, tono = 0, lado = 64) {
  if (!esSueloNuevo(id)) return null;
  const t = tonoDeSuelo(id, tono);
  const clave = `${id}:${t}:${lado}`;
  if (muestras.has(clave)) return muestras.get(clave);
  const pinta = pintaSuelo(id, t, raster());
  const px = new Uint32Array(lado * lado);
  const k = 64 / lado;
  for (let y = 0; y < lado; y += 1)
    for (let x = 0; x < lado; x += 1) {
      const X = Math.floor(x * k);
      const Y = Math.floor(y * k);
      // Desde la celda 3: lejos del borde, donde el dibujo ya tiene su ritmo
      px[y * lado + x] = pinta(3 + (X + 0.5) / 32, 3 + (Y + 0.5) / 32, X, Y);
    }
  let url = null;
  try {
    const lienzo = document.createElement('canvas');
    lienzo.width = lado;
    lienzo.height = lado;
    lienzo.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), lado, lado), 0, 0);
    url = lienzo.toDataURL();
  } catch {
    url = null;
  }
  muestras.set(clave, url);
  return url;
}
