// El plano del mapa de Libotown (1.227; docs/qa/mapa/). Francisco, 8-12-2026, con su arte del mapa de noche sin carteles: «recorta
// únicamente la ilustración interior del mapa (los dos edificios + la calle + el subsuelo del trastero y el casino) y úsala como
// imagen de fondo del mapa». Su dibujo está fuera de git, en ../libotown-marca/mapa-libotown.webp (una captura de 922 × 2000 con
// el diálogo entero); aquí solo se recorta la ilustración de dentro del marco, sin redibujar nada. El recorte (790 × 829) tiene
// la proporción del lienzo del mapa (120 × 126), así que los carteles siguen en los porcentajes de lugares.js.
// Sustituye al plano provisional pintado por scripts/mapa-plano.mjs (sus archivos se quedan, sin usar).
// Uso: node scripts/mapa-libotown.mjs
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ORIGEN = join("..", "libotown-marca", "mapa-libotown.webp");
// La ilustración, sin el marco de madera de la captura
const RECORTE = { left: 66, top: 590, width: 790, height: 829 };
const DESTINO = join("public", "assets", "mapa");
mkdirSync(DESTINO, { recursive: true });

const meta = await sharp(ORIGEN).metadata();
if (meta.width !== 922 || meta.height !== 2000)
  throw new Error(
    `Se esperaba la captura de 922 × 2000 y es de ${meta.width} × ${meta.height}`,
  );

const recorte = await sharp(ORIGEN).extract(RECORTE).toBuffer();
// Tal cual (para pantallas densas) y a 480 de ancho, ya con la proporción exacta del lienzo
const salidas = [
  [RECORTE.width, RECORTE.height],
  [480, 504],
];
for (const [w, h] of salidas) {
  const ruta = join(DESTINO, `plano-libotown-${w}.webp`);
  await sharp(recorte)
    .resize(w, h, { fit: "fill", kernel: "lanczos3" })
    .webp({ quality: 90 })
    .toFile(ruta);
  console.log(ruta);
}
