// 1.172 · Las vitrinas de las miniaturas (docs/qa/miniaturas-cola.md §6). Francisco, 29-11-2026: «que las miniaturas tengan un
// lugar fisico donde poder verse, y que puedas tener expositores o estantes para poder verlas en tu habitación»; eligió «Vitrina
// que las enseña» y «Uno gratis, más a la venta». Cada expositor enseña solo todas tus miniaturas, en baldas iluminadas y en el
// orden de la cola (librería, casa, barco y, desde la 1.177, la torre del dragón, que ocupa dos celdas, y el bar del sótano), tal
// como van; las que aún no has empezado esperan tapadas con un paño. Tres modelos:
// la vitrina de cristal (la gratis, que llega con tu primera pieza), el aparador bajo y la torre (a la venta en el almacén).
// Lo que enseña es de quien vive en el piso: el tuyo, por las fases que tienes (miniatura.js), y en una visita, las de quien te
// recibe (`verVitrinaDe`). Las mismas reglas que furniture.js: cajas en coordenadas locales, el frente en y = d y z hacia arriba.
// No hay cristal por delante (las cajas no son transparentes): el marco, los cantos claros y dos brillos lo dibujan.
import { CATALOG } from './catalog';
import { libreriaMiniatura } from './miniaturaLibreria';
import { casaVictorianaMiniatura } from './miniaturaVictoriana';
import { barcoBotellaMiniatura } from './miniaturaBarco';
import { torreDragonMiniatura } from './miniaturaDragon';
import { barSotanoMiniatura } from './miniaturaBar';
import { COLA, faseDe, miniaturaActual, serieDe } from './miniatura';
import { EXPOSITORES } from './expositores';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const TERCIOPELO = [58, 88, 70];
const LATON = [204, 162, 74];
const VIDRIO = [200, 228, 226];
const BRILLO = [246, 252, 250];
const LUZ = [255, 226, 160];
const PANO = [214, 200, 176];

/** Los expositores, por id. */
export const VITRINAS = EXPOSITORES;
export const esVitrina = (id) => VITRINAS.includes(id);

const DIBUJO = { libreria: libreriaMiniatura, victoriana: casaVictorianaMiniatura, barco: barcoBotellaMiniatura, dragon: torreDragonMiniatura, bar: barSotanoMiniatura };

/** 1.177 · Lo que ocupa de ancho una miniatura de la cola, en celdas: la torre del dragón, dos (2 × 1); las demás, una. */
export const anchoMiniatura = (serie) => CATALOG.find((c) => c.serie === serie)?.w ?? 1;
// La altura de cada miniatura acabada en su celda (z hacia arriba), para encogerla lo justo y que quepa en su balda
const ALTOS = new Map();
function altoDe(serie) {
  if (!ALTOS.has(serie)) {
    const c = CATALOG.find((x) => x.serie === serie && x.miniatura === 6);
    const cajas = c && DIBUJO[serie] ? DIBUJO[serie](c.tonos?.[0], 6) : [];
    ALTOS.set(serie, cajas.length ? Math.max(0.3, ...cajas.map((b) => b.b[5])) : 1);
  }
  return ALTOS.get(serie);
}
/** La escala de la miniatura de `serie` en un hueco de `ancho` × `alto`, sin pasar de `max`. */
const cabe = (serie, ancho, alto, max) => Math.min(max, ancho / anchoMiniatura(serie), alto / altoDe(serie));

/**
 * 1.177 · Una caja de una miniatura (en su celda, de 0 a su ancho) llevada a su balda: centro (cx, cy), altura de la peana z,
 * escala s y ancho w en celdas. La usan las baldas y la pieza que vuela de su caja a la vitrina (interior3d.js).
 */
export function aBalda(box, { cx, cy, z, s, w = 1 }) {
  const [x0, y0, z0, x1, y1, z1] = box.b;
  return { ...box, b: [cx + (x0 - w / 2) * s, cy + (y0 - 0.5) * s, z + z0 * s, cx + (x1 - w / 2) * s, cy + (y1 - 0.5) * s, z + z1 * s] };
}

