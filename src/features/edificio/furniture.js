// Formas de los muebles de «El edificio del puerto» (1.63, SPEC §63), hechas solo con cajas para que se
// puedan girar de cuarto en cuarto sin redibujarlas. Coordenadas locales: en el suelo, `x` a lo ancho (0..w), `y` a lo
// hondo (0..d; el frente del mueble mira a y = d) y `z` hacia arriba; en la pared, `x` a lo largo de la pared, `y` hacia
// fuera de ella y `z` hacia arriba. Cada caja: { b: [x0, y0, z0, x1, y1, z1], c: [r, g, b], glow, grain }. `glow`:
// la parte que se enciende de tarde (pantallas de lámpara, la ventanita de la estufa, las bombillas).
// Geometría provisional, sin recursos de imagen (ver docs/qa/edificio-puerto.md).
import { hash } from '../minigames/libreria-puerto/raster';
import { SHAPES_COLECCIONES, TALLERES_COLECCIONES } from './furnitureColecciones';
import { SHAPES_COLECCIONES_2 } from './furnitureColecciones2';
import { FASES_MINIATURA, libreriaMiniatura } from './miniaturaLibreria';
import { casaVictorianaMiniatura } from './miniaturaVictoriana';
import { barcoBotellaMiniatura } from './miniaturaBarco';
import { torreDragonMiniatura } from './miniaturaDragon';
import { barSotanoMiniatura } from './miniaturaBar';
import { casaBanosEnPabellon } from './pabellonBanos';
import { dueloEnUrna } from './miniaturaBruma';
import { arenaEnCupula } from './miniaturaArena';
import { estatuaLibo } from './miniaturaLibo';
import { estatuaMaestro } from './miniaturaMaestro';
import { bosqueLluvia } from './miniaturaBosque';
import { plantaPerfecta } from './plantaPerfecta';
import { ramitoDe } from './ramitoForma';
import { cama } from './cama';
import { sofa } from './sofa';
import { SHAPES_VITRINAS } from './vitrinaMiniaturas';
import { boticaEnVitrina } from './miniaturaBotica';
import { puenteEnExpositor } from './miniaturaPuente';
import { VARIANTES_LECTURA } from './variantesLectura.js';

const WOOD = [150, 98, 60];
const WOOD_DARK = [110, 70, 46];
const LATON = [196, 156, 76];
const BRASS_LID = [170, 130, 64];
const CREAM = [236, 226, 200];
const LEAF = [96, 126, 82];
const LEAF_LIGHT = [136, 160, 100];
const IRON = [64, 60, 66];
const FIRE = [255, 176, 92];
const SEA = [78, 120, 146];
const SKY = [236, 214, 186];
const SUN = [255, 236, 196];
const SPINES = [[150, 66, 52], [72, 96, 120], [118, 136, 100], [204, 158, 70], [96, 70, 98], [184, 98, 70], [226, 208, 172]];

const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });

function legs(w, d, h, c, inset = 0.12, size = 0.14) {
  return [
    B(inset, inset, 0, inset + size, inset + size, h, c),
    B(w - inset - size, inset, 0, w - inset, inset + size, h, c),
    B(inset, d - inset - size, 0, inset + size, d - inset, h, c),
    B(w - inset - size, d - inset - size, 0, w - inset, d - inset, h, c),
  ];
}

/** Hojas: un puñado de cajitas repartidas en una copa redondeada (siempre las mismas para la misma planta). */
function leaves(cx, cy, z0, z1, r, n, seed) {
  const out = [];
  for (let k = 0; k < n; k += 1) {
    const a = hash(k + seed, 1) * Math.PI * 2;
    const t = hash(k + seed, 3);
    const z = z0 + t * (z1 - z0);
    const d = Math.sqrt(hash(k + seed, 2)) * r * (1 - 0.45 * t);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const s = 0.11 + hash(k + seed, 5) * 0.06;
    out.push(B(x - s, y - s, z - s * 0.8, x + s, y + s, z + s * 0.8, hash(k + seed, 4) > 0.55 ? LEAF_LIGHT : LEAF, { step: 0.05 }));
  }
  return out;
}

function armchair(w, T) {
  const light = shade(T, 1.12);
  const dark = shade(T, 0.86);
  const x1 = w - 0.15;
  return [
    ...legs(w, 2, 0.22, WOOD_DARK, 0.2, 0.12),
    B(0.15, 0.25, 0.22, x1, 1.85, 0.7, T),
    B(0.15, 0.2, 0.7, x1, 0.62, 1.75, dark),
    B(0.15, 0.62, 0.7, 0.55, 1.85, 1.12, T),
    B(x1 - 0.4, 0.62, 0.7, x1, 1.85, 1.12, T),
    B(0.55, 0.62, 0.7, x1 - 0.4, 1.82, 0.92, light),
  ];
}

function bookcase(T) {
  const out = [B(0, 0, 0, 2, 0.14, 3.4, shade(T, 0.78)), B(0, 0, 0, 0.14, 1, 3.4, T), B(1.86, 0, 0, 2, 1, 3.4, T)];
  for (const z of [0, 1.1, 2.2, 3.26]) out.push(B(0.14, 0, z, 1.86, 1, z + 0.14, T));
  // Libros en las dos baldas de abajo y uno tumbado arriba (colores fijos, como lomos de verdad)
  let k = 0;
  for (const z of [0.14, 1.24, 2.34]) {
    let x = 0.2;
    while (x < 1.75) {
      const t = 0.12 + hash(k, 7) * 0.1;
      const h = 0.6 + hash(k, 8) * 0.28;
      if (x + t > 1.8) break;
      if (z > 2 && hash(k, 9) > 0.6) {
        out.push(B(x, 0.25, z, Math.min(1.8, x + 0.75), 0.85, z + 0.13, SPINES[k % SPINES.length]));
        x += 0.82;
      } else {
        out.push(B(x, 0.25, z, x + t - 0.02, 0.88, z + h, SPINES[k % SPINES.length]));
        x += t;
      }
      k += 1;
    }
  }
  return out;
}

