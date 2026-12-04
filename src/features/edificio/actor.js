// Tu personaje en el piso (1.69, SPEC §69; decisión de Francisco del 1-11-2026): un personaje propio, de cajas como
// los muebles, que se dibuja con el mismo motor. Se personaliza (piel, pelo, ropa, gafas), se guarda en el servidor
// y lo ven los vecinos al visitar tu piso. Tocas el suelo y va andando; tocas un asiento y se sienta (en la cama se
// tumba); si no lo tocas, pasea solo de vez en cuando. Aquí solo hay datos y cálculo (sin DOM): el aspecto y su
// validación (la misma que `piso_personaje_valido` en el servidor), las cajas de cada pose y los caminos por el suelo.
import { catalogItem } from './catalog';
import { ROOM, medidas, rectOf } from './room';

export const PIELES = [
  { id: 0, nombre: 'Muy clara', color: [250, 216, 184] },
  { id: 1, nombre: 'Clara', color: [236, 192, 152] },
  { id: 2, nombre: 'Media', color: [206, 152, 110] },
  { id: 3, nombre: 'Morena', color: [162, 108, 74] },
  { id: 4, nombre: 'Oscura', color: [112, 74, 50] },
];
export const PELOS = [
  { id: 'corto', nombre: 'Corto' },
  { id: 'melena', nombre: 'Melena' },
  { id: 'mono', nombre: 'Moño' },
  { id: 'rizos', nombre: 'Rizos' },
  { id: 'largo', nombre: 'Largo' },
  { id: 'rapado', nombre: 'Rapado' },
];
export const COLORES_PELO = [
  { id: 0, nombre: 'Castaño oscuro', color: [70, 46, 32] },
  { id: 1, nombre: 'Castaño', color: [126, 80, 48] },
  { id: 2, nombre: 'Rubio', color: [214, 172, 98] },
  { id: 3, nombre: 'Pelirrojo', color: [184, 84, 48] },
  { id: 4, nombre: 'Negro', color: [42, 38, 44] },
  { id: 5, nombre: 'Canoso', color: [204, 202, 206] },
  // Se ganan con las misiones del día (§70)
  { id: 6, nombre: 'Rosa pastel', color: [222, 160, 176] },
  { id: 7, nombre: 'Azul noche', color: [58, 72, 112] },
];
export const JERSEYS = [
  { id: 0, nombre: 'Salvia', color: [128, 150, 112] },
  { id: 1, nombre: 'Terracota', color: [184, 98, 70] },
  { id: 2, nombre: 'Mostaza', color: [204, 158, 70] },
  { id: 3, nombre: 'Azul', color: [86, 112, 142] },
  { id: 4, nombre: 'Rosa', color: [206, 144, 140] },
  { id: 5, nombre: 'Crema', color: [232, 218, 190] },
  { id: 6, nombre: 'Ciruela', color: [110, 74, 104] },
  { id: 7, nombre: 'Pizarra', color: [72, 78, 92] },
  // Se ganan con las misiones del día (§70)
  { id: 8, nombre: 'Verde bosque', color: [62, 98, 72] },
  { id: 9, nombre: 'Cereza', color: [150, 50, 58] },
  { id: 10, nombre: 'Lavanda', color: [160, 146, 190] },
  { id: 11, nombre: 'Mar', color: [52, 104, 120] },
  // 1.78 (encargo del 3-11-2026): otra tanda, también de las misiones del día; el 14 es del conjunto «Noche estrellada»
  { id: 12, nombre: 'Coral', color: [222, 124, 104] },
  { id: 13, nombre: 'Turquesa', color: [72, 160, 156] },
  { id: 14, nombre: 'Noche estrellada', color: [42, 50, 92] },
  // 1.80: de la caja del casino (ROPA_CASINO): el chaleco con camisa y pajarita, y el vestido de lentejuelas
  { id: 15, nombre: 'Chaleco de crupier', color: [128, 34, 48] },
  { id: 16, nombre: 'Vestido de lentejuelas', color: [176, 44, 98] },
  // 1.86: de la pared de la Lonja (ROPA_ESTIBA)
  { id: 17, nombre: 'Rayas de estibador', color: [226, 216, 196] },
  // 1.105 (2.ª ampliación del almacén, bloque 3): la ropa propia de la planta de ropa, a la venta con tickets (ROPA_TIENDA)
  { id: 18, nombre: 'Punto de trenzas', color: [230, 220, 196] },
  { id: 19, nombre: 'Cuadros de leñador', color: [168, 52, 50] },
  { id: 20, nombre: 'Cárdigan de botones', color: [150, 140, 72] },
  { id: 21, nombre: 'Rombos', color: [54, 112, 116] },
  // 1.109: de la ruleta del casino (ROPA_RULETA): terciopelo verde con solapas de raso, camisa y pajarita dorada
  { id: 22, nombre: 'Esmoquin de terciopelo', color: [34, 84, 66] },
];
export const PANTALONES = [
  { id: 0, nombre: 'Vaquero', color: [72, 88, 116] },
  { id: 1, nombre: 'Negro', color: [56, 50, 56] },
  { id: 2, nombre: 'Beis', color: [176, 150, 112] },
  { id: 3, nombre: 'Oliva', color: [98, 110, 80] },
  { id: 4, nombre: 'Pana', color: [122, 74, 48] },
  // Se ganan con las misiones del día (§70)
  { id: 5, nombre: 'Teja', color: [160, 86, 60] },
  { id: 6, nombre: 'Gris perla', color: [168, 168, 172] },
  // 1.78: el 8 es del conjunto «Noche estrellada»
  { id: 7, nombre: 'Burdeos', color: [112, 44, 56] },
  { id: 8, nombre: 'Medianoche', color: [34, 38, 66] },
  // 1.80: de la caja del casino
  { id: 9, nombre: 'Raya diplomática', color: [64, 66, 78] },
  // 1.86: de la pared de la Lonja
  { id: 10, nombre: 'Mahón de faena', color: [46, 72, 112] },
  // 1.105: de la planta de ropa del almacén
  { id: 11, nombre: 'Pana mostaza', color: [186, 140, 62] },
  { id: 12, nombre: 'Blanco roto', color: [222, 214, 196] },
  { id: 13, nombre: 'Verde botella', color: [40, 84, 62] },
];
// Complementos (§70): todos menos «ninguno» se ganan con las misiones del día
export const COMPLEMENTOS = [
  { id: 'ninguno', nombre: 'Ninguno' },
  { id: 'bufanda', nombre: 'Bufanda' },
  { id: 'gorro', nombre: 'Gorro de lana' },
  { id: 'boina', nombre: 'Boina' },
  { id: 'auriculares', nombre: 'Auriculares' },
  { id: 'flor', nombre: 'Flor en el pelo' },
  // 1.78: dos más y la capa del conjunto «Noche estrellada», que deja un polvo de estrellas a tu alrededor (misticos.js)
  { id: 'sombrero', nombre: 'Sombrero de paja' },
  { id: 'gorra', nombre: 'Gorra marinera' },
  { id: 'capa', nombre: 'Capa de estrellas' },
  // 1.80: de la caja del casino
  { id: 'visera', nombre: 'Visera de crupier' },
  { id: 'fedora', nombre: 'Fedora' },
  // 1.86: de la pared de la Lonja
  { id: 'gorro-estibador', nombre: 'Gorro de estibador' },
  // 1.105: de la planta de ropa del almacén
  { id: 'panuelo', nombre: 'Pañuelo de lunares' },
  { id: 'pompon', nombre: 'Gorro de pompón' },
  { id: 'bandolera', nombre: 'Bolso bandolera' },
  // 1.112: de la caja del casino, el reloj; de las chisteras, la chistera de mago y la varita
  { id: 'reloj-bolsillo', nombre: 'Reloj de bolsillo' },
  { id: 'chistera-mago', nombre: 'Chistera de mago' },
  { id: 'varita', nombre: 'Varita de mago' },
];

