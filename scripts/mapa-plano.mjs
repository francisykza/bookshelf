// El plano del barrio para el mapa de Libotown (1.188; docs/qa/mapa/). Francisco, 1-12-2026: el primero «se ve demasiado plano
// y simple». Dibujo provisional mío hasta el suyo, pintado píxel a píxel aquí (no sale de ninguna imagen): al atardecer, con el
// mar del puerto detrás, tu edificio y el Gran Hotel en corte como casas de muñecas (tu piso, el pasillo de los vecinos, el café
// del bajo; el almacén, el vestíbulo y el casino en el sótano), la calle con sus farolas y la tierra por debajo. Sin texto dentro:
// los nombres son los carteles del mapa (MapaLibotown.jsx), encima, en los porcentajes de lugares.js.
// Sale en public/assets/mapa/ a 3× y 6× con el píxel entero (vecino más cercano), para que el navegador solo lo reduzca.
// Uso: node scripts/mapa-plano.mjs
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

export const W = 160;
export const H = 168;
const img = new Float32Array(W * H * 3);

// ── Pinceles ──
const rgb = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
function px(x, y, c, a = 1) {
  x = Math.round(x);
  y = Math.round(y);
  if (!dentro(x, y)) return;
  const [r, g, b] = typeof c === 'string' ? rgb(c) : c;
  const i = (y * W + x) * 3;
  img[i] += (r - img[i]) * a;
  img[i + 1] += (g - img[i + 1]) * a;
  img[i + 2] += (b - img[i + 2]) * a;
}
function rect(x, y, w, h, c, a = 1) {
  for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) px(i, j, c, a);
}
// La luz suma (y se queda en escalones, como en el píxel: sin degradados suaves)
function luz(x, y, c, a) {
  if (!dentro(x, y)) return;
  const [r, g, b] = rgb(c);
  const i = (y * W + x) * 3;
  img[i] = Math.min(255, img[i] + r * a);
  img[i + 1] = Math.min(255, img[i + 1] + g * a);
  img[i + 2] = Math.min(255, img[i + 2] + b * a);
}
function halo(cx, cy, radio, c, fuerza, { achatado = 1, caja = null } = {}) {
  for (let y = Math.floor(cy - radio); y <= cy + radio; y += 1)
    for (let x = Math.floor(cx - radio); x <= cx + radio; x += 1) {
      if (caja && (x < caja[0] || x >= caja[0] + caja[2] || y < caja[1] || y >= caja[1] + caja[3])) continue;
      const d = Math.hypot(x - cx, (y - cy) / achatado) / radio;
      if (d >= 1) continue;
      const escalon = Math.ceil((1 - d) * 4) / 4;
      luz(x, y, c, fuerza * escalon * escalon);
    }
}
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const trama = (x, y) => (BAYER[y & 3][x & 3] + 0.5) / 16;
// Degradado vertical en franjas tramadas (sin mezclar colores: cada píxel es de un color de la lista)
function degradado(x0, y0, w, h, colores) {
  for (let y = y0; y < y0 + h; y += 1) {
    const t = ((y - y0) / Math.max(1, h - 1)) * (colores.length - 1);
    const k = Math.min(colores.length - 2, Math.floor(t));
    const f = t - k;
    for (let x = x0; x < x0 + w; x += 1) px(x, y, f > trama(x, y) ? colores[k + 1] : colores[k]);
  }
}
function elipse(cx, cy, rx, ry, c, a = 1) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) px(x, y, c, a);
}
let semilla = 20261201;
const azar = () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const LOMOS = ['#b04e38', '#4a6b4e', '#d99b38', '#3f5a7a', '#8c5a3c', '#efe4cf', '#6b3f6e'];
function libros(x, y, w, h) {
  let i = x;
  while (i < x + w) {
    const ancho = azar() < 0.3 ? 2 : 1;
    const alto = h - (azar() < 0.4 ? 1 : 0);
    rect(i, y + h - alto, Math.min(ancho, x + w - i), alto, LOMOS[Math.floor(azar() * LOMOS.length)]);
    i += ancho;
  }
}

