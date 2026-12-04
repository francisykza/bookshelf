// El pabellón de los farolillos: el expositor propio de la casa de baños (miniaturaBanos.js). Francisco, 3-12-2026: «Me gustaría
// que fuese más alta y espectacular, tanto que tuviese su propio expositor con luces». Un mueble de suelo de 2 × 2: el zócalo
// lacado con su fila de lucecitas y la placa de latón; dentro, el fondo de cielo de noche con estrellas y luna (las dos caras de
// atrás), la miniatura en grande, focos en las cuatro esquinas de arriba y una tira de luz bajo el techo; por delante y a la
// derecha no hay cristal que tape (las cajas no son transparentes): lo dibujan los montantes, los cantos y unos brillos. Encima,
// un alero curvo abierto en anillo (para que desde arriba se vea la nube y el dragón), con un farolillo de papel en cada esquina,
// y una corona de cuatro nervios dorados con un farolillo grande colgado en medio.
// Las mismas reglas que furniture.js: cajas en coordenadas locales, el frente en y = d y z hacia arriba. `T`: la laca.
import { hash } from '../minigames/libreria-puerto/raster';
import { casaBanosMiniatura } from './miniaturaBanos';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const ORO = [226, 180, 80];
const NEGRO = [36, 30, 34];
const CIELO = [34, 40, 78];
const CIELO_BAJO = [62, 56, 104];
const ESTRELLA = [255, 244, 210];
const LUNA = [250, 236, 196];
const LUZ = [255, 226, 160];
const VIDRIO = [214, 236, 232];
const BRILLO = [246, 252, 250];
const TEJA = [52, 66, 72];
const FAROL = [255, 150, 82];
/** El tono de la casa de baños dentro del pabellón (siempre el mismo: las tejas verdes de la lámina aprobada). */
const TEJA_BANOS = [62, 108, 100];

/** El suelo de dentro, el techo de la urna y la escala de la miniatura (que llega a 3,2 de alto en su celda de 2 × 2). */
export const PABELLON = { suelo: 0.4, techo: 2.9, s: 0.76 };

/** Una caja de la miniatura (en su celda de 2 × 2) llevada al centro del pabellón, a su escala. */
export const alPabellon = (box) => {
  const { suelo, s } = PABELLON;
  const [x0, y0, z0, x1, y1, z1] = box.b;
  return { ...box, b: [1 + (x0 - 1) * s, 1 + (y0 - 1) * s, suelo + z0 * s, 1 + (x1 - 1) * s, 1 + (y1 - 1) * s, suelo + z1 * s] };
};