const SHAPES = {
  sillon: (T) => armchair(2, T),
  // 1.206 · El sofá, rehecho (sofa.js)
  sofa: (T) => sofa(T),
  silla: (T) => [...legs(1, 1, 0.72, T, 0.14, 0.1), B(0.12, 0.12, 0.72, 0.88, 0.88, 0.82, T), B(0.14, 0.12, 0.82, 0.24, 0.24, 1.8, T), B(0.76, 0.12, 0.82, 0.86, 0.24, 1.8, T), B(0.14, 0.12, 1.45, 0.86, 0.22, 1.75, shade(T, 1.08))],
  banco: (T) => [B(0.25, 0.22, 0, 0.45, 0.78, 0.56, shade(T, 0.8)), B(1.55, 0.22, 0, 1.75, 0.78, 0.56, shade(T, 0.8)), B(0.05, 0.15, 0.56, 1.95, 0.85, 0.7, T)],
  'mesa-baja': (T) => [...legs(2, 1, 0.55, shade(T, 0.85), 0.15, 0.12), B(0.1, 0.1, 0.55, 1.9, 0.9, 0.7, T)],
  mesa: (T) => [...legs(2, 2, 1.1, shade(T, 0.85), 0.2, 0.14), B(0.08, 0.08, 1.1, 1.92, 1.92, 1.25, T)],
  mesilla: (T) => [B(0.1, 0.1, 0, 0.9, 0.9, 0.9, T), B(0.16, 0.88, 0.5, 0.84, 0.9, 0.52, shade(T, 0.75)), B(0.42, 0.9, 0.62, 0.58, 0.94, 0.7, LATON)],
  estanteria: (T) => bookcase(T),
  // 1.200 · La cama, rehecha (cama.js)
  cama: (T) => cama(T),
  'lampara-pie': (T) => [B(0.3, 0.3, 0, 0.7, 0.7, 0.1, LATON), B(0.46, 0.46, 0.1, 0.54, 0.54, 2.2, LATON, { grain: 0 }), B(0.2, 0.2, 2.2, 0.8, 0.8, 2.8, T, { glow: true })],
  estufa: (T) => [
    B(0.22, 0.25, 0, 0.32, 0.35, 0.18, T),
    B(0.68, 0.25, 0, 0.78, 0.35, 0.18, T),
    B(0.15, 0.2, 0.18, 0.85, 0.85, 1.15, T),
    B(0.3, 0.85, 0.35, 0.7, 0.88, 0.8, FIRE, { glow: true, grain: 0 }),
    B(0.12, 0.17, 1.15, 0.88, 0.88, 1.22, shade(T, 1.2)),
    B(0.4, 0.35, 1.22, 0.6, 0.55, 3.4, shade(T, 0.9), { grain: 0 }),
    B(0.2, 0.86, 0.2, 0.8, 1, 0.26, IRON),
  ],
  'lampara-mesa': (T) => [B(0.35, 0.35, 0, 0.65, 0.65, 0.08, LATON), B(0.46, 0.46, 0.08, 0.54, 0.54, 0.55, LATON, { grain: 0 }), B(0.22, 0.22, 0.55, 0.78, 0.78, 1.0, T, { glow: true })],
  'planta-grande': (T) => [B(0.22, 0.22, 0, 0.78, 0.78, 0.7, T), B(0.18, 0.18, 0.62, 0.82, 0.82, 0.74, shade(T, 1.1)), ...leaves(0.5, 0.5, 0.85, 2.3, 0.5, 34, 11)],
  'planta-pequena': (T) => [B(0.32, 0.32, 0, 0.68, 0.68, 0.32, T), ...leaves(0.5, 0.5, 0.42, 0.85, 0.28, 12, 40)],
  libros: (T) => [B(0.18, 0.28, 0, 0.84, 0.76, 0.13, T), B(0.22, 0.24, 0.13, 0.8, 0.72, 0.25, SPINES[2]), B(0.2, 0.3, 0.25, 0.78, 0.78, 0.35, SPINES[3]), B(0.3, 0.36, 0.35, 0.62, 0.66, 0.52, CREAM)],
  radio: (T) => [B(0.12, 0.3, 0, 0.88, 0.76, 0.5, T), B(0.2, 0.75, 0.12, 0.58, 0.77, 0.4, shade(CREAM, 0.9), { grain: 0 }), B(0.66, 0.75, 0.2, 0.78, 0.8, 0.32, LATON), B(0.3, 0.45, 0.5, 0.34, 0.49, 0.85, IRON, { grain: 0 })],
  tetera: (T) => [B(0.3, 0.3, 0, 0.7, 0.7, 0.34, T), B(0.4, 0.4, 0.34, 0.6, 0.6, 0.4, shade(T, 1.1)), B(0.46, 0.46, 0.4, 0.54, 0.54, 0.45, LATON), B(0.46, 0.7, 0.12, 0.54, 0.86, 0.28, T), B(0.46, 0.18, 0.14, 0.54, 0.3, 0.3, shade(T, 0.9))],
  gato: (T) => [
    B(0.06, 0.1, 0, 0.94, 0.94, 0.1, [168, 84, 62]),
    B(0.18, 0.22, 0.1, 0.82, 0.78, 0.46, T),
    B(0.5, 0.48, 0.1, 0.9, 0.88, 0.42, T),
    B(0.54, 0.58, 0.42, 0.62, 0.66, 0.54, T, { grain: 0 }),
    B(0.76, 0.58, 0.42, 0.84, 0.66, 0.54, T, { grain: 0 }),
    B(0.2, 0.78, 0.1, 0.62, 0.9, 0.2, shade(T, 1.15)),
  ],
  // Pared: x a lo largo, y hacia fuera
  ventana: (T) => [
    B(0.2, 0, 1.5, 1.8, 0.03, 2.15, SEA, { grain: 0 }),
    B(0.2, 0, 2.15, 1.8, 0.03, 3.2, SKY, { grain: 0 }),
    B(0.75, 0, 2.3, 1.05, 0.05, 2.55, SUN, { grain: 0 }),
    B(0.12, 0, 1.42, 1.88, 0.14, 1.52, T),
    B(0.12, 0, 3.18, 1.88, 0.14, 3.28, T),
    B(0.12, 0, 1.42, 0.22, 0.14, 3.28, T),
    B(1.78, 0, 1.42, 1.88, 0.14, 3.28, T),
    B(0.96, 0, 1.52, 1.04, 0.1, 3.18, T),
    B(0.22, 0, 2.5, 1.78, 0.1, 2.56, T),
    B(0.04, 0, 1.3, 1.96, 0.34, 1.42, T),
  ],
  tablon: (T) => [
    B(0.05, 0, 1.4, 1.95, 0.05, 2.82, T),
    B(0.11, 0.03, 1.46, 1.89, 0.055, 2.76, [173, 121, 77], { grain: 0 }),
    B(0.3, 0.05, 2.2, 0.8, 0.065, 2.62, [247, 237, 213], { grain: 0 }),
    B(1.1, 0.05, 1.7, 1.6, 0.065, 2.12, [191, 203, 163], { grain: 0 }),
  ],
  cuadro: (T) => [
    B(0.25, 0, 2.0, 1.75, 0.08, 2.95, T),
    B(0.36, 0, 2.11, 1.64, 0.1, 2.42, SEA, { grain: 0 }),
    B(0.36, 0, 2.42, 1.64, 0.1, 2.84, SKY, { grain: 0 }),
    B(0.7, 0, 2.3, 1.3, 0.12, 2.42, [168, 84, 62], { grain: 0 }),
    B(0.98, 0, 2.42, 1.02, 0.12, 2.78, WOOD_DARK, { grain: 0 }),
    B(0.72, 0, 2.46, 0.96, 0.12, 2.72, CREAM, { grain: 0 }),
  ],
  reloj: (T) => [B(0.2, 0, 2.35, 0.8, 0.1, 3.15, T), B(0.3, 0, 2.6, 0.7, 0.13, 3.0, CREAM, { grain: 0 }), B(0.48, 0, 2.78, 0.52, 0.15, 2.96, IRON, { grain: 0 }), B(0.5, 0, 2.78, 0.64, 0.15, 2.82, IRON, { grain: 0 }), B(0.45, 0, 2.38, 0.55, 0.12, 2.55, LATON)],
  // 1.79 · La placa de la suite: tabla de nogal con su chapa dorada grabada y una estrella encima
  'placa-suite': (T) => [
    B(0.1, 0, 2.2, 0.9, 0.07, 2.92, WOOD_DARK),
    B(0.17, 0, 2.27, 0.83, 0.1, 2.85, T, { grain: 0 }),
    B(0.28, 0, 2.66, 0.72, 0.12, 2.7, WOOD_DARK, { grain: 0 }),
    B(0.33, 0, 2.53, 0.67, 0.12, 2.56, WOOD_DARK, { grain: 0 }),
    B(0.28, 0, 2.4, 0.72, 0.12, 2.43, WOOD_DARK, { grain: 0 }),
    B(0.43, 0, 2.92, 0.57, 0.09, 3.06, T, { glow: true, grain: 0 }),
  ],
  guirnalda: (T) => {
    const out = [];
    for (let k = 0; k < 9; k += 1) {
      const x = 0.15 + k * 0.33;
      const sag = 0.18 * Math.sin((k / 8) * Math.PI);
      out.push(B(x, 0, 3.62 - sag, x + 0.06, 0.06, 3.68 - sag, IRON, { grain: 0 }));
      out.push(B(x - 0.05, 0.02, 3.46 - sag, x + 0.11, 0.18, 3.6 - sag, k % 2 ? T : CREAM, { glow: true, grain: 0 }));
    }
    return out;
  },

  // ── Tanda 2 (§69) ──
  puf: (T) => [B(0.12, 0.12, 0, 0.88, 0.88, 0.48, T), B(0.16, 0.16, 0.48, 0.84, 0.84, 0.56, shade(T, 1.12)), B(0.46, 0.46, 0.56, 0.54, 0.54, 0.58, shade(T, 0.78), { grain: 0 })],
  mecedora: (T) => [
    B(0.1, 0, 0, 0.22, 1, 0.08, shade(T, 0.8)),
    B(0.78, 0, 0, 0.9, 1, 0.08, shade(T, 0.8)),
    ...legs(1, 1, 0.56, T, 0.12, 0.08).map((l) => ({ ...l, b: [l.b[0], l.b[1], 0.08, l.b[3], l.b[4], l.b[5]] })),
    B(0.1, 0.14, 0.56, 0.9, 0.88, 0.66, T),
    B(0.18, 0.22, 0.66, 0.82, 0.82, 0.74, [128, 150, 112]),
    B(0.12, 0.1, 0.66, 0.2, 0.2, 1.9, T),
    B(0.8, 0.1, 0.66, 0.88, 0.2, 1.9, T),
    B(0.12, 0.1, 1.78, 0.88, 0.2, 1.92, shade(T, 1.1)),
    ...[0.32, 0.46, 0.6].map((x) => B(x, 0.12, 0.74, x + 0.06, 0.18, 1.78, T)),
    B(0.1, 0.2, 1.0, 0.18, 0.8, 1.06, T),
    B(0.82, 0.2, 1.0, 0.9, 0.8, 1.06, T),
  ],
  escritorio: (T) => [
    B(0.1, 0.1, 0, 0.75, 0.9, 1.1, shade(T, 0.92)),
    B(0.15, 0.9, 0.72, 0.7, 0.92, 0.75, shade(T, 0.7), { grain: 0 }),
    B(0.15, 0.9, 0.38, 0.7, 0.92, 0.41, shade(T, 0.7), { grain: 0 }),
    B(0.38, 0.92, 0.88, 0.47, 0.96, 0.95, LATON),
    B(0.38, 0.92, 0.54, 0.47, 0.96, 0.61, LATON),
    B(1.75, 0.1, 0, 1.88, 0.23, 1.1, T),
    B(1.75, 0.77, 0, 1.88, 0.9, 1.1, T),
    B(0.05, 0.05, 1.1, 1.95, 0.95, 1.22, T),
  ],
  comoda: (T) => [
    ...legs(2, 1, 0.12, WOOD_DARK, 0.12, 0.12),
    B(0.08, 0.12, 0.12, 1.92, 0.92, 1.3, T),
    ...[0.5, 0.9].map((z) => B(0.12, 0.92, z, 1.88, 0.94, z + 0.03, shade(T, 0.72), { grain: 0 })),
    ...[0.3, 0.7, 1.1].flatMap((z) => [B(0.5, 0.92, z, 0.6, 0.97, z + 0.08, LATON), B(1.4, 0.92, z, 1.5, 0.97, z + 0.08, LATON)]),
    B(0.04, 0.08, 1.3, 1.96, 0.96, 1.36, shade(T, 1.08)),
  ],
  baul: (T) => [
    B(0.1, 0.15, 0, 1.9, 0.9, 0.7, T),
    B(0.06, 0.11, 0.7, 1.94, 0.94, 0.86, shade(T, 1.08)),
    B(0.36, 0.9, 0, 0.46, 0.95, 0.87, IRON, { grain: 0 }),
    B(1.54, 0.9, 0, 1.64, 0.95, 0.87, IRON, { grain: 0 }),
    B(0.92, 0.94, 0.48, 1.08, 0.98, 0.7, LATON),
  ],
  velas: (T) => [
    B(0.18, 0.28, 0, 0.82, 0.82, 0.04, LATON),
    B(0.28, 0.38, 0.04, 0.42, 0.52, 0.44, T),
    B(0.5, 0.52, 0.04, 0.64, 0.66, 0.3, T),
    B(0.62, 0.34, 0.04, 0.76, 0.48, 0.52, T),
    B(0.33, 0.43, 0.44, 0.37, 0.47, 0.52, FIRE, { glow: true, grain: 0 }),
    B(0.55, 0.57, 0.3, 0.59, 0.61, 0.38, FIRE, { glow: true, grain: 0 }),
    B(0.67, 0.39, 0.52, 0.71, 0.43, 0.6, FIRE, { glow: true, grain: 0 }),
  ],
  farol: (T) => [
    B(0.22, 0.22, 0, 0.78, 0.78, 0.1, T),
    ...[[0.26, 0.26], [0.66, 0.26], [0.26, 0.66], [0.66, 0.66]].map(([x, y]) => B(x, y, 0.1, x + 0.08, y + 0.08, 1.2, T, { grain: 0 })),
    B(0.32, 0.32, 0.16, 0.68, 0.68, 1.12, [255, 214, 140], { glow: true, grain: 0 }),
    B(0.44, 0.44, 0.3, 0.56, 0.56, 0.62, [255, 244, 210], { glow: true, grain: 0 }),
    B(0.18, 0.18, 1.2, 0.82, 0.82, 1.3, T),
    B(0.32, 0.32, 1.3, 0.68, 0.68, 1.4, T),
    B(0.44, 0.44, 1.4, 0.56, 0.56, 1.62, T, { grain: 0 }),
  ],
  cactus: (T) => [
    B(0.32, 0.32, 0, 0.68, 0.68, 0.28, T),
    B(0.3, 0.3, 0.24, 0.7, 0.7, 0.3, shade(T, 1.1)),
    B(0.42, 0.42, 0.3, 0.58, 0.58, 0.86, [86, 128, 92]),
    B(0.58, 0.46, 0.46, 0.7, 0.54, 0.54, [86, 128, 92]),
    B(0.62, 0.46, 0.54, 0.7, 0.54, 0.72, [104, 146, 100]),
    B(0.3, 0.46, 0.56, 0.42, 0.54, 0.64, [86, 128, 92]),
    B(0.3, 0.46, 0.64, 0.38, 0.54, 0.76, [104, 146, 100]),
    B(0.46, 0.46, 0.86, 0.54, 0.54, 0.92, [226, 120, 140], { grain: 0 }),
  ],
  monstera: (T) => {
    const out = [B(0.2, 0.2, 0, 0.8, 0.8, 0.5, T), B(0.17, 0.17, 0.46, 0.83, 0.83, 0.54, shade(T, 1.1))];
    // Hojas grandes y planas, abiertas en abanico, cada una con su tallo
    for (let k = 0; k < 7; k += 1) {
      const a = (k / 7) * Math.PI * 2 + 0.3;
      const r = 0.22 + (k % 3) * 0.1;
      const z = 0.9 + (k % 4) * 0.22;
      const x = 0.5 + Math.cos(a) * r;
      const y = 0.5 + Math.sin(a) * r;
      out.push(B(0.48, 0.48, 0.5, 0.52, 0.52, z, [70, 100, 66], { grain: 0 }));
      out.push(B(x - 0.2, y - 0.2, z, x + 0.2, y + 0.2, z + 0.05, k % 2 ? LEAF : [74, 112, 72]));
      out.push(B(x - 0.04, y - 0.18, z + 0.05, x + 0.04, y + 0.18, z + 0.06, LEAF_LIGHT, { grain: 0 }));
    }
    return out;
  },
  pecera: (T) => [
    B(0.13, 0.28, 0, 0.87, 0.77, 0.05, T),
    B(0.15, 0.3, 0.05, 0.85, 0.75, 0.46, [96, 170, 200], { grain: 0 }),
    B(0.15, 0.3, 0.46, 0.85, 0.75, 0.55, [200, 226, 236], { grain: 0 }),
    B(0.13, 0.28, 0.55, 0.87, 0.77, 0.6, T),
    // La lucecita de la tapa (lo único que se enciende de tarde: el agua sigue azul)
    B(0.3, 0.74, 0.5, 0.7, 0.78, 0.54, [255, 244, 210], { glow: true, grain: 0 }),
    B(0.2, 0.35, 0.05, 0.8, 0.7, 0.09, [214, 196, 150], { grain: 0 }),
    B(0.66, 0.4, 0.09, 0.72, 0.46, 0.38, LEAF, { grain: 0 }),
    B(0.3, 0.75, 0.2, 0.44, 0.78, 0.28, [240, 140, 60], { grain: 0 }),
    B(0.54, 0.75, 0.3, 0.64, 0.78, 0.36, [244, 204, 86], { grain: 0 }),
  ],
  globo: (T) => [
    B(0.34, 0.34, 0, 0.66, 0.66, 0.06, T),
    B(0.47, 0.47, 0.06, 0.53, 0.53, 0.22, T, { grain: 0 }),
    B(0.3, 0.36, 0.24, 0.7, 0.64, 0.66, [86, 124, 150]),
    B(0.36, 0.3, 0.3, 0.64, 0.7, 0.6, [86, 124, 150]),
    B(0.36, 0.36, 0.2, 0.64, 0.64, 0.7, [86, 124, 150]),
    B(0.38, 0.68, 0.42, 0.52, 0.71, 0.56, [150, 170, 100], { grain: 0 }),
    B(0.5, 0.68, 0.32, 0.6, 0.71, 0.4, [150, 170, 100], { grain: 0 }),
    B(0.68, 0.4, 0.4, 0.71, 0.54, 0.54, [150, 170, 100], { grain: 0 }),
    B(0.26, 0.49, 0.2, 0.3, 0.51, 0.72, LATON, { grain: 0 }),
    B(0.26, 0.49, 0.72, 0.52, 0.51, 0.75, LATON, { grain: 0 }),
  ],
  tocadiscos: (T) => [
    B(0.1, 0.18, 0, 0.9, 0.82, 0.28, T),
    B(0.14, 0.82, 0.08, 0.86, 0.84, 0.2, shade(T, 0.75), { grain: 0 }),
    B(0.2, 0.26, 0.28, 0.66, 0.72, 0.31, [40, 36, 40], { grain: 0 }),
    B(0.38, 0.44, 0.31, 0.48, 0.54, 0.32, [200, 70, 60], { grain: 0 }),
    B(0.72, 0.3, 0.28, 0.8, 0.38, 0.38, [190, 192, 196], { grain: 0 }),
    B(0.6, 0.32, 0.36, 0.78, 0.36, 0.39, [190, 192, 196], { grain: 0 }),
    B(0.74, 0.64, 0.28, 0.82, 0.72, 0.33, LATON),
  ],
  taza: (T) => [
    B(0.14, 0.2, 0, 0.84, 0.8, 0.06, [72, 96, 120]),
    B(0.16, 0.22, 0.06, 0.82, 0.78, 0.09, CREAM, { grain: 0 }),
    B(0.36, 0.36, 0.09, 0.62, 0.62, 0.36, T),
    B(0.62, 0.45, 0.16, 0.7, 0.53, 0.3, T),
    B(0.39, 0.39, 0.34, 0.59, 0.59, 0.35, [150, 92, 50], { grain: 0 }),
  ],
  // Pared: x a lo largo, y hacia fuera
  'estante-pared': (T) => [
    B(0.25, 0, 1.9, 0.33, 0.38, 2.1, IRON, { grain: 0 }),
    B(1.67, 0, 1.9, 1.75, 0.38, 2.1, IRON, { grain: 0 }),
    B(0.1, 0, 2.1, 1.9, 0.42, 2.2, T),
    B(0.3, 0.06, 2.2, 0.42, 0.36, 2.64, SPINES[0]),
    B(0.43, 0.06, 2.2, 0.55, 0.36, 2.58, SPINES[3]),
    B(0.56, 0.06, 2.2, 0.66, 0.36, 2.62, SPINES[1]),
    B(0.9, 0.1, 2.2, 1.1, 0.3, 2.46, [200, 214, 222], { grain: 0 }),
    B(0.93, 0.13, 2.46, 1.07, 0.27, 2.5, BRASS_LID),
    B(1.38, 0.08, 2.2, 1.66, 0.34, 2.44, [184, 98, 70]),
    ...leaves(1.52, 0.21, 2.5, 2.75, 0.2, 9, 63),
  ],
  espejo: (T) => [
    B(0.15, 0, 1.6, 0.85, 0.08, 3.0, T),
    B(0.25, 0, 1.7, 0.75, 0.1, 2.9, [180, 200, 210], { grain: 0 }),
    B(0.3, 0, 2.45, 0.37, 0.11, 2.8, [236, 244, 248], { grain: 0 }),
    B(0.42, 0, 2.62, 0.47, 0.11, 2.78, [236, 244, 248], { grain: 0 }),
    B(0.45, 0, 3.0, 0.55, 0.06, 3.12, T),
  ],
  mapa: (T) => {
    const out = [B(0.12, 0, 1.75, 1.88, 0.05, 3.05, [226, 206, 166], { grain: 0 }), B(0.2, 0, 1.83, 1.8, 0.06, 2.97, [140, 176, 190], { grain: 0 })];
    // Tierra a la izquierda y arriba, una isla, la ruta en puntos rojos y el faro
    out.push(B(0.2, 0, 2.3, 0.75, 0.08, 2.97, T), B(0.2, 0, 1.83, 0.5, 0.08, 2.3, T), B(0.75, 0, 2.6, 1.25, 0.08, 2.97, T));
    out.push(B(1.35, 0, 2.0, 1.6, 0.08, 2.22, T));
    for (const [x, z] of [[0.82, 2.35], [0.98, 2.28], [1.14, 2.2], [1.28, 2.12]]) out.push(B(x, 0, z, x + 0.06, 0.09, z + 0.06, [190, 60, 50], { grain: 0 }));
    out.push(B(0.62, 0, 2.3, 0.68, 0.1, 2.5, CREAM, { grain: 0 }), B(0.6, 0, 2.5, 0.7, 0.1, 2.56, [190, 60, 50], { grain: 0 }));
    out.push(B(1.62, 0, 2.62, 1.76, 0.07, 2.9, CREAM, { grain: 0 }));
    return out;
  },

  // ── Tanda 3 (1.78) ──
  perchero: (T) => [
    B(0.3, 0.3, 0, 0.7, 0.7, 0.08, shade(T, 0.85)),
    B(0.46, 0.46, 0.08, 0.54, 0.54, 2.55, T, { grain: 0 }),
    B(0.36, 0.46, 2.4, 0.64, 0.54, 2.46, T, { grain: 0 }),
    B(0.46, 0.36, 2.25, 0.54, 0.64, 2.31, T, { grain: 0 }),
    // Un abrigo y una bufanda colgados
    B(0.26, 0.54, 1.25, 0.74, 0.72, 2.36, [120, 70, 44]),
    B(0.3, 0.72, 1.9, 0.7, 0.74, 2.3, shade([120, 70, 44], 1.15), { grain: 0 }),
    B(0.54, 0.26, 1.7, 0.62, 0.46, 2.26, [184, 98, 70], { grain: 0 }),
    B(0.46, 0.45, 2.55, 0.54, 0.55, 2.62, LATON, { grain: 0 }),
  ],
  'cesto-mantas': (T) => [
    B(0.14, 0.14, 0, 0.86, 0.86, 0.62, [176, 136, 86]),
    B(0.14, 0.84, 0.12, 0.86, 0.87, 0.16, [140, 104, 62], { grain: 0 }),
    B(0.14, 0.84, 0.38, 0.86, 0.87, 0.42, [140, 104, 62], { grain: 0 }),
    B(0.2, 0.2, 0.62, 0.8, 0.8, 0.82, T),
    B(0.22, 0.3, 0.82, 0.62, 0.7, 0.92, shade(T, 1.15)),
    B(0.55, 0.55, 0.62, 0.92, 0.95, 0.74, CREAM),
  ],
  jarron: (T) => [
    B(0.36, 0.36, 0, 0.64, 0.64, 0.32, T),
    B(0.4, 0.4, 0.32, 0.6, 0.6, 0.42, shade(T, 1.12)),
    ...[[0.5, 0.5, 0.7, [226, 120, 120]], [0.36, 0.56, 0.62, [244, 204, 86]], [0.62, 0.42, 0.66, [236, 226, 200]], [0.44, 0.38, 0.58, [196, 140, 200]]].flatMap(([x, y, z, c]) => [
      B(x - 0.015, y - 0.015, 0.42, x + 0.015, y + 0.015, z, [80, 112, 70], { grain: 0 }),
      B(x - 0.08, y - 0.08, z, x + 0.08, y + 0.08, z + 0.12, c, { step: 0.05 }),
    ]),
  ],
  chimenea: (T) => [
    // Dos jambas, el dintel y, dentro del hueco, el fondo oscuro con los troncos y la lumbre (se enciende de tarde)
    B(0, 0, 0, 0.4, 0.95, 1.2, T),
    B(1.6, 0, 0, 2, 0.95, 1.2, T),
    B(0.4, 0, 0.85, 1.6, 0.95, 1.2, T),
    B(0.4, 0, 0, 1.6, 0.45, 0.85, [40, 30, 32], { grain: 0 }),
    B(0.5, 0.45, 0.04, 1.5, 0.75, 0.18, [110, 70, 46]),
    B(0.6, 0.5, 0.18, 1.4, 0.7, 0.48, FIRE, { glow: true, grain: 0 }),
    B(0.8, 0.55, 0.48, 1.2, 0.68, 0.7, [255, 214, 130], { glow: true, grain: 0 }),
    B(-0.06, -0.04, 1.2, 2.06, 1.05, 1.3, shade(T, 0.82)),
    B(0.25, 0, 1.3, 1.75, 0.3, 3.2, shade(T, 0.95)),
    B(0.4, 0.45, 0, 1.6, 0.95, 0.04, IRON, { grain: 0 }),
  ],
  piano: (T) => [
    B(0.05, 0, 0, 1.95, 0.7, 1.4, T),
    B(0.1, 0.7, 0.7, 1.9, 1.0, 0.86, T),
    B(0.14, 0.7, 0.86, 1.86, 0.96, 0.9, CREAM, { grain: 0 }),
    ...Array.from({ length: 10 }, (_, k) => B(0.22 + k * 0.17, 0.74, 0.9, 0.3 + k * 0.17, 0.86, 0.93, [40, 36, 40], { grain: 0 })),
    B(0.15, 0.7, 0, 0.25, 0.95, 0.7, shade(T, 0.85)),
    B(1.75, 0.7, 0, 1.85, 0.95, 0.7, shade(T, 0.85)),
    B(0.7, 0.72, 0.95, 1.3, 0.76, 1.3, [236, 226, 200], { grain: 0 }),
    B(0.8, 0.88, 0.06, 0.9, 0.98, 0.12, LATON, { grain: 0 }),
    B(1.1, 0.88, 0.06, 1.2, 0.98, 0.12, LATON, { grain: 0 }),
  ],
  tapiz: (T) => {
    const out = [B(0.1, 0, 3.12, 1.9, 0.1, 3.2, WOOD_DARK), B(0.2, 0, 1.6, 1.8, 0.05, 3.1, CREAM, { grain: 0 })];
    // Tres olas en escalera y un sol
    for (let k = 0; k < 3; k += 1) {
      const z = 1.75 + k * 0.38;
      for (let x = 0.2; x < 1.8; x += 0.32) out.push(B(x, 0, z, x + 0.2, 0.07, z + 0.12, k === 1 ? shade(T, 1.2) : T, { grain: 0 }), B(x + 0.12, 0, z + 0.12, x + 0.26, 0.07, z + 0.2, CREAM, { grain: 0 }));
    }
    out.push(B(1.3, 0, 2.75, 1.58, 0.08, 3.0, [226, 150, 80], { grain: 0 }));
    for (const x of [0.3, 0.6, 0.9, 1.2, 1.5]) out.push(B(x, 0, 1.45, x + 0.06, 0.05, 1.6, shade(T, 0.85), { grain: 0 }));
    return out;
  },
  telescopio: (T) => [
    // Trípode de madera y el tubo de latón, inclinado hacia arriba en escalones, mirando a la ventana del fondo
    B(0.16, 0.5, 0, 0.26, 0.6, 1.2, WOOD, { grain: 0 }),
    B(0.74, 0.5, 0, 0.84, 0.6, 1.2, WOOD, { grain: 0 }),
    B(0.45, 0.82, 0, 0.55, 0.92, 1.2, WOOD, { grain: 0 }),
    B(0.34, 0.5, 1.15, 0.66, 0.8, 1.3, WOOD_DARK),
    B(0.36, 0.62, 1.3, 0.64, 0.98, 1.56, shade(T, 0.85)),
    B(0.36, 0.34, 1.42, 0.64, 0.66, 1.72, T),
    B(0.37, 0.06, 1.56, 0.63, 0.36, 1.86, T),
    B(0.34, 0.02, 1.62, 0.66, 0.1, 1.92, shade(T, 1.18)),
    B(0.39, 0.0, 1.66, 0.61, 0.03, 1.88, [200, 226, 236], { grain: 0 }),
    B(0.4, 0.98, 1.38, 0.6, 1.0, 1.5, [40, 36, 40], { grain: 0 }),
  ],
  // El cojín de la mascota; el perrito se dibuja encima, vivo (misticos.js). El tono es el del perro: el cojín no cambia
  perrito: () => [
    B(0.08, 0.1, 0, 0.92, 0.9, 0.12, [150, 58, 52]),
    B(0.12, 0.14, 0.12, 0.88, 0.86, 0.2, [184, 82, 70]),
    B(0.08, 0.1, 0.12, 0.92, 0.22, 0.3, [150, 58, 52]),
    B(0.08, 0.1, 0.12, 0.2, 0.9, 0.26, [150, 58, 52]),
    B(0.8, 0.1, 0.12, 0.92, 0.9, 0.26, [150, 58, 52]),
    B(0.44, 0.86, 0.04, 0.56, 0.92, 0.1, LATON, { grain: 0 }),
  ],

  // ── Sets de sagas (§64): objetos corrientes que evocan cada saga, sin nada oficial ──
  // Nido de jinetes
  brasero: (T) => [
    ...legs(1, 1, 0.7, T, 0.2, 0.08),
    B(0.14, 0.14, 0.7, 0.86, 0.86, 0.96, T),
    B(0.2, 0.2, 0.96, 0.8, 0.8, 1.02, FIRE, { glow: true, grain: 0 }),
    B(0.34, 0.34, 1.02, 0.66, 0.66, 1.26, [255, 214, 130], { glow: true, grain: 0 }),
    B(0.44, 0.44, 1.26, 0.56, 0.56, 1.42, [255, 236, 180], { glow: true, grain: 0 }),
  ],
  'silla-montar': (T) => [
    ...legs(1, 1, 0.6, WOOD_DARK, 0.14, 0.1),
    B(0.08, 0.42, 0.6, 0.92, 0.58, 0.74, WOOD),
    B(0.14, 0.24, 0.74, 0.86, 0.76, 0.94, T),
    B(0.72, 0.36, 0.94, 0.86, 0.64, 1.12, shade(T, 0.82)),
    B(0.12, 0.3, 0.94, 0.26, 0.7, 1.16, shade(T, 0.82)),
    B(0.46, 0.74, 0.36, 0.54, 0.78, 0.8, shade(T, 0.7), { grain: 0 }),
    B(0.4, 0.73, 0.28, 0.6, 0.82, 0.36, LATON),
  ],
  'huevo-dragon': (T) => [
    B(0.18, 0.18, 0, 0.82, 0.82, 0.1, [140, 44, 42]),
    B(0.36, 0.36, 0.1, 0.64, 0.64, 0.18, shade(T, 0.85)),
    B(0.29, 0.29, 0.18, 0.71, 0.71, 0.48, T),
    B(0.33, 0.33, 0.48, 0.67, 0.67, 0.62, shade(T, 1.1)),
    B(0.4, 0.4, 0.62, 0.6, 0.6, 0.72, shade(T, 1.22)),
    // Una grieta con brasas dentro
    B(0.46, 0.7, 0.24, 0.52, 0.72, 0.52, [255, 150, 70], { glow: true, grain: 0 }),
  ],
  'dagas-pared': (T) => {
    const out = [B(0.14, 0, 2.0, 0.86, 0.07, 2.92, T)];
    for (let k = 0; k < 3; k += 1) {
      const x = 0.25 + k * 0.2;
      out.push(B(x, 0.07, 2.14, x + 0.07, 0.12, 2.6, [204, 208, 216], { grain: 0 }));
      out.push(B(x - 0.04, 0.07, 2.6, x + 0.11, 0.13, 2.64, LATON, { grain: 0 }));
      out.push(B(x, 0.07, 2.64, x + 0.07, 0.12, 2.82, [64, 42, 34]));
    }
    return out;
  },
  // Bruma y ceniza
  'farol-bruma': (T) => [
    B(0.28, 0.28, 0, 0.72, 0.72, 0.14, T),
    B(0.45, 0.45, 0.14, 0.55, 0.55, 2.45, T, { grain: 0 }),
    B(0.3, 0.3, 2.45, 0.7, 0.7, 2.52, T),
    B(0.33, 0.33, 2.52, 0.67, 0.67, 3.02, [232, 236, 240], { glow: true, grain: 0 }),
    B(0.26, 0.26, 3.02, 0.74, 0.74, 3.1, T),
    B(0.45, 0.45, 3.1, 0.55, 0.55, 3.24, T),
  ],
  viales: (T) => {
    const metals = [[160, 162, 170], LATON, [184, 120, 80], [120, 124, 132]];
    const out = [B(0.14, 0.34, 0, 0.86, 0.66, 0.08, T), B(0.14, 0.34, 0.3, 0.86, 0.38, 0.34, T)];
    for (let k = 0; k < 4; k += 1) {
      const x = 0.19 + k * 0.17;
      out.push(B(x, 0.42, 0.08, x + 0.11, 0.56, 0.4, [206, 218, 224], { grain: 0 }));
      out.push(B(x + 0.01, 0.43, 0.08, x + 0.1, 0.55, 0.24, metals[k], { grain: 0 }));
      out.push(B(x + 0.02, 0.44, 0.4, x + 0.09, 0.54, 0.46, [170, 130, 90]));
    }
    return out;
  },
  monedas: (T) => {
    const out = [];
    for (const [x, y, n] of [[0.18, 0.3, 6], [0.5, 0.4, 9], [0.3, 0.6, 4]]) {
      for (let k = 0; k < n; k += 1) out.push(B(x, y, k * 0.04, x + 0.24, y + 0.24, k * 0.04 + 0.035, k % 2 ? T : shade(T, 1.12), { grain: 0 }));
    }
    return out;
  },
  'ventana-ceniza': (T) => {
    const out = [
      B(0.2, 0, 1.5, 1.8, 0.03, 1.85, [92, 82, 84], { grain: 0 }),
      B(0.2, 0, 1.85, 1.8, 0.03, 3.2, [156, 126, 120], { grain: 0 }),
      B(1.1, 0, 2.55, 1.42, 0.05, 2.87, [212, 82, 58], { grain: 0 }),
    ];
    // Ceniza que cae
    for (let k = 0; k < 9; k += 1) {
      const x = 0.28 + hash(k, 21) * 1.42;
      const z = 1.95 + hash(k, 22) * 1.15;
      out.push(B(x, 0, z, x + 0.06, 0.06, z + 0.06, [72, 66, 70], { grain: 0 }));
    }
    out.push(
      B(0.12, 0, 1.42, 1.88, 0.14, 1.52, T),
      B(0.12, 0, 3.18, 1.88, 0.14, 3.28, T),
      B(0.12, 0, 1.42, 0.22, 0.14, 3.28, T),
      B(1.78, 0, 1.42, 1.88, 0.14, 3.28, T),
      B(0.96, 0, 1.52, 1.04, 0.1, 3.18, T),
      B(0.04, 0, 1.3, 1.96, 0.34, 1.42, T),
    );
    return out;
  },
  // La posada del camino
  'barra-posada': (T) => [
    B(0, 0.1, 0, 3, 0.96, 1.2, T),
    B(0.14, 0.96, 0.14, 2.86, 0.99, 1.06, shade(T, 0.8)),
    B(1.48, 0.96, 0.14, 1.52, 1, 1.06, shade(T, 0.65)),
    B(0, 0.04, 1.2, 3, 1, 1.3, shade(T, 1.15)),
    B(0.1, 0.9, 0.22, 2.9, 0.98, 0.28, LATON, { grain: 0 }),
  ],
  barril: (T) => [
    B(0.15, 0.15, 0, 0.85, 0.85, 1, T),
    B(0.1, 0.1, 0.3, 0.9, 0.9, 0.7, T),
    B(0.13, 0.13, 0.12, 0.87, 0.87, 0.18, IRON, { grain: 0 }),
    B(0.08, 0.08, 0.47, 0.92, 0.92, 0.53, IRON, { grain: 0 }),
    B(0.13, 0.13, 0.82, 0.87, 0.87, 0.88, IRON, { grain: 0 }),
    B(0.46, 0.92, 0.22, 0.54, 1, 0.3, LATON, { grain: 0 }),
  ],
  laud: (T) => [
    B(0.24, 0, 1.98, 0.76, 0.12, 2.44, T),
    B(0.3, 0, 2.44, 0.7, 0.12, 2.6, T),
    B(0.45, 0, 2.6, 0.55, 0.08, 3.2, WOOD_DARK),
    B(0.41, 0, 3.2, 0.59, 0.08, 3.36, WOOD_DARK),
    B(0.43, 0.12, 2.22, 0.57, 0.13, 2.36, [40, 28, 20], { grain: 0 }),
    B(0.34, 0.12, 2.06, 0.66, 0.14, 2.1, WOOD_DARK, { grain: 0 }),
  ],
  'espada-pared': (T) => [
    B(0.18, 0, 2.3, 1.82, 0.06, 2.76, T),
    B(0.32, 0.06, 2.49, 1.44, 0.1, 2.57, [196, 200, 210], { grain: 0 }),
    B(1.44, 0.06, 2.4, 1.5, 0.11, 2.66, IRON, { grain: 0 }),
    B(1.5, 0.06, 2.49, 1.68, 0.1, 2.57, [64, 42, 34]),
    B(1.68, 0.06, 2.47, 1.74, 0.11, 2.59, IRON, { grain: 0 }),
  ],
  // Corte de rosas y estrellas
  rosal: (T) => {
    const out = [B(0.22, 0.22, 0, 0.78, 0.78, 0.6, T), B(0.18, 0.18, 0.54, 0.82, 0.82, 0.66, shade(T, 1.1)), ...leaves(0.5, 0.5, 0.78, 1.75, 0.46, 28, 77)];
    for (let k = 0; k < 7; k += 1) {
      const a = hash(k, 31) * Math.PI * 2;
      const r = 0.2 + hash(k, 32) * 0.22;
      const z = 0.95 + hash(k, 33) * 0.75;
      const x = 0.5 + Math.cos(a) * r;
      const y = 0.5 + Math.sin(a) * r;
      out.push(B(x - 0.09, y - 0.09, z - 0.07, x + 0.09, y + 0.09, z + 0.07, k % 3 ? [178, 40, 58] : [214, 70, 84], { grain: 0 }));
    }
    return out;
  },
  'arco-rosas': (T) => {
    const out = [B(0.06, 0.38, 0, 0.2, 0.62, 2.6, T), B(1.8, 0.38, 0, 1.94, 0.62, 2.6, T), B(0.06, 0.38, 2.6, 1.94, 0.62, 2.74, T)];
    out.push(...leaves(0.13, 0.5, 0.4, 2.5, 0.2, 14, 91), ...leaves(1.87, 0.5, 0.4, 2.5, 0.2, 14, 97), ...leaves(1, 0.5, 2.6, 2.95, 0.5, 16, 103));
    for (let k = 0; k < 10; k += 1) {
      const side = k % 3;
      const x = side === 2 ? 0.4 + hash(k, 41) * 1.2 : side ? 1.87 : 0.13;
      const z = side === 2 ? 2.75 + hash(k, 42) * 0.12 : 0.6 + hash(k, 42) * 1.9;
      out.push(B(x - 0.09, 0.4, z - 0.07, x + 0.09, 0.62, z + 0.07, [178, 40, 58], { grain: 0 }));
    }
    return out;
  },
  mascara: (T) => [
    B(0.18, 0, 2.4, 0.82, 0.08, 2.7, T),
    B(0.28, 0.08, 2.5, 0.42, 0.09, 2.6, [30, 24, 30], { grain: 0 }),
    B(0.58, 0.08, 2.5, 0.72, 0.09, 2.6, [30, 24, 30], { grain: 0 }),
    B(0.2, 0, 2.7, 0.32, 0.06, 2.84, LATON),
    B(0.68, 0, 2.7, 0.8, 0.06, 2.84, LATON),
    B(0.44, 0, 2.7, 0.56, 0.06, 2.94, LATON),
    B(0.08, 0, 2.48, 0.18, 0.04, 2.54, [178, 40, 58], { grain: 0 }),
    B(0.82, 0, 2.48, 0.92, 0.04, 2.54, [178, 40, 58], { grain: 0 }),
  ],
  'ventana-estrellas': (T) => {
    const out = [
      B(0.2, 0, 1.5, 1.8, 0.03, 3.2, [36, 40, 76], { grain: 0 }),
      B(0.2, 0, 1.5, 0.9, 0.04, 1.86, [24, 26, 48], { grain: 0 }),
      B(0.9, 0, 1.5, 1.8, 0.04, 1.72, [24, 26, 48], { grain: 0 }),
    ];
    // Estrellas, y una que cae
    for (let k = 0; k < 10; k += 1) {
      const x = 0.28 + hash(k, 51) * 1.42;
      const z = 2.0 + hash(k, 52) * 1.1;
      out.push(B(x, 0.03, z, x + 0.05, 0.06, z + 0.05, [250, 240, 210], { glow: true, grain: 0 }));
    }
    for (let k = 0; k < 4; k += 1) out.push(B(0.5 + k * 0.1, 0.03, 2.95 - k * 0.07, 0.56 + k * 0.1, 0.06, 3.0 - k * 0.07, [250, 236, 200], { glow: true, grain: 0 }));
    out.push(
      B(0.12, 0, 1.42, 1.88, 0.14, 1.52, T),
      B(0.12, 0, 3.18, 1.88, 0.14, 3.28, T),
      B(0.12, 0, 1.42, 0.22, 0.14, 3.28, T),
      B(1.78, 0, 1.42, 1.88, 0.14, 3.28, T),
      B(0.04, 0, 1.3, 1.96, 0.34, 1.42, T),
    );
    return out;
  },
  // Luz de tormenta
  esferas: (T) => {
    const gems = [[150, 206, 255], [244, 240, 226], [120, 214, 150], [240, 112, 112], [150, 206, 255]];
    const out = [B(0.2, 0.2, 0, 0.8, 0.8, 0.06, T), B(0.16, 0.16, 0.06, 0.84, 0.84, 0.16, shade(T, 1.08))];
    gems.forEach((c, k) => {
      const x = 0.26 + hash(k, 61) * 0.38;
      const y = 0.26 + hash(k, 62) * 0.38;
      out.push(B(x, y, 0.16, x + 0.12, y + 0.12, 0.28, c, { grain: 0 }));
    });
    return out;
  },
  'lampara-gemas': (T) => {
    const out = [B(0.3, 0.3, 0, 0.7, 0.7, 0.12, T), B(0.46, 0.46, 0.12, 0.54, 0.54, 1.5, T, { grain: 0 }), B(0.28, 0.28, 1.5, 0.72, 0.72, 1.56, T), B(0.26, 0.26, 2.24, 0.74, 0.74, 2.32, T)];
    for (const [x, y] of [[0.28, 0.28], [0.66, 0.28], [0.28, 0.66], [0.66, 0.66]]) out.push(B(x, y, 1.56, x + 0.06, y + 0.06, 2.24, T, { grain: 0 }));
    out.push(B(0.38, 0.38, 1.56, 0.62, 0.62, 1.7, [150, 206, 255], { grain: 0 }), B(0.42, 0.42, 1.7, 0.58, 0.58, 1.86, [120, 214, 150], { grain: 0 }), B(0.4, 0.4, 1.86, 0.6, 0.6, 2.0, [244, 240, 226], { grain: 0 }));
    return out;
  },
  atril: (T) => [
    B(0.3, 0.3, 0, 0.7, 0.7, 0.1, T),
    B(0.44, 0.44, 0.1, 0.56, 0.56, 1.2, T),
    B(0.2, 0.3, 1.2, 0.8, 0.7, 1.28, T),
    B(0.2, 0.22, 1.28, 0.8, 0.5, 1.36, T),
    B(0.24, 0.3, 1.36, 0.49, 0.68, 1.42, CREAM, { grain: 0 }),
    B(0.51, 0.3, 1.36, 0.76, 0.68, 1.42, shade(CREAM, 0.94), { grain: 0 }),
    B(0.49, 0.3, 1.34, 0.51, 0.68, 1.4, WOOD_DARK, { grain: 0 }),
  ],
  'cuadro-tormenta': (T) => {
    const out = [
      B(0.22, 0, 2.0, 1.78, 0.08, 3.0, T),
      B(0.33, 0, 2.11, 1.67, 0.1, 2.36, [96, 86, 80], { grain: 0 }),
      B(0.33, 0, 2.36, 1.67, 0.1, 2.89, [62, 70, 96], { grain: 0 }),
      B(0.33, 0, 2.7, 1.67, 0.11, 2.89, [46, 52, 74], { grain: 0 }),
    ];
    // El rayo, en zigzag
    for (const [x, z] of [[1.12, 2.78], [1.04, 2.68], [1.1, 2.58], [1.0, 2.48], [1.06, 2.38]]) out.push(B(x, 0.1, z, x + 0.07, 0.12, z + 0.1, [240, 244, 255], { grain: 0 }));
    return out;
  },
};

