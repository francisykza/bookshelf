// 1.206 · El sofá, rehecho a la altura de los muebles de la casa (Francisco, 4-12-2026: «deberían salir tambien los sofas como
// puntos de vista no solo los sillones»). Estaba retirado desde la reestructuración de muebles del 9-11-2026 (era el sillón
// estirado, de cajas); vuelve con el mismo id, así que quien lo tenía lo conserva, y puede hacer de sillón (ROLES, esenciales.js):
// desde él se mira la habitación. Un sofá de tres plazas con patas de nogal, tres cojines de asiento y tres de respaldo con su
// vivo, brazos enrollados, una manta de punto echada sobre un brazo, dos cojines sueltos y un libro abierto en el asiento. Las
// mismas reglas que furniture.js: solo cajas, en el suelo, x a lo ancho (0..3), y a lo hondo con el frente en y = 2, z arriba.

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };

const NOGAL = [118, 76, 50];
const NOGAL_OSC = [84, 52, 36];
const CREMA = [236, 224, 196];
const LANA = [176, 64, 56];
const PAPEL = [244, 236, 214];
const TAPA = [62, 96, 82];

/** El alto del asiento (lo usa el sitio donde te sientas, actor.js). */
export const ALTO_ASIENTO_SOFA = 0.8;

export function sofa(T) {
  const claro = shade(T, 1.1);
  const hondo = shade(T, 0.8);
  const out = [];

  // ── Las patas de nogal, un poco abiertas, y el listón del frente ──
  for (const [x, y] of [
    [0.18, 0.2],
    [2.7, 0.2],
    [0.18, 1.68],
    [2.7, 1.68],
    [1.44, 0.2],
  ])
    out.push(B(x, y, 0, x + 0.12, y + 0.12, 0.2, NOGAL_OSC));
  out.push(B(0.12, 1.86, 0.2, 2.88, 1.9, 0.26, NOGAL, P));

  // ── La base tapizada, con su vivo abajo ──
  out.push(B(0.08, 0.14, 0.2, 2.92, 1.88, 0.56, T));
  out.push(B(0.07, 0.13, 0.2, 2.93, 1.89, 0.24, hondo, P));

  // ── El respaldo, con su remate mullido ──
  out.push(B(0.08, 0.1, 0.56, 2.92, 0.46, 1.38, T));
  out.push(B(0.06, 0.08, 1.32, 2.94, 0.48, 1.44, claro));

  // ── Tres cojines de asiento y tres de respaldo, cada uno con su vivo ──
  for (let k = 0; k < 3; k += 1) {
    const x0 = 0.43 + k * 0.72;
    const x1 = x0 + 0.7;
    out.push(B(x0, 0.56, 0.56, x1, 1.9, ALTO_ASIENTO_SOFA, claro));
    out.push(B(x0, 1.9, 0.77, x1, 1.91, 0.79, hondo, P), B(x0, 1.9, 0.57, x1, 1.91, 0.59, hondo, P));
    out.push(B(x0, 0.44, 0.8, x1, 0.66, 1.34, claro));
    out.push(B(x0 + 0.03, 0.46, 1.34, x1 - 0.03, 0.64, 1.4, claro));
    out.push(B(x0 + 0.02, 0.66, 1.02, x1 - 0.02, 0.665, 1.04, hondo, P));
  }

  // ── Los brazos, enrollados, con su panel del frente ──
  for (const [x0, x1, r0, r1] of [
    [0.06, 0.42, 0.02, 0.46],
    [2.58, 2.92, 2.54, 2.96],
  ]) {
    out.push(B(x0, 0.12, 0.56, x1, 1.9, 1.06, T));
    out.push(B(r0, 0.16, 1.0, r1, 1.92, 1.12, claro));
    out.push(B(x0 + 0.02, 1.9, 0.62, x1 - 0.02, 1.94, 1.08, hondo, P));
  }

  // ── La manta de punto, crema con dos rayas, echada sobre el brazo derecho, con sus flecos ──
  out.push(B(2.52, 0.7, 1.12, 2.97, 1.4, 1.16, CREMA));
  out.push(B(2.95, 0.7, 0.46, 2.99, 1.4, 1.16, CREMA));
  out.push(B(2.53, 0.7, 0.82, 2.57, 1.4, 1.13, CREMA));
  for (const y of [0.84, 1.24]) out.push(B(2.52, y, 1.16, 2.97, y + 0.06, 1.165, LANA, P), B(2.99, y, 0.46, 2.995, y + 0.06, 1.16, LANA, P));
  for (let k = 0; k < 6; k += 1) out.push(B(2.955, 0.72 + k * 0.12, 0.38, 2.985, 0.76 + k * 0.12, 0.46, shade(CREMA, 0.9), P));

  // ── Dos cojines sueltos: uno de lana roja con su botón y otro crema a rayas ──
  out.push(B(0.46, 0.64, 0.8, 0.98, 0.84, 1.24, LANA));
  out.push(B(0.69, 0.84, 0.99, 0.75, 0.86, 1.05, shade(LANA, 0.6), P));
  out.push(B(2.02, 0.62, 0.8, 2.52, 0.82, 1.22, CREMA));
  for (const z of [0.9, 1.02, 1.14]) out.push(B(2.02, 0.82, z, 2.52, 0.825, z + 0.035, hondo, P));

  // ── Un libro abierto en el cojín del centro ──
  out.push(B(1.32, 1.22, ALTO_ASIENTO_SOFA - 0.01, 1.68, 1.48, ALTO_ASIENTO_SOFA + 0.01, TAPA, P));
  out.push(B(1.3, 1.2, ALTO_ASIENTO_SOFA + 0.01, 1.7, 1.5, ALTO_ASIENTO_SOFA + 0.04, PAPEL));
  out.push(B(1.49, 1.2, ALTO_ASIENTO_SOFA + 0.04, 1.51, 1.5, ALTO_ASIENTO_SOFA + 0.045, shade(PAPEL, 0.7), P));
  return out;
}
