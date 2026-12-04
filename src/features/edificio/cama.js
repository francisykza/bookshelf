// 1.200 · La cama, rehecha a la altura de los muebles de la casa (Francisco, 4-12-2026: «añadas una cama»). Estaba retirada desde
// la reestructuración de muebles del 9-11-2026 (era de cuatro cajas); vuelve con el mismo id, así que quien la tenía la conserva.
// Una cama de matrimonio de nogal con cabecero de cuarterones y remate escalonado, postes torneados con su perilla, colchón con
// vivo, la sábana vuelta, dos almohadas y un cojín, el edredón acolchado del tono elegido cayendo por los lados, una manta de
// cuadros a los pies y un libro abierto. Las mismas reglas que furniture.js: solo cajas, en el suelo, x a lo ancho, y a lo hondo
// con el frente (los pies) en y = d y el cabecero en y = 0, z arriba; `grain: 0` en lo liso.

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };

const NOGAL = [118, 76, 50];
const NOGAL_OSC = [84, 52, 36];
const NOGAL_CLARO = [146, 98, 64];
const SABANA = [246, 242, 232];
const COLCHON = [232, 224, 208];
const LANA_A = [176, 64, 56];
const LANA_B = [232, 214, 178];
const LANA_C = [70, 92, 74];
const PAPEL = [244, 236, 214];
const TAPA = [62, 96, 82];

/** Un poste torneado: base cuadrada, fuste con anillos y una perilla arriba. */
function poste(x, y, alto) {
  const out = [B(x, y, 0, x + 0.2, y + 0.2, 0.16, NOGAL_OSC), B(x + 0.03, y + 0.03, 0.16, x + 0.17, y + 0.17, alto - 0.14, NOGAL)];
  for (const z of [0.3, alto * 0.55, alto - 0.24]) out.push(B(x - 0.01, y - 0.01, z, x + 0.21, y + 0.21, z + 0.05, NOGAL_CLARO));
  out.push(B(x + 0.01, y + 0.01, alto - 0.14, x + 0.19, y + 0.19, alto - 0.04, NOGAL_OSC), B(x + 0.04, y + 0.04, alto - 0.04, x + 0.16, y + 0.16, alto + 0.06, NOGAL_CLARO));
  return out;
}

