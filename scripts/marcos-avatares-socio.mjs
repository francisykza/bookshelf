// 1.236 · Los marcos y los avatares de LiboPremium+ (Francisco, 8-12-2026: «Te paso recursos para que utilices para marcos y
// avatares»; «Tus 8 marcos; 12 retratos»). Se recortan de su material, nunca se redibujan. Los originales, fuera del repositorio:
// `libotown-marca/marcos-fantasia.webp` (8 marcos en 4 × 2 sobre pergamino, con su nombre debajo) y
// `libotown-marca/avatares-fantasia.webp` (8 bustos en 4 × 2, ya con fondo transparente).
//  · Marcos: de cada casilla se quita el pergamino de fuera (creciendo desde los bordes del recorte) y el de dentro (creciendo desde el
//    centro) mientras el color se parezca al del pergamino; el marco hace de muro. Se centra en un lienzo cuadrado de 256.
//  · Avatares: el busto de cada casilla, centrado en un cuadrado y a 128 × 128 sin suavizar.
// Uso: node scripts/marcos-avatares-socio.mjs
import { join } from 'node:path';
import sharp from 'sharp';

const MARCA = join('..', 'libotown-marca');
const SALIDA = join('public', 'assets', 'premium');
const PERGAMINO = [244, 229, 202];
const CERCA = 30;

// nombre, [x0, y0, x1, y1] en la hoja de 2000 × 1125
const MARCOS = [
  ['marco-bosque', [160, 180, 548, 552]],
  ['marco-grimorio', [600, 188, 966, 548]],
  ['marco-sakura', [1028, 180, 1400, 552]],
  ['marco-dragon', [1462, 186, 1832, 548]],
  ['marco-kitsune', [160, 624, 548, 982]],
  ['marco-alquimia', [604, 626, 962, 982]],
  ['marco-noche', [1040, 630, 1394, 982]],
  ['marco-caballero', [1468, 618, 1830, 982]],
];
const AVATARES = ['bruja', 'elfa', 'dragoncito', 'zorro', 'caballera', 'inventor', 'hechicera', 'druida'];

const cerca = (d, i) => Math.hypot(d[i] - PERGAMINO[0], d[i + 1] - PERGAMINO[1], d[i + 2] - PERGAMINO[2]) < CERCA;

async function marco(nombre, [x0, y0, x1, y1]) {
  const w = x1 - x0;
  const h = y1 - y0;
  const { data } = await sharp(join(MARCA, 'marcos-fantasia.webp'))
    .extract({ left: x0, top: y0, width: w, height: h })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const visto = new Uint8Array(w * h);
  const cola = [];
  const sembrar = (x, y) => {
    const k = y * w + x;
    if (!visto[k] && cerca(data, k * 4)) {
      visto[k] = 1;
      cola.push(k);
    }
  };
  for (let x = 0; x < w; x += 1) (sembrar(x, 0), sembrar(x, h - 1));
  for (let y = 0; y < h; y += 1) (sembrar(0, y), sembrar(w - 1, y));
  for (let dy = -8; dy <= 8; dy += 4) for (let dx = -8; dx <= 8; dx += 4) sembrar((w >> 1) + dx, (h >> 1) + dy);
  while (cola.length) {
    const k = cola.pop();
    data[k * 4 + 3] = 0;
    const x = k % w;
    const y = (k / w) | 0;
    if (x > 0) sembrar(x - 1, y);
    if (x < w - 1) sembrar(x + 1, y);
    if (y > 0) sembrar(x, y - 1);
    if (y < h - 1) sembrar(x, y + 1);
  }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(join(SALIDA, `${nombre}.webp`));
  console.log(nombre, `${w}×${h}`);
}

async function avatares() {
  const hoja = sharp(join(MARCA, 'avatares-fantasia.webp'));
  const { width, height } = await hoja.metadata();
  const cw = width / 4;
  const ch = height / 2;
  for (const [i, nombre] of AVATARES.entries()) {
    const casilla = await sharp(join(MARCA, 'avatares-fantasia.webp'))
      .extract({ left: Math.floor((i % 4) * cw), top: Math.floor(Math.floor(i / 4) * ch), width: Math.floor(cw), height: Math.floor(ch) })
      .png()
      .toBuffer();
    const recortada = await sharp(casilla).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
    const lado = Math.max(recortada.info.width, recortada.info.height);
    await sharp(recortada.data)
      .resize(lado, lado, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .resize(128, 128, { kernel: 'nearest' })
      .webp({ lossless: true })
      .toFile(join(SALIDA, `retrato-${nombre}.webp`));
    console.log(`retrato-${nombre}`, `${recortada.info.width}×${recortada.info.height}`);
  }
}

for (const [n, caja] of MARCOS) await marco(n, caja);
// 1.246: los retratos de estos huecos son ya los de scripts/retratos-socio-nuevos.mjs; los de fantasía solo con `--avatares-1236`
if (process.argv.includes('--avatares-1236')) await avatares();
