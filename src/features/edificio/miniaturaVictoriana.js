// 1.172 · La casa victoriana en miniatura (docs/qa/miniaturas-cola.md): la segunda miniatura de la cola, después de la librería.
// Francisco, 29-11-2026: «vamos con las otras miniaturas que te dije», una inspirada en «El tutor» de Robin Schone (época
// victoriana, toque cozy). Solo el género: una casita de ladrillo de Londres con el bajo de estuco, un mirador iluminado con el
// escritorio del tutor (quinqué verde, libros, tintero y pluma), la puerta con su pórtico, la verja de hierro, la farola de gas
// y la hiedra; nada de personajes ni escenas del libro. Las mismas reglas que furniture.js: solo cajas, en coordenadas locales
// (x a lo ancho, y a lo hondo con el frente en y = 1, z arriba), `glow` en lo que se enciende de tarde y `grain: 0` en lo liso.
// `T`: el color de la puerta y las cortinas.
import { hash } from '../minigames/libreria-puerto/raster';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const NOGAL = [110, 70, 46];
const MADERA_CLARA = [176, 128, 84];
const LOSA = [168, 162, 152];
const LADRILLO = [152, 80, 60];
const LLAGA = [196, 166, 146];
const ESTUCO = [238, 230, 212];
const BLANCO = [246, 240, 226];
const TEJADO = [78, 84, 98];
const HIERRO = [42, 42, 48];
const CRISTAL = [255, 222, 150];
const SALA = [240, 196, 128];
const LATON = [196, 156, 76];
const BARRO = [176, 96, 70];
const PAPEL = [236, 228, 206];
const QUINQUE = [58, 108, 78];
const HOJAS = [
  [74, 116, 66],
  [104, 146, 78],
  [58, 92, 60],
];
const FLORES = [
  [226, 120, 120],
  [246, 236, 214],
  [196, 150, 210],
];
const LOMOS = [
  [130, 50, 46],
  [72, 96, 120],
  [96, 118, 84],
  [204, 158, 70],
];

/** La fachada está en y = Y; lo que sobresale va de Y hacia fuera. */
const Y = 0.6;
const hoja = (x, y, z, k, s = 0.016) => B(x - s, y, z - s, x + s, y + s * 1.4, z + s, HOJAS[Math.floor(hash(k, 11) * 3)], { step: 0.01 });

/** Las fases: 1 el zócalo con la acera, 2 la casa de ladrillo, 3 el bajo de estuco con la puerta, 4 las ventanas y el estudio, 5 la verja, la farola y la hiedra, 6 acabada. */
export const FASES_VICTORIANA = 6;

/** La caja del kit en la acera, a la izquierda, mientras faltan piezas. */
function conCaja(out) {
  const CARTON = [196, 160, 112];
  out.push(B(0.1, 0.78, 0.062, 0.26, 0.93, 0.16, CARTON), B(0.1, 0.85, 0.16, 0.26, 0.86, 0.162, shade(CARTON, 0.8), P));
  out.push(B(0.1, 0.93, 0.14, 0.26, 0.96, 0.16, shade(CARTON, 1.08), P), B(0.1, 0.75, 0.14, 0.26, 0.78, 0.16, shade(CARTON, 0.92), P));
  out.push(B(0.12, 0.82, 0.16, 0.24, 0.832, 0.172, LADRILLO, P), B(0.15, 0.87, 0.16, 0.2, 0.882, 0.2, HIERRO, P));
  return out;
}

/** Una ventana de guillotina: cerco blanco, el cristal encendido y el travesaño. */
function guillotina(x0, x1, z0, z1, y = Y) {
  return [
    B(x0 - 0.012, y, z0 - 0.012, x1 + 0.012, y + 0.012, z1 + 0.012, BLANCO, P),
    B(x0, y + 0.012, z0, x1, y + 0.016, z1, CRISTAL, G),
    B(x0, y + 0.016, (z0 + z1) / 2 - 0.004, x1, y + 0.02, (z0 + z1) / 2 + 0.004, BLANCO, P),
    B((x0 + x1) / 2 - 0.003, y + 0.016, z0, (x0 + x1) / 2 + 0.003, y + 0.02, z1, BLANCO, P),
    // El alféizar
    B(x0 - 0.018, y, z0 - 0.024, x1 + 0.018, y + 0.024, z0 - 0.012, ESTUCO, P),
  ];
}