// ── El cielo del atardecer, las estrellas, la luna y las nubes ──
degradado(0, 0, W, 104, ['#1d1838', '#29214b', '#3d2c5c', '#5a3667', '#7f4470', '#a8566f', '#cf7068', '#e9925f', '#f4b56e']);
for (let k = 0; k < 70; k += 1) {
  const x = Math.floor(azar() * W);
  const y = Math.floor(azar() * 58);
  px(x, y, '#f6e7bf', 0.35 + azar() * 0.65);
}
for (const [x, y] of [
  [22, 8],
  [140, 12],
  [60, 30],
  [98, 6],
]) {
  px(x, y, '#fff6dc');
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ])
    px(x + dx, y + dy, '#f6e7bf', 0.6);
}
// La luna creciente, sobre el puerto, entre los dos
halo(80, 22, 24, '#fbe6c0', 0.22);
elipse(80, 22, 7, 7, '#fbefd0');
elipse(83, 20, 6, 6.5, '#3a2b5a');
px(77, 19, '#e9d6b0');
px(76, 24, '#e9d6b0');
// Nubes, con el sol por debajo
function nube(cx, cy, w) {
  for (let k = 0; k < 6; k += 1) elipse(cx - w / 2 + (k * w) / 5, cy + (k % 2), w / 5 + 1, 2.2 + (k % 3) * 0.6, '#7a4c78');
  for (let k = 0; k < 5; k += 1) rect(Math.round(cx - w / 2 + 2 + (k * w) / 5), cy + 2, Math.round(w / 6), 1, '#e08a74');
}
nube(36, 60, 30);
nube(84, 72, 20);
nube(136, 54, 26);

// ── El mar del puerto, la costa lejana, el barco y el muelle ──
for (const [x0, x1, top] of [
  [0, 46, 94],
  [116, 160, 92],
])
  for (let x = x0; x < x1; x += 1) {
    const alto = top + Math.round(Math.sin(x * 0.21) * 2 + Math.sin(x * 0.07) * 2);
    rect(x, alto, 1, 100 - alto, '#4b3561');
  }
for (const [x, y] of [
  [8, 97],
  [20, 96],
  [33, 98],
  [124, 95],
  [139, 97],
  [151, 96],
])
  px(x, y, '#f2c66a');
degradado(0, 100, W, 24, ['#7a5a8a', '#5b4a7a', '#45406e', '#363560', '#2b2b52']);
// Reflejos: el ocaso en franjas y la luna en una columna temblorosa
for (let k = 0; k < 40; k += 1) {
  const y = 101 + Math.floor(azar() * 20);
  const x = Math.floor(azar() * W);
  rect(x, y, 2 + Math.floor(azar() * 4), 1, y < 108 ? '#f0a466' : '#8a6aa0', 0.7);
}
for (let y = 101; y < 122; y += 2) rect(78 + ((y * 7) % 3) - 1, y, 3 + ((y * 5) % 2), 1, '#fbefd0', 0.85);
// El barco amarrado
rect(73, 111, 1, 6, '#4a2a18');
rect(74, 112, 6, 1, '#efe4cf');
rect(74, 113, 5, 1, '#efe4cf');
rect(74, 114, 3, 1, '#efe4cf');
rect(70, 117, 18, 2, '#6b3f24');
rect(71, 119, 16, 1, '#4a2a18');
rect(79, 114, 6, 3, '#d8c08e');
px(81, 115, '#f2c66a');
px(83, 115, '#f2c66a');
halo(82, 115, 5, '#f2c66a', 0.25);
rect(70, 120, 18, 1, '#f0a466', 0.35);
// El muelle de tablas, con su farola
rect(68, 121, 26, 3, '#8a5a2e');
for (let x = 68; x < 94; x += 3) px(x, 121, '#6b3f24');
for (const x of [69, 80, 91]) rect(x, 124, 1, 2, '#4a2a18');