/**
 * Las prendas que se ganan, en el orden en que llegan (una por cada día con las tres misiones hechas; §70). La misma
 * lista que `piso_prendas_orden` en el servidor. Cada una es «clave:valor» del aspecto.
 */
export const PRENDAS = [
  'complemento:bufanda', 'jersey:8', 'complemento:gorro', 'pantalon:5', 'colorPelo:6', 'jersey:9', 'complemento:boina', 'jersey:10', 'pantalon:6', 'complemento:auriculares', 'colorPelo:7', 'jersey:11', 'complemento:flor',
  // 1.78: la tanda nueva, después de las de antes (lo ya ganado no cambia); el conjunto «Noche estrellada» llega al final
  'jersey:12', 'complemento:sombrero', 'pantalon:7', 'jersey:13', 'complemento:gorra', 'jersey:14', 'pantalon:8', 'complemento:capa',
];
/** El conjunto con efectos (1.78): con las tres piezas puestas, las estrellas del jersey y la capa brillan más. */
export const CONJUNTO_ESTRELLAS = { jersey: 14, pantalon: 8, complemento: 'capa' };
/**
 * La ropa de la caja del casino (1.80): se cambia por fichas (CAJA en hotel/veintiuna.js, con su precio) y no entra en
 * el orden de las misiones. Como la de las misiones, solo se lleva si se tiene.
 */
export const ROPA_CASINO = ['complemento:visera', 'pantalon:9', 'jersey:15', 'complemento:fedora', 'complemento:reloj-bolsillo', 'jersey:16'];
/** La ropa de las chisteras del casino (1.112): se cambia por sellos de partidas perfectas (PREMIOS_CHISTERAS en hotel/chisteras.js). */
export const ROPA_CHISTERAS = ['complemento:chistera-mago', 'complemento:varita'];
/** La ropa de estibador (1.86): se cambia por sellos en la pared de la Lonja (PARED en hotel/estiba.js). */
export const ROPA_ESTIBA = ['complemento:gorro-estibador', 'pantalon:10', 'jersey:17'];
/** La ropa de la ruleta del casino (1.109): puede tocar en el giro de la semana (RULETA en hotel/ruleta.js). */
export const ROPA_RULETA = ['jersey:22'];
/**
 * La ropa propia de la planta de ropa del almacén (1.105, decisión de Francisco del 10-11-2026): se compra con tickets en la
 * planta (la misma lista y los mismos precios que `piso_almacen_ropa` en el servidor). Solo se lleva si se tiene.
 */
export const ROPA_TIENDA = {
  'jersey:18': 30,
  'jersey:19': 30,
  'jersey:20': 26,
  'jersey:21': 30,
  'pantalon:11': 22,
  'pantalon:12': 20,
  'pantalon:13': 20,
  'complemento:panuelo': 14,
  'complemento:pompon': 16,
  'complemento:bandolera': 18,
};
const LISTS = { colorPelo: () => COLORES_PELO, jersey: () => JERSEYS, pantalon: () => PANTALONES, complemento: () => COMPLEMENTOS };
export const prendaKey = (key, value) => `${key}:${value}`;
export const isPrenda = (key, value) => [...PRENDAS, ...ROPA_CASINO, ...ROPA_ESTIBA, ...ROPA_RULETA, ...ROPA_CHISTERAS, ...Object.keys(ROPA_TIENDA)].includes(prendaKey(key, value));
/** De dónde sale una prenda que no tienes (para el aviso del armario). */
export const prendaOrigen = (key, value) => {
  if (ROPA_CASINO.includes(prendaKey(key, value))) return 'se cambia por fichas en la caja del casino';
  if (ROPA_RULETA.includes(prendaKey(key, value))) return 'puede tocar en la ruleta del casino';
  if (ROPA_CHISTERAS.includes(prendaKey(key, value))) return 'se cambia por sellos de las chisteras del casino';
  if (ROPA_TIENDA[prendaKey(key, value)]) return 'se compra con Libocoins en la planta de ropa del almacén';
  return ROPA_ESTIBA.includes(prendaKey(key, value)) ? 'era de la pared de la Lonja, cerrada por ahora' : 'se gana con las misiones del día';
};
/** El nombre de una prenda que se gana (para los avisos). */
export function prendaNombre(prenda) {
  const [key, raw] = prenda.split(':');
  const value = key === 'complemento' ? raw : Number(raw);
  const item = LISTS[key]?.().find((x) => x.id === value);
  if (!item) return prenda;
  const lower = item.nombre.toLowerCase();
  return key === 'jersey' ? `Jersey ${lower}` : key === 'pantalon' ? `Pantalón ${lower}` : key === 'colorPelo' ? `Pelo ${lower}` : item.nombre;
}
/** ¿Lleva algo que no tienes? (`prendas`: las que has ganado). */
export const usesLocked = (a, prendas) => Object.entries(a).some(([k, v]) => isPrenda(k, v) && !prendas.includes(prendaKey(k, v)));

