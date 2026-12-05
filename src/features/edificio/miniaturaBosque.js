// 1.209 · «Bosque bajo la lluvia», la miniatura única del calendario de visitas (la visita 28). Francisco, 5-12-2026: «Que la
// recompensa final del login sea una miniatura de una pelicula iconica»; eligió «Bosque bajo la lluvia»: una parada de autobús en
// el bosque, de noche y con lluvia, con un gran espíritu peludo esperando bajo un paraguas.
// De la película, solo el género y la atmósfera (la espera bajo la lluvia en un bosque de noche): nunca sus personajes, su forma,
// su ropa ni la escena copiada. El espíritu es nuestro: un gran ser de musgo, peludo como un almiar, verde oscuro con las puntas
// claras, dos ojillos ámbar que asoman entre el pelo y dos cuernecitos de rama con un brote; sostiene un paraguas de papel rojo
// con sus varillas. La parada es un poste de madera con su chapa redonda, sin letras, y un farolillo que da la única luz cálida.
// Detrás, cedros altos y helechos; delante, el camino de tierra con charcos; y la lluvia, quieta en el aire.
// Las mismas reglas que furniture.js: cajas en coordenadas locales, el frente en y = d y z hacia arriba. Celda de 2 × 2.
import { hash } from '../minigames/libreria-puerto/raster';
import { capsula, elipsoide, esculpir } from './esculpir';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const mas = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a) => por(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));

// El espíritu
const MUSGO_OSC = [46, 70, 52];
const MUSGO = [70, 104, 70];
const MUSGO_CLARO = [128, 156, 104];
const OJO = [255, 196, 84];
const RAMA = [96, 70, 50];
const BROTE = [150, 196, 110];
// El paraguas
const PAPEL = [196, 62, 48];
const PAPEL_OSC = [140, 40, 34];
const VARILLA = [214, 180, 120];
// La parada, el bosque y la noche
const POSTE = [92, 64, 46];
const CHAPA = [70, 96, 130];
const CHAPA_BORDE = [196, 200, 196];
const FAROL = [255, 214, 130];
const HIERRO = [44, 42, 46];
const TIERRA = [70, 58, 48];
const TIERRA_MOJADA = [54, 46, 42];
const CHARCO = [96, 124, 150];
const CEDRO = [58, 42, 34];
const CEDRO_HOJA = [34, 58, 46];
const HELECHO = [62, 104, 64];
const LLUVIA = [176, 206, 232];
// La peana
const NOGAL = [70, 48, 36];
const LATON = [214, 170, 72];
const MUSGO_PEANA = [58, 74, 50];

const PEANA_Z = 0.22;
/** Hacia la cámara (que mira desde +x +y) y, a lo ancho de la vista, de izquierda a derecha. */
const CAM = unit([1, 1, 0]);
const LADO = unit([1, -1, 0]);
const sobre = (dl, dc) => [1 + LADO[0] * dl + CAM[0] * dc, 1 + LADO[1] * dl + CAM[1] * dc];

function disco(out, cx, cy, r, z0, z1, c, extra = {}) {
  const n = Math.max(9, Math.round(r * 30));
  for (let k = 0; k < n; k += 1) {
    const x0 = cx - r + (k * 2 * r) / n;
    const x1 = x0 + (2 * r) / n;
    const m = (x0 + x1) / 2 - cx;
    const h = Math.sqrt(Math.max(0, r * r - m * m));
    out.push(B(x0, cy - h, z0, x1, cy + h, z1, c, extra));
  }
}

/** El pelo del espíritu: verde de musgo en mechones verticales, más claro en las puntas de arriba y más oscuro abajo. */
function pelo(p) {
  const mechon = hash(Math.round(p[0] * 60 + p[1] * 37), 7);
  const alto = Math.max(0, Math.min(1, (p[2] - PEANA_Z) / 0.95));
  if (mechon > 0.82) return alto > 0.55 ? MUSGO_CLARO : MUSGO;
  if (mechon < 0.16) return MUSGO_OSC;
  return alto < 0.25 ? MUSGO_OSC : MUSGO;
}