// ── Tu edificio: mostaza, en corte ──
const E = { x: 12, w: 52, fondo: 6 };
// El costado (la profundidad)
for (let y = 30; y < 124; y += 1) rect(E.x + E.w, y, E.fondo, 1, y % 27 < 2 ? '#8a6324' : '#a8752a');
// El tejado de tejas, la buhardilla y la chimenea con su humo
for (let r = 0; r < 9; r += 1) {
  const y = 21 + r;
  const x0 = E.x + 6 - r;
  const x1 = E.x + E.w + E.fondo - 2 + r * 0.4;
  for (let x = x0; x < x1; x += 1) px(x, y, (x + (r % 2) * 2) % 4 === 0 ? '#7f3324' : r % 2 ? '#a2432f' : '#b14d36');
}
rect(E.x + 5, 20, E.w - 2, 1, '#6b2a1c');
rect(32, 14, 10, 8, '#d9a441');
rect(31, 13, 12, 1, '#7f3324');
rect(34, 15, 6, 6, '#f2c66a');
rect(36, 15, 1, 6, '#6b3f24');
halo(37, 18, 8, '#f2c66a', 0.25);
rect(20, 9, 6, 12, '#8a4a2a');
rect(19, 8, 8, 2, '#5a2e1a');
for (let y = 11; y < 20; y += 3) rect(20, y, 6, 1, '#6b3a22');
for (const [x, y, r] of [
  [24, 5, 2],
  [27, 2, 2.4],
  [31, 0, 3],
])
  elipse(x, y, r, r * 0.8, '#d9c8d8', 0.55);