// ── La caja del casino (1.80): premios con efectos. Lo animado (la baraja de la mesa, las luces y las notas de la
// gramola) va encima, en misticos.js; el neón se enciende de tarde ──
const FELT_CHIP = [[168, 40, 58], [30, 28, 36], [230, 184, 90]];
SHAPES['mesa-tapete'] = (T) => [
  ...legs(2, 1, 0.78, WOOD_DARK, 0.12, 0.12),
  B(0.04, 0.04, 0.78, 1.96, 0.96, 0.87, WOOD),
  B(0, 0, 0.86, 2, 1, 0.9, LATON, { grain: 0 }),
  B(0.08, 0.08, 0.89, 1.92, 0.92, 0.95, T, { grain: 0 }),
  // Montones de fichas y unos naipes sobre el paño
  B(0.26, 0.3, 0.95, 0.38, 0.42, 1.05, FELT_CHIP[0], { grain: 0 }),
  B(0.26, 0.3, 1.05, 0.38, 0.42, 1.07, CREAM, { grain: 0 }),
  B(0.42, 0.26, 0.95, 0.54, 0.38, 1.01, FELT_CHIP[1], { grain: 0 }),
  B(1.58, 0.56, 0.95, 1.7, 0.68, 1.09, FELT_CHIP[2], { grain: 0 }),
  B(0.9, 0.4, 0.95, 1.08, 0.66, 0.96, CREAM, { grain: 0 }),
  B(1.0, 0.45, 0.96, 1.18, 0.71, 0.97, CREAM, { grain: 0 }),
  B(1.16, 0.18, 0.95, 1.34, 0.44, 0.965, [110, 22, 36], { grain: 0 }),
];
SHAPES.gramola = (T) => [
  B(0.12, 0.22, 0, 0.88, 0.82, 0.1, shade(T, 0.7)),
  B(0.14, 0.24, 0.1, 0.86, 0.8, 0.95, T),
  B(0.2, 0.26, 0.95, 0.8, 0.8, 1.2, T),
  B(0.3, 0.3, 1.2, 0.7, 0.8, 1.36, shade(T, 1.12)),
  // Los tubos de luz del arco, la ventanita de los discos y la rejilla del altavoz
  B(0.14, 0.8, 0.2, 0.22, 0.85, 1.15, [255, 120, 170], { glow: true, grain: 0 }),
  B(0.78, 0.8, 0.2, 0.86, 0.85, 1.15, [120, 220, 255], { glow: true, grain: 0 }),
  B(0.22, 0.8, 1.15, 0.78, 0.85, 1.24, [255, 200, 110], { glow: true, grain: 0 }),
  B(0.3, 0.8, 0.62, 0.7, 0.83, 0.9, [236, 210, 150], { glow: true, grain: 0 }),
  B(0.3, 0.8, 0.22, 0.7, 0.82, 0.52, [60, 40, 34], { grain: 0 }),
  ...[0.28, 0.36, 0.44].map((z) => B(0.32, 0.82, z, 0.68, 0.835, z + 0.03, LATON, { grain: 0 })),
];
SHAPES['neon-veintiuna'] = (T) => {
  // Cada trazo: el tubo de color y, delante, su alma que se enciende de tarde
  const tube = (x0, z0, x1, z1) => [B(x0, 0.06, z0, x1, 0.13, z1, T, { grain: 0 }), B(x0 + 0.02, 0.13, z0 + 0.02, x1 - 0.02, 0.145, z1 - 0.02, [255, 222, 236], { glow: true, grain: 0 })];
  return [
    B(0.2, 0, 2.3, 1.8, 0.05, 3.3, [36, 20, 32]),
    B(0.2, 0, 2.3, 1.8, 0.055, 2.34, LATON, { grain: 0 }),
    B(0.2, 0, 3.26, 1.8, 0.055, 3.3, LATON, { grain: 0 }),
    // El 2
    ...tube(0.48, 3.04, 0.98, 3.13),
    ...tube(0.89, 2.78, 0.98, 3.13),
    ...tube(0.48, 2.74, 0.98, 2.83),
    ...tube(0.48, 2.46, 0.57, 2.83),
    ...tube(0.48, 2.42, 0.98, 2.51),
    // El 1, con su banderita
    ...tube(1.27, 2.42, 1.36, 3.13),
    ...tube(1.14, 3.0, 1.36, 3.09),
    // Una pica dorada en la esquina
    B(1.56, 0.06, 2.48, 1.66, 0.1, 2.6, [232, 184, 90], { glow: true, grain: 0 }),
  ];
};