let cache = null;
/** El espíritu y su paraguas, esculpidos (una sola vez). */
function espiritu() {
  if (cache) return cache;
  const S = [];
  const [ex, ey] = sobre(0.12, -0.08);
  const base = PEANA_Z + 0.04;
  // El cuerpo: un almiar de musgo, ancho abajo y redondeado arriba, con los pies asomando
  S.push(elipsoide([ex, ey, base + 0.42], [0.34, 0.3, 0.44], pelo));
  S.push(elipsoide([ex, ey, base + 0.2], [0.38, 0.34, 0.22], pelo));
  for (const s of [-1, 1]) {
    const pie = mas([ex, ey, base + 0.03], mas(por(LADO, s * 0.16), por(CAM, 0.16)));
    S.push(elipsoide(pie, [0.08, 0.08, 0.04], MUSGO_OSC));
  }
  // Los ojillos ámbar, que asoman entre el pelo, y su cejita de mechón
  for (const s of [-1, 1]) {
    const ojo = mas([ex, ey, base + 0.6], mas(por(LADO, s * 0.1), por(CAM, 0.3)));
    S.push(elipsoide(ojo, [0.032, 0.032, 0.026], OJO));
    S.push(capsula(mas(ojo, [0, 0, 0.05]), mas(ojo, mas(por(LADO, s * 0.05), [0, 0, 0.035])), 0.018, 0.012, MUSGO_CLARO));
  }
  // Los cuernecitos de rama, con su brote
  for (const s of [-1, 1]) {
    const raiz = mas([ex, ey, base + 0.8], por(LADO, s * 0.12));
    const codo = mas(raiz, mas(por(LADO, s * 0.08), [0, 0, 0.12]));
    const punta = mas(codo, mas(por(LADO, s * 0.02), [0, 0, 0.08]));
    S.push(capsula(raiz, codo, 0.022, 0.016, RAMA), capsula(codo, punta, 0.016, 0.01, RAMA));
    S.push(elipsoide(mas(codo, mas(por(LADO, s * 0.05), [0, 0, 0.02])), [0.03, 0.02, 0.018], BROTE));
  }
  // El brazo que sube a por el paraguas (el derecho, según se mira) y el mango
  const hombro = mas([ex, ey, base + 0.5], mas(por(LADO, 0.28), por(CAM, 0.08)));
  const mano = mas([ex, ey, base + 0.74], mas(por(LADO, 0.3), por(CAM, 0.2)));
  S.push(capsula(hombro, mano, 0.085, 0.07, pelo));
  const tope = mas(mano, [0, 0, 0.5]);
  S.push(capsula(mas(mano, [0, 0, -0.1]), tope, 0.014, 0.014, VARILLA));
  cache = { cubitos: esculpir(S, { v: 0.016, suave: 0.02, luz: [0.4, 0.7, 0.75], ambiente: 0.36, pasos: 5, contra: [{ dir: [-0.5, -0.8, 0.3], color: [150, 190, 255], fuerza: 0.35 }], puntos: [{ p: [...sobre(-0.55, 0.12), PEANA_Z + 1.0], color: [255, 200, 120], fuerza: 0.5, alcance: 0.9 }] }), tope };
  return cache;
}

/** El paraguas abierto encima del mango: un cono de papel en anillos, con sus varillas y la contera. */
function paraguas(out, [x, y, z]) {
  const R = 0.4;
  const anillos = 8;
  for (let k = 0; k < anillos; k += 1) {
    const r = R * (1 - k / anillos);
    const z0 = z - 0.16 + (k * 0.26) / anillos;
    disco(out, x, y, r, z0, z0 + 0.03, k % 2 ? PAPEL : shade(PAPEL, 1.08));
  }
  // El borde un poco más oscuro y las varillas que asoman por debajo
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    for (let j = 1; j <= 5; j += 1) {
      const r = (R * j) / 5;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      out.push(B(px - 0.012, py - 0.012, z - 0.175 + (1 - j / 5) * 0.24, px + 0.012, py + 0.012, z - 0.16 + (1 - j / 5) * 0.24, j === 5 ? PAPEL_OSC : VARILLA, P));
    }
  }
  out.push(B(x - 0.02, y - 0.02, z + 0.08, x + 0.02, y + 0.02, z + 0.16, VARILLA));
}

/** Un cedro: el tronco alto con su corteza y la copa oscura en pisos. */
function cedro(out, x, y, alto, k) {
  for (let j = 0; j < Math.round(alto / 0.08); j += 1) {
    const g = 0.07 - j * 0.0018;
    out.push(B(x - g, y - g, PEANA_Z + j * 0.08, x + g, y + g, PEANA_Z + (j + 1) * 0.08, hash(j, k) > 0.7 ? shade(CEDRO, 0.8) : CEDRO));
  }
  for (let j = 0; j < 4; j += 1) {
    const z = PEANA_Z + alto - 0.5 + j * 0.16;
    disco(out, x, y, 0.3 - j * 0.06, z, z + 0.1, j % 2 ? CEDRO_HOJA : shade(CEDRO_HOJA, 1.15));
  }
}

