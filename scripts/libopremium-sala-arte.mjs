// 1.245 · Los dibujos de las tres ventajas de la vista de socio de LiboPremium+ («Ventajas exclusivas desbloqueadas»), recortados
// de la maqueta de Francisco (`libotown-marca/libopremium-plus-identidad.webp`, 924 × 2000, fuera del repositorio; 11-12-2026,
// «Sí, constrúyela»). Nunca se redibujan: cada uno es el cuadro de su tarjeta tal cual, con su fondo dorado.
// Uso: node scripts/libopremium-sala-arte.mjs
import { join } from 'node:path';
import sharp from 'sharp';

const ORIGEN = join('..', 'libotown-marca', 'libopremium-plus-identidad.webp');
const SALIDA = join('public', 'assets', 'premium');

// nombre, [x0, y0, x1, y1] en la maqueta
const CUADROS = [
  ['socio-cofre', [88, 424, 304, 584]],
  ['socio-coleccion', [354, 424, 570, 584]],
  ['socio-bono', [620, 424, 836, 584]],
];

for (const [nombre, [x0, y0, x1, y1]] of CUADROS) {
  await sharp(ORIGEN)
    .extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 })
    .webp({ quality: 92 })
    .toFile(join(SALIDA, `${nombre}.webp`));
  console.log(`${nombre}.webp`);
}
