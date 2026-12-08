// Los dibujos de la ficha de LiboPremium (1.231, docs/qa/libopremium.md §4), recortados de las maquetas de Francisco (8-12-2026:
// «Te he pasado la imagen de como quiero que se vea la sección»). Los originales están fuera del repositorio, en
// `libotown-marca/libopremium.webp` (LiboPremium) y `libotown-marca/libopremium-plus.webp` (LiboPremium+), 768 × 1376. Nunca se
// redibujan: se recorta cada trozo y se quita el fondo que le rodea creciendo desde los bordes del recorte mientras el color
// se parece al del borde del que salió (el contorno oscuro de cada dibujo hace de muro). Los bordes indicados en `sin` no siembran
// (por ejemplo, abajo, donde la cabecera corta los cuerpos); `semillas`, el fondo encerrado entre dos dibujos; `borra`, lo que
// no es del dibujo y se le pega; `conserva`, lo que sí es del dibujo y se confunde con el fondo.
// Uso: node scripts/libopremium-arte.mjs
import { join } from 'node:path';
import sharp from 'sharp';

const MARCA = join('..', 'libotown-marca');
const SALIDA = join('public', 'assets', 'premium');

const PIEZAS = [
  // nombre, origen, [x0, y0, x1, y1], opciones
  [
    'gala',
    'libopremium.webp',
    [92, 118, 318, 277],
    {
      sin: 'b',
      umbral: 22,
      semillas: [
        [100, 80],
        [100, 120],
      ],
      borra: [
        [0, 34, 37, 47],
        [76, 34, 127, 47],
        [197, 34, 226, 47],
        [100, 113, 109, 128],
      ],
      conserva: [
        [39, 42, 76, 67],
        [34, 67, 84, 76],
        [129, 9, 196, 49],
        [112, 49, 213, 58],
      ],
    },
  ],
  [
    'gala-plus',
    'libopremium-plus.webp',
    [92, 110, 318, 277],
    {
      sin: 'b',
      umbral: 22,
      semillas: [
        [100, 70],
        [100, 110],
      ],
      borra: [
        [0, 0, 121, 42],
        [203, 0, 226, 50],
        [0, 40, 52, 54],
        [68, 40, 108, 54],
      ],
      conserva: [
        [122, 12, 203, 50],
        [108, 50, 216, 71],
      ],
    },
  ],
  ['corona', 'libopremium.webp', [448, 126, 518, 182], {}],
  ['corona-plus', 'libopremium-plus.webp', [326, 80, 442, 172], {}],
  ['monedas', 'libopremium.webp', [170, 718, 342, 812], {}],
  ['casino', 'libopremium.webp', [160, 918, 352, 1014], {}],
  ['sillon', 'libopremium.webp', [428, 912, 606, 1012], {}],
  ['cofre', 'libopremium-plus.webp', [166, 712, 346, 818], { umbral: 24, borra: [[100, 0, 180, 40]] }],
  ['dia', 'libopremium-plus.webp', [432, 716, 600, 818], {}],
  ['pieza', 'libopremium-plus.webp', [190, 912, 324, 1036], {}],
  ['marco', 'libopremium-plus.webp', [428, 912, 600, 1028], {}],
];

async function recorta(nombre, origen, [x0, y0, x1, y1], { sin = '', umbral = 48, minimo = 120, semillas = [], borra = [], conserva = [] }) {
  const { data, info } = await sharp(join(MARCA, origen))
    .extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  // Cada píxel de fondo lleva el color del borde del que salió: se sigue mientras el color se parezca a ese (no al vecino, que
  // deja escapar el relleno por los degradados del dibujo)
  const ref = new Int32Array(W * H);
  const dif = (p, r) => Math.max(Math.abs(data[p * 3] - data[r * 3]), Math.abs(data[p * 3 + 1] - data[r * 3 + 1]), Math.abs(data[p * 3 + 2] - data[r * 3 + 2]));
  const fuera = new Uint8Array(W * H);
  const pila = [];
  const siembra = (p) => {
    if (!fuera[p]) {
      fuera[p] = 1;
      ref[p] = p;
      pila.push(p);
    }
  };
  for (let x = 0; x < W; x += 1) {
    if (!sin.includes('t')) siembra(x);
    if (!sin.includes('b')) siembra(x + (H - 1) * W);
  }
  for (let y = 0; y < H; y += 1) {
    if (!sin.includes('l')) siembra(y * W);
    if (!sin.includes('r')) siembra(y * W + W - 1);
  }
  // El fondo encerrado entre dos dibujos (no llega a los bordes), con su semilla a mano
  for (const [sx, sy] of semillas) siembra(sy * W + sx);
  while (pila.length) {
    const p = pila.pop();
    const x = p % W;
    const vecinos = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < W * (H - 1) ? p + W : -1];
    for (const q of vecinos) {
      if (q < 0 || fuera[q] || dif(q, ref[p]) > umbral) continue;
      fuera[q] = 1;
      ref[q] = ref[p];
      pila.push(q);
    }
  }
  // Las motas sueltas (destellos del fondo, restos de la compresión), fuera: solo se quedan los trozos grandes
  const trozo = new Int32Array(W * H).fill(-1);
  const tam = [];
  for (let s0 = 0; s0 < W * H; s0 += 1) {
    if (fuera[s0] || trozo[s0] >= 0) continue;
    const id = tam.length;
    const cola = [s0];
    trozo[s0] = id;
    let n = 0;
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
    tam.push(n);
  }
  for (let p = 0; p < W * H; p += 1) if (!fuera[p] && tam[trozo[p]] < minimo) fuera[p] = 1;
  // Lo que no es del dibujo y toca a otro (la etiqueta «1.ª vez» del cofre), fuera a mano
  for (const [bx0, by0, bx1, by1] of borra) for (let y = by0; y < by1; y += 1) for (let x = bx0; x < bx1; x += 1) fuera[y * W + x] = 1;
  // Y lo que es del dibujo pero se parece demasiado al fondo que toca (la chistera de gala contra la franja oscura), dentro
  for (const [bx0, by0, bx1, by1] of conserva) for (let y = by0; y < by1; y += 1) for (let x = bx0; x < bx1; x += 1) fuera[y * W + x] = 0;
  // Lo de fuera, transparente; un píxel de transición para que el borde no quede serrado
  const rgba = Buffer.alloc(W * H * 4);
  for (let p = 0; p < W * H; p += 1) {
    rgba[p * 4] = data[p * 3];
    rgba[p * 4 + 1] = data[p * 3 + 1];
    rgba[p * 4 + 2] = data[p * 3 + 2];
    let a = 255;
    if (fuera[p]) a = 0;
    rgba[p * 4 + 3] = a;
  }
  await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
    .trim({ threshold: 0 })
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(join(SALIDA, `${nombre}.webp`));
  console.log(nombre, W, H);
}

for (const [nombre, origen, caja, op] of PIEZAS) await recorta(nombre, origen, caja, op);
