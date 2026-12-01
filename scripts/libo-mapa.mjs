// Libo con el mapa (Francisco, 1-12-2026: «en lugar de poner mapa como botón en fondo blanco aparezca esta versión de libo en
// chiquitito indicando el mapa»). Es el botón del mapa de Libotown (1.188, src/features/mapa/BotonMapa.jsx). El original está
// fuera del repositorio, en `libotown-marca/libo-mapa.webp`, con el damero de «transparente» pintado (sin canal alfa): este
// script lo quita, recorta la figura (Libo sentado en su tabla, con el mapa abierto) y la deja en los tamaños de la app. Nunca se
// redibuja.
// El damero son dos tonos sin color: casi negro (≤ 20) y un gris tostado (≈ 104, 87, 79), y lo de entre medias. Se quita lo que está unido a los bordes
// y es de esos dos tonos; y, dentro de la figura, los trozos de damero grandes (entre la cola y el cuerpo). Lo de Libo es de
// marrones con más color (la tabla, ≈ 55, 26, 8) y sus ojos, negros, son trazos pequeños.
// Uso: node scripts/libo-mapa.mjs [original]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ORIGEN = process.argv[2] ?? '../libotown-marca/libo-mapa.webp';
const DESTINO = join('public', 'assets', 'libo');
// En el HUD se dibuja a 56 px (1×, 2× y 3×)
const TAMANOS = [64, 128, 192];
const HUECO_MIN = 400;

const { data, info } = await sharp(ORIGEN).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
// Casi negro, o un gris apenas tostado y no claro (verde y azul casi tan altos como el rojo): los dos tonos y lo de entre medias
// (la compresión mezcla las casillas). Los marrones de Libo y de la tabla tienen mucho menos verde y azul que rojo; sus cremas y
// blancos, más luz
const damero = (p) => {
  const r = data[p * 3];
  const g = data[p * 3 + 1];
  const b = data[p * 3 + 2];
  const max = Math.max(r, g, b);
  return max <= 30 || (max <= 128 && g >= 0.76 * r && b >= 0.62 * r);
};

const fuera = new Uint8Array(W * H);
const rellenar = (semillas) => {
  const pila = [...semillas];
  const hechos = [];
  while (pila.length) {
    const p = pila.pop();
    if (fuera[p] || !damero(p)) continue;
    fuera[p] = 1;
    hechos.push(p);
    const x = p % W;
    if (x > 0) pila.push(p - 1);
    if (x < W - 1) pila.push(p + 1);
    if (p >= W) pila.push(p - W);
    if (p < W * (H - 1)) pila.push(p + W);
  }
  return hechos;
};
const bordes = [];
for (let x = 0; x < W; x += 1) bordes.push(x, x + (H - 1) * W);
for (let y = 0; y < H; y += 1) bordes.push(y * W, y * W + W - 1);
rellenar(bordes);
// Los huecos de damero encerrados: solo los grandes (los ojos y las rayas negras son pequeños)
for (let p = 0; p < W * H; p += 1) {
  if (fuera[p] || !damero(p)) continue;
  const trozo = rellenar([p]);
  if (trozo.length < HUECO_MIN) for (const q of trozo) fuera[q] = 0;
  else for (const q of trozo) fuera[q] = 1;
}
// Las motas sueltas que deja la compresión entre casillas: de lo que no es fondo, solo se queda la figura (y lo que sea grande)
const trozo = new Int32Array(W * H).fill(-1);
const tamanos = [];
for (let s = 0; s < W * H; s += 1) {
  if (fuera[s] || trozo[s] >= 0) continue;
  const id = tamanos.length;
  let n = 0;
  const cola = [s];
  trozo[s] = id;
  while (cola.length) {
    const p = cola.pop();
    n += 1;
    const x = p % W;
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < W * (H - 1) ? p + W : -1]) {
      if (q < 0 || fuera[q] || trozo[q] >= 0) continue;
      trozo[q] = id;
      cola.push(q);
    }
  }
  tamanos.push(n);
}
const mayor = Math.max(...tamanos);
for (let p = 0; p < W * H; p += 1) if (!fuera[p] && tamanos[trozo[p]] < mayor * 0.02) fuera[p] = 1;

const rgba = Buffer.alloc(W * H * 4);
let x0 = W;
let y0 = H;
let x1 = 0;
let y1 = 0;
for (let p = 0; p < W * H; p += 1) {
  rgba[p * 4] = data[p * 3];
  rgba[p * 4 + 1] = data[p * 3 + 1];
  rgba[p * 4 + 2] = data[p * 3 + 2];
  rgba[p * 4 + 3] = fuera[p] ? 0 : 255;
  if (!fuera[p]) {
    const x = p % W;
    const y = (p - x) / W;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
}
// El borde: un píxel que toca el fondo y es oscuro (el halo de la compresión) se vuelve medio transparente
for (let p = 0; p < W * H; p += 1) {
  if (fuera[p]) continue;
  const x = p % W;
  const vecino = (x > 0 && fuera[p - 1]) || (x < W - 1 && fuera[p + 1]) || (p >= W && fuera[p - W]) || (p < W * (H - 1) && fuera[p + W]);
  if (vecino && Math.max(data[p * 3], data[p * 3 + 1], data[p * 3 + 2]) < 40) rgba[p * 4 + 3] = 110;
}
mkdirSync(DESTINO, { recursive: true });
// Cuadrado, con la figura centrada y apoyada abajo
const lado = Math.max(x1 - x0, y1 - y0) + 1;
const lienzo = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
  .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
  .extend({ top: lado - (y1 - y0 + 1), bottom: 0, left: Math.floor((lado - (x1 - x0 + 1)) / 2), right: Math.ceil((lado - (x1 - x0 + 1)) / 2), background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();
for (const n of TAMANOS) {
  const ruta = join(DESTINO, `libo-mapa-${n}.webp`);
  await sharp(lienzo).resize(n, n, { kernel: 'lanczos3' }).webp({ quality: 92, alphaQuality: 100 }).toFile(ruta);
  console.log(ruta);
}
await sharp(lienzo).resize(512, 512).png().toFile(join('qa-report', 'mapa', 'libo-mapa-recorte.png'));
console.log(`recorte ${x1 - x0 + 1} × ${y1 - y0 + 1}`);