// La cornisa con sus dientes
rect(E.x - 2, 30, E.w + 4, 3, '#6b3f24');
for (let x = E.x - 2; x < E.x + E.w + 2; x += 2) px(x, 33, '#4a2a18');
// Muros y forjados (en sección)
const muro = (y0, y1) => {
  rect(E.x, y0, 2, y1 - y0, '#d9a441');
  rect(E.x + E.w - 2, y0, 2, y1 - y0, '#c08a33');
};
muro(34, 124);
const forjado = (y) => {
  rect(E.x, y, E.w, 3, '#c99436');
  rect(E.x, y, E.w, 1, '#8a5a2e');
  rect(E.x, y + 2, E.w, 1, '#a87a2c');
};
// Tu piso (planta de arriba): la estantería, el sillón, la lámpara de pie y la ventana
const P = { x: E.x + 2, y: 34, w: E.w - 4, h: 24 };
rect(P.x, P.y, P.w, P.h, '#e2c49a');
for (let x = P.x + 1; x < P.x + P.w; x += 4) rect(x, P.y, 1, P.h - 6, '#d4b388');
rect(P.x, P.y + P.h - 7, P.w, 5, '#b98a5a');
rect(P.x, P.y + P.h - 7, P.w, 1, '#8a5a2e');
rect(P.x, P.y + P.h - 2, P.w, 2, '#8c5a32');
for (let x = P.x; x < P.x + P.w; x += 5) px(x, P.y + P.h - 2, '#6b3f24');
rect(P.x + 30, P.y + 3, 12, 11, '#6b3f24');
rect(P.x + 31, P.y + 4, 10, 9, '#2c2350');
px(P.x + 34, P.y + 6, '#f6e7bf');
px(P.x + 38, P.y + 9, '#f6e7bf');
rect(P.x + 36, P.y + 4, 1, 9, '#6b3f24');
rect(P.x + 29, P.y + 3, 2, 13, '#c0503a');
rect(P.x + 41, P.y + 3, 2, 13, '#c0503a');
rect(P.x + 2, P.y + 3, 12, P.h - 5, '#6b3f24');
for (const dy of [4, 9, 14]) libros(P.x + 3, P.y + dy, 10, 4);
for (const dy of [8, 13, 18]) rect(P.x + 3, P.y + dy, 10, 1, '#4a2a18');
rect(P.x + 16, P.y + 14, 10, 6, '#4a6b4e');
rect(P.x + 16, P.y + 12, 2, 8, '#3b573f');
rect(P.x + 24, P.y + 12, 2, 8, '#3b573f');
rect(P.x + 18, P.y + 15, 6, 2, '#5d8462');
rect(P.x + 13, P.y + P.h - 2, 18, 1, '#b04e38');
rect(P.x + 28, P.y + 8, 1, P.h - 10, '#4a2a18');
rect(P.x + 26, P.y + 6, 5, 3, '#f2c66a');
halo(P.x + 28, P.y + 10, 16, '#f6c66a', 0.3, { caja: [P.x, P.y, P.w, P.h] });
rect(P.x + 43, P.y + 15, 4, 5, '#8c5a3c');
elipse(P.x + 45, P.y + 13, 3, 3, '#4a7a3a');
forjado(58);
// Los vecinos: el pasillo con tres puertas, los apliques y una planta
const V = { x: E.x + 2, y: 61, w: E.w - 4, h: 25 };
rect(V.x, V.y, V.w, V.h, '#c9d1bd');
rect(V.x, V.y + 15, V.w, 1, '#9aa88e');
rect(V.x, V.y + 16, V.w, 7, '#aab59c');
for (let x = V.x; x < V.x + V.w; x += 1) px(x, V.y + V.h - 2, (x >> 1) % 2 ? '#c9b79a' : '#a8957a');
rect(V.x, V.y + V.h - 1, V.w, 1, '#8a7a62');
for (const [x, c] of [
  [V.x + 3, '#4a6b4e'],
  [V.x + 17, '#b04e38'],
  [V.x + 31, '#3f5a7a'],
]) {
  rect(x - 1, V.y + 4, 10, 19, '#6b3f24');
  rect(x, V.y + 5, 8, 18, c);
  rect(x + 1, V.y + 6, 6, 7, '#000000', 0.12);
  rect(x + 1, V.y + 14, 6, 7, '#000000', 0.12);
  px(x + 6, V.y + 14, '#d99b38');
  rect(x + 3, V.y + 8, 2, 1, '#d99b38');
  rect(x, V.y + 23, 8, 1, '#8c5a3c');
}
for (const x of [V.x + 14, V.x + 28]) {
  rect(x, V.y + 6, 2, 2, '#f6d68a');
  halo(x + 1, V.y + 7, 9, '#f6d68a', 0.28, { caja: [V.x, V.y, V.w, V.h] });
}
rect(V.x + 42, V.y + 17, 4, 6, '#8c5a3c');
elipse(V.x + 44, V.y + 14, 3, 4, '#4a7a3a');
forjado(86);
// El café del bajo: el toldo, las estanterías de libros, la barra con la cafetera, las lámparas y una mesa
const C = { x: E.x + 2, y: 89, w: E.w - 4, h: 35 };
rect(C.x, C.y, C.w, C.h, '#7a4a2a');
for (let x = C.x; x < C.x + C.w; x += 6) rect(x, C.y, 1, C.h, '#6b3f24');
rect(C.x + 2, C.y + 7, 18, 16, '#5a3420');
for (const dy of [8, 13, 18]) {
  libros(C.x + 3, C.y + dy, 16, 4);
  rect(C.x + 3, C.y + dy + 4, 16, 1, '#3a2216');
}
rect(C.x + 24, C.y + 7, 9, 7, '#2f3a32');
rect(C.x + 23, C.y + 6, 11, 1, '#8a5a2e');
for (const [x, y, w] of [
  [26, 9, 4],
  [25, 11, 6],
  [27, 13, 3],
])
  rect(C.x + x, C.y + y - 1, w, 1, '#efe4cf', 0.8);
rect(C.x + 22, C.y + 24, 25, 8, '#5a3420');
rect(C.x + 21, C.y + 23, 27, 2, '#a8784a');
rect(C.x + 38, C.y + 16, 7, 7, '#b8b8c0');
rect(C.x + 39, C.y + 17, 5, 2, '#4a4a58');
rect(C.x + 40, C.y + 21, 1, 2, '#2a2a30');
px(C.x + 36, C.y + 22, '#efe4cf');
px(C.x + 34, C.y + 22, '#efe4cf');
for (const x of [C.x + 12, C.x + 30]) {
  rect(x, C.y + 5, 1, 4, '#2a1a10');
  rect(x - 1, C.y + 9, 3, 2, '#d99b38');
  px(x, C.y + 11, '#fff2c0');
  halo(x, C.y + 11, 14, '#f6c66a', 0.32, { caja: [C.x, C.y, C.w, C.h] });
}
rect(C.x + 4, C.y + 27, 9, 1, '#a8784a');
rect(C.x + 8, C.y + 28, 1, 4, '#4a2a18');
rect(C.x + 2, C.y + 27, 2, 5, '#8c5a3c');
rect(C.x + 14, C.y + 27, 2, 5, '#8c5a3c');
px(C.x + 6, C.y + 26, '#efe4cf');
for (let x = C.x; x < C.x + C.w; x += 1) rect(x, C.y + C.h - 2, 1, 2, (x >> 1) % 2 ? '#efe4cf' : '#3a2a22');
// El toldo a rayas, por fuera
for (let i = 0; i < 15; i += 1) {
  const c = i % 2 ? '#f3e6c4' : '#b04e38';
  rect(E.x - 2 + 4 * i, C.y, 4, 4, c);
  rect(E.x - 1 + 4 * i, C.y + 4, 2, 1, c);
}
// La bodega, bajo tierra (más abajo, después de la tierra)