// ── La lata de los garbanzos (1.82): premios humildes, sin efectos ──
SHAPES['tarro-garbanzos'] = (T) => [
  B(0.3, 0.3, 0, 0.7, 0.7, 0.4, T),
  ...[[0.34, 0.1], [0.5, 0.2], [0.6, 0.08], [0.42, 0.3], [0.58, 0.32]].map(([x, z]) => B(x, 0.29, z, x + 0.07, 0.3, z + 0.06, shade(T, 0.72), { grain: 0 })),
  B(0.3, 0.3, 0.4, 0.7, 0.7, 0.5, [206, 226, 226], { grain: 0 }),
  B(0.27, 0.27, 0.5, 0.73, 0.73, 0.57, LATON, { grain: 0 }),
];
SHAPES['baraja-naipes'] = (T) => [
  B(0.24, 0.3, 0, 0.62, 0.8, 0.05, CREAM, { grain: 0 }),
  B(0.44, 0.22, 0, 0.8, 0.7, 0.14, CREAM, { grain: 0 }),
  B(0.44, 0.22, 0.14, 0.8, 0.7, 0.16, T, { grain: 0 }),
  B(0.58, 0.4, 0.16, 0.66, 0.5, 0.17, CREAM, { grain: 0 }),
];
SHAPES['taburete-barra'] = (T) => [
  ...legs(1, 1, 0.72, WOOD_DARK, 0.24, 0.08),
  B(0.26, 0.26, 0.26, 0.74, 0.74, 0.3, LATON, { grain: 0 }),
  B(0.18, 0.18, 0.72, 0.82, 0.82, 0.78, WOOD_DARK),
  B(0.2, 0.2, 0.78, 0.8, 0.8, 0.88, T),
];