export const DEFAULT_AVATAR = { piel: 1, pelo: 'melena', colorPelo: 1, jersey: 0, pantalon: 0, gafas: false, complemento: 'ninguno' };

const inRange = (v, list) => Number.isInteger(v) && v >= 0 && v < list.length;

/** El aspecto limpio, o null si no vale (lo mismo que comprueba el servidor). */
export function validateAvatar(a) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
  const keys = Object.keys(DEFAULT_AVATAR);
  if (Object.keys(a).some((k) => !keys.includes(k))) return null;
  const out = { ...DEFAULT_AVATAR, ...a };
  if (!inRange(out.piel, PIELES) || !PELOS.some((p) => p.id === out.pelo) || !inRange(out.colorPelo, COLORES_PELO)) return null;
  if (!inRange(out.jersey, JERSEYS) || !inRange(out.pantalon, PANTALONES) || typeof out.gafas !== 'boolean') return null;
  if (!COMPLEMENTOS.some((c) => c.id === out.complemento)) return null;
  return out;
}

// ── Formas ──
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const SHOES = [64, 50, 44];
const INK = [44, 30, 26];
const GLASS = [214, 228, 232];
const BLUSH = [232, 150, 130];

/** El pelo de cada peinado, sobre la cabeza (x ±0,25, fondo de -0,22 a 0,24, de 1,45 a 1,95). */
function hair(style, H) {
  const L = shade(H, 1.14);
  const cap = B(-0.27, -0.24, 1.86, 0.27, 0.26, 2.0, H);
  const fringe = B(-0.25, 0.24, 1.84, 0.25, 0.27, 1.9, L, { grain: 0 });
  const back = (z0) => B(-0.27, -0.25, z0, 0.27, -0.12, 1.95, H);
  // Los lados no pasan de las orejas: de tres cuartos taparían la cara
  const sides = (z0) => [B(-0.29, -0.24, z0, -0.24, 0.06, 1.95, H), B(0.24, -0.24, z0, 0.29, 0.06, 1.95, H)];
  switch (style) {
    case 'rapado':
      return [B(-0.255, -0.225, 1.9, 0.255, 0.245, 1.97, H, { grain: 0 }), B(-0.255, -0.225, 1.62, 0.255, -0.2, 1.95, H, { grain: 0 })];
    case 'corto':
      return [cap, fringe, back(1.62), B(-0.27, -0.24, 1.7, -0.24, 0.1, 1.95, H), B(0.24, -0.24, 1.7, 0.27, 0.1, 1.95, H)];
    case 'mono':
      return [cap, fringe, back(1.6), ...sides(1.72), B(-0.11, -0.3, 1.98, 0.11, -0.06, 2.2, L)];
    case 'rizos': {
      const out = [B(-0.31, -0.28, 1.8, 0.31, 0.27, 2.06, H), back(1.48), ...sides(1.5)];
      for (const [x, y, z] of [[-0.2, 0, 2.06], [0.05, 0, 2.08], [0.22, 0, 2.04], [-0.3, -0.12, 1.62], [0.3, -0.12, 1.66]]) out.push(B(x - 0.08, y - 0.12, z - 0.06, x + 0.08, y + 0.1, z + 0.06, L));
      out.push(B(-0.25, 0.24, 1.82, 0.25, 0.28, 1.9, L));
      return out;
    }
    case 'largo':
      return [cap, fringe, B(-0.28, -0.27, 1.0, 0.28, -0.13, 1.95, H), ...sides(1.2)];
    case 'melena':
    default:
      return [cap, fringe, back(1.5), ...sides(1.52)];
  }
}

/**
 * Cajas del personaje de pie, mirando a +y (el frente) y con el centro de los pies en (0, 0). `step`: 0, 1 o 2 (quieto
 * o una zancada a cada lado al andar).
 */
function standing(a, step = 0) {
  const skin = PIELES[a.piel].color;
  const top = JERSEYS[a.jersey].color;
  const { legs, sleeve, collar } = cut(a, skin, top);
  const H = COLORES_PELO[a.colorPelo].color;
  const s = step === 1 ? 0.09 : step === 2 ? -0.09 : 0;
  const out = [
    // Piernas y zapatos (al andar, una adelante y otra atrás)
    B(-0.2, -0.09 + s, 0.1, -0.03, 0.09 + s, 0.72, legs),
    B(0.03, -0.09 - s, 0.1, 0.2, 0.09 - s, 0.72, legs),
    B(-0.21, -0.09 + s, 0, -0.02, 0.14 + s, 0.12, SHOES, { grain: 0 }),
    B(0.02, -0.09 - s, 0, 0.21, 0.14 - s, 0.12, SHOES, { grain: 0 }),
    // Jersey de punto, con el cuello vuelto en un tono más claro
    B(-0.26, -0.14, 0.7, 0.26, 0.14, 1.42, top),
    B(-0.2, -0.1, 1.38, 0.2, 0.12, 1.47, collar, { grain: 0 }),
    // Brazos (se balancean al revés que las piernas) y manos
    B(-0.37, -0.09 - s, 0.86, -0.26, 0.09 - s, 1.4, sleeve),
    B(0.26, -0.09 + s, 0.86, 0.37, 0.09 + s, 1.4, sleeve),
    B(-0.36, -0.07 - s, 0.74, -0.27, 0.07 - s, 0.86, skin, { grain: 0 }),
    B(0.27, -0.07 + s, 0.74, 0.36, 0.07 + s, 0.86, skin, { grain: 0 }),
    ...starryTop(a, s),
    ...casinoTop(a, top),
    ...stripedTop(a, s),
    ...tiendaTop(a, top, s),
    ...varita(a, s),
    // El vestido: la falda de vuelo, hasta las rodillas
    ...(a.jersey === 16 ? [B(-0.3, -0.18, 0.42, 0.3, 0.18, 0.74, top), B(-0.31, -0.19, 0.42, 0.31, 0.19, 0.47, shade(top, 0.84)), ...sequins(0.19, [[-0.2, 0.6], [0.05, 0.52], [0.22, 0.64], [-0.06, 0.68]])] : []),
  ];
  return out.concat(head(a, skin, H));
}

