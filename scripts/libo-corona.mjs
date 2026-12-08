// 1.234 · Libo socio (Francisco, 8-12-2026): «cuando tienes el plan de libopremium al libo que hay en tu habitación y en el resto
// de salas le aparezca una corona y con el plus sea algo más reluciente o que esté él con un trajecito». Francisco dibujó las dos
// hojas: con LiboPremium, chaqueta verde con ribete dorado, bufanda dorada y su corona; con LiboPremium+, de rey, con capa burdeos
// de armiño y corona real. Este guion las recorta en las 15 poses, en el mismo lienzo de 420 × 400 que las de siempre
// (scripts/libo-poses.mjs), y las deja en `public/assets/libo/poses-premium/` y `poses-plus/`.
// Las hojas están en el orden de siempre (por filas: de pie, saluda, lee, camina, celebra / duerme, duda, cariño, enfado,
// sorpresa / abraza, corre, gatito, asoma, de espaldas), cada pose en su casilla de 1/5 × 1/3 de la hoja y a la escala del lienzo,
// así que cada casilla se lleva entera a 420 × 400 (Libo queda en el mismo sitio y tamaño que en sus poses de siempre).
// El fondo (beis liso) se quita por lo que está unido a los bordes y se parece a él; el borde se suaviza.
// Originales fuera del repositorio: libotown-marca/libo-poses-premium.webp y libo-poses-plus.webp.
// Uso: node scripts/libo-corona.mjs [--muestra]   (--muestra: además, una hoja de comprobación en el directorio temporal)
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const POSES = [
  'de-pie',
  'saluda',
  'lee',
  'camina',
  'celebra',
  'duerme',
  'duda',
  'carino',
  'enfado',
  'sorpresa',
  'abraza',
  'corre',
  'gatito',
  'asoma',
  'espaldas',
];
const LIENZO = { w: 420, h: 400 };
const HOJAS = { premium: '../libotown-marca/libo-poses-premium.webp', plus: '../libotown-marca/libo-poses-plus.webp' };
// Parecido al fondo: por debajo de CERCA, fondo; entre CERCA y LEJOS, borde (medio transparente)
const CERCA = 26;
const LEJOS = 60;

async function recortar(hoja, i) {
  const m = await sharp(hoja).metadata();
  const cw = m.width / 5;
  const ch = m.height / 3;
  const left = Math.round((i % 5) * cw);
  const top = Math.round(Math.floor(i / 5) * ch);
  const { data, info } = await sharp(hoja)
    .extract({ left, top, width: Math.min(Math.round(cw), m.width - left), height: Math.min(Math.round(ch), m.height - top) })
    .resize(LIENZO.w, LIENZO.h, { fit: 'fill', kernel: 'nearest' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  // El color del fondo: la mediana de los bordes de la casilla
  const borde = [];
  for (let x = 0; x < W; x += 1) borde.push(x, x + (H - 1) * W);
  for (let y = 0; y < H; y += 1) borde.push(y * W, y * W + W - 1);
  const fondoRGB = [0, 1, 2].map((c) => {
    const v = borde.map((p) => data[p * 3 + c]).sort((a, b) => a - b);
    return v[v.length >> 1];
  });
  const dist = (p) => Math.hypot(data[p * 3] - fondoRGB[0], data[p * 3 + 1] - fondoRGB[1], data[p * 3 + 2] - fondoRGB[2]);
  const fondo = new Uint8Array(W * H);
  const pila = [...borde];
  while (pila.length) {
    const p = pila.pop();
    if (fondo[p] || dist(p) > CERCA) continue;
    fondo[p] = 1;
    const x = p % W;
    if (x > 0) pila.push(p - 1);
    if (x < W - 1) pila.push(p + 1);
    if (p >= W) pila.push(p - W);
    if (p < W * (H - 1)) pila.push(p + W);
  }
  const rgba = Buffer.alloc(W * H * 4);
  for (let p = 0; p < W * H; p += 1) {
    rgba[p * 4] = data[p * 3];
    rgba[p * 4 + 1] = data[p * 3 + 1];
    rgba[p * 4 + 2] = data[p * 3 + 2];
    let a = 255;
    if (fondo[p]) a = 0;
    else {
      // Junto al fondo y aún parecido a él: el halo del borde, medio transparente
      const x = p % W;
      const vecino = (x > 0 && fondo[p - 1]) || (x < W - 1 && fondo[p + 1]) || (p >= W && fondo[p - W]) || (p < W * (H - 1) && fondo[p + W]);
      const d = dist(p);
      if (vecino && d < LEJOS) a = Math.round((255 * (d - CERCA)) / (LEJOS - CERCA));
    }
    rgba[p * 4 + 3] = a;
  }
  return sharp(rgba, { raw: { width: W, height: H, channels: 4 } });
}

const muestra = process.argv.includes('--muestra');
for (const [plan, hoja] of Object.entries(HOJAS)) {
  const destino = join('public', 'assets', 'libo', `poses-${plan}`);
  mkdirSync(destino, { recursive: true });
  const prueba = [];
  for (const [i, pose] of POSES.entries()) {
    const img = await recortar(hoja, i);
    const out = await img.webp({ lossless: true }).toBuffer();
    await sharp(out).toFile(join(destino, `${pose}.webp`));
    if (muestra) {
      // Comprobación: la pose de siempre, en fantasma, debajo de la nueva (deben coincidir en sitio y tamaño)
      const antes = await sharp(join('public', 'assets', 'libo', 'poses', `${pose}.webp`))
        .ensureAlpha(0.35)
        .png()
        .toBuffer();
      const capa = await sharp({ create: { width: 420, height: 400, channels: 4, background: '#5a7d9a' } })
        .composite([{ input: antes, blend: 'over' }, { input: out }])
        .png()
        .toBuffer();
      prueba.push({ input: capa, left: (i % 5) * 420, top: Math.floor(i / 5) * 400 });
    }
  }
  if (muestra) {
    const f = join(tmpdir(), `libo-poses-${plan}.png`);
    await sharp({ create: { width: 2100, height: 1200, channels: 4, background: '#5a7d9a' } })
      .composite(prueba)
      .png()
      .toFile(f);
    console.log(f);
  }
}