// Lo que enseñan las vitrinas: null, las tuyas; una lista, las de quien te recibe en su piso
let ajenas = null;
/** En una visita, las fases de quien vive allí (una lista de ids); con null, vuelven a ser las tuyas. */
export function verVitrinaDe(ids) {
  ajenas = Array.isArray(ids) ? ids.filter((id) => serieDe(id)) : null;
}
// 1.172 · Las tuyas, sin las piezas que aún esperan en su caja (paquetesMiniatura.js): null, todas las que tienes
let propias = null;
/** En tu piso, las fases que se ven mientras hay cajas por abrir (una lista de ids); con null, todas las que tienes. */
export function vitrinaALaVista(ids) {
  propias = Array.isArray(ids) ? ids.filter((id) => serieDe(id)) : null;
}
/** Las fases que enseñan ahora mismo las vitrinas, una por serie empezada. */
export const enVitrina = () => ajenas ?? propias ?? miniaturaActual();
/** Para la caché de la geometría: cambia cuando cambia lo que enseñan. */
export const claveVitrina = () => enVitrina().slice().sort().join(',');

// 1.192 · Cada miniatura, en un solo expositor (expositores.js): en el piso que se dibuja, qué expositor enseña cada una (Map
// serie → uid) y cuál se está dibujando ahora. Sin reparto (el Gabinete, las fichas de Decorar), todos enseñan todo.
let reparto = null;
let dibujando = null;
/** El reparto del piso que se va a dibujar (repartoResuelto de expositores.js); null, todos enseñan todo. */
export function repartoDeExpositores(mapa) {
  reparto = mapa instanceof Map && mapa.size ? mapa : null;
}
/** Lo que se dibuja dentro de «fn» es el expositor «uid» del piso: solo enseña sus miniaturas. */
export function conExpositor(uid, fn) {
  const antes = dibujando;
  dibujando = uid;
  try {
    return fn();
  } finally {
    dibujando = antes;
  }
}
/** Para la caché de la geometría: qué miniaturas enseña el expositor «uid». */
export const claveExpositor = (uid) => (reparto ? COLA.filter((c) => reparto.get(c.serie) === uid).map((c) => c.serie).join('+') || '-' : '*');

/** 1.176 · Las miniaturas acabadas (su última fase), una por serie de la cola: lo que enseña el Gabinete del almacén. */
export const ACABADAS = COLA.map((c) => CATALOG.find((x) => x.serie === c.serie && x.miniatura === 6)?.id).filter(Boolean);
/** 1.176 · Lo que se dibuja dentro de `fn` (un expositor, su miniatura de la ficha) enseña todas las miniaturas acabadas. */
export function comoEscaparate(fn) {
  const antes = ajenas;
  ajenas = ACABADAS;
  try {
    return fn();
  } finally {
    ajenas = antes;
  }
}
/** 1.176 · Las cajas de la miniatura acabada de `serie`, en su celda (de 0 a su ancho, z hacia arriba), para la vitrina grande. */
export function miniaturaAcabada(serie) {
  const id = ACABADAS.find((x) => serieDe(x) === serie);
  const tono = CATALOG.find((c) => c.id === id)?.tonos?.[0];
  return id && DIBUJO[serie] ? DIBUJO[serie](tono, faseDe(id)) : [];
}

/**
 * Las fases que tiene una cuenta con `piezas` montadas en total (0 a 30): una por miniatura empezada, en el orden de la cola.
 * Desde la 1.195, `piezas` puede ser lo que lleva de cada una ({ libreria: 6, bar: 2… }, de piso_visita): solo las de vitrina.
 */