/** `T`: el color de la puerta y las cortinas; `fase`: cuántas piezas lleva montadas (1 a 6). */
export function casaVictorianaMiniatura(T, fase = FASES_VICTORIANA) {
  const T_osc = shade(T, 0.72);
  const out = [];
  // ── El zócalo de madera con la acera de losas ──
  out.push(B(0.03, 0.1, 0, 0.97, 0.98, 0.05, NOGAL), B(0.05, 0.12, 0.05, 0.95, 0.96, 0.062, LOSA, { step: 0.04 }));
  out.push(B(0.05, 0.92, 0.062, 0.95, 0.96, 0.07, shade(LOSA, 1.12), P));
  if (fase < 2) return conCaja(out);
  // ── La casa de ladrillo, con sus llagas claras, la cornisa, el tejado de pizarra, la buhardilla y dos chimeneas ──
  out.push(B(0.1, 0.16, 0.062, 0.9, Y, 0.84, LADRILLO));
  for (let z = 0.36; z < 0.83; z += 0.034) out.push(B(0.1, Y, z, 0.9, Y + 0.003, z + 0.005, LLAGA, P));
  out.push(B(0.08, 0.14, 0.84, 0.92, Y + 0.03, 0.87, ESTUCO, P));
  out.push(B(0.1, 0.16, 0.87, 0.9, Y, 0.92, TEJADO), B(0.12, 0.22, 0.92, 0.88, Y - 0.07, 0.96, shade(TEJADO, 0.9)), B(0.14, 0.3, 0.96, 0.86, Y - 0.15, 0.99, shade(TEJADO, 0.8)));
  // La buhardilla, con su ventanita encendida
  out.push(B(0.44, Y - 0.14, 0.88, 0.56, Y - 0.01, 1.0, shade(TEJADO, 0.95)), B(0.43, Y - 0.15, 1.0, 0.57, Y, 1.015, ESTUCO, P));
  out.push(B(0.455, Y - 0.01, 0.9, 0.545, Y - 0.002, 0.985, BLANCO, P), B(0.465, Y - 0.002, 0.91, 0.535, Y + 0.002, 0.975, CRISTAL, G));
  for (const [c0, c1] of [
    [0.15, 0.23],
    [0.77, 0.85],
  ]) {
    out.push(B(c0, 0.24, 0.9, c1, 0.34, 1.08, LADRILLO), B(c0 - 0.01, 0.23, 1.08, c1 + 0.01, 0.35, 1.095, ESTUCO, P));
    for (let k = 0; k < 2; k += 1) out.push(B(c0 + 0.012 + k * 0.03, 0.27, 1.095, c0 + 0.032 + k * 0.03, 0.31, 1.13, BARRO, P));
  }
  if (fase < 3) return conCaja(out);
  // ── El bajo de estuco, con sus juntas, y la imposta ──
  out.push(B(0.1, Y, 0.062, 0.9, Y + 0.008, 0.32, ESTUCO));
  for (let z = 0.1; z < 0.31; z += 0.044) out.push(B(0.1, Y + 0.008, z, 0.9, Y + 0.01, z + 0.004, shade(ESTUCO, 0.88), P));
  out.push(B(0.09, Y, 0.32, 0.91, Y + 0.03, 0.345, BLANCO, P));
  // ── La puerta: dos escalones, el pórtico de dos columnas, la puerta de cuarterones, el montante encendido y la aldaba ──
  out.push(B(0.54, Y, 0.062, 0.76, Y + 0.1, 0.082, ESTUCO), B(0.555, Y, 0.082, 0.745, Y + 0.058, 0.102, ESTUCO));
  for (const c0 of [0.545, 0.735]) {
    out.push(B(c0, Y + 0.03, 0.102, c0 + 0.02, Y + 0.05, 0.3, BLANCO));
    out.push(B(c0 - 0.004, Y + 0.026, 0.102, c0 + 0.024, Y + 0.054, 0.11, BLANCO, P));
  }
  out.push(B(0.535, Y, 0.3, 0.765, Y + 0.062, 0.33, BLANCO, P), B(0.53, Y, 0.33, 0.77, Y + 0.066, 0.338, ESTUCO, P));
  out.push(B(0.585, Y + 0.008, 0.102, 0.715, Y + 0.014, 0.27, T));
  for (const [x0, x1] of [
    [0.595, 0.645],
    [0.655, 0.705],
  ])
    for (const [z0, z1] of [
      [0.115, 0.18],
      [0.195, 0.26],
    ])
      out.push(B(x0, Y + 0.014, z0, x1, Y + 0.017, z1, T_osc, P));
  out.push(B(0.59, Y + 0.008, 0.276, 0.71, Y + 0.014, 0.296, CRISTAL, G), B(0.648, Y + 0.014, 0.276, 0.652, Y + 0.018, 0.296, BLANCO, P));
  out.push(B(0.644, Y + 0.017, 0.215, 0.656, Y + 0.023, 0.23, LATON, P), B(0.694, Y + 0.017, 0.18, 0.702, Y + 0.024, 0.19, LATON, P));
  if (fase < 4) return conCaja(out);
  // ── El mirador de la izquierda, abajo: abierto por delante, deja ver el estudio del tutor encendido ──
  const M = { x0: 0.16, x1: 0.44, z0: 0.11, z1: 0.3 };
  out.push(B(M.x0, Y, 0.062, M.x1, Y + 0.085, M.z0, ESTUCO), B(M.x0 - 0.006, Y, M.z0 - 0.006, M.x1 + 0.006, Y + 0.09, M.z0, BLANCO, P));
  out.push(B(M.x0, Y, M.z1, M.x1, Y + 0.085, 0.32, ESTUCO), B(M.x0 - 0.008, Y, 0.32, M.x1 + 0.008, Y + 0.092, 0.335, BLANCO, P));
  out.push(B(M.x0, Y, M.z0, M.x0 + 0.018, Y + 0.085, M.z1, BLANCO, P), B(M.x1 - 0.018, Y, M.z0, M.x1, Y + 0.085, M.z1, BLANCO, P));
  out.push(B(M.x0 + 0.018, Y + 0.006, M.z0, M.x1 - 0.018, Y + 0.012, M.z1, SALA, G));
  // Las cortinas, recogidas a los lados
  out.push(B(M.x0 + 0.018, Y + 0.012, M.z0 + 0.02, M.x0 + 0.04, Y + 0.022, M.z1, T, P), B(M.x1 - 0.04, Y + 0.012, M.z0 + 0.02, M.x1 - 0.018, Y + 0.022, M.z1, T, P));
  // El escritorio de nogal con sus cajones
  out.push(B(0.19, Y + 0.02, 0.176, 0.41, Y + 0.07, 0.188, NOGAL, P), B(0.2, Y + 0.05, M.z0, 0.4, Y + 0.068, 0.176, shade(NOGAL, 0.86)));
  for (const x of [0.25, 0.35]) out.push(B(x - 0.006, Y + 0.068, 0.14, x + 0.006, Y + 0.072, 0.146, LATON, P));
  // Encima: el quinqué verde encendido, una pila de libros, la carta a medio escribir y el tintero con la pluma
  out.push(B(0.215, Y + 0.035, 0.188, 0.235, Y + 0.05, 0.194, LATON, P), B(0.222, Y + 0.04, 0.194, 0.228, Y + 0.046, 0.222, LATON, P));
  out.push(B(0.205, Y + 0.03, 0.222, 0.245, Y + 0.055, 0.238, QUINQUE, P), B(0.21, Y + 0.034, 0.214, 0.24, Y + 0.05, 0.222, CRISTAL, G));
  for (const [k, z] of [
    [0, 0.188],
    [1, 0.198],
    [2, 0.208],
  ])
    out.push(B(0.262 + k * 0.004, Y + 0.03, z, 0.3 - k * 0.003, Y + 0.056, z + 0.01, LOMOS[k], P));
  out.push(B(0.305, Y + 0.044, 0.188, 0.345, Y + 0.062, 0.19, PAPEL, P));
  out.push(B(0.355, Y + 0.04, 0.188, 0.372, Y + 0.056, 0.204, [36, 34, 44], P));
  out.push(B(0.366, Y + 0.046, 0.204, 0.371, Y + 0.05, 0.226, BLANCO, P), B(0.37, Y + 0.046, 0.222, 0.378, Y + 0.05, 0.248, BLANCO, P), B(0.376, Y + 0.046, 0.244, 0.382, Y + 0.05, 0.262, BLANCO, P));
  // Los parteluces del mirador, finos, por delante
  for (const x of [0.25, 0.35]) out.push(B(x - 0.004, Y + 0.078, M.z0, x + 0.004, Y + 0.085, M.z1, BLANCO, P));
  // ── El mirador sube al primer piso: cerrado, con tres ventanas encendidas y sus cortinas ──
  out.push(B(M.x0, Y, 0.335, M.x1, Y + 0.08, 0.6, ESTUCO), B(M.x0 - 0.01, Y, 0.6, M.x1 + 0.01, Y + 0.09, 0.625, BLANCO, P), B(M.x0, Y, 0.625, M.x1, Y + 0.06, 0.65, TEJADO, P));
  for (const [x0, x1] of [
    [0.185, 0.245],
    [0.27, 0.33],
    [0.355, 0.415],
  ]) {
    out.push(B(x0 - 0.008, Y + 0.08, 0.37, x1 + 0.008, Y + 0.086, 0.575, BLANCO, P), B(x0, Y + 0.086, 0.378, x1, Y + 0.09, 0.567, CRISTAL, G));
    out.push(B(x0, Y + 0.09, 0.47, x1, Y + 0.094, 0.476, BLANCO, P), B(x0, Y + 0.09, 0.4, x0 + 0.012, Y + 0.096, 0.567, T, P), B(x1 - 0.012, Y + 0.09, 0.4, x1, Y + 0.096, 0.567, T, P));
  }
  // ── Las ventanas de guillotina: sobre la puerta y en el segundo piso ──
  out.push(...guillotina(0.58, 0.72, 0.41, 0.58));
  out.push(...guillotina(0.21, 0.39, 0.69, 0.8), ...guillotina(0.58, 0.72, 0.69, 0.8));
  // Una ventanita a la derecha del bajo
  out.push(...guillotina(0.8, 0.86, 0.15, 0.27, Y + 0.008));
  if (fase < 5) return conCaja(out);
  // ── La verja de hierro con sus lanzas, a los dos lados de la escalera ──
  for (const [a, b] of [
    [0.07, 0.52],
    [0.78, 0.93],
  ]) {
    out.push(B(a, 0.7, 0.078, b, 0.708, 0.085, HIERRO, P), B(a, 0.7, 0.152, b, 0.708, 0.159, HIERRO, P));
    for (let x = a; x <= b - 0.005; x += 0.026) out.push(B(x, 0.701, 0.062, x + 0.006, 0.707, 0.17, HIERRO, P), B(x - 0.002, 0.699, 0.17, x + 0.008, 0.709, 0.178, HIERRO, P));
  }
  // La farola de gas en la acera, a la derecha (se enciende de tarde)
  const fx = 0.862;
  const fy = 0.85;
  out.push(B(fx - 0.016, fy - 0.016, 0.062, fx + 0.016, fy + 0.016, 0.09, HIERRO), B(fx - 0.005, fy - 0.005, 0.09, fx + 0.005, fy + 0.005, 0.36, HIERRO, P));
  out.push(B(fx - 0.024, fy - 0.004, 0.33, fx + 0.024, fy + 0.004, 0.338, HIERRO, P));
  out.push(B(fx - 0.02, fy - 0.02, 0.36, fx + 0.02, fy + 0.02, 0.366, HIERRO, P), B(fx - 0.017, fy - 0.017, 0.366, fx + 0.017, fy + 0.017, 0.42, CRISTAL, G));
  for (const [dx, dy] of [
    [-0.02, -0.02],
    [0.016, -0.02],
    [-0.02, 0.016],
    [0.016, 0.016],
  ])
    out.push(B(fx + dx, fy + dy, 0.366, fx + dx + 0.004, fy + dy + 0.004, 0.42, HIERRO, P));
  out.push(B(fx - 0.024, fy - 0.024, 0.42, fx + 0.024, fy + 0.024, 0.43, HIERRO, P), B(fx - 0.012, fy - 0.012, 0.43, fx + 0.012, fy + 0.012, 0.446, HIERRO, P));
  // La jardinera bajo la ventana de la puerta, con flores
  out.push(B(0.565, Y, 0.37, 0.735, Y + 0.04, 0.392, T_osc, P));
  for (let j = 0; j < 8; j += 1) out.push(hoja(0.575 + j * 0.02, Y + 0.02 + hash(j, 2) * 0.012, 0.402 + hash(j, 4) * 0.01, j + 300, 0.012));
  for (let j = 0; j < 6; j += 1) {
    const x = 0.58 + j * 0.026;
    out.push(B(x, Y + 0.034, 0.405 + hash(j, 6) * 0.012, x + 0.011, Y + 0.044, 0.416 + hash(j, 6) * 0.012, FLORES[j % FLORES.length], P));
  }
  // Dos bojes redondos en maceta a los lados de la escalera
  for (const x of [0.505, 0.775]) {
    out.push(B(x, Y + 0.05, 0.062, x + 0.034, Y + 0.084, 0.098, BARRO, P));
    for (let j = 0; j < 7; j += 1) out.push(hoja(x + 0.008 + (j % 3) * 0.009, Y + 0.058 + (j % 2) * 0.008, 0.11 + Math.floor(j / 3) * 0.016, j + Math.round(x * 1000), 0.012));
  }
  // La hiedra trepa por la esquina izquierda hasta la cornisa
  let k = 0;
  for (let z = 0.08; z < 0.84; z += 0.018) {
    const ancho = 0.05 + hash(z * 41, 3) * 0.04;
    for (let x = 0.1; x < 0.1 + ancho; x += 0.02) if (hash(x * 13, z * 17) > 0.3) out.push(hoja(x, Y + 0.008 + hash(k, 5) * 0.01, z, (k += 1), 0.014));
  }
  if (fase < 6) return conCaja(out);
  // ── Acabada: un banco en la acera con un sombrero de copa y un libro olvidado, y un paquete atado en el escalón ──
  const bx = 0.16;
  const by = 0.8;
  for (const dx of [0, 0.19]) out.push(B(bx + dx, by, 0.062, bx + dx + 0.012, by + 0.05, 0.12, HIERRO, P));
  out.push(B(bx - 0.01, by - 0.004, 0.12, bx + 0.212, by + 0.054, 0.132, MADERA_CLARA, P));
  out.push(B(bx - 0.01, by - 0.004, 0.132, bx + 0.212, by + 0.006, 0.2, MADERA_CLARA, P), B(bx - 0.01, by - 0.006, 0.15, bx + 0.212, by - 0.002, 0.16, shade(MADERA_CLARA, 0.85), P));
  // El sombrero de copa
  out.push(B(bx + 0.03, by + 0.012, 0.132, bx + 0.09, by + 0.05, 0.138, HIERRO, P), B(bx + 0.042, by + 0.02, 0.138, bx + 0.078, by + 0.042, 0.19, HIERRO, P));
  out.push(B(bx + 0.042, by + 0.019, 0.142, bx + 0.078, by + 0.043, 0.152, T, P));
  // El libro, abierto boca abajo
  out.push(B(bx + 0.12, by + 0.014, 0.132, bx + 0.18, by + 0.046, 0.14, LOMOS[1], P), B(bx + 0.148, by + 0.014, 0.14, bx + 0.152, by + 0.046, 0.146, shade(LOMOS[1], 0.8), P));
  // El paquete de papel de estraza con su cordel, en el escalón
  out.push(
    B(0.6, Y + 0.064, 0.102, 0.66, Y + 0.094, 0.13, [196, 164, 118], P),
    B(0.628, Y + 0.062, 0.102, 0.632, Y + 0.096, 0.132, PAPEL, P),
    B(0.598, Y + 0.077, 0.102, 0.662, Y + 0.081, 0.132, PAPEL, P),
  );
  return out;
}