// ── El Gran Hotel, Art Déco, en corte ──
const G = { x: 96, w: 50, fondo: 6 };
const ARENA = '#dcc592';
const SOMBRA = '#bfa06c';
const ORO = '#d1aa4c';
// Los dos focos de la corona barriendo el cielo
for (const [ox, dir] of [
  [114, -1],
  [128, 1],
]) {
  for (let y = 0; y < 18; y += 1) {
    const d = 18 - y;
    const centro = ox + dir * d * 1.6;
    const ancho = 1 + d * 0.35;
    for (let x = Math.floor(centro - ancho); x <= centro + ancho; x += 1) luz(x, y, '#fff2c0', 0.1 + (y / 18) * 0.12);
  }
}
rect(G.x + G.w, 28, G.fondo, 96, '#a88c5a');
rect(120, 0, 2, 12, ORO);
px(120, 0, '#ff6a50');
halo(120, 0, 4, '#ff6a50', 0.4);
for (const [x, y, w] of [
  [114, 10, 14],
  [108, 16, 26],
  [102, 22, 38],
  [G.x, 28, G.w],
]) {
  rect(x, y, w, 124 - y, ARENA);
  rect(x + w - 4, y, 4, 124 - y, SOMBRA);
  rect(x, y, w, 1, ORO);
}
for (const [y, xs] of [
  [12, [116, 120, 124]],
  [18, [110, 114, 118, 122, 126, 130]],
  [24, [104, 108, 112, 116, 124, 128, 132, 136]],
])
  for (const x of xs) {
    rect(x, y, 2, 4, '#2c2a4a');
    if (azar() < 0.55) rect(x, y + 1, 2, 2, azar() < 0.5 ? '#f2c66a' : '#e0b060');
  }