const SHIRT = [240, 236, 226];
const SEQUIN = [[255, 226, 150], [255, 190, 200], [255, 246, 220]];

/**
 * Lo que cambia según la prenda (1.80): con el chaleco, mangas y cuello de camisa blanca; con el vestido, sin mangas,
 * escote y piernas al aire (el pantalón no se ve).
 */
function cut(a, skin, top) {
  if (a.jersey === 15) return { legs: PANTALONES[a.pantalon].color, sleeve: SHIRT, collar: SHIRT };
  if (a.jersey === 16) return { legs: shade(skin, 0.96), sleeve: skin, collar: skin };
  return { legs: PANTALONES[a.pantalon].color, sleeve: top, collar: shade(top, 1.12) };
}

/** Lentejuelas que se encienden de tarde, en el frente (a la profundidad `y`) y en los puntos `[x, z]`. */
const sequins = (y, at) => at.map(([x, z], k) => B(x - 0.025, y, z - 0.025, x + 0.025, y + 0.015, z + 0.025, SEQUIN[k % 3], { grain: 0, glow: true }));

/** El chaleco de crupier (camisa, pajarita y botones dorados) y el cuerpo del vestido, con sus lentejuelas. */
function casinoTop(a, top) {
  const f = { grain: 0 };
  if (a.jersey === 15)
    return [
      B(-0.08, 0.14, 1.1, 0.08, 0.152, 1.44, SHIRT, f),
      B(-0.11, 0.152, 1.33, -0.02, 0.17, 1.41, [36, 30, 36], f),
      B(0.02, 0.152, 1.33, 0.11, 0.17, 1.41, [36, 30, 36], f),
      B(-0.025, 0.152, 1.35, 0.025, 0.175, 1.39, [60, 50, 58], f),
      ...[1.0, 0.86].map((z) => B(-0.02, 0.14, z, 0.02, 0.158, z + 0.04, [232, 188, 90], f)),
      B(-0.26, 0.14, 0.7, 0.26, 0.15, 0.76, shade(top, 0.78), f),
    ];
  if (a.jersey === 16)
    return sequins(0.14, [[-0.17, 1.28], [0.12, 1.32], [-0.03, 1.16], [0.18, 1.06], [-0.2, 0.98], [0.04, 0.92], [-0.1, 0.8], [0.2, 0.78]]);
  return [];
}

const STRIPE = [44, 66, 108];
/** Las rayas marineras del jersey de estibador, por delante y en las mangas. */
function stripedTop(a, s = 0) {
  if (a.jersey !== 17) return [];
  const f = { grain: 0 };
  return [1.26, 1.12, 0.98, 0.84].flatMap((z) => [
    B(-0.26, 0.14, z, 0.26, 0.152, z + 0.055, STRIPE, f),
    B(-0.375, 0.09 - s, z, -0.255, 0.102 - s, z + 0.055, STRIPE, f),
    B(0.255, 0.09 + s, z, 0.375, 0.102 + s, z + 0.055, STRIPE, f),
  ]);
}

/**
 * 1.105 · Los dibujos de la ropa de la planta: trenzas de punto, cuadros de leñador, cárdigan con botones y rombos. Por
 * delante (y en las mangas, de pie). `sentado`: solo el frente.
 */
function tiendaTop(a, top, s = 0, sentado = false) {
  const f = { grain: 0 };
  const front = (x0, z0, x1, z1, c) => B(x0, 0.14, z0, x1, 0.152, z1, c, f);
  const mangas = (z0, z1, c) =>
    sentado ? [] : [B(-0.375, 0.09 - s, z0, -0.255, 0.102 - s, z1, c, f), B(0.255, 0.09 + s, z0, 0.375, 0.102 + s, z1, c, f)];
  if (a.jersey === 18) {
    const c = shade(top, 0.82);
    return [-0.16, 0, 0.16].flatMap((x) => [0.78, 0.94, 1.1, 1.26].map((z, k) => front(x - 0.03 + (k % 2) * 0.02, z, x + 0.01 + (k % 2) * 0.02, z + 0.1, c)));
  }
  if (a.jersey === 19) {
    const d = [52, 30, 34];
    return [
      ...[0.86, 1.06, 1.26].map((z) => front(-0.26, z, 0.26, z + 0.06, d)),
      ...[-0.16, 0.04].map((x) => front(x, 0.7, x + 0.06, 1.42, d)),
      ...mangas(1.06, 1.12, d),
      ...mangas(1.26, 1.32, d),
    ];
  }
  if (a.jersey === 20) {
    const boton = [236, 214, 160];
    return [front(-0.025, 0.7, 0.025, 1.42, shade(top, 0.78)), ...[1.3, 1.14, 0.98, 0.82].map((z) => front(0.035, z, 0.075, z + 0.04, boton)), ...mangas(0.86, 0.9, shade(top, 0.78))];
  }
  if (a.jersey === 22) {
    // El esmoquin: la camisa en uve, las solapas de raso negro, la pajarita dorada y dos botones
    const camisa = [240, 234, 222];
    const raso = [26, 24, 30];
    const oro = [226, 180, 80];
    return [
      front(-0.1, 1.36, 0.1, 1.44, camisa),
      front(-0.065, 1.26, 0.065, 1.36, camisa),
      front(-0.03, 1.16, 0.03, 1.26, camisa),
      B(-0.16, 0.14, 1.3, -0.1, 0.158, 1.44, raso, f),
      B(-0.12, 0.14, 1.18, -0.065, 0.158, 1.3, raso, f),
      B(-0.075, 0.14, 1.08, -0.03, 0.158, 1.18, raso, f),
      B(0.1, 0.14, 1.3, 0.16, 0.158, 1.44, raso, f),
      B(0.065, 0.14, 1.18, 0.12, 0.158, 1.3, raso, f),
      B(0.03, 0.14, 1.08, 0.075, 0.158, 1.18, raso, f),
      B(-0.09, 0.152, 1.37, -0.015, 0.17, 1.43, oro, f),
      B(0.015, 0.152, 1.37, 0.09, 0.17, 1.43, oro, f),
      B(-0.02, 0.152, 1.38, 0.02, 0.175, 1.42, shade(oro, 0.8), f),
      ...[0.98, 0.86].map((z) => front(-0.02, z, 0.02, z + 0.04, raso)),
      ...mangas(0.74, 0.8, raso),
    ];
  }
  if (a.jersey === 21) {
    const c = [230, 200, 120];
    return [
      ...[[-0.13, 1.2], [0.13, 1.2], [0, 1.02], [-0.13, 0.84], [0.13, 0.84]].flatMap(([x, z]) => [front(x - 0.05, z, x + 0.05, z + 0.03, c), front(x - 0.02, z - 0.035, x + 0.02, z + 0.065, c)]),
      ...mangas(1.1, 1.14, c),
    ];
  }
  return [];
}

