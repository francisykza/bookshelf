// 1.171 · La librería en miniatura, por piezas (docs/qa/miniatura-libreria.md): una librería en miniatura, de las que se montan a mano y se ponen en una balda. La
// pidió Francisco con la foto de un kit de miniatura («Podrías intentar recrearlo en la app, para ver como se vería?»; «es una
// miniatura lo que quiero que recrees»). Del kit se toma solo el género (tiendecita con plantas, columnas blancas, puerta y
// escaparate con arco de abanico, hiedra, macetas, una silla y una pizarra en la acera): nada de su nombre, sus placas ni su
// decorado. Las mismas reglas que furniture.js: solo cajas, en coordenadas locales (x a lo ancho, y a lo hondo con el frente
// en y = 1, z arriba), `glow` en lo que se enciende de tarde y `grain: 0` en lo liso. `T`: el color de la madera pintada.
import { hash } from '../minigames/libreria-puerto/raster';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const NOGAL = [110, 70, 46];
const MADERA_CLARA = [176, 128, 84];
const ADOQUIN = [150, 140, 132];
const ESTUCO = [238, 228, 206];
const BLANCO = [246, 240, 226];
const TEJA = [150, 84, 64];
const CRISTAL = [255, 226, 160];
const FONDO = [236, 206, 150];
const LATON = [196, 156, 76];
const PIZARRA = [44, 58, 52];
const TIZA = [236, 232, 220];
const BARRO = [184, 98, 70];
const BARRO_C = [214, 150, 108];
const HOJAS = [
  [84, 128, 70],
  [116, 156, 82],
  [62, 100, 62],
];
const FLORES = [
  [232, 196, 92],
  [222, 120, 112],
  [246, 240, 226],
  [176, 134, 196],
];
const LOMOS = [
  [150, 66, 52],
  [72, 96, 120],
  [118, 136, 100],
  [204, 158, 70],
  [96, 70, 98],
  [226, 208, 172],
];

/** La fachada está en y = Y; lo que sobresale va de Y hacia fuera. */
const Y = 0.6;
/** Los dos huecos con arco: la puerta (desde el suelo) y el escaparate. */
const PUERTA = { x0: 0.22, x1: 0.42, z0: 0.07, z1: 0.46 };
const ESCAPARATE = { x0: 0.57, x1: 0.81, z0: 0.22, z1: 0.46 };

/** Un arco de medio punto de filas finas, de `z0` hacia arriba, con radio `r`. */
function arco(cx, y0, y1, z0, r, c, extra = P, filas = 9) {
  const out = [];
  const h = r / filas;
  for (let k = 0; k < filas; k += 1) {
    const dz = (k + 0.5) * h;
    const hw = Math.sqrt(Math.max(0, r * r - dz * dz));
    out.push(B(cx - hw, y0, z0 + k * h, cx + hw, y1, z0 + (k + 1) * h, c, extra));
  }
  return out;
}

/** El abanico: el cristal del medio punto partido por cinco radios y un medio aro en el centro (los huecos dejan ver el cerco blanco de detrás). */
function abanico(cx, y0, y1, z0, r) {
  const out = [];
  const filas = 9;
  const h = r / filas;
  const hueco = 0.006;
  const nucleo = r * 0.3;
  for (let k = 0; k < filas; k += 1) {
    const dz = (k + 0.5) * h;
    const hw = Math.sqrt(Math.max(0, r * r - dz * dz)) - 0.008;
    if (hw <= 0.01) continue;
    // Dónde cruza esta fila cada radio (a 30°, 60°, 90°, 120° y 150°)
    const cortes = [-dz / Math.tan(Math.PI / 6), -dz / Math.tan(Math.PI / 3), 0, dz / Math.tan(Math.PI / 3), dz / Math.tan(Math.PI / 6)].filter((x) => Math.abs(x) < hw);
    const nc = dz < nucleo ? Math.sqrt(nucleo * nucleo - dz * dz) + 0.006 : 0;
    const bordes = [-hw, ...cortes, hw];
    for (let j = 0; j < bordes.length - 1; j += 1) {
      let a = bordes[j] + (j ? hueco : 0);
      let b = bordes[j + 1] - (j < bordes.length - 2 ? hueco : 0);
      // Lo que cae dentro del medio aro del centro, sin cristal
      if (nc) {
        if (b <= -nc || a >= nc) {
          /* fuera del aro */
        } else if (a < -nc) b = -nc;
        else if (b > nc) a = nc;
        else continue;
      }
      if (b - a > 0.004) out.push(B(cx + a, y0, z0 + k * h, cx + b, y1, z0 + (k + 1) * h, CRISTAL, G));
    }
  }
  return out;
}

