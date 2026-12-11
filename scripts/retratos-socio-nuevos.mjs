// 1.246 · Los 8 retratos de personaje de LiboPremium+ (Francisco, 11-12-2026, con su captura de la ficha: «Mira así quiero que
// cambies los avatares», y luego su hoja). Sustituyen a los 8 de fantasía de la 1.236 en el mismo sitio y con el mismo id interno
// (el servidor solo acepta esos 12 ids; así no hace falta migración). Se recortan de su hoja, nunca se redibujan. El original, fuera
// del repositorio: `libotown-marca/avatares-socio-nuevos.png` (1024 × 576, 8 bustos en 4 × 2 con fondo transparente y un polvo de
// puntitos sueltos alrededor). De cada casilla se quedan las manchas grandes y lo que cae dentro del busto (los destellos de la luz,
// el dragoncito); el polvo de fuera se quita. Se centra abajo en un cuadrado y se deja a 192 × 192.
// Uso: node scripts/retratos-socio-nuevos.mjs
import { join } from 'node:path';
import sharp from 'sharp';

const ORIGEN = join('..', 'libotown-marca', 'avatares-socio-nuevos.png');
const SALIDA = join('public', 'assets', 'premium');
const LADO = 192;
// En el orden de su hoja (de izquierda a derecha y de arriba abajo), con el id de siempre de cada hueco
// 1.246.1: el archivo, con nombre propio (lo de /assets/ se guarda un año en el móvil: con el de antes salían los de fantasía)
const IDS = ['detective', 'amiga-dragoncito', 'guerrero-luz', 'elfa-trenzas', 'viajera', 'samurai', 'elfa-lectora', 'aviador'];

const { width: W, height: H } = await sharp(ORIGEN).metadata();
const cw = W / 4;
const ch = H / 2;
for (const [i, id] of IDS.entries()) {
  const left = Math.round((i % 4) * cw);
  const top = Math.round(Math.floor(i / 4) * ch);
  const w = Math.round(cw);
  const h = Math.round(ch);
  const { data } = await sharp(ORIGEN).extract({ left, top, width: w, height: h }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // Las manchas (8 vecinos, alfa > 24)
  const lleno = (k) => data[k * 4 + 3] > 24;
  const mancha = new Int32Array(w * h).fill(-1);
  const manchas = [];
  for (let k0 = 0; k0 < w * h; k0 += 1) {
    if (mancha[k0] >= 0 || !lleno(k0)) continue;
    const m = { n: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0, px: [] };
    const cola = [k0];
    mancha[k0] = manchas.length;
    while (cola.length) {
      const k = cola.pop();
      const x = k % w;
      const y = (k / w) | 0;
      m.n += 1;
      m.sx += x;
      m.sy += y;
      m.px.push(k);
      m.x0 = Math.min(m.x0, x);
      m.y0 = Math.min(m.y0, y);
      m.x1 = Math.max(m.x1, x);
      m.y1 = Math.max(m.y1, y);
      for (let dy = -1; dy <= 1; dy += 1)
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (mancha[q] < 0 && lleno(q)) {
            mancha[q] = manchas.length;
            cola.push(q);
          }
        }
    }
    manchas.push(m);
  }
  const busto = manchas.reduce((a, b) => (b.n > a.n ? b : a));
  const dentro = (m) => {
    const cx = m.sx / m.n;
    const cy = m.sy / m.n;
    return cx >= busto.x0 - 6 && cx <= busto.x1 + 6 && cy >= busto.y0 - 6 && cy <= busto.y1 + 6;
  };
  const quedan = manchas.filter((m) => m === busto || m.n >= 400 || (m.n >= 6 && dentro(m)));
  const sigue = new Uint8Array(w * h);
  for (const m of quedan) for (const k of m.px) sigue[k] = 1;
  let x0 = w;
  let y0 = h;
  let x1 = 0;
  let y1 = 0;
  for (let k = 0; k < w * h; k += 1) {
    if (!sigue[k]) {
      data[k * 4 + 3] = 0;
      continue;
    }
    if (!lleno(k)) continue;
    const x = k % w;
    const y = (k / w) | 0;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  // Lo semitransparente suelto (no de una mancha que se queda) fuera también
  for (let k = 0; k < w * h; k += 1) if (!sigue[k]) data[k * 4 + 3] = 0;
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const lado = Math.max(bw, bh);
  const recorte = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).extract({ left: x0, top: y0, width: bw, height: bh }).png().toBuffer();
  await sharp(recorte)
    .resize(lado, lado, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize(LADO, LADO, { kernel: 'lanczos3' })
    .webp({ quality: 95, alphaQuality: 100 })
    .toFile(join(SALIDA, `retrato-socio-${id}.webp`));
  console.log(`retrato-socio-${id}`, `${bw}×${bh}`, `${manchas.length - quedan.length} puntitos fuera`);
}