/** Un helecho: hojas largas en abanico, de cajitas. */
function helecho(out, x, y, k) {
  for (let h = 0; h < 6; h += 1) {
    const a = (h / 6) * Math.PI * 2 + hash(h, k) * 0.5;
    for (let j = 1; j <= 4; j += 1) {
      const px = x + Math.cos(a) * j * 0.045;
      const py = y + Math.sin(a) * j * 0.045;
      const z = PEANA_Z + 0.02 + Math.sin((j / 4) * Math.PI) * 0.09;
      out.push(B(px - 0.022, py - 0.022, z, px + 0.022, py + 0.022, z + 0.02, j === 4 ? shade(HELECHO, 1.2) : HELECHO));
    }
  }
}

/** La miniatura entera, sobre su peana de nogal con el filo de latón y la tierra mojada. */
export function bosqueLluvia() {
  const out = [];
  const C = [1, 1];
  // La peana
  disco(out, C[0], C[1], 0.95, 0, 0.07, NOGAL);
  disco(out, C[0], C[1], 0.955, 0.07, 0.09, LATON, P);
  disco(out, C[0], C[1], 0.92, 0.09, PEANA_Z - 0.02, shade(NOGAL, 0.8));
  disco(out, C[0], C[1], 0.93, PEANA_Z - 0.02, PEANA_Z, TIERRA);
  // El camino de tierra mojada que cruza por delante, con sus charcos
  for (let k = 0; k < 14; k += 1) {
    const t = -0.85 + k * 0.13;
    const [x, y] = sobre(t, 0.42);
    out.push(B(x - 0.1, y - 0.1, PEANA_Z, x + 0.1, y + 0.1, PEANA_Z + 0.006, TIERRA_MOJADA, P));
  }
  for (const [dl, dc, r] of [[-0.3, 0.45, 0.11], [0.38, 0.4, 0.08], [0.02, 0.58, 0.06]]) {
    const [x, y] = sobre(dl, dc);
    disco(out, x, y, r, PEANA_Z + 0.006, PEANA_Z + 0.01, CHARCO, P);
    disco(out, x + 0.02, y - 0.01, r * 0.4, PEANA_Z + 0.01, PEANA_Z + 0.012, shade(CHARCO, 1.3), P);
  }
  // Musgo por el borde
  for (let k = 0; k < 44; k += 1) {
    const a = (k / 44) * Math.PI * 2;
    const x = C[0] + Math.cos(a) * 0.88;
    const y = C[1] + Math.sin(a) * 0.88;
    if (hash(k, 5) > 0.45) out.push(B(x - 0.04, y - 0.04, PEANA_Z, x + 0.04, y + 0.04, PEANA_Z + 0.02 + hash(k, 6) * 0.03, MUSGO_PEANA));
  }
  // Detrás, los cedros altos y los helechos
  cedro(out, ...sobre(-0.55, -0.5), 1.5, 1);
  cedro(out, ...sobre(0.5, -0.55), 1.7, 2);
  cedro(out, ...sobre(0.02, -0.72), 1.3, 3);
  for (const [dl, dc, k] of [[-0.7, -0.1, 1], [0.7, -0.15, 2], [-0.25, -0.45, 3], [0.62, 0.15, 4], [-0.6, 0.2, 5]]) helecho(out, ...sobre(dl, dc), k);
  // La parada: el poste, la chapa redonda sin letras y el farolillo colgado de su brazo
  const [px, py] = sobre(-0.55, 0.12);
  out.push(B(px - 0.03, py - 0.03, PEANA_Z, px + 0.03, py + 0.03, PEANA_Z + 1.15, POSTE));
  // La chapa redonda, plana y sin letras, mirando al camino
  const cz = PEANA_Z + 1.02;
  for (let k = 0; k < 10; k += 1) {
    const z = cz - 0.11 + k * 0.022;
    const h = Math.sqrt(Math.max(0, 0.11 * 0.11 - (z + 0.011 - cz) ** 2));
    out.push(B(px - h - 0.012, py + 0.03, z, px + h + 0.012, py + 0.045, z + 0.022, CHAPA_BORDE));
    if (h > 0.02) out.push(B(px - h + 0.006, py + 0.045, z, px + h - 0.006, py + 0.05, z + 0.022, k === 4 || k === 5 ? shade(CHAPA, 1.25) : CHAPA, P));
  }
  const brazo = mas([px, py, PEANA_Z + 0.82], por(LADO, 0.14));
  out.push(B(Math.min(px, brazo[0]) - 0.012, Math.min(py, brazo[1]) - 0.012, brazo[2], Math.max(px, brazo[0]) + 0.012, Math.max(py, brazo[1]) + 0.012, brazo[2] + 0.02, HIERRO));
  out.push(B(brazo[0] - 0.005, brazo[1] - 0.005, brazo[2] - 0.06, brazo[0] + 0.005, brazo[1] + 0.005, brazo[2], HIERRO));
  out.push(B(brazo[0] - 0.045, brazo[1] - 0.045, brazo[2] - 0.08, brazo[0] + 0.045, brazo[1] + 0.045, brazo[2] - 0.06, HIERRO));
  out.push(B(brazo[0] - 0.035, brazo[1] - 0.035, brazo[2] - 0.17, brazo[0] + 0.035, brazo[1] + 0.035, brazo[2] - 0.08, FAROL, { glow: true }));
  out.push(B(brazo[0] - 0.045, brazo[1] - 0.045, brazo[2] - 0.19, brazo[0] + 0.045, brazo[1] + 0.045, brazo[2] - 0.17, HIERRO));
  // El charco de luz del farolillo en la tierra
  disco(out, brazo[0] + CAM[0] * 0.1, brazo[1] + CAM[1] * 0.1, 0.2, PEANA_Z + 0.003, PEANA_Z + 0.005, [118, 96, 64], P);
  // El espíritu y su paraguas
  const { cubitos, tope } = espiritu();
  out.push(...cubitos);
  // Sus ojillos dan una luz ámbar suave, como dos luciérnagas
  const [ex, ey] = sobre(0.12, -0.08);
  for (const s2 of [-1, 1]) {
    const o = mas([ex, ey, PEANA_Z + 0.04 + 0.6], mas(por(LADO, s2 * 0.1), por(CAM, 0.33)));
    out.push(B(o[0] - 0.018, o[1] - 0.018, o[2] - 0.014, o[0] + 0.018, o[1] + 0.018, o[2] + 0.016, OJO, { glow: true }));
  }
  // Y en su hombro izquierdo, tres setitas que le han crecido de tanto esperar
  for (const [dl, dc, dz, r] of [[-0.24, 0.02, 0.66, 0.05], [-0.18, 0.1, 0.7, 0.035], [-0.29, -0.06, 0.6, 0.03]]) {
    const q = mas([ex, ey, PEANA_Z + 0.04 + dz], mas(por(LADO, dl), por(CAM, dc)));
    out.push(B(q[0] - 0.012, q[1] - 0.012, q[2], q[0] + 0.012, q[1] + 0.012, q[2] + r * 0.9, [232, 220, 196]));
    disco(out, q[0], q[1], r, q[2] + r * 0.9, q[2] + r * 1.3, [214, 150, 70]);
    disco(out, q[0], q[1], r * 0.6, q[2] + r * 1.3, q[2] + r * 1.5, [236, 186, 100]);
  }
  paraguas(out, tope);
  // La lluvia, quieta en el aire: hilos finos repartidos (menos bajo el paraguas)
  for (let k = 0; k < 150; k += 1) {
    const a = hash(k, 11) * Math.PI * 2;
    const r = Math.sqrt(hash(k, 12)) * 0.9;
    const x = C[0] + Math.cos(a) * r;
    const y = C[1] + Math.sin(a) * r;
    const z = PEANA_Z + 0.08 + hash(k, 13) * 1.55;
    if (Math.hypot(x - tope[0], y - tope[1]) < 0.5 && z < tope[2]) continue;
    out.push(B(x - 0.004, y - 0.004, z, x + 0.004, y + 0.004, z + 0.05 + hash(k, 14) * 0.04, LLUVIA, P));
  }
  // Las gotas que salpican en los charcos
  for (let k = 0; k < 10; k += 1) {
    const [x, y] = sobre(-0.6 + hash(k, 15) * 1.2, 0.3 + hash(k, 16) * 0.35);
    out.push(B(x - 0.012, y - 0.012, PEANA_Z + 0.01, x + 0.012, y + 0.012, PEANA_Z + 0.03, shade(LLUVIA, 1.1), P));
  }
  return out;
}
