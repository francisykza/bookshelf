// 1.177 · El bar del sótano en miniatura: la quinta miniatura de la cola. Francisco, 29-11-2026: «otra que sea el bar iconico de
// como conoci a vuestra madre»; aprobó el plan con «Sí, así». Solo el género y el ambiente (el bar de barrio de Nueva York de una
// comedia de amigos): un semisótano abierto como una casa de muñecas, con la escalera de bajada desde la puerta de la calle y su
// barandilla, el ladrillo visto, las ventanas altas a la acera, la barra de madera con el espejo y las botellas, el reservado de
// cuero con la mesa del grupo, cuadros y la luz cálida del letrero (sin letras de verdad: ni el nombre ni el logotipo del bar de la
// serie). Al ver la primera lámina (Francisco: «la del bar que tenga algo más de dimension»): paredes más altas, el techo de vigas
// vistas con lámparas que cuelgan sobre la barra y sobre la mesa y una planta de arriba en el rincón del fondo
// (el entresuelo con su barandilla, el sofá y la lámpara), para que el local tenga volumen. Las mismas reglas que furniture.js.
// `T`: el cuero del reservado.
import { hash } from '../minigames/libreria-puerto/raster';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const NOGAL = [104, 64, 42];
const MADERA_CLARA = [182, 132, 86];
const TARIMA = [132, 86, 54];
const BARRA = [92, 54, 36];
const LADRILLO = [158, 78, 56];
const LLAGA = [196, 172, 150];
const LATON = [214, 170, 72];
const ORO = [255, 210, 92];
const CRISTAL = [255, 224, 150];
const ESPEJO = [176, 196, 196];
const NOCHE = [44, 58, 92];
const VIGA = [84, 52, 34];
const VERDE = [64, 104, 80];
const ACERA = [132, 130, 128];
const HIERRO = [40, 40, 46];
const PUERTA = [52, 88, 70];
const LETRERO = [38, 66, 54];
const PAPEL = [236, 228, 206];
const CERVEZA = [226, 156, 52];
const ESPUMA = [248, 242, 226];
const AMARILLO = [246, 204, 64];
const BOTELLAS = [
  [128, 150, 62],
  [196, 120, 48],
  [110, 60, 40],
  [214, 196, 140],
  [70, 110, 90],
];
const LIENZOS = [
  [86, 124, 160],
  [196, 150, 90],
  [120, 140, 96],
  [170, 92, 80],
];

/** El suelo, las paredes (al fondo y a la izquierda) y lo alto de la escalera. */
const F = 0.05;
const ALTO = 0.84;
const MURO_Y = 0.12;
const MURO_X = 0.1;
const RELLANO = 0.38;
const PELDANOS = 8;
const HUELLA = 0.07;

/** Las fases: 1 la peana y la tarima, 2 las paredes, las ventanas, la puerta y la escalera, 3 la barra, 4 el reservado, 5 los cuadros y las luces, 6 acabada. */
export const FASES_BAR = 6;

function conCaja(out) {
  const CARTON = [196, 160, 112];
  out.push(B(0.13, 0.8, F, 0.29, 0.92, 0.14, CARTON), B(0.13, 0.855, 0.14, 0.29, 0.865, 0.142, shade(CARTON, 0.8), P));
  out.push(B(0.13, 0.92, 0.12, 0.29, 0.95, 0.14, shade(CARTON, 1.08), P), B(0.13, 0.77, 0.12, 0.29, 0.8, 0.14, shade(CARTON, 0.92), P));
  out.push(B(0.15, 0.82, 0.14, 0.27, 0.832, 0.152, LADRILLO, P), B(0.18, 0.87, 0.14, 0.23, 0.882, 0.18, BARRA, P));
  return out;
}

/** El alto de la escalera en `y` (el rellano arriba, al fondo; los peldaños bajan hacia delante). */
function escalon(y) {
  if (y < MURO_Y + 0.14) return RELLANO;
  const k = Math.floor((y - MURO_Y - 0.14) / HUELLA) + 1;
  return k >= PELDANOS ? F : RELLANO - ((RELLANO - F) * k) / PELDANOS;
}
const FIN_ESCALERA = MURO_Y + 0.14 + HUELLA * (PELDANOS - 1);

/** Una línea de cubitos de `a` a `b`. */
function linea(a, b, n, lado, c, extra = P) {
  const out = [];
  for (let k = 0; k <= n; k += 1) {
    const t = k / n;
    out.push(
      B(
        a[0] + (b[0] - a[0]) * t - lado,
        a[1] + (b[1] - a[1]) * t - lado,
        a[2] + (b[2] - a[2]) * t - lado,
        a[0] + (b[0] - a[0]) * t + lado,
        a[1] + (b[1] - a[1]) * t + lado,
        a[2] + (b[2] - a[2]) * t + lado,
        c,
        extra,
      ),
    );
  }
  return out;
}