export function fasesDePiezas(piezas) {
  if (piezas && typeof piezas === 'object') {
    return COLA.flatMap((c) => {
      const fase = Math.min(6, Math.floor(Number(piezas[c.serie]) || 0));
      const id = fase >= 1 ? CATALOG.find((x) => x.serie === c.serie && x.miniatura === fase)?.id : null;
      return id ? [id] : [];
    });
  }
  const n = Math.max(0, Math.min(COLA.length * 6, Math.floor(Number(piezas) || 0)));
  const out = [];
  for (const [k, c] of COLA.entries()) {
    const fase = Math.min(6, n - k * 6);
    if (fase < 1) break;
    const id = CATALOG.find((x) => x.serie === c.serie && x.miniatura === fase)?.id;
    if (id) out.push(id);
  }
  return out;
}

/** Una miniatura de la cola en su sitio de un expositor ({ serie, cx, cy, z, s }); si no la tienes, su peana tapada. */
function enBalda(out, sitio) {
  const { serie, cx, cy, z, s } = sitio;
  // 1.192 · Vive en otro expositor: aquí su sitio se queda vacío
  if (dibujando != null && reparto && reparto.get(serie) !== dibujando) return;
  const w = anchoMiniatura(serie);
  const id = enVitrina().find((x) => serieDe(x) === serie);
  if (!id) {
    // Tapada con un paño: aquí irá cuando la empieces
    const h = s * 0.5;
    const ax = s * (0.32 + (w - 1) * 0.5);
    out.push(B(cx - ax, cy - s * 0.32, z, cx + ax, cy + s * 0.32, z + 0.03, shade(LATON, 0.8), P));
    out.push(B(cx - ax + s * 0.02, cy - s * 0.3, z + 0.03, cx + ax - s * 0.02, cy + s * 0.3, z + h, PANO), B(cx - ax + s * 0.08, cy - s * 0.24, z + h, cx + ax - s * 0.08, cy + s * 0.24, z + h + 0.04, shade(PANO, 1.05)));
    out.push(B(cx - ax + s * 0.01, cy + s * 0.3, z + h * 0.35, cx + ax - s * 0.01, cy + s * 0.305, z + h * 0.4, shade(PANO, 0.85), P));
    return;
  }
  const tono = CATALOG.find((c) => c.id === id)?.tonos?.[0];
  for (const box of DIBUJO[serie](tono, faseDe(id))) out.push(aBalda(box, { ...sitio, w }));
}

/** El marco de una caja de cristal de (x0, y0, z0) a (x1, y1, z1), con el fondo de terciopelo, los cantos y la luz de arriba. */
function urna(out, T, x0, y0, z0, x1, y1, z1, { fondo = true } = {}) {
  const m = 0.035;
  if (fondo) out.push(B(x0 + m, y0, z0, x1 - m, y0 + 0.02, z1, TERCIOPELO));
  // Los cuatro montantes y los travesaños, de madera
  for (const [a, b] of [
    [x0, y0],
    [x1 - m, y0],
    [x0, y1 - m],
    [x1 - m, y1 - m],
  ])
    out.push(B(a, b, z0, a + m, b + m, z1, T));
  out.push(B(x0, y1 - m, z1 - m, x1, y1, z1, T), B(x0, y0, z1 - m, x1, y0 + m, z1, T), B(x0, y0, z1 - m, x0 + m, y1, z1, T), B(x1 - m, y0, z1 - m, x1, y1, z1, T));
  // Los cristales de los lados y sus cantos claros
  out.push(B(x0 + 0.004, y0 + m, z0, x0 + 0.012, y1 - m, z1 - m, VIDRIO, P), B(x1 - 0.012, y0 + m, z0, x1 - 0.004, y1 - m, z1 - m, VIDRIO, P));
  out.push(B(x0 + m, y1 - 0.008, z1 - m - 0.006, x1 - m, y1 - 0.002, z1 - m, BRILLO, P), B(x0 + m, y1 - 0.008, z0, x1 - m, y1 - 0.002, z0 + 0.006, BRILLO, P));
  // Dos brillos en diagonal por delante (el cristal del frente)
  const w = x1 - x0;
  const h = z1 - z0;
  for (let k = 0; k < 5; k += 1) {
    out.push(B(x0 + w * (0.08 + k * 0.03), y1 - 0.004, z1 - h * (0.12 + k * 0.07), x0 + w * (0.1 + k * 0.03), y1 - 0.002, z1 - h * (0.06 + k * 0.07), BRILLO, P));
    if (k < 3) out.push(B(x0 + w * (0.17 + k * 0.03), y1 - 0.004, z1 - h * (0.12 + k * 0.07), x0 + w * (0.18 + k * 0.03), y1 - 0.002, z1 - h * (0.09 + k * 0.07), BRILLO, P));
  }
  // La tira de luz cálida bajo el techo de la urna, que se enciende de tarde
  out.push(B(x0 + m + 0.02, y0 + 0.06, z1 - m - 0.014, x1 - m - 0.02, y1 - 0.08, z1 - m - 0.004, LUZ, G));
}