const STAR = [255, 226, 140];
/** Las estrellitas del jersey «Noche estrellada» (en el pecho y las mangas; se encienden de tarde). */
function starryTop(a, s = 0) {
  if (a.jersey !== 14) return [];
  const g = { grain: 0, glow: true };
  return [[-0.16, 1.2], [0.1, 1.3], [-0.04, 1.02], [0.17, 0.92], [-0.19, 0.84]]
    .map(([x, z]) => B(x - 0.025, 0.14, z - 0.025, x + 0.025, 0.155, z + 0.025, STAR, g))
    .concat([B(-0.34, 0.09 - s, 1.12, -0.3, 0.1 - s, 1.16, STAR, g), B(0.3, 0.09 + s, 1.0, 0.34, 0.1 + s, 1.04, STAR, g)]);
}

/** La cabeza con la cara (ojos, mofletes, boca y, si las lleva, gafas redondas) y el pelo. */
function head(a, skin, H) {
  const out = [B(-0.25, -0.22, 1.45, 0.25, 0.24, 1.95, skin, { grain: 0, step: 0.025 })];
  const f = { grain: 0, step: 0.015 };
  for (const x of [-0.11, 0.11]) {
    if (a.gafas) {
      out.push(B(x - 0.085, 0.24, 1.6, x + 0.085, 0.262, 1.77, INK, f));
      out.push(B(x - 0.05, 0.24, 1.635, x + 0.05, 0.27, 1.735, GLASS, f));
    }
    out.push(B(x - 0.025, 0.24, 1.65, x + 0.025, 0.275, 1.72, INK, f));
  }
  if (a.gafas) out.push(B(-0.03, 0.24, 1.7, 0.03, 0.262, 1.72, INK, f));
  out.push(B(-0.2, 0.24, 1.56, -0.13, 0.262, 1.6, BLUSH, f), B(0.13, 0.24, 1.56, 0.2, 0.262, 1.6, BLUSH, f));
  out.push(B(-0.05, 0.24, 1.52, 0.05, 0.262, 1.545, [168, 82, 66], f));
  return out.concat(hair(a.pelo, H), extra(a.complemento));
}

/** 1.112 · La varita de mago, en alto en la mano derecha (de frente se lee): de ébano, con la punta de marfil y una chispa que se enciende de tarde. */
function varita(a, s = 0, sentado = false) {
  if (a.complemento !== 'varita') return [];
  const ebano = [30, 24, 30];
  const g = { grain: 0, glow: true };
  if (sentado) {
    return [B(0.27, 0.27, 0.9, 0.315, 0.315, 1.26, ebano, { grain: 0 }), B(0.265, 0.265, 1.26, 0.32, 0.32, 1.33, CREAM_WAND, { grain: 0 }), B(0.27, 0.27, 1.33, 0.315, 0.315, 1.38, STAR, g)];
  }
  return [
    B(0.295, 0.08 + s, 0.76, 0.34, 0.125 + s, 1.14, ebano, { grain: 0 }),
    B(0.29, 0.075 + s, 1.14, 0.345, 0.13 + s, 1.21, CREAM_WAND, { grain: 0 }),
    B(0.295, 0.08 + s, 1.21, 0.34, 0.125 + s, 1.26, STAR, g),
    B(0.27, 0.09 + s, 1.22, 0.365, 0.115 + s, 1.245, STAR, g),
  ];
}
const CREAM_WAND = [244, 236, 214];