// La fachada de arriba: tiras de ventanas entre pilastras doradas
const TIRAS = [99, 104, 109, 114, 126, 131, 136, 141];
const fachada = (y0, y1) => {
  for (const x of TIRAS) {
    rect(x, y0, 3, y1 - y0, '#2c2a4a');
    for (let y = y0 + 1; y < y1 - 1; y += 4) {
      rect(x, y + 3, 3, 1, '#8a7350');
      if (azar() < 0.45) rect(x, y, 3, 2, azar() < 0.6 ? '#f2c66a' : '#e7a964');
    }
  }
  rect(120, y0, 2, y1 - y0, ORO);
};
fachada(31, 61);
rect(G.x, 61, G.w, 2, ORO);
// El almacén, en corte: cajas, el sofá, el armario, la estantería y las lámparas de nave
const A = { x: G.x + 2, y: 63, w: G.w - 4, h: 23 };
rect(G.x, A.y, 2, A.h, ARENA);
rect(G.x + G.w - 2, A.y, 2, A.h, SOMBRA);
rect(A.x, A.y, A.w, A.h, '#8a6a4a');
for (let y = A.y + 2; y < A.y + A.h - 3; y += 3) for (let x = A.x + ((y >> 1) % 2) * 2; x < A.x + A.w; x += 4) rect(x, y, 3, 1, '#7a5c40');
rect(A.x, A.y, A.w, 2, '#5a4030');
rect(A.x, A.y + A.h - 2, A.w, 2, '#6b6070');
for (const x of [A.x + 10, A.x + 28]) {
  rect(x, A.y + 2, 1, 3, '#2a2a30');
  rect(x - 2, A.y + 5, 5, 1, '#4a4a58');
  halo(x, A.y + 7, 13, '#f6d68a', 0.3, { caja: [A.x, A.y, A.w, A.h] });
}
rect(A.x + 1, A.y + 6, 12, 15, '#5a3a22');
for (const dy of [6, 11, 16]) {
  rect(A.x + 1, A.y + dy + 4, 12, 1, '#3a2216');
  for (let x = A.x + 2; x < A.x + 12; x += 4) rect(x, A.y + dy + 1, 3, 3, azar() < 0.5 ? '#c9a06a' : '#b98a5a');
}
rect(A.x + 16, A.y + 15, 12, 4, '#b04e38');
rect(A.x + 16, A.y + 13, 2, 6, '#8f3b2a');
rect(A.x + 26, A.y + 13, 2, 6, '#8f3b2a');
rect(A.x + 18, A.y + 14, 8, 1, '#c9654e');
rect(A.x + 30, A.y + 6, 7, 15, '#7a4a2a');
rect(A.x + 33, A.y + 6, 1, 15, '#5a3420');
px(A.x + 32, A.y + 13, '#d99b38');
px(A.x + 35, A.y + 13, '#d99b38');
for (const [x, y] of [
  [A.x + 38, A.y + 15],
  [A.x + 42, A.y + 15],
  [A.x + 40, A.y + 10],
]) {
  rect(x, y, 4, 5, '#c9a06a');
  rect(x, y, 4, 1, '#8a6a3a');
  px(x + 1, y + 2, '#8a6a3a');
  px(x + 2, y + 3, '#8a6a3a');
}
for (const [x, y] of [
  [A.x + 20, A.y + 12],
  [A.x + 32, A.y + 5],
  [A.x + 41, A.y + 9],
])
  rect(x, y, 2, 1, '#f6efe2');
rect(G.x, 86, G.w, 2, ORO);
fachada(88, 98);
// La marquesina del hotel, con sus bombillas
rect(G.x - 2, 98, G.w + 4, 3, '#4a6b4e');
for (let x = G.x - 1; x < G.x + G.w + 2; x += 2) px(x, 101, x % 4 ? '#3b573f' : '#fff2c0');
halo(G.x + G.w / 2, 101, 28, '#fff2c0', 0.12, { achatado: 0.3 });
// El vestíbulo, en corte: la lámpara de araña, el mostrador, el ascensor de latón y las palmeras
const L = { x: G.x + 2, y: 102, w: G.w - 4, h: 22 };
rect(G.x, L.y, 2, L.h, ARENA);
rect(G.x + G.w - 2, L.y, 2, L.h, SOMBRA);
rect(L.x, L.y, L.w, L.h, '#ead9b2');
for (const x of [L.x + 6, L.x + 20, L.x + 34]) rect(x, L.y, 2, L.h - 4, '#d9c08a');
for (let x = L.x; x < L.x + L.w; x += 1) for (const dy of [L.h - 4, L.h - 3, L.h - 2, L.h - 1]) px(x, L.y + dy, ((x >> 1) + (dy >> 1)) % 2 ? '#f3ead8' : '#c9b997');
rect(L.x + 33, L.y + 3, 8, 15, '#b8903a');
rect(L.x + 34, L.y + 4, 3, 14, '#d1aa4c');
rect(L.x + 37, L.y + 4, 3, 14, '#c39a40');
rect(L.x + 35, L.y + 1, 4, 1, '#f2c66a');
rect(L.x + 12, L.y + 12, 16, 6, '#5a3420');
rect(L.x + 11, L.y + 11, 18, 1, ORO);
rect(L.x + 12, L.y + 14, 16, 1, '#7a4a2a');
px(L.x + 20, L.y + 10, '#efe4cf');
rect(L.x + 22, L.y, 1, 3, '#8a7350');
rect(L.x + 18, L.y + 3, 9, 1, ORO);
for (const x of [L.x + 18, L.x + 22, L.x + 26]) px(x, L.y + 4, '#fff2c0');
halo(L.x + 22, L.y + 4, 18, '#fff0c0', 0.32, { caja: [L.x, L.y, L.w, L.h] });
for (const x of [L.x + 2, L.x + 42]) {
  rect(x, L.y + 14, 3, 4, '#8c5a3c');
  for (const [dx, dy] of [
    [-2, -3],
    [0, -5],
    [2, -3],
    [-1, -1],
    [3, -1],
  ])
    rect(x + 1 + dx, L.y + 13 + dy, 2, 1, '#3f7a4a');
}
rect(L.x + 10, L.y + L.h - 4, 20, 4, '#9a2a32', 0.85);

