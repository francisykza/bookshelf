// 1.208 · La hucha de las obras (Francisco, 5-12-2026: «una hucha y que tu metas las monedas y tenga una animación divertida 3D
// de la hucha progresando hasta el siguiente objetivo»). Desde el mismo día, **de cristal** (Francisco: «la hucha en lugar de ser
// así podría ser de cristal, para que se vean las monedas llenarlo y ver así el progreso más fácilmente»): un cerdito de vidrio
// soplado, con la ranura de latón, la naricilla y los zapatitos de latón, los ojos de azabache y un lazo rojo al cuello; dentro, el
// montón de Libocoins sube con lo echado y se ve entero a través del cristal.
//
// Aquí están lo que no es cristal (el latón, los ojos y el lazo), esculpido con formas redondas (esculpir.js) como las miniaturas;
// la forma del cristal (`CRISTAL`), que cerdoHucha.js monta con piezas lisas y un vidrio que transparenta; y **las monedas de
// dentro**, una a una (`MONEDAS`): Francisco, al ver un montón macizo con rayas, «se ven muy raras, no naturales». Se apilan sueltas
// en el hueco, de abajo arriba, cada una algo inclinada y girada, y la hucha enseña tantas como lo echado.
//
// Coordenadas de la app, en casillas: x a lo largo (el hocico hacia +x), y a lo ancho, z arriba; el origen, en el suelo bajo su
// centro.
import { elipsoide, esculpir } from '../edificio/esculpir';

/** Medidas, en casillas (una casilla ≈ 65 cm): unos 43 cm de largo y 30 de alto. */
export const HUCHA = Object.freeze({ largo: 0.66, ancho: 0.46, alto: 0.46 });

const LATON = [214, 168, 72];
const LATON_OSC = [150, 108, 40];
const RANURA = [40, 28, 22];
const OJO = [30, 22, 26];
const OJO_LUZ = [235, 240, 245];
const LAZO = [196, 52, 50];
const LAZO_OSC = [140, 32, 36];

// El cuerpo (de cristal) y su hueco, donde caben las monedas
const CUERPO = { c: [0, 0, 0.25], r: [0.29, 0.2, 0.19] };
const HUECO = { r: [CUERPO.r[0] * 0.9, CUERPO.r[1] * 0.86, CUERPO.r[2] * 0.88] };

/**
 * La forma del cristal, en coordenadas de la app (para cerdoHucha.js): el cuerpo, el hocico, las orejas, las patas y el rabito.
 * `elipsoide`: centro y semiejes; `capsula`: de `a` a `b` con radio `r`.
 */
export const CRISTAL = Object.freeze([
  { tipo: 'elipsoide', c: CUERPO.c, r: CUERPO.r },
  { tipo: 'capsula', a: [0.25, 0, 0.275], b: [0.335, 0, 0.275], r: 0.066 },
  ...[-1, 1].map((s) => ({ tipo: 'capsula', a: [0.15, s * 0.1, 0.4], b: [0.165, s * 0.125, 0.445], r: 0.03 })),
  ...[-1, 1].flatMap((sx) => [-1, 1].map((sy) => ({ tipo: 'capsula', a: [sx * 0.15, sy * 0.1, 0.14], b: [sx * 0.158, sy * 0.108, 0.05], r: 0.047 }))),
  { tipo: 'capsula', a: [-0.282, 0, 0.3], b: [-0.305, 0.012, 0.322], r: 0.012 },
]);

/** El lazo del cuello: una cinta pegada al cristal, por fuera, a la altura de las orejas. */
function cinta() {
  const x0 = 0.2;
  const [, , cz] = CUERPO.c;
  // El corte del cuerpo a esa altura del largo
  const f = Math.sqrt(1 - (x0 / CUERPO.r[0]) ** 2);
  const ry = CUERPO.r[1] * f * 1.04;
  const rz = CUERPO.r[2] * f * 1.04;
  return {
    caja: [x0 - 0.02, -ry - 0.02, cz - rz - 0.02, x0 + 0.02, ry + 0.02, cz + rz + 0.02],
    d(p) {
      const e = (Math.hypot(p[1] / ry, (p[2] - cz) / rz) - 1) * Math.min(ry, rz);
      return Math.max(Math.abs(p[0] - x0) - 0.011, Math.abs(e) - 0.006);
    },
    color: (p) => (Math.abs(p[0] - x0) > 0.007 ? LAZO_OSC : LAZO),
  };
}