/** `T`: la laca del pabellón; `miniatura`: las cajas de la casa de baños tal como va (o [], vacío). */
export function pabellonBanos(T, miniatura = []) {
  const out = [];
  const { suelo, techo } = PABELLON;
  const oscura = shade(T, 0.7);
  // ── El zócalo: el pie, el cuerpo lacado con sus filos de oro, las lucecitas y la placa ──
  out.push(B(0.08, 0.08, 0, 1.92, 1.92, 0.05, NEGRO), B(0.03, 0.03, 0.05, 1.97, 1.97, 0.32, T));
  out.push(B(0.02, 0.02, 0.32, 1.98, 1.98, 0.35, ORO, P), B(0.03, 0.03, 0.08, 1.97, 1.97, 0.095, ORO, P));
  out.push(B(0.035, 0.035, 0.35, 1.965, 1.965, suelo, oscura));
  for (let k = 0; k < 15; k += 1) {
    const u = 0.12 + k * 0.126;
    out.push(B(u - 0.014, 1.97, 0.18, u + 0.014, 1.978, 0.208, LUZ, G), B(1.97, u - 0.014, 0.18, 1.978, u + 0.014, 0.208, LUZ, G));
  }
  out.push(B(0.78, 1.97, 0.11, 1.22, 1.98, 0.16, ORO, P), B(0.82, 1.98, 0.125, 1.18, 1.984, 0.145, shade(ORO, 0.7), P));
  // ── Dentro: el suelo negro, el cielo de noche al fondo (estrellas y luna) y la miniatura ──
  out.push(B(0.08, 0.08, suelo - 0.004, 1.92, 1.92, suelo, NEGRO, P));
  out.push(B(0.06, 0.06, suelo, 1.94, 0.08, techo, CIELO), B(0.06, 0.06, suelo, 0.08, 1.94, techo, CIELO));
  out.push(B(0.08, 0.08, suelo, 1.94, 0.084, suelo + 0.5, CIELO_BAJO, P), B(0.08, 0.08, suelo, 0.084, 1.94, suelo + 0.5, CIELO_BAJO, P));
  for (let k = 0; k < 70; k += 1) {
    const u = 0.12 + hash(k, 1) * 1.76;
    const z = suelo + 0.4 + hash(k, 2) * (techo - suelo - 0.5);
    const s = hash(k, 3) > 0.85 ? 0.012 : 0.006;
    out.push(k % 2 ? B(u - s, 0.08, z - s, u + s, 0.086, z + s, ESTRELLA, G) : B(0.08, u - s, z - s, 0.086, u + s, z + s, ESTRELLA, G));
  }
  out.push(B(0.36, 0.08, 2.3, 0.56, 0.09, 2.5, LUNA, G), B(0.4, 0.09, 2.34, 0.46, 0.094, 2.4, shade(LUNA, 0.9), P), B(0.48, 0.09, 2.42, 0.52, 0.094, 2.46, shade(LUNA, 0.9), P));
  for (const box of miniatura) out.push(alPabellon(box));
  // ── La urna: los cuatro montantes lacados con capitel de oro, el marco de arriba, los cantos y los brillos del cristal ──
  const m = 0.05;
  for (const [a, b] of [
    [0.03, 0.03],
    [1.97 - m, 0.03],
    [0.03, 1.97 - m],
    [1.97 - m, 1.97 - m],
  ]) {
    out.push(B(a, b, suelo, a + m, b + m, techo, T), B(a - 0.008, b - 0.008, suelo, a + m + 0.008, b + m + 0.008, suelo + 0.05, ORO, P), B(a - 0.008, b - 0.008, techo - 0.06, a + m + 0.008, b + m + 0.008, techo - 0.02, ORO, P));
  }
  out.push(B(0.03, 1.97 - m, techo - 0.02, 1.97, 1.97, techo + 0.06, T), B(1.97 - m, 0.03, techo - 0.02, 1.97, 1.97, techo + 0.06, T));
  out.push(B(0.03, 0.03, techo - 0.02, 1.97, 0.03 + m, techo + 0.06, T), B(0.03, 0.03, techo - 0.02, 0.03 + m, 1.97, techo + 0.06, T));
  out.push(B(0.08, 1.962, suelo, 1.92, 1.968, suelo + 0.006, BRILLO, P), B(1.962, 0.08, suelo, 1.968, 1.92, suelo + 0.006, BRILLO, P));
  // Los brillos en diagonal del cristal de delante y del de la derecha
  for (let k = 0; k < 6; k += 1) {
    const z = techo - 0.25 - k * 0.11;
    out.push(B(0.2 + k * 0.05, 1.966, z, 0.23 + k * 0.05, 1.97, z + 0.1, BRILLO, P), B(1.966, 1.5 + k * 0.05, z - 0.4, 1.97, 1.53 + k * 0.05, z - 0.3, BRILLO, P));
    if (k < 4) out.push(B(0.32 + k * 0.05, 1.966, z - 0.02, 0.335 + k * 0.05, 1.97, z + 0.04, BRILLO, P));
  }
  out.push(B(1.966, 0.08, suelo + 0.02, 1.97, 0.12, techo - 0.04, VIDRIO, P), B(0.08, 1.966, suelo + 0.02, 0.12, 1.97, techo - 0.04, VIDRIO, P));
  // Las luces: la tira bajo el techo y un foco en cada esquina, apuntando a la miniatura
  out.push(B(0.2, 0.2, techo - 0.04, 1.8, 0.24, techo - 0.02, LUZ, G), B(0.2, 0.2, techo - 0.04, 0.24, 1.8, techo - 0.02, LUZ, G));
  for (const [x, y] of [
    [0.16, 0.16],
    [1.84, 0.16],
    [0.16, 1.84],
    [1.84, 1.84],
  ]) {
    out.push(B(x - 0.04, y - 0.04, techo - 0.1, x + 0.04, y + 0.04, techo - 0.02, ORO), B(x - 0.03, y - 0.03, techo - 0.11, x + 0.03, y + 0.03, techo - 0.1, LUZ, G));
    out.push(B(x - 0.03, y - 0.03, suelo, x + 0.03, y + 0.03, suelo + 0.04, ORO, P), B(x - 0.02, y - 0.02, suelo + 0.04, x + 0.02, y + 0.02, suelo + 0.046, LUZ, G));
  }
  // ── El tejado de alero curvo, con las puntas levantadas, un farolillo en cada esquina y el remate ──
  const z0 = techo + 0.08;
  const capas = 4;
  const hueco = 0.36;
  for (let k = 0; k < capas; k += 1) {
    const e = -0.1 + k * 0.07;
    const [za, zb] = [z0 + k * 0.045, z0 + (k + 1) * 0.045];
    const c = k % 2 ? shade(TEJA, 1.14) : TEJA;
    out.push(B(e, e, za, 2 - e, hueco, zb, c), B(e, 2 - hueco, za, 2 - e, 2 - e, zb, c), B(e, hueco, za, hueco, 2 - hueco, zb, c), B(2 - hueco, hueco, za, 2 - e, 2 - hueco, zb, c));
  }
  out.push(B(hueco - 0.02, hueco - 0.02, z0 + capas * 0.045, 2 - hueco + 0.02, hueco, z0 + capas * 0.045 + 0.02, ORO, P), B(hueco - 0.02, 2 - hueco, z0 + capas * 0.045, 2 - hueco + 0.02, 2 - hueco + 0.02, z0 + capas * 0.045 + 0.02, ORO, P));
  out.push(B(hueco - 0.02, hueco, z0 + capas * 0.045, hueco, 2 - hueco, z0 + capas * 0.045 + 0.02, ORO, P), B(2 - hueco, hueco, z0 + capas * 0.045, 2 - hueco + 0.02, 2 - hueco, z0 + capas * 0.045 + 0.02, ORO, P));
  out.push(B(-0.1, -0.1, z0 - 0.02, 2.1, hueco, z0, T), B(-0.1, 2 - hueco, z0 - 0.02, 2.1, 2.1, z0, T), B(-0.1, hueco, z0 - 0.02, hueco, 2 - hueco, z0, T), B(2 - hueco, hueco, z0 - 0.02, 2.1, 2 - hueco, z0, T));
  for (const [x, y, sx, sy] of [
    [-0.1, -0.1, -1, -1],
    [2.1, -0.1, 1, -1],
    [-0.1, 2.1, -1, 1],
    [2.1, 2.1, 1, 1],
  ]) {
    out.push(B(Math.min(x, x + sx * 0.06), Math.min(y, y + sy * 0.06), z0, Math.max(x, x + sx * 0.06), Math.max(y, y + sy * 0.06), z0 + 0.05, TEJA));
    out.push(B(Math.min(x + sx * 0.04, x + sx * 0.08), Math.min(y + sy * 0.04, y + sy * 0.08), z0 + 0.04, Math.max(x + sx * 0.04, x + sx * 0.08), Math.max(y + sy * 0.04, y + sy * 0.08), z0 + 0.09, TEJA, P));
    const fx = x + sx * 0.02;
    const fy = y + sy * 0.02;
    out.push(B(fx - 0.004, fy - 0.004, z0 - 0.1, fx + 0.004, fy + 0.004, z0, NEGRO, P));
    out.push(B(fx - 0.035, fy - 0.035, z0 - 0.2, fx + 0.035, fy + 0.035, z0 - 0.1, FAROL, G), B(fx - 0.026, fy - 0.026, z0 - 0.215, fx + 0.026, fy + 0.026, z0 - 0.2, NEGRO, P), B(fx - 0.026, fy - 0.026, z0 - 0.1, fx + 0.026, fy + 0.026, z0 - 0.088, NEGRO, P));
  }
  // La corona: cuatro nervios dorados de las esquinas del hueco al centro, el remate y un farolillo grande colgado en medio
  const base = z0 + capas * 0.045 + 0.02;
  const cima = base + 0.42;
  for (const [x, y] of [
    [hueco, hueco],
    [2 - hueco, hueco],
    [hueco, 2 - hueco],
    [2 - hueco, 2 - hueco],
  ]) {
    for (let k = 0; k <= 26; k += 1) {
      const t = k / 26;
      const px = x + (1 - x) * t;
      const py = y + (1 - y) * t;
      const pz = base + (cima - base) * Math.sin((t * Math.PI) / 2);
      out.push(B(px - 0.012, py - 0.012, pz - 0.012, px + 0.012, py + 0.012, pz + 0.012, ORO, P));
    }
  }
  out.push(B(0.96, 0.96, cima, 1.04, 1.04, cima + 0.05, ORO), B(0.98, 0.98, cima + 0.05, 1.02, 1.02, cima + 0.2, ORO, P), B(0.95, 0.95, cima + 0.1, 1.05, 1.05, cima + 0.12, ORO, P));
  out.push(B(0.995, 0.995, cima - 0.12, 1.005, 1.005, cima, NEGRO, P), B(0.95, 0.95, cima - 0.135, 1.05, 1.05, cima - 0.12, NEGRO, P));
  out.push(B(0.93, 0.93, cima - 0.27, 1.07, 1.07, cima - 0.135, FAROL, G), B(0.95, 0.95, cima - 0.285, 1.05, 1.05, cima - 0.27, NEGRO, P));
  return out;
}

/** 1.195 · La casa de baños en la fase `fase` (1 a 6) dentro de su pabellón: lo que es cada fase en el catálogo. `T`: la laca. */
export const casaBanosEnPabellon = (T, fase) => pabellonBanos(T, casaBanosMiniatura(TEJA_BANOS, fase));