/** La placa de latón de una balda. */
const placa = (out, cx, y, z) =>
  out.push(B(cx - 0.09, y - 0.004, z, cx + 0.09, y + 0.004, z + 0.035, LATON, P), B(cx - 0.07, y + 0.004, z + 0.012, cx + 0.07, y + 0.006, z + 0.022, shade(LATON, 0.7), P));

// 1.177 · Dónde va cada miniatura de la cola en cada expositor. La vitrina de cristal tiene tres baldas: en las dos de abajo, dos
// miniaturas cada una, y arriba, sola, la torre del dragón (que ocupa dos celdas). El aparador, las tres primeras en fila en su
// urna baja y, en un cuerpo alto de vitrina encima, la torre y el bar. La torre, un piso por miniatura, cinco en total.
const BALDAS_VITRINA = [0.3, 1.22, 2.14, 3.06];
const FILAS_VITRINA = [['libreria', 'victoriana'], ['barco', 'bar'], ['dragon']];
const ALTA_APARADOR = { z0: 1.73, z1: 2.65, corte: 1.94 };
const PISO_TORRE = 0.66;
const pisoTorre = (k) => 0.32 + k * PISO_TORRE;
let SITIOS = null;
function sitios() {
  if (SITIOS) return SITIOS;
  const vitrina = FILAS_VITRINA.flatMap((fila, k) => {
    const z = BALDAS_VITRINA[k] + 0.025;
    const alto = BALDAS_VITRINA[k + 1] - z - 0.04;
    const ancho = 1.8 / fila.length;
    return fila.map((serie, i) => ({ serie, cx: 0.1 + ancho * (i + 0.5), cy: 0.5, z, s: cabe(serie, ancho - 0.1, alto, 0.7) }));
  });
  const { z0, z1, corte } = ALTA_APARADOR;
  const aparador = [
    ...['libreria', 'victoriana', 'barco'].map((serie, k) => ({ serie, cx: 0.55 + k * 0.95, cy: 0.5, z: 0.745, s: cabe(serie, 0.85, 0.855, 0.7) })),
    { serie: 'dragon', cx: (0.06 + corte) / 2, cy: 0.5, z: z0 + 0.025, s: cabe('dragon', corte - 0.06 - 0.1, z1 - z0 - 0.065, 0.7) },
    { serie: 'bar', cx: (corte + 2.94) / 2, cy: 0.5, z: z0 + 0.025, s: cabe('bar', 2.94 - corte - 0.1, z1 - z0 - 0.065, 0.7) },
  ];
  const torre = COLA.map((c, k) => ({ serie: c.serie, cx: 0.5, cy: 0.5, z: pisoTorre(k) + 0.025, s: cabe(c.serie, 0.8, PISO_TORRE - 0.095, 0.62) }));
  SITIOS = { 'vitrina-miniaturas': vitrina, 'aparador-miniaturas': aparador, 'torre-miniaturas': torre };
  return SITIOS;
}
/** 1.177 · Los sitios del expositor `id` ([{ serie, cx, cy, z, s }], una por miniatura de la cola), o [] si no es un expositor. */
export const sitiosDe = (id) => sitios()[id] ?? [];