/** Un hueco con arco: cerco blanco salido, el abanico encendido arriba y el dintel. */
function hueco({ x0, x1, z0, z1 }) {
  const cx = (x0 + x1) / 2;
  const r = (x1 - x0) / 2;
  return [
    B(x0 - 0.018, Y, z0 - 0.012, x1 + 0.018, Y + 0.014, z1, BLANCO, P),
    ...arco(cx, Y, Y + 0.014, z1, r + 0.018, BLANCO),
    ...abanico(cx, Y + 0.014, Y + 0.02, z1 + 0.006, r - 0.004),
    B(x0, Y + 0.014, z1 - 0.012, x1, Y + 0.024, z1 + 0.006, BLANCO, P),
  ];
}

/** Una hojita de hiedra (o de planta): una cajita de un color de hoja según su número. */
const hoja = (x, y, z, k, s = 0.022) => B(x - s, y, z - s, x + s, y + s * 1.4, z + s, HOJAS[Math.floor(hash(k, 7) * 3)], { step: 0.01 });

/** Las fases: 1 el zócalo (con la caja del kit), 2 la casa, 3 el frente con sus arcos, 4 el escaparate, 5 las plantas y 6 acabada. */
export const FASES_MINIATURA = 6;

/**
 * La caja de cartón del kit, abierta en la acera mientras faltan piezas: con su cinta y unas tablillas de madera asomando.
 * Está delante de la puerta, donde no estorba a nada de lo que se monta después.
 */
function conCaja(out) {
  const CARTON = [196, 160, 112];
  out.push(B(0.25, 0.76, 0.072, 0.42, 0.92, 0.17, CARTON));
  out.push(B(0.25, 0.835, 0.17, 0.42, 0.845, 0.172, shade(CARTON, 0.8), P));
  // Las solapas abiertas
  out.push(B(0.25, 0.92, 0.15, 0.42, 0.95, 0.17, shade(CARTON, 1.08), P), B(0.25, 0.73, 0.15, 0.42, 0.76, 0.17, shade(CARTON, 0.92), P));
  // Tablillas y una columnita esperando su turno
  out.push(B(0.27, 0.8, 0.17, 0.4, 0.812, 0.182, MADERA_CLARA, P), B(0.29, 0.82, 0.17, 0.38, 0.832, 0.19, NOGAL, P), B(0.33, 0.86, 0.17, 0.345, 0.875, 0.23, BLANCO, P));
  return out;
}