// ── La calle: adoquines, las farolas con su luz, la alfombra roja del hotel ──
rect(0, 124, W, 8, '#6d6a78');
rect(0, 124, W, 1, '#a59eae');
for (let y = 125; y < 132; y += 2)
  for (let x = (y >> 1) % 2 ? 0 : 2; x < W; x += 4) {
    rect(x, y, 3, 1, '#7d7a8a');
    px(x + 3, y, '#57546a');
  }
rect(G.x + 12, 124, 20, 3, '#9a2a32');
for (const x of [4, 86, 156]) {
  rect(x, 108, 1, 16, '#2c2a3a');
  rect(x - 1, 105, 3, 3, '#f6d68a');
  rect(x - 1, 104, 3, 1, '#2c2a3a');
  halo(x, 106, 14, '#f6d68a', 0.35);
  halo(x, 127, 10, '#f6d68a', 0.25, { achatado: 0.3 });
}
// La luz del café y del vestíbulo, derramada en la acera
halo(38, 125, 22, '#f6c66a', 0.25, { achatado: 0.25 });
halo(G.x + 23, 125, 24, '#fff0c0', 0.22, { achatado: 0.25 });

// ── Bajo tierra: las capas, una tubería, la bodega de tu edificio y el casino del hotel ──
degradado(0, 132, W, 36, ['#4f3224', '#45291e', '#3b2219', '#311c15']);
for (let k = 0; k < 45; k += 1) {
  const x = Math.floor(azar() * W);
  const y = 133 + Math.floor(azar() * 34);
  rect(x, y, 1 + Math.floor(azar() * 3), 1 + Math.floor(azar() * 2), azar() < 0.5 ? '#5c3a2a' : '#2a1812');
}
rect(0, 134, 92, 2, '#6a6a74');
rect(0, 134, 92, 1, '#8a8a94');
for (const x of [24, 58]) rect(x, 133, 2, 4, '#55555e');
for (let k = 0; k < 6; k += 1) {
  const x0 = 4 + k * 13;
  for (let y = 132; y < 140 + (k % 3) * 3; y += 1) px(x0 + Math.round(Math.sin(y * 0.8 + k) * 1.2), y, '#6b4a30');
}
// La bodega: barriles y cajas de libros
const B = { x: E.x + 4, y: 140, w: E.w - 8, h: 14 };
rect(B.x - 1, B.y - 1, B.w + 2, B.h + 2, '#6b5a4a');
rect(B.x, B.y, B.w, B.h, '#2e211b');
halo(B.x + 14, B.y + 2, 12, '#f6c66a', 0.18, { caja: [B.x, B.y, B.w, B.h] });
rect(B.x + 13, B.y, 1, 2, '#2a1a10');
px(B.x + 13, B.y + 2, '#f6d68a');
for (const x of [B.x + 2, B.x + 8]) {
  rect(x, B.y + 6, 5, 8, '#7a4a2a');
  rect(x, B.y + 8, 5, 1, '#4a4a58');
  rect(x, B.y + 11, 5, 1, '#4a4a58');
}
for (const [x, y] of [
  [B.x + 22, B.y + 9],
  [B.x + 27, B.y + 9],
  [B.x + 24, B.y + 4],
  [B.x + 34, B.y + 9],
]) {
  rect(x, y, 5, 5, '#b98a5a');
  rect(x, y, 5, 1, '#8a6a3a');
}
// La escalera que baja del vestíbulo al casino
for (let i = 0; i < 6; i += 1) rect(G.x + G.w - 6 + i, 124 + i * 2, 4, 2, '#8a6a4a');
// El casino del sótano: el papel burdeos, las arañas, la ruleta, la mesa de cartas y las tragaperras
const K = { x: G.x - 2, y: 138, w: G.w + 6, h: 26 };
rect(K.x - 1, K.y - 1, K.w + 2, K.h + 2, ORO);
rect(K.x, K.y, K.w, K.h, '#56202e');
for (let x = K.x + 1; x < K.x + K.w; x += 4) rect(x, K.y, 1, K.h - 6, '#672a3a');
rect(K.x, K.y + K.h - 7, K.w, 1, ORO);
for (let x = K.x; x < K.x + K.w; x += 1) rect(x, K.y + K.h - 6, 1, 6, (x + 1) % 4 < 2 ? '#3a1420' : '#4a1a28');
for (const x of [K.x + 12, K.x + 42]) {
  rect(x, K.y, 1, 2, ORO);
  rect(x - 3, K.y + 2, 7, 1, ORO);
  for (const dx of [-3, 0, 3]) px(x + dx, K.y + 3, '#fff2c0');
  halo(x, K.y + 4, 15, '#ffe0a0', 0.3, { caja: [K.x, K.y, K.w, K.h] });
}
// La ruleta
elipse(K.x + 11, K.y + 15, 6, 4, '#3a1a12');
for (let k = 0; k < 16; k += 1) {
  const a = (k / 16) * Math.PI * 2;
  px(K.x + 11 + Math.cos(a) * 5, K.y + 15 + Math.sin(a) * 3.2, k % 2 ? '#b8282e' : '#1a1a1a');
}
elipse(K.x + 11, K.y + 15, 2, 1.4, ORO);
rect(K.x + 4, K.y + 19, 14, 2, '#2f6b45');
// La mesa de las cartas
rect(K.x + 22, K.y + 13, 18, 5, '#2f6b45');
rect(K.x + 21, K.y + 12, 20, 1, '#6b3f24');
rect(K.x + 21, K.y + 18, 20, 1, '#6b3f24');
rect(K.x + 23, K.y + 19, 1, 2, '#3a2216');
rect(K.x + 38, K.y + 19, 1, 2, '#3a2216');
for (const x of [K.x + 26, K.x + 30, K.x + 34]) rect(x, K.y + 14, 2, 3, '#f6efe2');
px(K.x + 27, K.y + 15, '#b8282e');
px(K.x + 35, K.y + 15, '#1a1a1a');
for (const [x, c] of [
  [K.x + 29, '#b04e38'],
  [K.x + 32, '#d99b38'],
  [K.x + 33, '#3f5a7a'],
])
  px(x, K.y + 17, c);