/** La vitrina de cristal (2 × 1): tres baldas iluminadas, con zócalo, cornisa y patas de latón. */
function vitrina(T) {
  const out = [];
  const oscuro = shade(T, 0.75);
  out.push(B(0.08, 0.1, 0, 1.92, 0.9, 0.06, oscuro), B(0.04, 0.06, 0.06, 1.96, 0.94, 0.3, T), B(0.04, 0.94, 0.12, 1.96, 0.95, 0.24, shade(T, 1.12), P));
  for (const x of [0.1, 1.9]) out.push(B(x - 0.04, 0.12, 0, x + 0.04, 0.2, 0.06, LATON), B(x - 0.04, 0.8, 0, x + 0.04, 0.88, 0.06, LATON));
  const baldas = BALDAS_VITRINA;
  for (let k = 0; k < baldas.length - 1; k += 1) {
    const z0 = baldas[k];
    urna(out, T, 0.06, 0.08, z0, 1.94, 0.92, baldas[k + 1], { fondo: true });
    out.push(B(0.06, 0.08, z0, 1.94, 0.92, z0 + 0.025, shade(T, 0.9)));
  }
  for (const sitio of sitiosDe('vitrina-miniaturas')) {
    enBalda(out, sitio);
    placa(out, sitio.cx, 0.925, sitio.z + 0.005);
  }
  // La cornisa y su remate
  out.push(B(0.02, 0.04, 3.06, 1.98, 0.96, 3.14, T), B(0, 0.02, 3.14, 2, 0.98, 3.18, shade(T, 1.1)), B(0.7, 0.4, 3.18, 1.3, 0.6, 3.26, T), B(0.95, 0.45, 3.26, 1.05, 0.55, 3.32, LATON, P));
  return out;
}

/**
 * El aparador (3 × 1): un mueble bajo con puertas y, encima, una urna larga con las tres primeras miniaturas en fila; desde la
 * 1.177, sobre ella, un cuerpo alto de vitrina con la torre del dragón y el bar del sótano.
 */
function aparador(T) {
  const out = [];
  const oscuro = shade(T, 0.78);
  out.push(B(0.06, 0.1, 0, 2.94, 0.9, 0.08, oscuro), B(0.02, 0.06, 0.08, 2.98, 0.94, 0.66, T), B(0, 0.04, 0.66, 3, 0.96, 0.72, shade(T, 1.1)));
  // Tres puertas con su cuarterón y su tirador
  for (const x of [0.08, 1.04, 2]) {
    out.push(B(x, 0.94, 0.14, x + 0.92, 0.955, 0.6, shade(T, 1.06), P), B(x + 0.1, 0.955, 0.22, x + 0.82, 0.962, 0.52, shade(T, 0.92), P));
    out.push(B(x + 0.43, 0.962, 0.34, x + 0.49, 0.975, 0.4, LATON, P));
  }
  urna(out, T, 0.06, 0.1, 0.72, 2.94, 0.9, 1.64, { fondo: true });
  out.push(B(0.06, 0.1, 0.72, 2.94, 0.9, 0.745, TERCIOPELO));
  const { z0, z1, corte } = ALTA_APARADOR;
  const [abajo, arriba] = [sitiosDe('aparador-miniaturas').filter((x) => x.z < z0), sitiosDe('aparador-miniaturas').filter((x) => x.z >= z0)];
  for (const [k, sitio] of abajo.entries()) {
    enBalda(out, sitio);
    placa(out, sitio.cx, 0.905, 0.75);
    if (k) out.push(B(sitio.cx - 0.49, 0.12, 0.745, sitio.cx - 0.46, 0.88, 1.6, shade(T, 0.9)));
  }
  out.push(B(0.04, 0.08, 1.64, 2.96, 0.92, 1.7, T), B(0.02, 0.06, 1.7, 2.98, 0.94, z0, shade(T, 1.1)));
  // El cuerpo alto: otra urna, con su paño de terciopelo y un montante entre la torre y el bar
  urna(out, T, 0.06, 0.1, z0, 2.94, 0.9, z1, { fondo: true });
  out.push(B(0.06, 0.1, z0, 2.94, 0.9, z0 + 0.025, TERCIOPELO), B(corte - 0.015, 0.12, z0 + 0.025, corte + 0.015, 0.88, z1 - 0.04, shade(T, 0.9)));
  for (const sitio of arriba) {
    enBalda(out, sitio);
    placa(out, sitio.cx, 0.905, z0 + 0.03);
  }
  out.push(B(0.04, 0.08, z1, 2.96, 0.92, z1 + 0.06, T), B(0.02, 0.06, z1 + 0.06, 2.98, 0.94, z1 + 0.09, shade(T, 1.1)));
  out.push(B(1.3, 0.4, z1 + 0.09, 1.7, 0.6, z1 + 0.15, T), B(1.45, 0.45, z1 + 0.15, 1.55, 0.55, z1 + 0.21, LATON, P));
  return out;
}