// ── La colección de superhéroes (1.101): taller «Capa y Antifaz». Género y guiños propios, sin personajes ni emblemas ──
const HERO_RED = [176, 44, 48];
const HERO_GOLD = [214, 170, 70];
const HERO_INK = [36, 32, 42];
const COMIC = [[196, 52, 48], [60, 98, 170], [232, 190, 60], [90, 150, 90], [150, 70, 140], [236, 120, 50]];
/** La capa que va con cada color: roja con lo azul, lo verde y lo oscuro; dorada con lo rojo. */
const capaDe = (T) => (T[0] > T[2] + 30 ? HERO_GOLD : HERO_RED);
/** Cuántas cajas son el sillón (las de `armchair`): lo que sigue es la capa y el cojín, que el piso 3D dibuja aparte. */
export const SILLON_CAPA_BASE = 9;
SHAPES['sillon-capa'] = (T) => {
  const C = capaDe(T);
  return [
    ...armchair(2, T),
    // La capa, echada sobre el respaldo: por encima, cayendo por detrás con su bajo y un poco por delante, con su broche
    B(0.32, 0.12, 1.75, 1.68, 0.66, 1.81, C),
    B(0.32, 0.11, 0.62, 1.68, 0.2, 1.81, C),
    B(0.32, 0.1, 0.5, 1.68, 0.2, 0.62, shade(C, 0.72)),
    B(0.44, 0.62, 1.36, 1.56, 0.67, 1.76, shade(C, 1.08)),
    B(0.6, 0.67, 1.6, 0.74, 0.7, 1.72, LATON, { grain: 0 }),
    B(1.26, 0.67, 1.6, 1.4, 0.7, 1.72, LATON, { grain: 0 }),
    B(0.74, 0.675, 1.64, 1.26, 0.69, 1.67, shade(LATON, 0.8), { grain: 0 }),
    // El cojín con antifaz, apoyado en el respaldo
    B(0.7, 0.66, 0.92, 1.3, 0.88, 1.32, HERO_INK),
    B(0.79, 0.88, 1.1, 0.95, 0.895, 1.2, CREAM, { grain: 0 }),
    B(1.05, 0.88, 1.1, 1.21, 0.895, 1.2, CREAM, { grain: 0 }),
  ];
};
SHAPES['estanteria-comics'] = (T) => {
  const out = [
    B(0, 0, 0, 0.12, 1, 2.6, T),
    B(1.88, 0, 0, 2, 1, 2.6, T),
    B(0.12, 0, 0, 1.88, 0.1, 2.5, shade(T, 0.78)),
    B(0, 0, 2.5, 2, 1, 2.62, shade(T, 1.08)),
    B(0.12, 0.1, 0, 1.88, 1, 0.3, shade(T, 0.9)),
  ];
  // Tres repisas con su labio; en cada una, tres cómics de cara, apoyados hacia atrás (dos escalones: abajo y la tapa arriba)
  let k = 0;
  for (const z of [0.3, 1.04, 1.78]) {
    out.push(B(0.12, 0.1, z, 1.88, 0.98, z + 0.06, shade(T, 0.95)));
    out.push(B(0.12, 0.92, z + 0.06, 1.88, 1.0, z + 0.14, shade(T, 1.12)));
    for (const x of [0.2, 0.76, 1.32]) {
      const c = COMIC[k % COMIC.length];
      const d = COMIC[(k + 3) % COMIC.length];
      // La tapa, de cara y apenas inclinada (el lomo asoma detrás), con su cabecera, una figura con capa y una explosión
      out.push(B(x + 0.02, 0.7, z + 0.06, x + 0.46, 0.8, z + 0.62, shade(c, 0.6), { grain: 0 }));
      out.push(B(x, 0.8, z + 0.06, x + 0.48, 0.88, z + 0.68, c, { grain: 0 }));
      out.push(B(x + 0.03, 0.88, z + 0.55, x + 0.45, 0.89, z + 0.65, CREAM, { grain: 0 }));
      out.push(B(x + 0.06, 0.89, z + 0.58, x + 0.3, 0.895, z + 0.62, HERO_INK, { grain: 0 }));
      out.push(B(x + 0.34, 0.89, z + 0.58, x + 0.42, 0.895, z + 0.62, d, { grain: 0 }));
      out.push(B(x + 0.12, 0.88, z + 0.12, x + 0.2, 0.89, z + 0.4, HERO_INK, { grain: 0 }));
      out.push(B(x + 0.13, 0.88, z + 0.4, x + 0.19, 0.89, z + 0.47, CREAM, { grain: 0 }));
      out.push(B(x + 0.06, 0.88, z + 0.14, x + 0.12, 0.885, z + 0.38, d, { grain: 0 }));
      out.push(B(x + 0.27, 0.88, z + 0.14, x + 0.43, 0.89, z + 0.34, [250, 214, 80], { grain: 0 }));
      out.push(B(x + 0.31, 0.89, z + 0.19, x + 0.39, 0.895, z + 0.29, [220, 70, 50], { grain: 0 }));
      k += 1;
    }
  }
  // Encima, un montón de números atrasados
  out.push(B(0.3, 0.3, 2.62, 0.92, 0.82, 2.68, COMIC[1], { grain: 0 }));
  out.push(B(0.34, 0.26, 2.68, 0.96, 0.78, 2.73, COMIC[2], { grain: 0 }));
  out.push(B(0.28, 0.32, 2.73, 0.9, 0.84, 2.78, COMIC[0], { grain: 0 }));
  return out;
};
SHAPES['foco-heroe'] = (T) => {
  const out = [];
  // El trípode: tres patas abiertas (escalones de hierro) y la columna
  for (const [dx, dy] of [[-1, 1], [1, 1], [0, -1.3]]) {
    for (let t = 0; t < 4; t += 1) {
      const x = 0.5 + dx * (0.06 + t * 0.09);
      const y = 0.5 + dy * (0.05 + t * 0.07);
      const z = 0.62 - t * 0.17;
      out.push(B(x - 0.04, y - 0.04, Math.max(0, z - 0.17), x + 0.04, y + 0.04, z, IRON));
    }
  }
  out.push(B(0.46, 0.46, 0.45, 0.54, 0.54, 1.12, IRON));
  out.push(B(0.42, 0.42, 0.6, 0.58, 0.58, 0.66, LATON, { grain: 0 }));
  // La horquilla, el tambor del foco y su lente encendida
  out.push(B(0.2, 0.44, 1.08, 0.8, 0.56, 1.14, LATON));
  out.push(B(0.2, 0.44, 1.14, 0.26, 0.56, 1.5, LATON));
  out.push(B(0.74, 0.44, 1.14, 0.8, 0.56, 1.5, LATON));
  out.push(B(0.27, 0.26, 1.12, 0.73, 0.78, 1.62, T));
  for (const z of [1.2, 1.32, 1.44]) out.push(B(0.29, 0.21, z, 0.71, 0.26, z + 0.05, shade(T, 0.7)));
  out.push(B(0.24, 0.78, 1.1, 0.76, 0.84, 1.64, LATON, { grain: 0 }));
  out.push(B(0.3, 0.84, 1.16, 0.7, 0.86, 1.58, [255, 240, 196], { glow: true, grain: 0 }));
  out.push(B(0.42, 0.4, 1.62, 0.58, 0.62, 1.68, HERO_INK));
  return out;
};
SHAPES['maniqui-capa'] = (T) => {
  const C = capaDe(T);
  return [
    B(0.26, 0.26, 0, 0.74, 0.74, 0.08, WOOD_DARK),
    B(0.47, 0.47, 0.08, 0.53, 0.53, 0.9, LATON, { grain: 0 }),
    // La capa, de los hombros al suelo, abierta abajo
    B(0.2, 0.22, 0.42, 0.8, 0.32, 1.0, C),
    B(0.22, 0.26, 1.0, 0.78, 0.36, 1.84, C),
    B(0.2, 0.22, 0.36, 0.8, 0.32, 0.44, shade(C, 0.72)),
    B(0.22, 0.32, 1.78, 0.78, 0.42, 1.96, shade(C, 1.1)),
    // El traje sobre el busto: caderas, cintura, pecho y hombros, con el cinturón y un rombo en el pecho
    B(0.3, 0.38, 0.9, 0.7, 0.62, 1.2, shade(T, 0.85)),
    B(0.33, 0.4, 1.2, 0.67, 0.6, 1.42, T),
    B(0.28, 0.36, 1.42, 0.72, 0.64, 1.74, T),
    B(0.24, 0.38, 1.7, 0.76, 0.62, 1.82, shade(T, 1.08)),
    B(0.32, 0.39, 1.2, 0.68, 0.61, 1.27, LATON, { grain: 0 }),
    B(0.45, 0.61, 1.18, 0.55, 0.63, 1.29, shade(LATON, 1.15), { grain: 0 }),
    B(0.44, 0.64, 1.5, 0.56, 0.65, 1.66, C, { grain: 0 }),
    B(0.4, 0.64, 1.55, 0.6, 0.645, 1.61, C, { grain: 0 }),
    // El cuello y la cabeza de madera, con su antifaz
    B(0.46, 0.46, 1.82, 0.54, 0.54, 1.9, CREAM),
    B(0.4, 0.4, 1.9, 0.6, 0.6, 2.14, CREAM),
    B(0.39, 0.39, 1.98, 0.61, 0.61, 2.06, HERO_INK, { grain: 0 }),
    B(0.43, 0.61, 2.0, 0.48, 0.615, 2.04, CREAM, { grain: 0 }),
    B(0.52, 0.61, 2.0, 0.57, 0.615, 2.04, CREAM, { grain: 0 }),
  ];
};
SHAPES['cartel-vinetas'] = (T) => {
  const P = { grain: 0 };
  const out = [
    B(0.2, 0, 1.9, 1.8, 0.08, 3.1, T),
    B(0.28, 0, 1.98, 1.72, 0.1, 3.02, CREAM, P),
    // Viñeta 1: el cielo y una figura con capa en vuelo
    B(0.32, 0, 2.52, 0.98, 0.11, 2.98, [110, 160, 210], P),
    B(0.5, 0, 2.7, 0.78, 0.12, 2.78, HERO_INK, P),
    B(0.78, 0, 2.72, 0.84, 0.12, 2.79, CREAM, P),
    B(0.38, 0, 2.66, 0.56, 0.12, 2.8, HERO_RED, P),
    B(0.36, 0, 2.6, 0.48, 0.12, 2.68, HERO_RED, P),
    B(0.6, 0, 2.6, 0.64, 0.115, 2.66, [240, 240, 236], P),
    B(0.44, 0, 2.86, 0.52, 0.115, 2.9, [240, 240, 236], P),
    // Viñeta 2: la explosión de la onomatopeya
    B(1.02, 0, 2.52, 1.68, 0.11, 2.98, [240, 200, 70], P),
    B(1.18, 0, 2.64, 1.52, 0.12, 2.86, [220, 70, 50], P),
    B(1.26, 0, 2.58, 1.44, 0.12, 2.92, [220, 70, 50], P),
    B(1.12, 0, 2.72, 1.58, 0.12, 2.78, [220, 70, 50], P),
    B(1.28, 0, 2.68, 1.42, 0.125, 2.82, CREAM, P),
    B(1.31, 0, 2.72, 1.39, 0.13, 2.78, HERO_INK, P),
    // Viñeta 3, apaisada: la ciudad de noche, con ventanas encendidas y un bocadillo
    B(0.32, 0, 2.02, 1.68, 0.11, 2.48, [50, 56, 96], P),
  ];
  for (const [x0, w, h] of [[0.36, 0.16, 0.2], [0.54, 0.12, 0.3], [0.68, 0.18, 0.16], [0.9, 0.14, 0.34], [1.06, 0.2, 0.22], [1.3, 0.12, 0.28], [1.44, 0.2, 0.18]]) {
    out.push(B(x0, 0, 2.02, x0 + w, 0.12, 2.02 + h, [28, 28, 46], P));
    if (h > 0.18) out.push(B(x0 + 0.04, 0, 2.02 + h - 0.1, x0 + 0.07, 0.125, 2.02 + h - 0.06, [255, 220, 130], { glow: true, grain: 0 }));
  }
  out.push(B(1.12, 0, 2.34, 1.6, 0.13, 2.46, [250, 250, 244], P));
  out.push(B(1.2, 0, 2.3, 1.26, 0.13, 2.34, [250, 250, 244], P));
  out.push(B(1.18, 0, 2.39, 1.52, 0.135, 2.41, HERO_INK, P));
  return out;
};
SHAPES['neon-rayo'] = (T) => {
  const core = T.map((v) => Math.round(v * 0.4 + 255 * 0.6));
  const tube = (x0, z0, x1, z1) => [B(x0, 0.06, z0, x1, 0.13, z1, T, { grain: 0 }), B(x0 + 0.02, 0.13, z0 + 0.02, x1 - 0.02, 0.145, z1 - 0.02, core, { glow: true, grain: 0 })];
  return [
    B(0.12, 0, 2.1, 0.88, 0.05, 3.3, [30, 24, 36]),
    B(0.12, 0, 2.1, 0.88, 0.055, 2.14, LATON, { grain: 0 }),
    B(0.12, 0, 3.26, 0.88, 0.055, 3.3, LATON, { grain: 0 }),
    // El rayo: baja en zigzag, de arriba a la derecha a abajo a la izquierda
    ...tube(0.58, 3.04, 0.72, 3.18),
    ...tube(0.52, 2.92, 0.66, 3.06),
    ...tube(0.46, 2.8, 0.6, 2.94),
    ...tube(0.4, 2.7, 0.54, 2.82),
    ...tube(0.4, 2.62, 0.68, 2.72),
    ...tube(0.54, 2.5, 0.68, 2.64),
    ...tube(0.48, 2.38, 0.62, 2.52),
    ...tube(0.42, 2.27, 0.56, 2.4),
    ...tube(0.36, 2.18, 0.5, 2.29),
  ];
};