/** `T`: el color de la madera pintada; `fase`: cuántas piezas lleva montadas (1 a 6). */
export function libreriaMiniatura(T, fase = FASES_MINIATURA) {
  const T_osc = shade(T, 0.72);
  const out = [];
  // ── El zócalo de madera con su acera de adoquines (la miniatura se apoya en él) ──
  out.push(B(0.03, 0.1, 0, 0.97, 0.98, 0.05, NOGAL), B(0.05, 0.12, 0.05, 0.95, 0.96, 0.062, ADOQUIN, { step: 0.02 }));
  // El bordillo, un poco más claro
  out.push(B(0.05, 0.9, 0.062, 0.95, 0.96, 0.072, shade(ADOQUIN, 1.12), P));
  if (fase < 2) return conCaja(out);
  // ── La tiendecita: paredes de estuco, el tejado de tejas y la cornisa blanca ──
  out.push(B(0.1, 0.16, 0.062, 0.9, Y, 0.84, ESTUCO));
  out.push(B(0.07, 0.13, 0.84, 0.93, Y + 0.06, 0.865, BLANCO, P));
  out.push(B(0.1, 0.16, 0.865, 0.9, Y, 0.9, TEJA), B(0.14, 0.2, 0.9, 0.86, Y - 0.06, 0.93, shade(TEJA, 0.9)), B(0.2, 0.26, 0.93, 0.8, Y - 0.14, 0.95, shade(TEJA, 0.8)));
  // Una chimenea de ladrillo, de juguete
  out.push(B(0.72, 0.26, 0.9, 0.79, 0.33, 1.02, BARRO), B(0.71, 0.25, 1.02, 0.8, 0.34, 1.04, shade(BARRO, 0.8), P));
  if (fase < 3) return conCaja(out);
  // ── El frente de madera pintada, con su friso para el rótulo (sin letras: un librito abierto de latón) ──
  out.push(B(0.11, Y, 0.062, 0.89, Y + 0.012, 0.8, T));
  out.push(B(0.11, Y, 0.062, 0.89, Y + 0.02, 0.1, T_osc, P));
  out.push(B(0.12, Y + 0.012, 0.66, 0.88, Y + 0.026, 0.79, T_osc));
  out.push(B(0.13, Y + 0.026, 0.672, 0.87, Y + 0.03, 0.678, LATON, P), B(0.13, Y + 0.026, 0.772, 0.87, Y + 0.03, 0.778, LATON, P));
  out.push(
    B(0.462, Y + 0.026, 0.7, 0.498, Y + 0.032, 0.75, LATON, P),
    B(0.502, Y + 0.026, 0.7, 0.538, Y + 0.032, 0.75, LATON, P),
    B(0.498, Y + 0.026, 0.698, 0.502, Y + 0.034, 0.752, shade(LATON, 0.7), P),
  );
  // ── Tres columnas blancas, con basa y capitel ──
  for (const [c0, c1] of [
    [0.12, 0.17],
    [0.47, 0.52],
    [0.85, 0.9],
  ]) {
    out.push(B(c0 - 0.01, Y, 0.062, c1 + 0.01, Y + 0.05, 0.1, BLANCO, P));
    out.push(B(c0, Y + 0.008, 0.1, c1, Y + 0.042, 0.62, BLANCO));
    out.push(B(c0 + (c1 - c0) * 0.62, Y + 0.042, 0.1, c1, Y + 0.044, 0.62, shade(BLANCO, 0.88), P));
    out.push(B(c0 - 0.012, Y, 0.62, c1 + 0.012, Y + 0.052, 0.66, BLANCO, P));
  }
  // ── La puerta: verde como el frente, con su cristal encendido, el pomo y un escalón ──
  out.push(...hueco(PUERTA));
  out.push(B(PUERTA.x0, Y + 0.014, PUERTA.z0, PUERTA.x1, Y + 0.022, PUERTA.z1 - 0.012, T));
  out.push(B(0.24, Y + 0.022, 0.24, 0.317, Y + 0.025, 0.43, CRISTAL, G), B(0.323, Y + 0.022, 0.24, 0.4, Y + 0.025, 0.43, CRISTAL, G));
  out.push(B(0.24, Y + 0.022, 0.1, 0.317, Y + 0.026, 0.21, T_osc, P), B(0.323, Y + 0.022, 0.1, 0.4, Y + 0.026, 0.21, T_osc, P));
  out.push(B(0.384, Y + 0.022, 0.2, 0.394, Y + 0.034, 0.21, LATON, P));
  out.push(B(0.2, Y, 0.062, 0.44, Y + 0.06, 0.075, shade(ADOQUIN, 1.2), P));
  // ── El escaparate: el fondo encendido, dos baldas de libros, una maceta y una enredadera que cuelga ──
  out.push(...hueco(ESCAPARATE));
  out.push(B(ESCAPARATE.x0, Y + 0.012, ESCAPARATE.z0, ESCAPARATE.x1, Y + 0.014, ESCAPARATE.z1 - 0.012, FONDO, G));
  if (fase < 4) return conCaja(out);
  for (const [fila, z] of [
    [0, 0.25],
    [1, 0.35],
  ]) {
    out.push(B(ESCAPARATE.x0, Y + 0.014, z - 0.008, ESCAPARATE.x1, Y + 0.03, z, NOGAL, P));
    for (let x = ESCAPARATE.x0 + 0.008; x < ESCAPARATE.x1 - 0.012; x += 0.014) {
      if (fila === 1 && x > 0.74) continue;
      if (hash(x * 97, fila) < 0.18) continue;
      out.push(B(x, Y + 0.014, z, x + 0.011, Y + 0.026, z + 0.06 + hash(x * 31, fila) * 0.022, LOMOS[Math.floor(hash(fila, x * 53) * LOMOS.length)], P));
    }
  }
  out.push(B(0.755, Y + 0.014, 0.35, 0.795, Y + 0.03, 0.38, BARRO_C, P));
  for (let k = 0; k < 5; k += 1) out.push(hoja(0.76 + (k % 3) * 0.015, Y + 0.018, 0.39 + Math.floor(k / 3) * 0.02, k + 40, 0.014));
  for (let k = 0; k < 8; k += 1) {
    const x = ESCAPARATE.x0 + 0.015 + k * 0.028;
    const largo = 0.02 + hash(k, 21) * 0.05;
    out.push(B(x, Y + 0.016, ESCAPARATE.z1 - 0.012 - largo, x + 0.012, Y + 0.024, ESCAPARATE.z1 - 0.012, HOJAS[k % 3], P));
  }
  // Un farolillo de pared entre la puerta y el escaparate (se enciende de tarde)
  out.push(
    B(0.488, Y + 0.044, 0.5, 0.502, Y + 0.07, 0.51, [64, 60, 66], P),
    B(0.48, Y + 0.06, 0.45, 0.51, Y + 0.09, 0.5, [64, 60, 66], P),
    B(0.485, Y + 0.065, 0.455, 0.505, Y + 0.085, 0.495, CRISTAL, G),
  );
  if (fase < 5) return conCaja(out);
  // ── La hiedra: corre por la cornisa, deja ver el friso (con algún zarcillo que cuelga) y cae por la columna de la
  // izquierda hasta la jardinera, y un poco por la de la derecha ──
  let k = 0;
  for (let x = 0.08; x < 0.93; x += 0.018) {
    const arriba = 0.87 + hash(x * 31, 1) * 0.035;
    const lado = x < 0.2 || x > 0.82;
    const abajo = lado ? 0.66 : 0.8 - hash(x * 17, 2) * 0.03;
    for (let z = abajo; z < arriba; z += 0.02) if (hash(x * 7, z * 9) > 0.25) out.push(hoja(x, Y + 0.05 + hash(k, 3) * 0.012, z, (k += 1), 0.015));
    // Un zarcillo sobre el friso de vez en cuando
    if (!lado && hash(x * 13, 6) > 0.8) for (let z = abajo - 0.02; z > abajo - 0.04 - hash(x, 6) * 0.07; z -= 0.018) out.push(hoja(x, Y + 0.048, z, (k += 1), 0.011));
    if (x < 0.2) for (let z = 0.16 + hash(x * 5, 8) * 0.2; z < abajo; z += 0.02) if (hash(x * 3, z * 11) > 0.3) out.push(hoja(x, Y + 0.046, z, (k += 1), 0.015));
    if (x > 0.82) for (let z = 0.42 + hash(x * 5, 9) * 0.14; z < abajo; z += 0.02) if (hash(x * 3, z * 11) > 0.34) out.push(hoja(x, Y + 0.046, z, (k += 1), 0.015));
  }
  // ── En la acera: una jardinera con flores a la izquierda ──
  out.push(B(0.06, 0.66, 0.072, 0.2, 0.76, 0.13, MADERA_CLARA));
  for (let j = 0; j < 7; j += 1) out.push(hoja(0.075 + j * 0.018, 0.68 + hash(j, 4) * 0.05, 0.15 + hash(j, 31) * 0.03, j + 80, 0.018));
  for (let j = 0; j < 5; j += 1) {
    const x = 0.08 + j * 0.025;
    const z = 0.175 + hash(j, 33) * 0.025;
    out.push(B(x, 0.7 + hash(j, 5) * 0.04, z, x + 0.014, 0.714 + hash(j, 5) * 0.04, z + 0.014, FLORES[j % FLORES.length], P));
  }
  // Una maceta redonda junto a la puerta
  out.push(B(0.445, 0.67, 0.072, 0.49, 0.715, 0.12, BARRO));
  for (let j = 0; j < 6; j += 1) out.push(hoja(0.452 + (j % 3) * 0.016, 0.68 + Math.floor(j / 3) * 0.02, 0.135 + hash(j, 9) * 0.03, j + 120, 0.016));
  // ── A la derecha, un estante de escalones con macetitas ──
  out.push(B(0.86, 0.66, 0.072, 0.87, 0.9, 0.3, NOGAL, P), B(0.94, 0.66, 0.072, 0.95, 0.9, 0.3, NOGAL, P));
  for (const [j, z, y0] of [
    [0, 0.12, 0.8],
    [1, 0.19, 0.73],
    [2, 0.26, 0.66],
  ]) {
    out.push(B(0.86, y0, z - 0.01, 0.95, y0 + 0.1, z, NOGAL, P));
    for (let q = 0; q < 2; q += 1) {
      const x = 0.872 + q * 0.04;
      out.push(B(x, y0 + 0.03, z, x + 0.028, y0 + 0.058, z + 0.026, q % 2 ? BARRO : BARRO_C, P));
      for (let h = 0; h < 3; h += 1) out.push(hoja(x + 0.005 + h * 0.009, y0 + 0.034, z + 0.036 + hash(j * 3 + q, h) * 0.014, j * 10 + q * 3 + h + 200, 0.012));
    }
  }
  if (fase < 6) return conCaja(out);
  // Una silla de madera delante del escaparate, como si alguien acabase de leer fuera (con un librito en el asiento)
  const sx = 0.6;
  const sy = 0.7;
  for (const [dx, dy] of [
    [0, 0],
    [0.052, 0],
    [0, 0.05],
    [0.052, 0.05],
  ])
    out.push(B(sx + dx, sy + dy, 0.072, sx + dx + 0.008, sy + dy + 0.008, 0.15, MADERA_CLARA, P));
  out.push(B(sx - 0.002, sy - 0.002, 0.15, sx + 0.062, sy + 0.06, 0.16, MADERA_CLARA, P));
  out.push(B(sx, sy - 0.002, 0.16, sx + 0.008, sy + 0.006, 0.25, MADERA_CLARA, P), B(sx + 0.052, sy - 0.002, 0.16, sx + 0.06, sy + 0.006, 0.25, MADERA_CLARA, P));
  out.push(B(sx, sy - 0.002, 0.2, sx + 0.06, sy + 0.006, 0.212, MADERA_CLARA, P), B(sx, sy - 0.002, 0.236, sx + 0.06, sy + 0.006, 0.248, MADERA_CLARA, P));
  out.push(B(sx + 0.014, sy + 0.02, 0.16, sx + 0.046, sy + 0.046, 0.168, [150, 66, 52], P), B(sx + 0.016, sy + 0.022, 0.168, sx + 0.044, sy + 0.044, 0.17, TIZA, P));
  // La pizarra de caballete: un libro y una taza dibujados con tiza (sin letras)
  const px = 0.72;
  const py = 0.84;
  out.push(B(px, py, 0.072, px + 0.008, py + 0.008, 0.24, NOGAL, P), B(px + 0.11, py, 0.072, px + 0.118, py + 0.008, 0.24, NOGAL, P));
  out.push(B(px - 0.004, py + 0.008, 0.11, px + 0.122, py + 0.014, 0.25, NOGAL, P));
  out.push(B(px + 0.006, py + 0.014, 0.12, px + 0.112, py + 0.016, 0.24, PIZARRA, P));
  // el libro abierto
  out.push(B(px + 0.02, py + 0.016, 0.2, px + 0.054, py + 0.018, 0.205, TIZA, P), B(px + 0.02, py + 0.016, 0.17, px + 0.024, py + 0.018, 0.205, TIZA, P));
  out.push(B(px + 0.05, py + 0.016, 0.17, px + 0.054, py + 0.018, 0.205, TIZA, P), B(px + 0.035, py + 0.016, 0.17, px + 0.039, py + 0.018, 0.205, TIZA, P));
  out.push(B(px + 0.02, py + 0.016, 0.168, px + 0.054, py + 0.018, 0.172, TIZA, P));
  // la taza con su vapor
  out.push(B(px + 0.064, py + 0.016, 0.135, px + 0.09, py + 0.018, 0.139, TIZA, P), B(px + 0.064, py + 0.016, 0.135, px + 0.068, py + 0.018, 0.16, TIZA, P));
  out.push(B(px + 0.086, py + 0.016, 0.135, px + 0.09, py + 0.018, 0.16, TIZA, P), B(px + 0.09, py + 0.016, 0.142, px + 0.098, py + 0.018, 0.146, TIZA, P));
  out.push(B(px + 0.072, py + 0.016, 0.168, px + 0.076, py + 0.018, 0.18, TIZA, P), B(px + 0.08, py + 0.016, 0.172, px + 0.084, py + 0.018, 0.186, TIZA, P));
  // una raya de tiza bajo los dibujos
  out.push(B(px + 0.02, py + 0.016, 0.145, px + 0.052, py + 0.018, 0.148, TIZA, P));
  return out;
}
