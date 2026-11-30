// Las poses de don Celestino (Francisco, 30-11-2026, «Sí, así»: él da las misiones, con su imagen y sus poses). Recorta las 22
// poses de su hoja y su retrato de cuerpo entero, y los deja en `public/assets/celestino/`: las poses, todas en un lienzo del
// mismo tamaño y a la misma escala, apoyadas abajo y centradas (al cambiar de pose no cambia de tamaño ni salta). Los originales
// están fuera del repositorio, en `libotown-marca/` (como los de Libo y Olmo, scripts/libo-poses.mjs y scripts/olmo-poses.mjs).
// Uso: node scripts/celestino-poses.mjs [hoja de poses] [retrato]
//
// La hoja no trae transparencia: el cuadriculado gris y blanco del fondo va pintado. Se quita desde los bordes (lo claro y sin
// color unido al borde) hasta el contorno oscuro de cada pose, y también los huecos cerrados que son ese mismo cuadriculado (entre
// un brazo y el cuerpo). El dibujo no se toca: cada píxel que queda es el del original.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const HOJA = process.argv[2] ?? '../libotown-marca/celestino-poses.webp';
const RETRATO = process.argv[3] ?? '../libotown-marca/celestino.webp';
const DESTINO = join('public', 'assets', 'celestino');
// En el orden de la hoja: por filas (6, 5, 5 y 6), de izquierda a derecha
export const POSES = [
  'lee',
  'saluda',
  'lee-sentado',
  'camina',
  'cafe',
  'celebra',
  'duerme',
  'duda',
  'carino',
  'enfado',
  'sorpresa',
  'abraza-libro',
  'corre',
  'gatito',
  'asoma',
  'espaldas',
  'mareado',
  'estudia',
  'descansa',
  'llora',
  'brilla',
  'salta',
];
const MARGEN = 4;

/** Fondo pintado: claro y sin color (el blanco y el gris del cuadriculado, con su borde suave). */
const esFondo = (r, g, b, claro) => Math.max(r, g, b) - Math.min(r, g, b) <= 14 && Math.min(r, g, b) >= claro;

/**
 * El alfa de una imagen con el fondo pintado: 0 en lo que es fondo unido al borde y en los huecos cerrados que son del mismo
 * cuadriculado (con sus dos tonos), 255 en el resto.
 */
function quitarFondo(data, W, H, { claro, cuadriculado }) {
  const fondo = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p += 1) if (esFondo(data[p * 3], data[p * 3 + 1], data[p * 3 + 2], claro)) fondo[p] = 1;
  const region = new Int32Array(W * H).fill(-1);
  const quitar = new Uint8Array(W * H);
  let id = 0;
  for (let s = 0; s < W * H; s += 1) {
    if (!fondo[s] || region[s] >= 0) continue;
    const cola = [s];
    const miembros = [];
    region[s] = id;
    let borde = false;
    let gris = 0;
    let blanco = 0;
    while (cola.length) {
      const p = cola.pop();
      miembros.push(p);
      const x = p % W;
      const y = (p - x) / W;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) borde = true;
      const v = data[p * 3 + 1];
      if (v < 236) gris += 1;
      else blanco += 1;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < W * (H - 1) ? p + W : -1]) {
        if (q >= 0 && fondo[q] && region[q] < 0) {
          region[q] = id;
          cola.push(q);
        }
      }
    }
    // Un hueco cerrado se quita solo si es del cuadriculado: con sus dos tonos y de cierto tamaño (una taza blanca no)
    const hueco = cuadriculado && miembros.length >= 120 && gris >= miembros.length * 0.2 && blanco >= miembros.length * 0.2;
    if (borde || hueco) for (const p of miembros) quitar[p] = 1;
    id += 1;
  }
  const rgba = Buffer.alloc(W * H * 4);
  for (let p = 0; p < W * H; p += 1) {
    rgba[p * 4] = data[p * 3];
    rgba[p * 4 + 1] = data[p * 3 + 1];
    rgba[p * 4 + 2] = data[p * 3 + 2];
    rgba[p * 4 + 3] = quitar[p] ? 0 : 255;
  }
  return rgba;
}

async function leer(ruta) {
  const { data, info } = await sharp(ruta).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, W: info.width, H: info.height };
}

mkdirSync(join(DESTINO, 'poses'), { recursive: true });

// ── El retrato de cuerpo entero (fondo casi blanco, liso) ──
{
  const { data, W, H } = await leer(RETRATO);
  const rgba = quitarFondo(data, W, H, { claro: 228, cuadriculado: false });
  let [x0, y0, x1, y1] = [W, H, 0, 0];
  for (let p = 0; p < W * H; p += 1) {
    if (!rgba[p * 4 + 3]) continue;
    const x = p % W;
    const y = (p - x) / W;
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  const recorte = sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 });
  const png = await recorte.png().toBuffer();
  for (const alto of [640, 320])
    await sharp(png)
      .resize({ height: alto, kernel: 'nearest' })
      .webp({ quality: 90, alphaQuality: 100 })
      .toFile(join(DESTINO, `celestino-${alto}.webp`));
  console.log('retrato', `${x1 - x0 + 1} × ${y1 - y0 + 1}`);
}