// ── La ruleta del casino (1.109): los premios de la ruleta de la semana. Art déco propio: latón, nogal y terciopelo ──
const DORADO = [222, 180, 86];
const RASO = [30, 26, 32];
/** Un disco de cajas (`n` tiras a lo ancho) centrado en (cx, cy), de radio `r`, entre z0 y z1. */
function disco(cx, cy, r, z0, z1, c, n = 7, extra = {}) {
  const out = [];
  for (let k = 0; k < n; k += 1) {
    const x0 = cx - r + (k * 2 * r) / n;
    const x1 = x0 + (2 * r) / n;
    const m = (x0 + x1) / 2 - cx;
    const h = Math.sqrt(Math.max(0, r * r - m * m));
    out.push(B(x0, cy - h, z0, x1, cy + h, z1, c, extra));
  }
  return out;
}
SHAPES['lampara-flecos'] = (T) => {
  const out = [
    // La base escalonada de nogal y el pie de latón, con dos nudos
    B(0.2, 0.2, 0, 0.8, 0.8, 0.07, WOOD_DARK),
    B(0.28, 0.28, 0.07, 0.72, 0.72, 0.14, LATON, { grain: 0 }),
    B(0.46, 0.46, 0.14, 0.54, 0.54, 2.3, LATON, { grain: 0 }),
    B(0.42, 0.42, 0.86, 0.58, 0.58, 0.94, DORADO, { grain: 0 }),
    B(0.42, 0.42, 1.66, 0.58, 0.58, 1.74, DORADO, { grain: 0 }),
    // La pantalla de terciopelo, en tres escalones (más ancha abajo), encendida por dentro, con su ribete dorado
    B(0.12, 0.12, 2.3, 0.88, 0.88, 2.46, T, { glow: true }),
    B(0.19, 0.19, 2.46, 0.81, 0.81, 2.62, shade(T, 1.08), { glow: true }),
    B(0.26, 0.26, 2.62, 0.74, 0.74, 2.76, shade(T, 1.16), { glow: true }),
    B(0.11, 0.11, 2.29, 0.89, 0.89, 2.32, DORADO, { grain: 0 }),
    B(0.25, 0.25, 2.75, 0.75, 0.75, 2.78, DORADO, { grain: 0 }),
    B(0.46, 0.46, 2.78, 0.54, 0.54, 2.86, DORADO, { grain: 0 }),
  ];
  // Los flecos, colgando todo alrededor: hebras doradas y del color de la pantalla, de largos que alternan
  for (let k = 0; k < 10; k += 1) {
    const t = 0.13 + k * 0.077;
    const c = k % 2 ? DORADO : shade(T, 0.8);
    const z0 = 2.3 - (k % 3 === 1 ? 0.24 : 0.18);
    out.push(B(t, 0.86, z0, t + 0.04, 0.89, 2.3, c, { grain: 0 }));
    out.push(B(t, 0.11, z0, t + 0.04, 0.14, 2.3, c, { grain: 0 }));
    out.push(B(0.11, t, z0, 0.14, t + 0.04, 2.3, c, { grain: 0 }));
    out.push(B(0.86, t, z0, 0.89, t + 0.04, 2.3, c, { grain: 0 }));
  }
  return out;
};
SHAPES['ruleta-sobremesa'] = (T) => {
  const out = [
    // El velador: pie de nogal con tres escalones, columna torneada y tablero redondo con su filo de latón
    ...disco(0.5, 0.5, 0.32, 0, 0.08, shade(T, 0.85)),
    ...disco(0.5, 0.5, 0.22, 0.08, 0.16, T),
    B(0.44, 0.44, 0.16, 0.56, 0.56, 0.86, T),
    B(0.41, 0.41, 0.42, 0.59, 0.59, 0.5, LATON, { grain: 0 }),
    ...disco(0.5, 0.5, 0.45, 0.86, 0.94, T),
    ...disco(0.5, 0.5, 0.47, 0.9, 0.92, LATON, 9, { grain: 0 }),
    // La ruleta encima: el cuenco de nogal, el aro dorado, el plato verde y la cruz de latón del centro
    ...disco(0.5, 0.5, 0.38, 0.94, 1.06, shade(T, 0.7)),
    ...disco(0.5, 0.5, 0.36, 1.06, 1.08, DORADO, 9, { grain: 0 }),
    ...disco(0.5, 0.5, 0.3, 1.06, 1.09, [44, 112, 76], 7, { grain: 0 }),
    B(0.47, 0.47, 1.09, 0.53, 0.53, 1.2, DORADO, { grain: 0 }),
    B(0.36, 0.48, 1.16, 0.64, 0.52, 1.19, DORADO, { grain: 0 }),
    B(0.48, 0.36, 1.16, 0.52, 0.64, 1.19, DORADO, { grain: 0 }),
  ];
  // Las casillas del aro: ocho, granate y negro, y la bolita de marfil en una de ellas
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * 2 * Math.PI;
    const x = 0.5 + Math.cos(a) * 0.25;
    const y = 0.5 + Math.sin(a) * 0.25;
    out.push(B(x - 0.04, y - 0.04, 1.09, x + 0.04, y + 0.04, 1.1, k % 2 ? RASO : [168, 40, 52], { grain: 0 }));
  }
  out.push(B(0.73, 0.47, 1.1, 0.78, 0.52, 1.15, CREAM, { grain: 0 }));
  return out;
};
SHAPES['reloj-deco'] = (T) => {
  const P = { grain: 0 };
  const out = [
    // El zócalo, más ancho, y la caja alta de nogal, con dos filos de latón a los lados
    B(0.14, 0.18, 0, 0.86, 0.82, 0.3, shade(T, 0.8)),
    B(0.12, 0.16, 0.3, 0.88, 0.84, 0.36, DORADO, P),
    B(0.22, 0.26, 0.36, 0.78, 0.74, 2.9, T),
    B(0.2, 0.72, 0.36, 0.24, 0.76, 2.9, DORADO, P),
    B(0.76, 0.72, 0.36, 0.8, 0.76, 2.9, DORADO, P),
    // La ventana del péndulo: cristal oscuro con su marco, la varilla y el disco dorado
    B(0.32, 0.74, 0.7, 0.68, 0.76, 2.3, DORADO, P),
    B(0.35, 0.755, 0.74, 0.65, 0.77, 2.26, [40, 34, 44], P),
    B(0.49, 0.77, 1.1, 0.51, 0.78, 2.22, DORADO, P),
    B(0.43, 0.77, 0.98, 0.57, 0.785, 1.12, DORADO, { grain: 0, glow: true }),
    // La cabeza: la esfera crema con su marco dorado y las agujas, y el remate escalonado (art déco) con su abanico
    B(0.18, 0.22, 2.9, 0.82, 0.78, 3.62, T),
    B(0.24, 0.78, 2.98, 0.76, 0.8, 3.54, DORADO, P),
    B(0.28, 0.8, 3.02, 0.72, 0.815, 3.5, CREAM, P),
    B(0.49, 0.815, 3.25, 0.51, 0.825, 3.45, RASO, P),
    B(0.5, 0.815, 3.25, 0.64, 0.825, 3.27, RASO, P),
    B(0.47, 0.82, 3.23, 0.53, 0.83, 3.29, DORADO, P),
    ...[3.06, 3.44].map((z) => B(0.49, 0.815, z, 0.51, 0.82, z + 0.03, RASO, P)),
    ...[0.32, 0.66].map((x) => B(x, 0.815, 3.25, x + 0.03, 0.82, 3.27, RASO, P)),
    B(0.22, 0.26, 3.62, 0.78, 0.74, 3.74, shade(T, 1.1)),
    B(0.3, 0.32, 3.74, 0.7, 0.68, 3.86, T),
    B(0.4, 0.38, 3.86, 0.6, 0.62, 3.96, shade(T, 1.1)),
    B(0.36, 0.74, 3.62, 0.64, 0.76, 3.8, DORADO, P),
    B(0.46, 0.68, 3.86, 0.54, 0.7, 4.04, DORADO, P),
  ];
  // Los rayos dorados del abanico, sobre la esfera
  for (const [x, z] of [[0.28, 3.66], [0.38, 3.7], [0.62, 3.7], [0.72, 3.66]]) out.push(B(x - 0.015, 0.74, z, x + 0.015, 0.755, z + 0.06, DORADO, P));
  return out;
};

