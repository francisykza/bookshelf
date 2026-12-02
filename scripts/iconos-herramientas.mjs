// Los iconos de Francisco (2-12-2026: «mira te he preparado iconos para que los uses y también otro mapa»): las doce fichas de
// las herramientas del ordenador (1.189, bloque 3 de docs/qa/app-intuitiva.md; src/features/pisoLab/PisoDesktop.jsx) y Libo con
// el mapa y la brújula, para el botón del mapa (src/features/mapa/BotonMapa.jsx). Los originales están fuera del repositorio, en
// `libotown-marca/herramientas-ordenador.webp` (3 filas × 4) y `libotown-marca/libo-mapa-busto.webp`, con el damero de
// «transparente» pintado (sin canal alfa). Este script quita el damero que rodea cada figura (lo unido a los bordes de la imagen:
// dentro, cada ficha tiene su marco oscuro), las separa y las deja en los tamaños de la app. Nunca se redibujan.
// El damero son grises sin color, de ≈ 144 a 200 (el de Libo, algo más claro); el marco de cada ficha es de color o casi negro.
// Uso: node scripts/iconos-herramientas.mjs
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const MARCA = join('..', 'libotown-marca');
// Por filas, como están en la hoja: Mi lectura (azul), Mi progreso (dorado) y Mis libros (rosa)
const HERRAMIENTAS = [
  ['temporizador', 'sesiones', 'radio', 'notas'],
  ['reto', 'encargos', 'misiones', 'citas'],
  ['anadir', 'importar', 'recomendar', 'sagas'],
];
// En la hoja, por columnas: el cronómetro, la radio, la pluma y el reloj de arena (fila 1)
const ORDEN_HOJA = [
  ['temporizador', 'radio', 'notas', 'sesiones'],
  ['reto', 'encargos', 'misiones', 'citas'],
  ['anadir', 'importar', 'recomendar', 'sagas'],
];

async function fichas(origen, { min: MIN = 132, max: MAX = 214, dif: DIF = 12, resto = 0.3 } = {}) {
  const { data, info } = await sharp(origen).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const damero = (p) => {
    const r = data[p * 3];
    const g = data[p * 3 + 1];
    const b = data[p * 3 + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return min >= MIN && max <= MAX && max - min <= DIF;
  };
  const fuera = new Uint8Array(W * H);
  const pila = [];
  for (let x = 0; x < W; x += 1) pila.push(x, x + (H - 1) * W);
  for (let y = 0; y < H; y += 1) pila.push(y * W, y * W + W - 1);
  while (pila.length) {
    const p = pila.pop();
    if (fuera[p] || !damero(p)) continue;
    fuera[p] = 1;
    const x = p % W;
    if (x > 0) pila.push(p - 1);
    if (x < W - 1) pila.push(p + 1);
    if (p >= W) pila.push(p - W);
    if (p < W * (H - 1)) pila.push(p + W);
  }
  // Cada ficha es un trozo grande de lo que no es fondo; las motas de la compresión, fuera
  const trozo = new Int32Array(W * H).fill(-1);
  const cajas = [];
  for (let s = 0; s < W * H; s += 1) {
    if (fuera[s] || trozo[s] >= 0) continue;
    const id = cajas.length;
    const c = { id, n: 0, x0: W, y0: H, x1: 0, y1: 0 };
    const cola = [s];
    trozo[s] = id;
    while (cola.length) {
      const p = cola.pop();
      const x = p % W;
      const y = (p - x) / W;
      c.n += 1;
      c.x0 = Math.min(c.x0, x);
      c.x1 = Math.max(c.x1, x);
      c.y0 = Math.min(c.y0, y);
      c.y1 = Math.max(c.y1, y);
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < W * (H - 1) ? p + W : -1]) {
        if (q < 0 || fuera[q] || trozo[q] >= 0) continue;
        trozo[q] = id;
        cola.push(q);
      }
    }
    cajas.push(c);
  }
  const mayor = Math.max(...cajas.map((c) => c.n));
  const grandes = cajas.filter((c) => c.n >= mayor * resto);
  // La imagen con alfa: transparente lo de fuera y las motas
  const rgba = Buffer.alloc(W * H * 4);
  const vale = new Set(grandes.map((c) => c.id));
  for (let p = 0; p < W * H; p += 1) {
    rgba[p * 4] = data[p * 3];
    rgba[p * 4 + 1] = data[p * 3 + 1];
    rgba[p * 4 + 2] = data[p * 3 + 2];
    rgba[p * 4 + 3] = fuera[p] || !vale.has(trozo[p]) ? 0 : 255;
  }
  const imagen = sharp(rgba, { raw: { width: W, height: H, channels: 4 } });
  // Por filas (de arriba abajo) y, dentro de cada una, de izquierda a derecha
  grandes.sort((a, b) => a.y0 - b.y0);
  const filas = [];
  for (const c of grandes) {
    const fila = filas.find((f) => Math.abs(f[0].y0 - c.y0) < 60);
    if (fila) fila.push(c);
    else filas.push([c]);
  }
  for (const f of filas) f.sort((a, b) => a.x0 - b.x0);
  return { imagen, rgba, W, H, filas };
}