// ── Las 22 poses ──
const { data: rgb, W, H } = await leer(HOJA);
const data = quitarFondo(rgb, W, H, { claro: 200, cuadriculado: true });
const alfa = (p) => data[p * 4 + 3];

// Las piezas: lo que queda, unido
const etiqueta = new Int32Array(W * H).fill(-1);
const piezas = [];
for (let s = 0; s < W * H; s += 1) {
  if (!alfa(s) || etiqueta[s] >= 0) continue;
  const id = piezas.length;
  const pz = { id, n: 0, x0: W, y0: H, x1: 0, y1: 0 };
  const cola = [s];
  etiqueta[s] = id;
  while (cola.length) {
    const p = cola.pop();
    pz.n += 1;
    const x = p % W;
    const y = (p - x) / W;
    pz.x0 = Math.min(pz.x0, x);
    pz.x1 = Math.max(pz.x1, x);
    pz.y0 = Math.min(pz.y0, y);
    pz.y1 = Math.max(pz.y1, y);
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < W * (H - 1) ? p + W : -1]) {
      if (q >= 0 && alfa(q) && etiqueta[q] < 0) {
        etiqueta[q] = id;
        cola.push(q);
      }
    }
  }
  piezas.push(pz);
}
// Los cuerpos son las piezas grandes; por fila (cuatro bandas de la hoja) y, dentro de cada una, de izquierda a derecha
const fila = (pz) => Math.min(3, Math.floor((pz.y0 + pz.y1) / 2 / (H / 4)));
const grandes = piezas.filter((pz) => pz.n > 12000).sort((a, b) => fila(a) - fila(b) || a.x0 - b.x0);
console.log('piezas grandes', grandes.map((pz) => `${fila(pz)}:${pz.x0}-${pz.x1} (${pz.n})`).join(' '));
if (grandes.length !== POSES.length) throw new Error(`Esperaba ${POSES.length} poses y hay ${grandes.length}`);
const cuerpos = grandes;
const centro = (pz) => [(pz.x0 + pz.x1) / 2, (pz.y0 + pz.y1) / 2];
const distancia = (pz, c) => {
  const [x, y] = centro(pz);
  const dx = Math.max(c.x0 - x, 0, x - c.x1);
  const dy = Math.max(c.y0 - y, 0, y - c.y1);
  return Math.hypot(dx, dy);
};
// Los adornos sueltos («!», «?», corazones, «zZ», el polvo, el poste, el gatito…) van con el cuerpo más cercano
const dueno = new Map();
for (const pz of piezas) {
  if (pz.n < 20) continue;
  // Con un cuerpo de su misma fila (la «z» del que duerme queda más cerca del que lee, en la fila de encima)
  const suFila = cuerpos.some((c) => fila(c) === fila(pz)) ? (c) => fila(c) === fila(pz) : () => true;
  let mejor = cuerpos.findIndex(suFila);
  cuerpos.forEach((c, i) => {
    if (suFila(c) && distancia(pz, c) < distancia(pz, cuerpos[mejor])) mejor = i;
  });
  if (cuerpos.includes(pz) || distancia(pz, cuerpos[mejor]) < 110) dueno.set(pz.id, mejor);
}

const cajas = POSES.map((_, i) =>
  piezas
    .filter((pz) => dueno.get(pz.id) === i)
    .reduce((c, pz) => ({ x0: Math.min(c.x0, pz.x0), y0: Math.min(c.y0, pz.y0), x1: Math.max(c.x1, pz.x1), y1: Math.max(c.y1, pz.y1) }), { x0: W, y0: H, x1: 0, y1: 0 }),
);
const LIENZO = {
  w: Math.max(...cajas.map((c) => c.x1 - c.x0 + 1)) + MARGEN * 2,
  h: Math.max(...cajas.map((c) => c.y1 - c.y0 + 1)) + MARGEN * 2,
};
for (let i = 0; i < POSES.length; i += 1) {
  const caja = cajas[i];
  const ids = new Set(piezas.filter((pz) => dueno.get(pz.id) === i).map((pz) => pz.id));
  const w = caja.x1 - caja.x0 + 1;
  const h = caja.y1 - caja.y0 + 1;
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p = (caja.y0 + y) * W + caja.x0 + x;
      if (!ids.has(etiqueta[p])) continue;
      data.copy(rgba, (y * w + x) * 4, p * 4, p * 4 + 4);
    }
  }
  const pieza = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toBuffer();
  await sharp({ create: { width: LIENZO.w, height: LIENZO.h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: pieza, left: Math.round((LIENZO.w - w) / 2), top: LIENZO.h - MARGEN - h }])
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(join(DESTINO, 'poses', `${POSES[i]}.webp`));
  console.log(POSES[i], `${w} × ${h}`, `${ids.size} pieza(s)`);
}
console.log('Lienzo', `${LIENZO.w} × ${LIENZO.h}`);