// ── Los premios nuevos del casino (1.112) ──
/** Un rombo escalonado de cajas planas, centrado en (cx, cy), de media anchura `rx` y media altura `ry`. */
function rombo(cx, cy, rx, ry, z0, z1, c, n = 5) {
  const out = [];
  for (let k = -n + 1; k < n; k += 1) {
    const w = rx * (1 - Math.abs(k) / n);
    const y = cy + (k / n) * ry;
    out.push(B(cx - w, y - ry / (2 * n), z0, cx + w, y + ry / (2 * n), z1, c, { grain: 0 }));
  }
  return out;
}
SHAPES['alfombra-rombos'] = (T) => {
  const P = { grain: 0 };
  const out = [
    // La lana granate, con un ribete dorado y otro más oscuro, y los flecos dorados en los lados cortos
    B(0.1, 0.06, 0, 2.9, 1.94, 0.04, T),
    B(0.16, 0.12, 0.04, 2.84, 0.18, 0.05, DORADO, P),
    B(0.16, 1.82, 0.04, 2.84, 1.88, 0.05, DORADO, P),
    B(0.16, 0.18, 0.04, 0.22, 1.82, 0.05, DORADO, P),
    B(2.78, 0.18, 0.04, 2.84, 1.82, 0.05, DORADO, P),
    B(0.28, 0.24, 0.04, 2.72, 0.28, 0.045, shade(T, 0.7), P),
    B(0.28, 1.72, 0.04, 2.72, 1.76, 0.045, shade(T, 0.7), P),
  ];
  for (let k = 0; k < 12; k += 1) {
    const y = 0.14 + k * 0.145;
    out.push(B(0.0, y, 0, 0.1, y + 0.06, 0.02, k % 2 ? DORADO : CREAM, P), B(2.9, y, 0, 3.0, y + 0.06, 0.02, k % 2 ? DORADO : CREAM, P));
  }
  // Tres rombos dorados grandes en el centro, con su corazón granate claro, y medios rombos en las esquinas
  for (const cx of [0.82, 1.5, 2.18]) {
    out.push(...rombo(cx, 1, 0.3, 0.56, 0.04, 0.05, DORADO), ...rombo(cx, 1, 0.17, 0.32, 0.05, 0.055, shade(T, 1.45), 4));
  }
  for (const [cx, cy] of [[0.5, 0.46], [2.5, 0.46], [0.5, 1.54], [2.5, 1.54]]) out.push(...rombo(cx, cy, 0.1, 0.16, 0.04, 0.05, shade(DORADO, 0.85), 3));
  return out;
};
SHAPES['baul-mago'] = (T) => {
  const P = { grain: 0 };
  const STAR = [255, 226, 140];
  const out = [
    // Las patas de latón, el cuerpo de madera teñida y la tapa abombada, en dos escalones
    ...[[0.1, 0.14], [1.78, 0.14], [0.1, 0.74], [1.78, 0.74]].map(([x, y]) => B(x, y, 0, x + 0.12, y + 0.12, 0.1, DORADO, P)),
    B(0.08, 0.12, 0.1, 1.92, 0.88, 0.66, T),
    B(0.06, 0.1, 0.62, 1.94, 0.9, 0.7, shade(T, 0.75)),
    B(0.08, 0.14, 0.7, 1.92, 0.86, 0.8, shade(T, 1.1)),
    B(0.1, 0.24, 0.8, 1.9, 0.76, 0.88, shade(T, 1.2)),
    // Las cantoneras y los flejes de latón, delante, detrás y por encima de la tapa
    ...[0.36, 1.58].flatMap((x) => [B(x, 0.1, 0.1, x + 0.08, 0.9, 0.8, LATON, P), B(x, 0.24, 0.8, x + 0.08, 0.76, 0.885, LATON, P)]),
    ...[0.06, 1.86].map((x) => B(x, 0.1, 0.1, x + 0.08, 0.9, 0.18, DORADO, P)),
    // La cerradura con su ojo de llave y el asa
    B(0.9, 0.88, 0.5, 1.1, 0.92, 0.74, DORADO, P),
    B(0.97, 0.92, 0.56, 1.03, 0.925, 0.64, RASO, P),
    ...[0.0, 1.94].map((x) => B(x, 0.42, 0.42, x + 0.06, 0.58, 0.48, LATON, P)),
    // La luna creciente y las estrellas pintadas en el frente, que se encienden de tarde
    B(0.56, 0.885, 0.3, 0.62, 0.895, 0.52, STAR, { grain: 0, glow: true }),
    B(0.62, 0.885, 0.26, 0.68, 0.895, 0.32, STAR, { grain: 0, glow: true }),
    B(0.62, 0.885, 0.5, 0.68, 0.895, 0.56, STAR, { grain: 0, glow: true }),
  ];
  for (const [x, z] of [[1.24, 0.46], [1.4, 0.3], [1.34, 0.56], [0.74, 0.2], [0.2, 0.44], [1.72, 0.42]]) {
    out.push(B(x - 0.025, 0.885, z - 0.025, x + 0.025, 0.895, z + 0.025, STAR, { grain: 0, glow: true }));
  }
  return out;
};