/** Los complementos (§70), sobre la figura de pie. */
function extra(id) {
  const f = { grain: 0 };
  switch (id) {
    case 'bufanda': {
      const c = [170, 58, 52];
      return [B(-0.24, -0.16, 1.36, 0.24, 0.19, 1.52, c), B(0.06, 0.15, 1.02, 0.17, 0.21, 1.4, shade(c, 0.9)), B(0.06, 0.15, 0.98, 0.17, 0.21, 1.03, [226, 208, 172], f)];
    }
    case 'gorro': {
      const c = [96, 118, 150];
      return [B(-0.29, -0.27, 1.86, 0.29, 0.27, 2.1, c), B(-0.3, -0.28, 1.82, 0.3, 0.28, 1.9, shade(c, 1.15)), B(-0.07, -0.07, 2.1, 0.07, 0.07, 2.24, [232, 220, 196])];
    }
    case 'boina':
      return [B(-0.31, -0.29, 1.94, 0.31, 0.25, 2.06, [64, 54, 64]), B(-0.02, -0.02, 2.06, 0.02, 0.02, 2.1, [64, 54, 64], f)];
    case 'auriculares': {
      const band = [52, 50, 58];
      const cup = [200, 92, 80];
      return [B(-0.3, -0.05, 1.98, 0.3, 0.05, 2.06, band, f), B(-0.33, -0.05, 1.8, -0.29, 0.05, 2.0, band, f), B(0.29, -0.05, 1.8, 0.33, 0.05, 2.0, band, f), B(-0.35, -0.1, 1.6, -0.27, 0.1, 1.8, cup), B(0.27, -0.1, 1.6, 0.35, 0.1, 1.8, cup)];
    }
    case 'flor':
      return [B(0.18, 0.04, 1.84, 0.32, 0.18, 1.98, [232, 140, 160], f), B(0.23, 0.17, 1.89, 0.27, 0.19, 1.93, [236, 196, 92], f)];
    case 'sombrero': {
      const c = [222, 192, 120];
      return [B(-0.42, -0.4, 1.9, 0.42, 0.42, 1.95, c), B(-0.27, -0.25, 1.95, 0.27, 0.27, 2.14, shade(c, 1.06)), B(-0.28, -0.26, 1.95, 0.28, 0.28, 2.0, [176, 82, 66], f)];
    }
    case 'gorra': {
      const c = [236, 232, 222];
      return [B(-0.28, -0.26, 1.88, 0.28, 0.27, 2.08, c), B(-0.29, -0.27, 1.86, 0.29, 0.28, 1.92, [44, 52, 80]), B(-0.2, 0.27, 1.86, 0.2, 0.42, 1.9, [44, 52, 80], f), B(-0.04, 0.27, 1.96, 0.04, 0.29, 2.02, [214, 178, 80], f)];
    }
    case 'gorro-estibador': {
      // De lana gruesa y sin borla, con la vuelta bien ancha
      const c = [58, 74, 96];
      return [B(-0.28, -0.26, 1.9, 0.28, 0.27, 2.12, c), B(-0.3, -0.28, 1.84, 0.3, 0.29, 1.98, shade(c, 1.28))];
    }
    case 'visera': {
      // La visera verde de celuloide de los crupieres, con su cinta
      const c = [52, 140, 92];
      return [B(-0.27, -0.25, 1.86, 0.27, 0.26, 1.93, shade(c, 0.8), f), B(-0.24, 0.24, 1.84, 0.24, 0.48, 1.88, c, f), B(-0.2, 0.44, 1.84, 0.2, 0.5, 1.87, shade(c, 1.25), f)];
    }
    case 'fedora': {
      const c = [38, 34, 40];
      return [
        B(-0.42, -0.4, 1.9, 0.42, 0.42, 1.96, shade(c, 0.85)),
        B(-0.26, -0.24, 1.96, 0.26, 0.26, 2.13, c),
        B(-0.2, -0.18, 2.13, 0.2, 0.2, 2.16, shade(c, 1.15), f),
        B(-0.265, -0.245, 1.96, 0.265, 0.265, 2.03, [150, 40, 54], f),
        B(0.22, -0.02, 1.98, 0.29, 0.05, 2.12, [228, 186, 84], f),
      ];
    }
    // 1.105 · De la planta de ropa del almacén
    case 'panuelo': {
      const c = [196, 54, 62];
      const lunar = [246, 236, 220];
      return [
        B(-0.23, -0.15, 1.38, 0.23, 0.18, 1.48, c),
        B(-0.08, 0.15, 1.24, 0.08, 0.2, 1.4, shade(c, 0.9)),
        ...[[-0.15, 1.44], [0.12, 1.42], [0, 1.3]].map(([x, z]) => B(x - 0.02, 0.18, z - 0.02, x + 0.02, 0.205, z + 0.02, lunar, f)),
      ];
    }
    case 'pompon': {
      const c = [224, 132, 60];
      return [
        B(-0.27, -0.25, 1.82, 0.27, 0.27, 2.08, c),
        B(-0.275, -0.255, 1.82, 0.275, 0.275, 1.9, shade(c, 0.82), f),
        ...[-0.16, -0.02, 0.12].map((x) => B(x, 0.27, 1.92, x + 0.06, 0.28, 2.06, shade(c, 1.15), f)),
        B(-0.09, -0.08, 2.08, 0.09, 0.1, 2.24, [246, 236, 214]),
      ];
    }
    case 'bandolera': {
      const c = [126, 78, 46];
      return [
        // La correa, del hombro derecho a la cadera izquierda, y el bolso a un lado
        ...[0, 1, 2, 3, 4].map((k) => B(0.2 - k * 0.1, 0.14, 1.36 - k * 0.12, 0.28 - k * 0.1, 0.16, 1.42 - k * 0.12, c, f)),
        B(-0.26, 0.14, 0.7, -0.06, 0.2, 0.9, c),
        B(-0.265, 0.14, 0.83, -0.055, 0.205, 0.91, shade(c, 1.2), f),
        B(-0.18, 0.205, 0.82, -0.14, 0.215, 0.86, [228, 186, 84], f),
      ];
    }
    case 'reloj-bolsillo': {
      // 1.112 · El reloj dorado en el bolsillo del pecho, con su cadena hasta el ojal
      const oro = [226, 180, 80];
      return [
        ...[0, 1, 2, 3].map((k) => B(-0.06 + k * 0.05, 0.14, 1.04 - k * 0.025, -0.02 + k * 0.05, 0.165, 1.06 - k * 0.025, oro, f)),
        B(0.1, 0.14, 0.86, 0.22, 0.17, 0.98, oro, f),
        B(0.12, 0.17, 0.88, 0.2, 0.178, 0.96, [244, 236, 214], f),
        B(0.155, 0.178, 0.9, 0.165, 0.182, 0.94, [40, 34, 40], f),
        B(0.14, 0.14, 0.98, 0.18, 0.165, 1.01, oro, f),
      ];
    }
    case 'chistera-mago': {
      // 1.112 · Alta, de terciopelo añil, con su cinta morada y estrellas doradas que se encienden de tarde
      const c = [32, 28, 64];
      const g = { grain: 0, glow: true };
      return [
        B(-0.4, -0.38, 1.9, 0.4, 0.4, 1.95, shade(c, 0.8)),
        B(-0.25, -0.23, 1.95, 0.25, 0.25, 2.44, c),
        B(-0.255, -0.235, 1.97, 0.255, 0.255, 2.06, [118, 56, 170], f),
        B(-0.25, -0.23, 2.44, 0.25, 0.25, 2.47, shade(c, 1.25), f),
        ...[[-0.12, 2.16], [0.1, 2.26], [-0.02, 2.36], [0.15, 2.12]].map(([x, z]) => B(x - 0.025, 0.25, z - 0.025, x + 0.025, 0.262, z + 0.025, STAR, g)),
      ];
    }
    case 'capa': {
      // A la espalda, de los hombros a las rodillas, con el cierre dorado y estrellas que se encienden de tarde
      const c = [36, 42, 82];
      const g = { grain: 0, glow: true };
      return [
        B(-0.41, -0.24, 0.5, 0.41, -0.15, 1.44, c),
        B(-0.3, -0.18, 1.4, 0.3, 0.16, 1.48, shade(c, 1.2)),
        B(-0.05, 0.15, 1.36, 0.05, 0.18, 1.44, [240, 195, 90], f),
        ...[[-0.24, 1.2], [0.12, 1.05], [-0.06, 0.8], [0.25, 0.66], [-0.28, 0.6], [0.02, 1.3]].map(([x, z]) => B(x - 0.03, -0.26, z - 0.03, x + 0.03, -0.24, z + 0.03, STAR, g)),
      ];
    }
    default:
      return [];
  }
}