async function guardar({ rgba, W, H }, c, destino, base, tamanos) {
  // Un cuadrado con la ficha centrada (las fichas son casi cuadradas)
  const w = c.x1 - c.x0 + 1;
  const h = c.y1 - c.y0 + 1;
  const lado = Math.max(w, h);
  const recorte = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left: c.x0, top: c.y0, width: w, height: h })
    .extend({
      top: Math.floor((lado - h) / 2),
      bottom: Math.ceil((lado - h) / 2),
      left: Math.floor((lado - w) / 2),
      right: Math.ceil((lado - w) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
  mkdirSync(destino, { recursive: true });
  for (const n of tamanos) {
    const ruta = join(destino, `${base}-${n}.webp`);
    await sharp(recorte).resize(n, n, { kernel: 'lanczos3' }).webp({ quality: 92, alphaQuality: 100 }).toFile(ruta);
  }
  await sharp(recorte).toFile(join('qa-report', 'iconos-herramientas', `${base}.png`));
  return `${base} ${w}×${h}`;
}

mkdirSync(join('qa-report', 'iconos-herramientas'), { recursive: true });
const hoja = await fichas(join(MARCA, 'herramientas-ordenador.webp'));
const cuenta = hoja.filas.map((f) => f.length).join(' + ');
if (hoja.filas.length !== 3 || hoja.filas.some((f) => f.length !== 4)) throw new Error(`Esperaba 3 filas de 4 fichas y salen ${cuenta}`);
for (const [i, fila] of hoja.filas.entries())
  for (const [j, c] of fila.entries()) console.log(await guardar(hoja, c, join('public', 'assets', 'ordenador'), ORDEN_HOJA[i][j], [64, 128, 192]));

// (Su Libo con el mapa en una ficha de latón, `libo-mapa-icono.webp`, se probó en la maqueta y no se usa: se quedó este.)
// Libo con el mapa y la brújula, sin ficha (Francisco, 2-12-2026: «prueba con este icono de mapa»), en
// `libotown-marca/libo-mapa-busto.webp`: su damero es algo más claro (de ≈ 128 a 222). Las piezas sueltas pequeñas también son suyas
const busto = await fichas(join(MARCA, 'libo-mapa-busto.webp'), { min: 118, max: 226, dif: 14, resto: 0.002 });
const caja = busto.filas
  .flat()
  .reduce((a, c) => ({ x0: Math.min(a.x0, c.x0), y0: Math.min(a.y0, c.y0), x1: Math.max(a.x1, c.x1), y1: Math.max(a.y1, c.y1) }), {
    x0: Infinity,
    y0: Infinity,
    x1: 0,
    y1: 0,
  });
console.log(await guardar(busto, caja, join('public', 'assets', 'libo'), 'libo-mapa-busto', [48, 96, 144]));
export { HERRAMIENTAS };