/** La torre (1 × 1): una columna de urnas cuadradas, una por miniatura y una sobre otra, con anillos de latón. */
function torre(T) {
  const out = [];
  out.push(B(0.12, 0.12, 0, 0.88, 0.88, 0.08, shade(T, 0.75)), B(0.08, 0.08, 0.08, 0.92, 0.92, 0.28, T), B(0.06, 0.06, 0.28, 0.94, 0.94, 0.32, LATON, P));
  const lista = sitiosDe('torre-miniaturas');
  for (const [k, sitio] of lista.entries()) {
    const z0 = pisoTorre(k);
    const z1 = pisoTorre(k + 1);
    urna(out, T, 0.08, 0.08, z0, 0.92, 0.92, z1 - 0.04, { fondo: true });
    out.push(B(0.08, 0.08, z0, 0.92, 0.92, z0 + 0.025, shade(T, 0.9)));
    enBalda(out, sitio);
    out.push(B(0.06, 0.06, z1 - 0.04, 0.94, 0.94, z1, LATON, P));
  }
  const top = pisoTorre(lista.length);
  out.push(B(0.1, 0.1, top, 0.9, 0.9, top + 0.06, T), B(0.3, 0.3, top + 0.06, 0.7, 0.7, top + 0.14, T), B(0.44, 0.44, top + 0.14, 0.56, 0.56, top + 0.24, LATON, P));
  return out;
}

/** El sitio de la miniatura de `serie` en el expositor `id`, o null. */
const sitioDe = (id, serie) => sitiosDe(id).find((x) => x.serie === serie) ?? null;

/**
 * 1.172 · Dónde va la miniatura de `serie` en el expositor `id` (el centro de su balda, en coordenadas locales: x, y y z
 * hacia arriba, sin girar), para que la cámara se acerque a ella al colocar una pieza. Sin expositor, el centro de su celda.
 */
export function sitioEnVitrina(id, serie) {
  const x = sitioDe(id, serie);
  if (!x) return [0.5, 0.5, 0.3];
  return [x.cx, x.cy, x.z + (x.s * altoDe(serie)) / 2];
}

/**
 * 1.172 · Cómo pone el expositor `id` la miniatura de `serie` en su balda (como `enBalda`, para `aBalda`): centro (cx, cy),
 * altura de la peana, escala y ancho en celdas. Para que la pieza de una caja vuele hasta su sitio exacto en la vitrina
 * (caja3d.js). Sin expositor, null.
 */
export function colocacionEnVitrina(id, serie) {
  if (!esVitrina(id)) return null;
  const x = sitioDe(id, serie);
  return x ? { cx: x.cx, cy: x.cy, z: x.z, s: x.s, w: anchoMiniatura(serie) } : { cx: 0.5, cy: 0.5, z: 0.3, s: 0.5, w: 1 };
}

/** Las formas de los tres expositores, para furniture.js. */
export const SHAPES_VITRINAS = { 'vitrina-miniaturas': vitrina, 'aparador-miniaturas': aparador, 'torre-miniaturas': torre };