/** Sentado (en un asiento a la altura `h`): las piernas hacia delante y el resto apoyado en el asiento. */
function sitting(a, h) {
  const skin = PIELES[a.piel].color;
  const top = JERSEYS[a.jersey].color;
  const { legs, sleeve, collar } = cut(a, skin, top);
  const H = COLORES_PELO[a.colorPelo].color;
  const dz = h - 0.7;
  const up = (bx) => ({ ...bx, b: [bx.b[0], bx.b[1], bx.b[2] + dz, bx.b[3], bx.b[4], bx.b[5] + dz] });
  const thighs = [B(-0.2, -0.05, h, -0.03, 0.42, h + 0.17, legs), B(0.03, -0.05, h, 0.2, 0.42, h + 0.17, legs)];
  const shins = [B(-0.2, 0.32, Math.max(0.1, h - 0.6), -0.03, 0.46, h, legs), B(0.03, 0.32, Math.max(0.1, h - 0.6), 0.2, 0.46, h, legs)];
  const feet = [B(-0.21, 0.3, Math.max(0, h - 0.7), -0.02, 0.56, Math.max(0.12, h - 0.58), SHOES, { grain: 0 }), B(0.02, 0.3, Math.max(0, h - 0.7), 0.21, 0.56, Math.max(0.12, h - 0.58), SHOES, { grain: 0 })];
  const body = [
    B(-0.26, -0.14, 0.7, 0.26, 0.14, 1.42, top),
    B(-0.2, -0.1, 1.38, 0.2, 0.12, 1.47, collar, { grain: 0 }),
    // Brazos hacia las rodillas, con las manos encima
    B(-0.37, -0.09, 0.9, -0.26, 0.2, 1.4, sleeve),
    B(0.26, -0.09, 0.9, 0.37, 0.2, 1.4, sleeve),
    B(-0.34, 0.18, 0.86, -0.24, 0.32, 0.96, skin, { grain: 0 }),
    B(0.24, 0.18, 0.86, 0.34, 0.32, 0.96, skin, { grain: 0 }),
    ...starryTop(a),
    ...casinoTop(a, top),
    ...tiendaTop(a, top, 0, true),
    ...varita(a, 0, true),
    ...head(a, skin, H),
  ].map(up);
  // Sentada con el vestido, la falda cubre los muslos
  const skirt = a.jersey === 16 ? [B(-0.27, -0.1, h, 0.27, 0.36, h + 0.22, top), ...sequins(0.36, [[-0.14, h + 0.12], [0.12, h + 0.08]])] : [];
  return [...feet, ...shins, ...thighs, ...skirt, ...body];
}

/** Tumbado boca arriba (en la cama, a la altura `h`): la figura de pie, acostada con la cabeza hacia -y. */
function lying(a, h) {
  return standing(a).map((bx) => {
    const [x0, y0, z0, x1, y1, z1] = bx.b;
    // z (de los pies a la cabeza) pasa a ser -y; y (de la espalda a la cara) pasa a ser z
    return { ...bx, b: [x0, 2.0 - z1, h + (y0 + 0.28) * 0.7, x1, 2.0 - z0, h + (y1 + 0.28) * 0.7] };
  });
}

/** Gira cajas locales (frente a +y) un número de cuartos: 0 → +y, 1 → -x, 2 → -y, 3 → +x (como los muebles). */
// Un libro abierto en las manos, para quien lee sentado (la sala de lectura del hotel): tapas fuera, páginas hacia la cara
function bookInHands(h, color) {
  const dz = h - 0.7;
  return [B(-0.24, 0.32, 0.92 + dz, 0.24, 0.37, 1.24 + dz, color, { grain: 0 }), B(-0.21, 0.28, 0.94 + dz, 0.21, 0.32, 1.22 + dz, [226, 214, 186], { grain: 0 })];
}

function turn(boxes, rot) {
  const f = [(x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x]][rot & 3];
  return boxes.map((bx) => {
    const [x0, y0, z0, x1, y1, z1] = bx.b;
    const p = f(x0, y0);
    const q = f(x1, y1);
    return { ...bx, b: [Math.min(p[0], q[0]), Math.min(p[1], q[1]), z0, Math.max(p[0], q[0]), Math.max(p[1], q[1]), z1] };
  });
}

/**
 * Cajas del personaje en el mundo. `state`: { x, y, facing (0..3), pose: 'stand' | 'walk' | 'sit' | 'lie', step, h }.
 */
export function actorBoxes(avatar, state) {
  let local;
  if (state.pose === 'sit') local = state.libro ? [...sitting(avatar, state.h), ...bookInHands(state.h, state.libro)] : sitting(avatar, state.h);
  else if (state.pose === 'lie') local = lying(avatar, state.h);
  else local = standing(avatar, state.pose === 'walk' ? state.step : 0);
  return turn(local, state.facing).map((bx) => ({ ...bx, b: [bx.b[0] + state.x, bx.b[1] + state.y, bx.b[2], bx.b[3] + state.x, bx.b[4] + state.y, bx.b[5]] }));
}