// Las tragaperras
for (const x of [K.x + 45, K.x + 50]) {
  rect(x, K.y + 8, 4, 12, ORO);
  rect(x + 1, K.y + 10, 2, 3, '#fff2c0');
  rect(x, K.y + 15, 4, 1, '#b04e38');
  halo(x + 2, K.y + 11, 5, '#fff2c0', 0.25, { caja: [K.x, K.y, K.w, K.h] });
}

// ── Un poco de viñeta, como un grabado iluminado ──
for (let y = 0; y < H; y += 1)
  for (let x = 0; x < W; x += 1) {
    const d = Math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2));
    if (d < 0.9) continue;
    const f = 1 - Math.min(0.22, (d - 0.9) * 0.45);
    const i = (y * W + x) * 3;
    img[i] *= f;
    img[i + 1] *= f;
    img[i + 2] *= f;
  }

const salida = Buffer.alloc(W * H * 3);
for (let i = 0; i < salida.length; i += 1) salida[i] = Math.max(0, Math.min(255, Math.round(img[i])));
const DESTINO = join('public', 'assets', 'mapa');
mkdirSync(DESTINO, { recursive: true });
for (const n of [3, 6]) {
  const ruta = join(DESTINO, `plano-barrio-${W * n}.webp`);
  await sharp(salida, { raw: { width: W, height: H, channels: 3 } })
    .resize(W * n, H * n, { kernel: 'nearest' })
    .webp({ quality: 92 })
    .toFile(ruta);
  console.log(ruta);
}
