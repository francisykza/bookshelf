// 1.221 · El corcho del tablón con grano (Francisco, 7-12-2026: «El corcho sigue muy plano»). Pinta un azulejo de 80 × 80 píxeles que
// se repite sin costuras (todo da la vuelta por los bordes): un moteado suave de fondo, gránulos con relieve (luz arriba a la
// izquierda, sombra abajo a la derecha, como si les diera el aplique) y alguna picadura oscura. El lienzo lo pinta a 240 px por
// azulejo (tablon.css, Lienzo.jsx): 3 px de pantalla por píxel, nítidos (image-rendering: pixelated).
// Sale public/assets/puerto/tablon/corcho-grano.png (pesa mucho menos que un SVG con un trazo por píxel).
// Uso: node scripts/corcho-grano.mjs
import sharp from 'sharp';

const N = 80;
let semilla = 1221;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const entre = (a, b) => a + Math.floor(azar() * (b - a + 1));

const BASE = ['#a46d40', '#ab7547', '#b27c4d'];
const GRANO = ['#93603a', '#bd8754', '#9c6740', '#c48e5a'];
const LUZ = '#d6a26c';
const SOMBRA = '#6f4426';
const PICADURA = '#55331c';

const g = Array.from({ length: N }, () => Array(N).fill(BASE[1]));
const pon = (x, y, c) => {
  g[((y % N) + N) % N][((x % N) + N) % N] = c;
};

// El moteado: ondas que dan la vuelta justa al azulejo
const ondas = Array.from({ length: 5 }, () => ({ fx: entre(1, 4), fy: entre(1, 4), fase: azar() * Math.PI * 2, peso: 0.5 + azar() }));
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const v = ondas.reduce((s, o) => s + o.peso * Math.sin(((x * o.fx + y * o.fy) / N) * Math.PI * 2 + o.fase), 0) / 3 + (azar() - 0.5) * 0.6;
    g[y][x] = v < -0.35 ? BASE[0] : v > 0.35 ? BASE[2] : BASE[1];
  }

// Los gránulos: un rombo de su tono con el canto de luz arriba a la izquierda y el de sombra abajo a la derecha
for (let k = 0; k < 330; k++) {
  const cx = entre(0, N - 1);
  const cy = entre(0, N - 1);
  const r = [0, 1, 1, 1, 2][entre(0, 4)];
  const tono = GRANO[entre(0, GRANO.length - 1)];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r) pon(cx + dx, cy + dy, tono);
  pon(cx - r - 1 + (r ? 1 : 0), cy - 1, LUZ);
  if (r) pon(cx - 1, cy - r, LUZ);
  pon(cx + r, cy + 1, SOMBRA);
  if (r) pon(cx + 1, cy + r, SOMBRA);
}
for (let k = 0; k < 70; k++) pon(entre(0, N - 1), entre(0, N - 1), PICADURA);

const px = Buffer.alloc(N * N * 3);
g.flat().forEach((c, i) => [1, 3, 5].forEach((o, k) => (px[i * 3 + k] = parseInt(c.slice(o, o + 2), 16))));
const salida = 'public/assets/puerto/tablon/corcho-grano.png';
const info = await sharp(px, { raw: { width: N, height: N, channels: 3 } }).png({ compressionLevel: 9, palette: true }).toFile(salida);
console.log(`${salida}: ${info.size} bytes`);
