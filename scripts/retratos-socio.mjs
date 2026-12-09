// 1.236 · Los retratos de gala de LiboPremium+ (Francisco, 8-12-2026, «Retratos de gala»: sacados de sus dibujos, nada redibujado).
// Se recorta un cuadrado de cada dibujo ya recortado de su material (las poses de Libo de socio, las de Olmo y la cabecera de gala
// de la ficha de +) y se escala a 128 × 128 con vecino más próximo, para que el píxel siga nítido en el avatar.
// Uso: node scripts/retratos-socio.mjs
import { join } from 'node:path';
import sharp from 'sharp';

const SALIDA = join('public', 'assets', 'premium');
const LADO = 128;
const RETRATOS = [
  // nombre, origen, [x, y, ancho, alto] (lo que no es cuadrado se centra sin deformar)
  ['retrato-libo-corona', join('public', 'assets', 'libo', 'poses-premium', 'de-pie.webp'), [64, 2, 280, 280]],
  ['retrato-libo-rey', join('public', 'assets', 'libo', 'poses-plus', 'de-pie.webp'), [64, 2, 280, 280]],
  ['retrato-olmo', join('public', 'assets', 'olmo', 'poses', 'saluda.webp'), [32, 4, 250, 250]],
  ['retrato-celestino', join('public', 'assets', 'premium', 'gala-plus.webp'), [104, 0, 106, 157]],
];

for (const [nombre, origen, [x, y, ancho, alto]] of RETRATOS) {
  const meta = await sharp(origen).metadata();
  const w = Math.min(ancho, meta.width - x);
  const h = Math.min(alto, meta.height - y);
  await sharp(origen)
    .extract({ left: x, top: y, width: w, height: h })
    .resize(LADO, LADO, { kernel: 'nearest', fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ lossless: true })
    .toFile(join(SALIDA, `${nombre}.webp`));
  console.log(nombre, `${w}×${h}`);
}