// La peana de los místicos: piedra oscura con un filo dorado. El ser se dibuja encima, animado (misticos.js)
const peana = (T) => [
  B(0.2, 0.2, 0, 0.8, 0.8, 0.08, shade(T, 0.8)),
  B(0.26, 0.26, 0.08, 0.74, 0.74, 0.18, T),
  B(0.24, 0.24, 0.18, 0.76, 0.76, 0.22, [204, 170, 90], { grain: 0 }),
];
// 1.149 · Las colecciones del ala nueva del almacén (furnitureColecciones.js) y las placas de sus talleres
Object.assign(SHAPES, SHAPES_COLECCIONES);
// 1.222 · «El rincón de la abuela» y «El estudio del escritor» (furnitureColecciones2.js); rehacen la mecedora y la radio
Object.assign(SHAPES, SHAPES_COLECCIONES_2);
// 1.171 · La librería en miniatura, una forma por fase (miniaturaLibreria.js)
for (const [k, nombre] of ['uno', 'dos', 'tres', 'cuatro', 'cinco'].entries()) SHAPES[`libreria-miniatura-${nombre}`] = (T) => libreriaMiniatura(T, k + 1);
SHAPES['libreria-miniatura'] = (T) => libreriaMiniatura(T, FASES_MINIATURA);
// 1.172 · Las miniaturas en cola (miniaturaVictoriana.js y miniaturaBarco.js), también una forma por fase
for (const [base, dibujo] of [
  ['casa-victoriana-miniatura', casaVictorianaMiniatura],
  ['barco-botella-miniatura', barcoBotellaMiniatura],
  // 1.177 · La torre del dragón y el bar del sótano (miniaturaDragon.js y miniaturaBar.js)
  ['torre-dragon-miniatura', torreDragonMiniatura],
  ['bar-sotano-miniatura', barSotanoMiniatura],
]) {
  for (const [k, nombre] of ['uno', 'dos', 'tres', 'cuatro', 'cinco'].entries()) SHAPES[`${base}-${nombre}`] = (T) => dibujo(T, k + 1);
  SHAPES[base] = (T) => dibujo(T);
}
// 1.195 · La casa de baños en su pabellón (pabellonBanos.js), una forma por fase
for (const [k, nombre] of ['uno', 'dos', 'tres', 'cuatro', 'cinco'].entries()) SHAPES[`casa-banos-miniatura-${nombre}`] = (T) => casaBanosEnPabellon(T, k + 1);
SHAPES['casa-banos-miniatura'] = (T) => casaBanosEnPabellon(T, 6);
// 1.196 · El duelo en su urna y la arena en su cúpula, una forma por fase
for (const [pre, dibujo] of [
  ['duelo-bruma-miniatura', dueloEnUrna],
  ['arena-laguna-miniatura', arenaEnCupula],
]) {
  for (const [k, nombre] of ['uno', 'dos', 'tres', 'cuatro', 'cinco'].entries()) SHAPES[`${pre}-${nombre}`] = (T) => dibujo(T, k + 1);
  SHAPES[pre] = (T) => dibujo(T, 6);
}
// 1.199 · Libo en la bruma sobre su peana, una forma por fase
for (const [k, nombre] of ['uno', 'dos', 'tres', 'cuatro', 'cinco'].entries()) SHAPES[`libo-bruma-miniatura-${nombre}`] = () => estatuaLibo(k + 1);
SHAPES['libo-bruma-miniatura'] = () => estatuaLibo(6);
// 1.216 · La botica del palacio en su vitrina, una forma por fase
for (const [k, nombre] of ['uno', 'dos', 'tres', 'cuatro', 'cinco'].entries()) SHAPES[`botica-palacio-miniatura-${nombre}`] = (T) => boticaEnVitrina(T, k + 1);
SHAPES['botica-palacio-miniatura'] = (T) => boticaEnVitrina(T, 6);
// 1.244 · El puente de los jinetes en su expositor, una forma por fase (la serie de socio)
for (const [k, nombre] of ['uno', 'dos', 'tres', 'cuatro', 'cinco'].entries()) SHAPES[`puente-jinetes-miniatura-${nombre}`] = (T) => puenteEnExpositor(k + 1, T);
SHAPES['puente-jinetes-miniatura'] = (T) => puenteEnExpositor(6, T);
// 1.201 · La primera miniatura única, el premio de la segunda obra
SHAPES['maestro-miniatura'] = () => estatuaMaestro();
// 1.209 · La miniatura del calendario de visitas (la visita 28)
SHAPES['bosque-miniatura'] = () => bosqueLluvia();
// 1.212 · La planta perfecta de tu huerto, llevada a tu piso (plantaPerfecta.js)
for (const planta of ['albahaca', 'fresas', 'girasol', 'menta', 'tomatitos', 'lavanda']) SHAPES[`planta-perfecta-${planta}`] = () => plantaPerfecta(planta);
// 1.214 · El ramito del huerto, en su jarrito (ramitoForma.js)
for (const planta of ['albahaca', 'fresas', 'girasol', 'menta', 'tomatitos', 'lavanda']) SHAPES[`ramito-${planta}`] = () => ramitoDe(planta);
// 1.219 · Las otras mesitas y las otras estanterías de tu rincón de lectura (variantesLectura.js y variantesMundos.js)
for (const v of VARIANTES_LECTURA) SHAPES[v.id] = v.forma;
// 1.172 · Las vitrinas de las miniaturas: enseñan las que tienes (vitrinaMiniaturas.js)
Object.assign(SHAPES, SHAPES_VITRINAS);
for (const id of ['ebanisteria', 'tapiceria', 'faro', 'vivero', 'almoneda', 'menaje', 'heroes', ...TALLERES_COLECCIONES]) SHAPES[`placa-${id}`] = SHAPES['placa-suite'];
for (const id of ['farol-azul', 'rosa-estrellas', 'buho-estrellas', 'dragoncillo', 'zorro-bruma', 'cinta-tormenta', 'conejo-chistera', 'gaviota-puerto', 'mapache-crupier']) SHAPES[id] = peana;

/** Cajas de un mueble en coordenadas locales (sin girar). */
export const registerShape = (id, fn) => {
  SHAPES[id] = fn;
};

export function shapeOf(id, tono) {
  const fn = SHAPES[id];
  return fn ? fn(tono) : [];
}

export const shadeColor = shade;