// ── Asientos ──
// Dónde se sienta cada cosa, en coordenadas del mueble sin girar (frente a +y), y a qué altura; la cama, tumbado
const SEATS = {
  silla: { at: [0.5, 0.5], h: 0.82 },
  sillon: { at: [1, 1.05], h: 0.92 },
  'sillon-capa': { at: [1, 1.05], h: 0.92 },
  // 1.149 · Los asientos de las colecciones del ala nueva del almacén
  orejero: { at: [1, 1.15], h: 0.82 },
  'banco-forja': { at: [1, 0.5], h: 0.7 },
  'nido-lectura': { at: [1, 1.1], h: 0.44 },
  'chester-terciopelo': { at: [1.5, 1.1], h: 0.82 },
  // 1.206 · El sofá rehecho (sofa.js): su asiento, más bajo
  sofa: { at: [1.5, 1.1], h: 0.8 },
  banco: { at: [1, 0.5], h: 0.7 },
  puf: { at: [0.5, 0.5], h: 0.58 },
  mecedora: { at: [0.5, 0.55], h: 0.74 },
  cama: { at: [1.5, 0.5], h: 1.0, lie: true },
};
// Hacia dónde mira un mueble girado (el frente de cada giro, en la misma clave que `facing`)
const FRONT = [0, 1, 2, 3];

export const isSeat = (id) => Boolean(SEATS[id]);

/** Dónde queda el personaje en un asiento: { x, y, h, facing, pose } en el mundo. */
export function seatOf(item) {
  const seat = SEATS[item.id];
  const cat = catalogItem(item.id);
  if (!seat || !cat) return null;
  const [lx, ly] = seat.at;
  const { w, d } = cat;
  let x = lx;
  let y = ly;
  if (item.rot === 1) [x, y] = [d - ly, lx];
  else if (item.rot === 2) [x, y] = [w - lx, d - ly];
  else if (item.rot === 3) [x, y] = [ly, w - lx];
  return { x: item.x + x, y: item.y + y, h: seat.h, facing: FRONT[item.rot ?? 0], pose: seat.lie ? 'lie' : 'sit' };
}

// ── Caminos por el suelo ──
/** Celdas ocupadas por muebles de suelo (las alfombras, lo de encima y lo de la pared no estorban). */
export function blockedCells(room) {
  // 1.197 · Con obras el piso es más grande: la cuadrícula lleva sus medidas (`w`, `d`)
  const M = medidas(room);
  const grid = Object.assign(new Uint8Array(M.w * M.d), { w: M.w, d: M.d });
  for (const item of room.items) {
    if (catalogItem(item.id)?.capa !== 'suelo') continue;
    const r = rectOf(item);
    for (let y = r.y0; y < r.y1; y += 1) for (let x = r.x0; x < r.x1; x += 1) grid[y * M.w + x] = 1;
  }
  return grid;
}

/** Las medidas de una cuadrícula (las de `blockedCells`; una hecha a mano, las de un piso sin obras). */
const ladoGrid = (grid) => ({ w: grid.w ?? ROOM.w, d: grid.d ?? ROOM.d });
const inGrid = (grid, x, y) => x >= 0 && y >= 0 && x < ladoGrid(grid).w && y < ladoGrid(grid).d;

/** La celda libre más cercana a (x, y), o null si no queda ninguna. */
export function nearestFree(grid, x, y) {
  const G = ladoGrid(grid);
  let best = null;
  let bestD = Infinity;
  for (let cy = 0; cy < G.d; cy += 1)
    for (let cx = 0; cx < G.w; cx += 1) {
      if (grid[cy * G.w + cx]) continue;
      const d = Math.hypot(cx + 0.5 - x, cy + 0.5 - y);
      if (d < bestD) {
        bestD = d;
        best = { x: cx, y: cy };
      }
    }
  return best;
}

/**
 * Camino de celda en celda (en diagonal solo si las dos de los lados están libres) de `from` a `to`. Devuelve la lista
 * de celdas sin la de salida, o null si no se llega.
 */
export function findPath(grid, from, to) {
  const G = ladoGrid(grid);
  if (!inGrid(grid, to.x, to.y) || grid[to.y * G.w + to.x]) return null;
  const key = (x, y) => y * G.w + x;
  const prev = new Int16Array(G.w * G.d).fill(-1);
  const start = key(from.x, from.y);
  prev[start] = start;
  const queue = [start];
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (queue.length) {
    const k = queue.shift();
    const x = k % G.w;
    const y = (k / G.w) | 0;
    if (x === to.x && y === to.y) break;
    for (const [dx, dy] of steps) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inGrid(grid, nx, ny) || grid[key(nx, ny)] || prev[key(nx, ny)] !== -1) continue;
      if (dx && dy && (grid[key(nx, y)] || grid[key(x, ny)])) continue;
      prev[key(nx, ny)] = k;
      queue.push(key(nx, ny));
    }
  }
  const end = key(to.x, to.y);
  if (prev[end] === -1) return null;
  const path = [];
  for (let k = end; k !== start; k = prev[k]) path.unshift({ x: k % G.w, y: (k / G.w) | 0 });
  return path;
}

/** Desde qué celda libre se llega a un mueble (la de delante si se puede; si no, cualquiera pegada a él). */
export function approachCell(grid, item, from) {
  const r = rectOf(item);
  const seat = seatOf(item);
  const cands = [];
  for (let y = r.y0 - 1; y <= r.y1; y += 1)
    for (let x = r.x0 - 1; x <= r.x1; x += 1) {
      const edge = x === r.x0 - 1 || x === r.x1 || y === r.y0 - 1 || y === r.y1;
      if (!edge || !inGrid(grid, x, y) || grid[y * ladoGrid(grid).w + x]) continue;
      const corner = (x === r.x0 - 1 || x === r.x1) && (y === r.y0 - 1 || y === r.y1);
      if (corner) continue;
      const aim = seat ?? { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 };
      cands.push({ x, y, d: Math.hypot(x + 0.5 - aim.x, y + 0.5 - aim.y) + (from ? Math.hypot(x - from.x, y - from.y) * 0.05 : 0) });
    }
  cands.sort((p, q) => p.d - q.d);
  return cands;
}

/** Hacia dónde mira quien va de (x0, y0) a (x1, y1). */
export function facingOf(dx, dy, current = 0) {
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return current;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 3 : 1;
  return dy > 0 ? 0 : 2;
}