export function cama(T) {
  const claro = shade(T, 1.08);
  const hondo = shade(T, 0.82);
  const out = [];

  // ── La madera: cuatro postes, largueros, el somier y el piecero bajo ──
  out.push(...poste(0, 0, 1.78), ...poste(2.8, 0, 1.78), ...poste(0, 3.8, 0.98), ...poste(2.8, 3.8, 0.98));
  out.push(B(0.04, 0.2, 0.26, 0.16, 3.8, 0.46, NOGAL), B(2.84, 0.2, 0.26, 2.96, 3.8, 0.46, NOGAL));
  out.push(B(0.04, 0.2, 0.24, 0.16, 3.8, 0.27, NOGAL_OSC, P), B(2.84, 0.2, 0.24, 2.96, 3.8, 0.27, NOGAL_OSC, P));
  out.push(B(0.16, 0.2, 0.3, 2.84, 3.8, 0.42, NOGAL_OSC));
  // El piecero: un panel con su moldura arriba
  out.push(B(0.2, 3.84, 0.2, 2.8, 3.94, 0.74, NOGAL), B(0.18, 3.82, 0.74, 2.82, 3.98, 0.82, NOGAL_CLARO));
  for (const [x0, x1] of [
    [0.36, 1.42],
    [1.58, 2.64],
  ])
    out.push(B(x0, 3.94, 0.3, x1, 3.95, 0.64, shade(NOGAL, 0.86), P), B(x0 + 0.06, 3.95, 0.36, x1 - 0.06, 3.955, 0.58, NOGAL_CLARO, P));

  // ── El cabecero: dos cuarterones con su marco y un remate escalonado, más alto en el centro ──
  out.push(B(0.2, 0.04, 0.42, 2.8, 0.16, 1.5, NOGAL));
  for (const [x0, x1] of [
    [0.34, 1.42],
    [1.58, 2.66],
  ]) {
    out.push(B(x0, 0.16, 0.6, x1, 0.17, 1.34, shade(NOGAL, 0.84), P));
    out.push(B(x0 + 0.08, 0.17, 0.68, x1 - 0.08, 0.175, 1.26, NOGAL_CLARO, P));
    out.push(B(x0 + 0.16, 0.175, 0.76, x1 - 0.16, 0.18, 1.18, NOGAL, P));
  }
  out.push(B(0.18, 0.02, 1.5, 2.82, 0.18, 1.6, NOGAL_CLARO));
  out.push(B(0.6, 0.03, 1.6, 2.4, 0.17, 1.7, NOGAL));
  out.push(B(1.0, 0.04, 1.7, 2.0, 0.16, 1.8, NOGAL_CLARO));
  out.push(B(1.4, 0.05, 1.8, 1.6, 0.15, 1.88, NOGAL_OSC));

  // ── El colchón, con su vivo ──
  out.push(B(0.18, 0.2, 0.42, 2.82, 3.8, 0.66, COLCHON));
  out.push(B(0.17, 0.19, 0.62, 2.83, 3.81, 0.64, shade(COLCHON, 0.8), P), B(0.17, 0.19, 0.44, 2.83, 3.81, 0.46, shade(COLCHON, 0.8), P));

  // ── Las almohadas (dos, mullidas) y el cojín del tono del edredón, con su botón ──
  for (const x0 of [0.3, 1.56]) {
    out.push(B(x0, 0.26, 0.66, x0 + 1.14, 0.96, 0.9, SABANA));
    out.push(B(x0 + 0.06, 0.3, 0.9, x0 + 1.08, 0.92, 0.98, shade(SABANA, 1.02)));
    out.push(B(x0 + 0.04, 0.94, 0.7, x0 + 1.1, 0.98, 0.86, shade(SABANA, 0.86), P));
  }
  out.push(B(1.12, 0.86, 0.66, 1.88, 1.06, 1.12, hondo), B(1.16, 0.88, 1.12, 1.84, 1.04, 1.16, T));
  out.push(B(1.46, 1.06, 0.86, 1.54, 1.08, 0.94, shade(T, 0.6), P));

  // ── El edredón: cae por los lados y por los pies, acolchado en cuadros, con la sábana vuelta encima ──
  out.push(B(0.1, 1.2, 0.44, 0.18, 3.86, 0.8, T), B(2.82, 1.2, 0.44, 2.9, 3.86, 0.8, T), B(0.18, 3.8, 0.44, 2.82, 3.88, 0.8, T));
  out.push(B(0.18, 1.2, 0.66, 2.82, 3.8, 0.8, T));
  out.push(B(0.22, 1.26, 0.8, 2.78, 3.76, 0.84, claro));
  for (let x = 0.62; x < 2.7; x += 0.44) out.push(B(x - 0.015, 1.4, 0.84, x + 0.015, 3.76, 0.845, hondo, P));
  for (let y = 1.84; y < 3.7; y += 0.44) out.push(B(0.22, y - 0.015, 0.84, 2.78, y + 0.015, 0.845, hondo, P));
  // El bajo del edredón, un poco más oscuro por la sombra
  out.push(B(0.09, 1.2, 0.44, 0.1, 3.87, 0.5, hondo, P), B(2.9, 1.2, 0.44, 2.91, 3.87, 0.5, hondo, P));
  // La sábana vuelta, con su vainica
  out.push(B(0.14, 1.08, 0.66, 2.86, 1.44, 0.88, SABANA));
  out.push(B(0.14, 1.4, 0.86, 2.86, 1.43, 0.885, shade(SABANA, 0.84), P));
  for (let x = 0.24; x < 2.8; x += 0.14) out.push(B(x, 1.44, 0.83, x + 0.06, 1.45, 0.86, shade(SABANA, 0.86), P));

  // ── La manta de cuadros, doblada a los pies y colgando por un lado ──
  const cuadro = (i, j) => ((i + j) % 2 ? LANA_A : (i % 3 === 0 || j % 3 === 0 ? LANA_C : LANA_B));
  for (let i = 0; i < 8; i += 1)
    for (let j = 0; j < 2; j += 1) out.push(B(0.16 + i * 0.335, 3.02 + j * 0.26, 0.84, 0.16 + (i + 1) * 0.335, 3.02 + (j + 1) * 0.26, 0.9, cuadro(i, j)));
  for (let j = 0; j < 2; j += 1) out.push(B(2.9, 3.02 + j * 0.26, 0.5, 2.96, 3.02 + (j + 1) * 0.26, 0.9, cuadro(9, j)));
  out.push(B(2.9, 3.0, 0.46, 2.97, 3.56, 0.5, LANA_A));
  for (let k = 0; k < 7; k += 1) out.push(B(2.92, 3.04 + k * 0.075, 0.4, 2.95, 3.07 + k * 0.075, 0.46, LANA_B, P));

  // ── Un libro abierto sobre el edredón, con su cinta ──
  out.push(B(1.86, 2.04, 0.845, 2.5, 2.46, 0.87, TAPA));
  out.push(B(1.88, 2.06, 0.87, 2.17, 2.44, 0.9, PAPEL), B(2.19, 2.06, 0.87, 2.48, 2.44, 0.9, PAPEL));
  out.push(B(2.17, 2.06, 0.87, 2.19, 2.44, 0.885, shade(PAPEL, 0.7), P));
  for (let k = 0; k < 5; k += 1) out.push(B(1.92, 2.12 + k * 0.06, 0.9, 2.13, 2.135 + k * 0.06, 0.902, [150, 136, 118], P), B(2.23, 2.12 + k * 0.06, 0.9, 2.44, 2.135 + k * 0.06, 0.902, [150, 136, 118], P));
  out.push(B(2.17, 2.44, 0.84, 2.2, 2.6, 0.87, [176, 52, 48], P));
  return out;
}