/** Un cuadro colgado: el marco y el lienzo, en la pared del fondo (`cara` 'y') o en la de la izquierda ('x'). */
function cuadro(out, cara, u0, u1, z0, z1, marco, lienzo, k) {
  const g = 0.012;
  if (cara === 'y') {
    out.push(B(u0, MURO_Y, z0, u1, MURO_Y + 0.012, z1, marco, P), B(u0 + g, MURO_Y + 0.012, z0 + g, u1 - g, MURO_Y + 0.014, z1 - g, lienzo, P));
    out.push(B(u0 + g, MURO_Y + 0.014, z0 + g, u1 - g, MURO_Y + 0.016, z0 + g + (z1 - z0) * (0.25 + hash(k, 3) * 0.2), shade(lienzo, 0.75), P));
  } else {
    out.push(B(MURO_X, u0, z0, MURO_X + 0.012, u1, z1, marco, P), B(MURO_X + 0.012, u0 + g, z0 + g, MURO_X + 0.014, u1 - g, z1 - g, lienzo, P));
    out.push(B(MURO_X + 0.014, u0 + g, z0 + g, MURO_X + 0.016, u1 - g, z0 + g + (z1 - z0) * (0.25 + hash(k, 3) * 0.2), shade(lienzo, 0.75), P));
  }
}