/** Las piezas de la hucha que no son cristal (para esculpir). */
export function piezasHucha() {
  const top = CUERPO.c[2] + CUERPO.r[2];
  const piezas = [];
  // La ranura de arriba, ribeteada de latón (una placa ovalada encima del lomo, con su raja oscura)
  piezas.push(
    elipsoide([-0.02, 0, top - 0.004], [0.105, 0.04, 0.012], (p) => {
      const dx = Math.abs(p[0] + 0.02);
      const dy = Math.abs(p[1]);
      if (p[2] > top - 0.002 && dx < 0.072 && dy < 0.011) return RANURA;
      return dy > 0.03 || dx > 0.09 ? LATON_OSC : LATON;
    }),
  );
  // La naricilla de latón al final del hocico, con sus dos agujeros
  piezas.push(
    elipsoide([0.402, 0, 0.275], [0.014, 0.06, 0.056], (p) => {
      if (p[0] > 0.408 && Math.abs(Math.abs(p[1]) - 0.022) < 0.011 && Math.abs(p[2] - 0.275) < 0.015) return RANURA;
      return Math.hypot(p[1], p[2] - 0.275) > 0.046 ? LATON_OSC : LATON;
    }),
  );
  // Los ojos de azabache, con su brillo
  for (const s of [-1, 1]) piezas.push(elipsoide([0.237, s * 0.09, 0.35], [0.017, 0.014, 0.021], (p) => (p[2] > 0.356 && p[0] > 0.243 ? OJO_LUZ : OJO)));
  // Los zapatitos de latón
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) piezas.push(elipsoide([sx * 0.16, sy * 0.11, 0.024], [0.052, 0.052, 0.026], (p) => (p[2] > 0.034 ? LATON : LATON_OSC)));
  // La cinta roja del cuello, con su nudito arriba
  piezas.push(cinta(), elipsoide([0.2, 0, 0.392], [0.018, 0.022, 0.014], LAZO_OSC));
  return piezas;
}

let guardadas = null;
/** Las cajas de lo que no es cristal, como las de un mueble ({ b: [x0, y0, z0, x1, y1, z1], c, plano }). Se esculpen una vez. */
export function cajasHucha() {
  guardadas ??= esculpir(piezasHucha(), { v: 0.012, luz: [0.35, 0.55, 0.8], ambiente: 0.55, suave: 0.008 });
  return guardadas;
}

/** Una moneda de dentro: radio y grosor, en casillas (las que caen por la ranura, ya a la escala de la hucha). */
export const MONEDA = Object.freeze({ r: 0.036, h: 0.01 });

// Un azar con semilla: la hucha de todo el mundo se llena igual, y cada vez que se abre, las monedas están en su sitio
function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Las monedas de dentro, en el orden en que se llenan: { p: [x, y, z], giro: [inclinación a lo largo, a lo ancho, vuelta], tono }
 * en coordenadas de la app. Capas sueltas, de abajo arriba, en una rejilla movida que no se repite; arriba se amontonan un poco
 * más en el centro (el orden sigue la altura menos ese abombado), y ninguna se sale del hueco.
 */
export const MONEDAS = (() => {
  const r = azar(208);
  const [cx, cy, cz] = CUERPO.c;
  const [rx, ry, rz] = HUECO.r;
  const fondo = cz - rz + MONEDA.h;
  const techo = cz + rz - MONEDA.h;
  const paso = MONEDA.r * 1.75;
  const lista = [];
  for (let z = fondo, capa = 0; z <= techo; z += MONEDA.h * 1.15, capa += 1) {
    const s = Math.sqrt(Math.max(0, 1 - ((z - cz) / rz) ** 2));
    const ax = rx * s - MONEDA.r * 0.9;
    const ay = ry * s - MONEDA.r * 0.9;
    if (ax <= 0 || ay <= 0) continue;
    const ox = r() * paso;
    const oy = r() * paso;
    for (let y = -ay - paso + oy; y <= ay; y += paso * 0.87) {
      const fila = Math.round((y - oy) / (paso * 0.87));
      for (let x = -ax - paso + ox + (fila % 2) * paso * 0.5; x <= ax; x += paso) {
        const px = x + (r() - 0.5) * paso * 0.45;
        const py = y + (r() - 0.5) * paso * 0.45;
        const d = (px / ax) ** 2 + (py / ay) ** 2;
        if (d > 1) continue;
        // Las de los bordes, más inclinadas (se apoyan en la curva del cristal)
        const inclina = 0.12 + 0.35 * d;
        lista.push({ p: [cx + px, cy + py, z + r() * MONEDA.h * 0.6], giro: [(r() - 0.5) * 2 * inclina, (r() - 0.5) * 2 * inclina, r() * Math.PI * 2], tono: 0.8 + r() * 0.3, orden: z - 0.03 * (1 - d) });
      }
    }
  }
  return Object.freeze(lista.sort((a, b) => a.orden - b.orden));
})();

/** Cuántas de `MONEDAS` se ven con `llenado` (0 a 1): desde la primera Libocoin echada hay al menos unas pocas. */
export function cuantasMonedas(llenado) {
  if (!(llenado > 0)) return 0;
  return Math.max(3, Math.min(MONEDAS.length, Math.round(MONEDAS.length * Math.min(1, llenado))));
}

/** Lo lleno que está la hucha (0 a 1): lo echado sobre el precio de la meta. */
export const llenadoDe = (hucha, precio) => (precio > 0 ? Math.max(0, Math.min(1, hucha / precio)) : 0);