/** `T`: el cuero del reservado; `fase`: cuántas piezas lleva montadas (1 a 6). */
export function barSotanoMiniatura(T, fase = FASES_BAR) {
  const out = [];
  // ── La peana de nogal, con su canto claro y la placa de latón, y la tarima del bar, tabla a tabla ──
  out.push(B(0.02, 0.04, 0, 0.98, 0.98, 0.03, NOGAL), B(0.02, 0.98, 0, 0.98, 0.992, 0.026, MADERA_CLARA, P));
  out.push(B(0.38, 0.97, 0.008, 0.62, 0.995, 0.024, LATON, P), B(0.41, 0.995, 0.013, 0.59, 0.997, 0.016, shade(LATON, 0.7), P), B(0.43, 0.995, 0.018, 0.57, 0.997, 0.02, shade(LATON, 0.7), P));
  for (let x = 0.04, k = 0; x < 0.96; x += 0.064, k += 1) {
    const x1 = Math.min(0.96, x + 0.064);
    const corte = 0.3 + hash(k, 1) * 0.5;
    out.push(B(x, 0.06, 0.03, x1 - 0.003, corte, F, shade(TARIMA, 0.9 + hash(k, 2) * 0.2)), B(x, corte + 0.003, 0.03, x1 - 0.003, 0.96, F, shade(TARIMA, 0.9 + hash(k, 4) * 0.2)));
    out.push(B(x1 - 0.003, 0.06, 0.03, x1, 0.96, F - 0.002, shade(TARIMA, 0.6), P));
  }
  if (fase < 2) return conCaja(out);
  // ── Las paredes de ladrillo visto: el fondo y la izquierda, con su cornisa de madera; cada ladrillo, de su tono ──
  out.push(B(0.04, 0.06, F, 0.96, MURO_Y, ALTO, LLAGA), B(0.04, 0.06, F, MURO_X, 0.96, ALTO, LLAGA));
  out.push(B(0.03, 0.05, ALTO, 0.97, MURO_Y + 0.01, ALTO + 0.02, NOGAL), B(0.03, 0.05, ALTO, MURO_X + 0.01, 0.97, ALTO + 0.02, NOGAL));
  const tapa = (x, z) => (fase >= 3 && x > 0.37 && x < 0.93 && z < 0.5) || (x > 0.12 && x < 0.28 && z > RELLANO - 0.01 && z < 0.61);
  const tapaX = (y, z) => z < escalon(y) + 0.005 || (z > 0.45 && z < 0.61 && ((y > 0.34 && y < 0.5) || (y > 0.58 && y < 0.74)));
  for (let fila = 0, z = F + 0.004; z < ALTO - 0.02; fila += 1, z += 0.03) {
    const z1 = z + 0.023;
    for (let x = 0.04 - (fila % 2 ? 0.032 : 0); x < 0.96; x += 0.064) {
      const a = Math.max(MURO_X, x + 0.004);
      const b = Math.min(0.96, x + 0.06);
      if (b - a < 0.01 || tapa((a + b) / 2, z)) continue;
      out.push(B(a, MURO_Y, z, b, MURO_Y + 0.005, z1, shade(LADRILLO, 0.84 + hash(fila * 31 + x * 100, 5) * 0.3), P));
    }
    for (let y = MURO_Y - (fila % 2 ? 0 : 0.032); y < 0.96; y += 0.064) {
      const a = Math.max(MURO_Y + 0.005, y + 0.004);
      const b = Math.min(0.96, y + 0.06);
      if (b - a < 0.01 || tapaX((a + b) / 2, z)) continue;
      out.push(B(MURO_X, a, z, MURO_X + 0.005, b, z1, shade(LADRILLO, 0.84 + hash(fila * 17 + y * 100, 6) * 0.3), P));
    }
  }
  // Las dos ventanas altas, a ras de la acera: la noche, la acera, los barrotes y la luz de una farola
  for (const [y0, y1] of [
    [0.34, 0.5],
    [0.58, 0.74],
  ]) {
    out.push(B(MURO_X - 0.005, y0, 0.45, MURO_X + 0.012, y1, 0.61, HIERRO, P));
    out.push(B(MURO_X + 0.01, y0 + 0.012, 0.462, MURO_X + 0.014, y1 - 0.012, 0.598, NOCHE, P), B(MURO_X + 0.012, y0 + 0.012, 0.462, MURO_X + 0.016, y1 - 0.012, 0.49, ACERA, P));
    out.push(B(MURO_X + 0.013, (y0 + y1) / 2 + 0.02, 0.55, MURO_X + 0.017, (y0 + y1) / 2 + 0.035, 0.575, CRISTAL, G));
    for (let y = y0 + 0.03; y < y1 - 0.01; y += 0.03) out.push(B(MURO_X + 0.014, y, 0.49, MURO_X + 0.02, y + 0.006, 0.56, HIERRO, P));
    out.push(B(MURO_X + 0.012, y0 + 0.008, 0.525, MURO_X + 0.02, y1 - 0.008, 0.531, HIERRO, P));
  }
  // Por fuera: las hiladas de ladrillo, la luz de dentro por las ventanas y la puerta vista desde la calle
  for (let fila = 0, z = F + 0.004; z < ALTO - 0.02; fila += 1, z += 0.03) {
    const c = shade(LADRILLO, fila % 2 ? 0.9 : 1.02);
    out.push(B(0.036, 0.06, z, 0.04, 0.96, z + 0.023, c, P), B(0.04, 0.056, z, 0.96, 0.06, z + 0.023, c, P));
  }
  for (const [y0, y1] of [
    [0.34, 0.5],
    [0.58, 0.74],
  ])
    out.push(B(0.03, y0, 0.45, 0.04, y1, 0.61, HIERRO, P), B(0.028, y0 + 0.012, 0.462, 0.032, y1 - 0.012, 0.598, CRISTAL, G));
  out.push(B(0.12, 0.05, RELLANO, 0.28, 0.06, 0.61, NOGAL), B(0.135, 0.044, RELLANO, 0.265, 0.05, 0.57, PUERTA), B(0.15, 0.04, 0.47, 0.25, 0.044, 0.555, CRISTAL, G));
  // La puerta de la calle, arriba del rellano: verde, con su cristal encendido, el montante y el pomo
  out.push(B(0.12, MURO_Y - 0.004, RELLANO, 0.28, MURO_Y + 0.012, 0.61, NOGAL));
  out.push(B(0.135, MURO_Y + 0.012, RELLANO, 0.265, MURO_Y + 0.02, 0.57, PUERTA));
  out.push(B(0.15, MURO_Y + 0.02, 0.47, 0.25, MURO_Y + 0.024, 0.555, CRISTAL, G), B(0.198, MURO_Y + 0.024, 0.47, 0.202, MURO_Y + 0.028, 0.555, PUERTA, P));
  out.push(B(0.135, MURO_Y + 0.012, 0.575, 0.265, MURO_Y + 0.02, 0.6, CRISTAL, G), B(0.24, MURO_Y + 0.02, 0.43, 0.25, MURO_Y + 0.03, 0.44, LATON, P));
  for (const z of [0.4, 0.44]) out.push(B(0.15, MURO_Y + 0.02, z, 0.25, MURO_Y + 0.024, z + 0.022, shade(PUERTA, 0.85), P));
  // La escalera de bajada, pegada a la pared de la izquierda: el rellano, los peldaños con su canto y el zanco
  out.push(B(MURO_X, MURO_Y, F, 0.3, MURO_Y + 0.14, RELLANO, BARRA), B(MURO_X, MURO_Y, RELLANO - 0.008, 0.3, MURO_Y + 0.14, RELLANO, MADERA_CLARA, P));
  for (let k = 1; k < PELDANOS; k += 1) {
    const y0 = MURO_Y + 0.14 + (k - 1) * HUELLA;
    const top = RELLANO - ((RELLANO - F) * k) / PELDANOS;
    out.push(B(MURO_X, y0, F, 0.28, y0 + HUELLA, top, k % 2 ? BARRA : shade(BARRA, 1.08)));
    out.push(B(MURO_X, y0, top - 0.006, 0.28, y0 + 0.012, top + 0.002, MADERA_CLARA, P));
    out.push(B(0.28, y0, F, 0.292, y0 + HUELLA, top + 0.03, NOGAL, P));
  }
  // La barandilla: los balaustres y el pasamanos, del rellano al pie
  for (let k = 0; k < PELDANOS; k += 1) {
    const y = MURO_Y + 0.15 + k * HUELLA + 0.02;
    const top = escalon(y);
    out.push(B(0.283, y - 0.005, top, 0.293, y + 0.005, top + 0.13, NOGAL, P));
  }
  out.push(...linea([0.288, MURO_Y + 0.15, RELLANO + 0.14], [0.288, FIN_ESCALERA + 0.03, F + 0.14], 26, 0.008, MADERA_CLARA));
  out.push(B(0.278, FIN_ESCALERA + 0.02, F, 0.298, FIN_ESCALERA + 0.04, F + 0.17, NOGAL), B(0.274, FIN_ESCALERA + 0.016, F + 0.17, 0.302, FIN_ESCALERA + 0.044, F + 0.185, LATON, P));
  for (const y of [MURO_Y + 0.02, MURO_Y + 0.13]) out.push(B(0.29, y - 0.005, RELLANO, 0.3, y + 0.005, RELLANO + 0.13, NOGAL, P));
  out.push(B(0.29, MURO_Y + 0.01, RELLANO + 0.12, 0.3, MURO_Y + 0.15, RELLANO + 0.14, MADERA_CLARA, P));
  // El techo de vigas vistas: dos vigas de la pared de la izquierda hacia delante (cortadas, como una casa de muñecas), con sus
  // escuadras de hierro, y la carrera que las recibe en la pared del fondo
  out.push(B(MURO_X, MURO_Y, ALTO - 0.05, 0.96, MURO_Y + 0.03, ALTO - 0.01, VIGA));
  for (const y of [0.36, 0.82]) {
    out.push(B(MURO_X, y - 0.022, ALTO - 0.055, 0.96, y + 0.022, ALTO - 0.01, VIGA), B(0.955, y - 0.022, ALTO - 0.055, 0.962, y + 0.022, ALTO - 0.01, shade(VIGA, 1.45), P));
    out.push(B(MURO_X, y - 0.012, ALTO - 0.11, MURO_X + 0.012, y + 0.012, ALTO - 0.055, HIERRO, P), B(MURO_X, y - 0.012, ALTO - 0.067, MURO_X + 0.05, y + 0.012, ALTO - 0.055, HIERRO, P));
  }
  // El entresuelo, en el rincón del fondo a la izquierda (sobre la puerta y la escalera): el forjado, la barandilla y una lámpara
  const EZ = 0.64;
  out.push(B(MURO_X, MURO_Y, EZ, 0.34, 0.3, EZ + 0.025, VIGA), B(MURO_X, MURO_Y, EZ + 0.025, 0.34, 0.3, EZ + 0.03, MADERA_CLARA, P));
  for (const [x, y] of [
    [0.335, 0.295],
    [0.335, 0.2],
    [0.335, 0.13],
    [0.27, 0.295],
    [0.2, 0.295],
    [0.13, 0.295],
  ])
    out.push(B(x - 0.005, y - 0.005, EZ + 0.03, x + 0.005, y + 0.005, EZ + 0.1, NOGAL, P));
  out.push(B(0.33, MURO_Y, EZ + 0.095, 0.342, 0.3, EZ + 0.107, MADERA_CLARA, P), B(MURO_X, 0.29, EZ + 0.095, 0.342, 0.302, EZ + 0.107, MADERA_CLARA, P));
  if (fase < 3) return conCaja(out);
  // ── La barra: el mueble del fondo con el espejo y las baldas de botellas, el mostrador de madera con cuarterones, los grifos y los taburetes ──
  out.push(B(0.38, MURO_Y, F, 0.92, MURO_Y + 0.08, 0.2, BARRA), B(0.375, MURO_Y, 0.2, 0.925, MURO_Y + 0.09, 0.212, NOGAL));
  for (let x = 0.4; x < 0.9; x += 0.1) out.push(B(x, MURO_Y + 0.08, F + 0.02, x + 0.08, MURO_Y + 0.084, 0.18, shade(BARRA, 1.15), P));
  out.push(B(0.42, MURO_Y, 0.212, 0.88, MURO_Y + 0.006, 0.45, ESPEJO, P));
  for (let k = 0; k < 5; k += 1) out.push(B(0.43 + k * 0.1, MURO_Y + 0.006, 0.22, 0.47 + k * 0.1, MURO_Y + 0.008, 0.44, shade(ESPEJO, 1.08), P));
  out.push(B(0.38, MURO_Y, 0.212, 0.42, MURO_Y + 0.07, 0.5, NOGAL), B(0.88, MURO_Y, 0.212, 0.92, MURO_Y + 0.07, 0.5, NOGAL));
  out.push(B(0.37, MURO_Y, 0.48, 0.93, MURO_Y + 0.08, 0.5, NOGAL), B(0.375, MURO_Y + 0.07, 0.47, 0.925, MURO_Y + 0.085, 0.48, MADERA_CLARA, P));
  for (const z of [0.29, 0.37]) {
    out.push(B(0.42, MURO_Y, z - 0.008, 0.88, MURO_Y + 0.06, z, NOGAL, P));
    // Botellas finas con su cuello y su tapón, separadas para que se vea el espejo detrás (no un estante de libros)
    for (let k = 0; k < 16; k += 1) {
      const x = 0.43 + k * 0.028;
      const alto = 0.028 + hash(k, z * 100) * 0.018;
      const c = BOTELLAS[(k * 3 + Math.round(z * 100)) % BOTELLAS.length];
      out.push(B(x, MURO_Y + 0.024, z, x + 0.013, MURO_Y + 0.037, z + alto, c, k % 3 === 1 ? G : P));
      out.push(B(x + 0.002, MURO_Y + 0.026, z + alto, x + 0.011, MURO_Y + 0.035, z + alto + 0.006, shade(c, 0.85), P));
      out.push(
        B(x + 0.0045, MURO_Y + 0.0285, z + alto + 0.006, x + 0.0085, MURO_Y + 0.0325, z + alto + 0.024, shade(c, 0.75), P),
        B(x + 0.004, MURO_Y + 0.028, z + alto + 0.024, x + 0.009, MURO_Y + 0.033, z + alto + 0.028, k % 2 ? LATON : HIERRO, P),
      );
    }
  }
  // Vasos boca abajo en lo alto del mueble
  for (let k = 0; k < 6; k += 1) out.push(B(0.44 + k * 0.012, MURO_Y + 0.03, 0.212, 0.449 + k * 0.012, MURO_Y + 0.044, 0.232, shade(ESPEJO, 1.12), P));
  // El mostrador
  const MY0 = 0.3;
  const MY1 = 0.4;
  out.push(B(0.36, MY0, F, 0.93, MY1, 0.24, BARRA), B(0.35, MY0 - 0.01, 0.24, 0.94, MY1 + 0.025, 0.262, shade(BARRA, 0.8)));
  out.push(B(0.35, MY1 + 0.02, 0.236, 0.94, MY1 + 0.03, 0.258, NOGAL, P));
  for (let x = 0.38; x < 0.92; x += 0.09) {
    out.push(B(x, MY1, F + 0.035, x + 0.07, MY1 + 0.006, 0.21, shade(BARRA, 1.18), P), B(x + 0.01, MY1 + 0.006, F + 0.05, x + 0.06, MY1 + 0.009, 0.195, shade(BARRA, 1.05), P));
  }
  out.push(B(0.36, MY1, F, 0.93, MY1 + 0.008, F + 0.03, NOGAL, P));
  // La barra de latón para los pies, con sus soportes
  out.push(B(0.37, MY1 + 0.03, F + 0.04, 0.92, MY1 + 0.042, F + 0.052, LATON, P));
  for (let x = 0.4; x < 0.92; x += 0.13) out.push(B(x, MY1 + 0.004, F + 0.04, x + 0.008, MY1 + 0.036, F + 0.05, LATON, P));
  // Los grifos de cerveza
  for (const x of [0.52, 0.56, 0.6]) out.push(B(x, 0.33, 0.262, x + 0.012, 0.345, 0.3, LATON, P), B(x + 0.002, 0.333, 0.3, x + 0.01, 0.342, 0.33, HIERRO, P));
  // Los taburetes, con su asiento de cuero, el aro y la pata
  for (const x of [0.46, 0.6, 0.74, 0.88]) {
    out.push(B(x - 0.006, 0.474, F, x + 0.006, 0.486, 0.17, HIERRO, P), B(x - 0.024, 0.456, 0.09, x + 0.024, 0.504, 0.098, LATON, P));
    out.push(B(x - 0.03, 0.45, F, x + 0.03, 0.51, F + 0.008, HIERRO, P));
    out.push(B(x - 0.034, 0.446, 0.17, x + 0.034, 0.514, 0.188, [96, 50, 36]), B(x - 0.03, 0.45, 0.188, x + 0.03, 0.51, 0.194, [116, 62, 44], P));
  }
  if (fase < 4) return conCaja(out);
  // ── El reservado de cuero, en ele, con los respaldos capitoné, el marco de madera y la mesa del grupo ──
  const RX = 0.5;
  const RY = 0.56;
  out.push(B(RX, RY, F, 0.95, RY + 0.11, 0.13, NOGAL), B(RX, RY, F, RX + 0.11, 0.96, 0.13, NOGAL));
  out.push(B(RX + 0.02, RY + 0.025, 0.13, 0.95, RY + 0.115, 0.16, T), B(RX + 0.025, RY + 0.02, 0.13, RX + 0.115, 0.96, 0.16, T));
  out.push(B(RX + 0.02, RY + 0.1, 0.13, 0.95, RY + 0.12, 0.155, shade(T, 0.85), P), B(RX + 0.1, RY + 0.11, 0.13, RX + 0.12, 0.96, 0.155, shade(T, 0.85), P));
  // Los respaldos altos, con los botones del capitoné
  out.push(B(RX, RY, 0.13, 0.95, RY + 0.03, 0.32, T), B(RX, RY, 0.13, RX + 0.03, 0.96, 0.32, T));
  out.push(B(RX - 0.006, RY - 0.006, 0.32, 0.956, RY + 0.036, 0.334, NOGAL), B(RX - 0.006, RY - 0.006, 0.32, RX + 0.036, 0.966, 0.334, NOGAL));
  for (let k = 0; k < 7; k += 1) {
    const x = RX + 0.07 + k * 0.055;
    if (x < 0.94) out.push(B(x, RY + 0.03, 0.17, x + 0.006, RY + 0.034, 0.31, shade(T, 0.8), P));
    const y = RY + 0.07 + k * 0.055;
    if (y < 0.95) out.push(B(RX + 0.03, y, 0.17, RX + 0.034, y + 0.006, 0.31, shade(T, 0.8), P));
  }
  for (const z of [0.21, 0.27]) {
    for (let k = 0; k < 7; k += 1) {
      const x = RX + 0.095 + k * 0.055;
      if (x < 0.94) out.push(B(x, RY + 0.03, z, x + 0.008, RY + 0.036, z + 0.008, shade(T, 0.65), P));
      const y = RY + 0.095 + k * 0.055;
      if (y < 0.95) out.push(B(RX + 0.03, y, z, RX + 0.036, y + 0.008, z + 0.008, shade(T, 0.65), P));
    }
  }
  // Los laterales de madera del reservado
  out.push(B(0.94, RY, F, 0.96, RY + 0.12, 0.3, NOGAL), B(RX, 0.95, F, RX + 0.12, 0.97, 0.3, NOGAL));
  // La mesa: tablero de madera con el canto claro y el pie
  out.push(B(0.645, 0.705, F, 0.665, 0.725, 0.2, HIERRO, P), B(0.6, 0.68, F, 0.71, 0.75, F + 0.01, HIERRO, P));
  out.push(B(0.63, 0.68, 0.2, 0.92, 0.92, 0.218, BARRA), B(0.63, 0.92, 0.2, 0.92, 0.926, 0.218, MADERA_CLARA, P), B(0.92, 0.68, 0.2, 0.926, 0.926, 0.218, MADERA_CLARA, P));
  out.push(B(0.765, 0.79, F, 0.785, 0.81, 0.2, HIERRO, P), B(0.72, 0.76, F, 0.83, 0.84, F + 0.01, HIERRO, P));
  if (fase < 5) return conCaja(out);
  // ── El letrero encendido sobre la barra (letras de luz sin palabra), los apliques, la lámpara de la mesa y los cuadros ──
  out.push(B(0.44, MURO_Y, 0.505, 0.86, MURO_Y + 0.02, 0.61, ORO, P), B(0.45, MURO_Y + 0.02, 0.515, 0.85, MURO_Y + 0.024, 0.6, LETRERO, P));
  const letras = [1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1];
  letras.forEach((on, k) => {
    if (!on) return;
    const x = 0.47 + k * 0.026;
    const alto = k % 3 === 0 ? 0.05 : 0.038;
    out.push(B(x, MURO_Y + 0.024, 0.538, x + 0.016, MURO_Y + 0.03, 0.538 + alto, CRISTAL, G));
  });
  // Las dos lamparitas de cuello que alumbran el letrero
  for (const x of [0.52, 0.78]) {
    out.push(...linea([x, MURO_Y + 0.004, 0.62], [x, MURO_Y + 0.05, 0.635], 4, 0.004, LATON));
    out.push(B(x - 0.018, MURO_Y + 0.04, 0.615, x + 0.018, MURO_Y + 0.07, 0.635, LATON, P), B(x - 0.014, MURO_Y + 0.045, 0.61, x + 0.014, MURO_Y + 0.065, 0.616, CRISTAL, G));
  }
  // Apliques en las paredes, con su tulipa encendida
  for (const [cara, u, z] of [
    ['y', 0.33, 0.44],
    ['x', 0.86, 0.42],
    ['x', 0.53, 0.32],
  ]) {
    if (cara === 'y') out.push(B(u - 0.006, MURO_Y, z, u + 0.006, MURO_Y + 0.03, z + 0.01, LATON, P), B(u - 0.016, MURO_Y + 0.02, z + 0.01, u + 0.016, MURO_Y + 0.05, z + 0.05, CRISTAL, G));
    else out.push(B(MURO_X, u - 0.006, z, MURO_X + 0.03, u + 0.006, z + 0.01, LATON, P), B(MURO_X + 0.02, u - 0.016, z + 0.01, MURO_X + 0.05, u + 0.016, z + 0.05, CRISTAL, G));
  }
  // Las lámparas de la barra, colgadas de la viga: cable, pantalla verde de latón y la bombilla
  for (const x of [0.5, 0.68, 0.86]) {
    out.push(B(x - 0.003, 0.357, 0.5, x + 0.003, 0.363, ALTO - 0.055, HIERRO, P));
    out.push(B(x - 0.03, 0.33, 0.46, x + 0.03, 0.39, 0.5, VERDE, P), B(x - 0.034, 0.326, 0.456, x + 0.034, 0.394, 0.462, LATON, P), B(x - 0.018, 0.342, 0.446, x + 0.018, 0.378, 0.456, CRISTAL, G));
  }
  // La lámpara de cristal de colores, colgada sobre la mesa del grupo
  out.push(B(0.772, 0.817, 0.44, 0.778, 0.823, ALTO - 0.055, HIERRO, P));
  out.push(B(0.73, 0.775, 0.4, 0.82, 0.865, 0.43, [196, 110, 60], G), B(0.745, 0.79, 0.43, 0.805, 0.85, 0.444, [120, 150, 80], P), B(0.738, 0.783, 0.39, 0.812, 0.857, 0.4, CRISTAL, G));
  for (const [x, y] of [
    [0.73, 0.775],
    [0.8, 0.775],
    [0.73, 0.845],
    [0.8, 0.845],
  ])
    out.push(B(x, y, 0.4, x + 0.02, y + 0.02, 0.43, [170, 70, 60], G));
  // En el entresuelo: un sofá pequeño de cuero, una lámpara de pie encendida y una pila de libros
  out.push(
    B(0.12, MURO_Y + 0.01, 0.67, 0.26, MURO_Y + 0.07, 0.7, shade(T, 0.9)),
    B(0.12, MURO_Y + 0.01, 0.7, 0.26, MURO_Y + 0.03, 0.75, T),
    B(0.12, MURO_Y + 0.01, 0.7, 0.135, MURO_Y + 0.07, 0.725, T),
    B(0.245, MURO_Y + 0.01, 0.7, 0.26, MURO_Y + 0.07, 0.725, T),
  );
  out.push(B(0.29, MURO_Y + 0.03, 0.67, 0.296, MURO_Y + 0.036, 0.76, LATON, P), B(0.275, MURO_Y + 0.015, 0.76, 0.311, MURO_Y + 0.051, 0.79, CRISTAL, G));
  out.push(B(0.15, 0.22, 0.67, 0.2, 0.26, 0.685, LIENZOS[0], P), B(0.155, 0.222, 0.685, 0.195, 0.256, 0.698, LIENZOS[1], P));
  // Los cuadros: en la pared del fondo, junto a la puerta, y a la izquierda, sobre el pie de la escalera
  cuadro(out, 'y', 0.3, 0.36, 0.22, 0.31, ORO, LIENZOS[0], 1);
  cuadro(out, 'y', 0.295, 0.365, 0.33, 0.41, NOGAL, LIENZOS[1], 2);
  cuadro(out, 'x', 0.78, 0.9, 0.22, 0.34, NOGAL, LIENZOS[2], 3);
  cuadro(out, 'x', 0.8, 0.88, 0.37, 0.46, ORO, LIENZOS[3], 4);
  cuadro(out, 'x', 0.88, 0.94, 0.47, 0.56, NOGAL, LIENZOS[0], 5);
  if (fase < 6) return conCaja(out);
  // ── Acabado: las pintas del grupo, la cesta, un libro abierto y la vela; el paraguas amarillo, los abrigos, la diana y la pizarra ──
  for (const [x, y] of [
    [0.66, 0.76],
    [0.7, 0.86],
    [0.8, 0.88],
    [0.87, 0.78],
    [0.85, 0.7],
  ]) {
    out.push(B(x, y, 0.218, x + 0.022, y + 0.022, 0.262, CERVEZA, G), B(x, y, 0.262, x + 0.022, y + 0.022, 0.272, ESPUMA, P));
  }
  out.push(B(0.74, 0.78, 0.218, 0.8, 0.84, 0.235, [196, 150, 90], P), B(0.746, 0.786, 0.235, 0.794, 0.834, 0.242, AMARILLO, P));
  out.push(B(0.67, 0.81, 0.218, 0.72, 0.85, 0.222, PAPEL, P), B(0.694, 0.81, 0.222, 0.696, 0.85, 0.225, shade(PAPEL, 0.8), P));
  out.push(B(0.88, 0.86, 0.218, 0.9, 0.88, 0.24, [170, 60, 50], P), B(0.886, 0.866, 0.24, 0.894, 0.874, 0.25, ORO, G));
  // El paraguas amarillo en su paragüero, al pie de la escalera
  out.push(B(0.135, 0.865, F, 0.185, 0.915, 0.11, HIERRO, P), B(0.132, 0.862, 0.11, 0.188, 0.918, 0.116, LATON, P));
  out.push(B(0.154, 0.884, 0.1, 0.166, 0.896, 0.15, AMARILLO, P), B(0.151, 0.881, 0.15, 0.169, 0.899, 0.23, AMARILLO, P), B(0.154, 0.884, 0.23, 0.166, 0.896, 0.25, shade(AMARILLO, 0.9), P));
  out.push(B(0.157, 0.887, 0.25, 0.163, 0.893, 0.285, NOGAL, P), B(0.157, 0.887, 0.285, 0.18, 0.893, 0.292, NOGAL, P), B(0.174, 0.887, 0.272, 0.18, 0.893, 0.292, NOGAL, P));
  // Los abrigos colgados junto a la puerta y la diana de la pared
  out.push(B(0.3, MURO_Y, 0.56, 0.36, MURO_Y + 0.012, 0.57, NOGAL, P));
  for (const [x, c] of [
    [0.305, [86, 70, 60]],
    [0.335, [60, 76, 110]],
  ])
    out.push(B(x, MURO_Y + 0.012, 0.46, x + 0.026, MURO_Y + 0.03, 0.56, c, P), B(x + 0.006, MURO_Y + 0.03, 0.47, x + 0.02, MURO_Y + 0.034, 0.545, shade(c, 0.8), P));
  out.push(B(MURO_X, 0.6, 0.18, MURO_X + 0.012, 0.68, 0.26, NOGAL, P), B(MURO_X + 0.012, 0.61, 0.19, MURO_X + 0.016, 0.67, 0.25, [40, 40, 44], P));
  out.push(B(MURO_X + 0.016, 0.625, 0.205, MURO_X + 0.019, 0.655, 0.235, [196, 60, 50], P), B(MURO_X + 0.019, 0.636, 0.216, MURO_X + 0.021, 0.644, 0.224, PAPEL, P));
  // La pizarra de pie, junto a la barra
  out.push(B(0.34, 0.46, F, 0.42, 0.47, 0.2, NOGAL), B(0.345, 0.47, F + 0.04, 0.415, 0.474, 0.195, [44, 54, 50], P));
  for (let k = 0; k < 4; k += 1) out.push(B(0.355, 0.474, 0.17 - k * 0.03, 0.355 + 0.02 + hash(k, 9) * 0.035, 0.476, 0.176 - k * 0.03, PAPEL, P));
  return out;
}
