// 1.172 · El barco en botella en miniatura (docs/qa/miniaturas-cola.md): la tercera miniatura de la cola. Francisco, 29-11-2026:
// una inspirada en un anime tipo One Piece, «solo inspiradas, que recuerden a ellas con toque cozy»; al ver la primera versión,
// «quiero que se vea mucho más espectacular». Solo guiños y género: un galeón de colores vivos con tres palos y velas a rayas,
// rompiendo una ola dentro de una botella grande, con una guirnalda de lucecitas en la jarcia, y en la peana un cofre del tesoro
// abierto, un timón, un catalejo, el mapa y un sombrero de paja sobre la botella. Nada de personajes, logos, mascarones ni barcos
// reconocibles: la bandera y el mascarón son un libro. La botella no tiene cristal por delante (las cajas no son transparentes):
// el fondo, la base y dos brillos arriba la dibujan. Las mismas reglas que furniture.js. `T`: el color de la franja del casco.
import { hash } from '../minigames/libreria-puerto/raster';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const NOGAL = [104, 64, 42];
const MADERA_CLARA = [182, 132, 86];
const CASCO = [150, 72, 46];
const CASCO_OSCURO = [92, 46, 34];
const VIDRIO = [190, 226, 222];
const BRILLO = [244, 252, 248];
const CORCHO = [192, 150, 102];
const LACRE = [178, 40, 44];
const MAR = [38, 104, 176];
const MAR_CLARO = [70, 158, 210];
const ESPUMA = [238, 248, 250];
const VELA = [248, 240, 220];
const RAYA = [214, 62, 52];
const PAJA = [238, 202, 98];
const CINTA = [200, 46, 44];
const PERGAMINO = [232, 212, 166];
const TINTA = [120, 84, 56];
const LATON = [214, 170, 72];
const ORO = [255, 210, 92];
const CRISTAL = [255, 224, 150];
const LUZ = [255, 236, 170];
const NEGRO = [34, 32, 40];
const GAVIOTA = [244, 244, 240];

/** El eje de la botella va a lo ancho (x); su sección es un círculo de centro (CY, CZ) y radio R. */
const CY = 0.5;
const CZ = 0.36;
const R = 0.23;
const X0 = 0.07;
const X1 = 0.75;

/** Las fases: 1 la peana, 2 la botella, 3 el mar y el casco, 4 los palos y las velas, 5 la jarcia, las luces y la bandera, 6 acabada. */
export const FASES_BARCO = 6;

function conCaja(out) {
  const CARTON = [196, 160, 112];
  out.push(B(0.06, 0.8, 0.07, 0.22, 0.94, 0.16, CARTON), B(0.06, 0.86, 0.16, 0.22, 0.87, 0.162, shade(CARTON, 0.8), P));
  out.push(B(0.06, 0.94, 0.14, 0.22, 0.97, 0.16, shade(CARTON, 1.08), P), B(0.06, 0.77, 0.14, 0.22, 0.8, 0.16, shade(CARTON, 0.92), P));
  out.push(B(0.08, 0.83, 0.16, 0.2, 0.84, 0.2, VELA, P), B(0.11, 0.88, 0.16, 0.18, 0.892, 0.18, CASCO, P));
  return out;
}

/** Un disco macizo en el plano y-z (para el fondo, los hombros y el cuello de la botella). */
function disco(x0, x1, cy, cz, r, c, extra = {}) {
  const out = [];
  const filas = Math.max(3, Math.round(r / 0.012));
  for (let k = 0; k < filas; k += 1) {
    const z0 = cz - r + (2 * r * k) / filas;
    const z1 = cz - r + (2 * r * (k + 1)) / filas;
    const dz = (z0 + z1) / 2 - cz;
    const hw = Math.sqrt(Math.max(0, r * r - dz * dz));
    out.push(B(x0, cy - hw, z0, x1, cy + hw, z1, c, extra));
  }
  return out;
}

/** Un disco tumbado (plano x-y) de radio `r`, de `z0` a `z1`. */
function plato(cx, cy, z0, z1, r, c, extra = P) {
  const out = [];
  const filas = Math.max(3, Math.round(r / 0.01));
  for (let k = 0; k < filas; k += 1) {
    const y0 = cy - r + (2 * r * k) / filas;
    const y1 = cy - r + (2 * r * (k + 1)) / filas;
    const dy = (y0 + y1) / 2 - cy;
    const hw = Math.sqrt(Math.max(0, r * r - dy * dy));
    out.push(B(cx - hw, y0, z0, cx + hw, y1, z1, c, extra));
  }
  return out;
}

/** Una línea de cubitos de `a` a `b` (para la jarcia, la guirnalda y los radios del timón). */
function linea(a, b, n, lado, c, extra = P) {
  const out = [];
  for (let k = 0; k <= n; k += 1) {
    const t = k / n;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const z = a[2] + (b[2] - a[2]) * t;
    out.push(B(x - lado, y - lado, z - lado, x + lado, y + lado, z + lado, c, extra));
  }
  return out;
}

/** `T`: el color de la franja del casco; `fase`: cuántas piezas lleva montadas (1 a 6). */
export function barcoBotellaMiniatura(T, fase = FASES_BARCO) {
  const out = [];
  // ── La peana: dos escalones de nogal con el canto claro, la placa de latón y dos horquillas donde descansa la botella ──
  out.push(B(0.02, 0.2, 0, 0.98, 0.96, 0.03, NOGAL), B(0.05, 0.23, 0.03, 0.95, 0.93, 0.055, shade(NOGAL, 1.12)));
  out.push(B(0.02, 0.96, 0, 0.98, 0.972, 0.026, MADERA_CLARA, P), B(0.05, 0.93, 0.03, 0.95, 0.94, 0.05, MADERA_CLARA, P));
  out.push(B(0.38, 0.94, 0.008, 0.62, 0.975, 0.024, LATON, P), B(0.41, 0.975, 0.013, 0.59, 0.977, 0.016, shade(LATON, 0.7), P), B(0.43, 0.975, 0.018, 0.57, 0.977, 0.02, shade(LATON, 0.7), P));
  for (const x of [0.2, 0.62]) {
    out.push(B(x - 0.035, CY - 0.15, 0.055, x + 0.035, CY + 0.15, 0.12, MADERA_CLARA));
    out.push(B(x - 0.035, CY - 0.15, 0.12, x + 0.035, CY - 0.1, 0.18, MADERA_CLARA), B(x - 0.035, CY + 0.1, 0.12, x + 0.035, CY + 0.15, 0.18, MADERA_CLARA));
    out.push(B(x - 0.037, CY + 0.15, 0.09, x + 0.037, CY + 0.153, 0.1, LATON, P));
  }
  if (fase < 2) return conCaja(out);
  // ── La botella: la mitad de atrás y el fondo de abajo (de -125° a 90°), el culo, los hombros, el cuello y el corcho lacrado ──
  for (let a = -125; a <= 90; a += 6) {
    const r = (a * Math.PI) / 180;
    const y = CY - R * Math.cos(r);
    const z = CZ + R * Math.sin(r);
    out.push(B(X0, y - 0.008, z - 0.008, X1, y + 0.008, z + 0.008, a > 60 ? shade(VIDRIO, 1.06) : a < -90 ? shade(VIDRIO, 0.94) : VIDRIO, P));
  }
  // Los brillos de arriba, por delante: dibujan el cristal sin tapar el barco
  for (const [a, x0, x1] of [
    [102, X0 + 0.04, X1 - 0.06],
    [110, X0 + 0.04, X1 - 0.06],
    [128, X0 + 0.1, X0 + 0.3],
  ]) {
    const r = (a * Math.PI) / 180;
    out.push(B(x0, CY - R * Math.cos(r) - 0.003, CZ + R * Math.sin(r) - 0.003, x1, CY - R * Math.cos(r) + 0.003, CZ + R * Math.sin(r) + 0.003, BRILLO, P));
  }
  out.push(...disco(X0 - 0.012, X0, CY, CZ, R + 0.004, shade(VIDRIO, 0.9), P));
  out.push(...disco(X1, X1 + 0.03, CY, CZ, R * 0.75, VIDRIO, P), ...disco(X1 + 0.03, X1 + 0.06, CY, CZ, R * 0.45, VIDRIO, P));
  out.push(...disco(X1 + 0.06, 0.9, CY, CZ, 0.06, VIDRIO, P), ...disco(0.885, 0.9, CY, CZ, 0.07, shade(VIDRIO, 1.05), P));
  out.push(...disco(0.9, 0.95, CY, CZ, 0.054, CORCHO), ...disco(0.95, 0.965, CY, CZ, 0.06, LACRE));
  out.push(B(0.955, CY - 0.02, CZ - 0.09, 0.962, CY + 0.02, CZ - 0.05, LACRE, P));
  if (fase < 3) return conCaja(out);
  // ── El mar de resina: hondo, con su franja clara, la ola que rompe en la proa y la estela de popa ──
  const fondo = CZ - R + 0.085;
  for (let x = X0 + 0.01; x < X1 - 0.01; x += 0.025) {
    const ola = Math.sin((x - X0) * 26) * 0.012 + hash(x * 37, 1) * 0.01;
    const alto = fondo + ola;
    const hw = Math.sqrt(Math.max(0, R * R - (alto - 0.01 - CZ) ** 2)) - 0.012;
    out.push(B(x, CY - hw, CZ - R + 0.012, x + 0.025, CY + hw * 0.75, alto - 0.02, MAR, P));
    out.push(B(x, CY - hw, alto - 0.02, x + 0.025, CY + hw * 0.75, alto, MAR_CLARO, P));
    if (hash(x * 11, 2) > 0.35) out.push(B(x + 0.003, CY + hw * 0.75 - 0.03, alto, x + 0.022, CY + hw * 0.75, alto + 0.007, ESPUMA, P));
  }
  // La ola de la proa, levantada y rizada, y la espuma que salta
  out.push(B(0.66, CY - 0.07, fondo - 0.01, 0.72, CY + 0.11, fondo + 0.05, MAR_CLARO, P), B(0.67, CY - 0.06, fondo + 0.05, 0.71, CY + 0.1, fondo + 0.075, MAR_CLARO, P));
  out.push(B(0.66, CY - 0.06, fondo + 0.075, 0.7, CY + 0.1, fondo + 0.09, ESPUMA, P), B(0.65, CY - 0.05, fondo + 0.07, 0.665, CY + 0.09, fondo + 0.08, ESPUMA, P));
  for (let k = 0; k < 7; k += 1)
    out.push(
      B(
        0.64 + hash(k, 5) * 0.08,
        CY + 0.06 + hash(k, 6) * 0.05,
        fondo + 0.09 + hash(k, 7) * 0.05,
        0.648 + hash(k, 5) * 0.08,
        CY + 0.068 + hash(k, 6) * 0.05,
        fondo + 0.098 + hash(k, 7) * 0.05,
        ESPUMA,
        P,
      ),
    );
  // La estela de popa
  for (let k = 0; k < 4; k += 1) out.push(B(0.11 + k * 0.03, CY + 0.06 + k * 0.012, fondo, 0.135 + k * 0.03, CY + 0.075 + k * 0.012, fondo + 0.006, ESPUMA, P));
  // El casco, de popa (izquierda) a proa (derecha), escorado sobre la ola: más estrecho abajo
  const cas = fondo + 0.005;
  out.push(B(0.25, CY - 0.04, cas - 0.03, 0.62, CY + 0.04, cas + 0.02, CASCO_OSCURO));
  out.push(B(0.22, CY - 0.055, cas + 0.02, 0.66, CY + 0.055, cas + 0.09, CASCO));
  out.push(B(0.66, CY - 0.04, cas + 0.035, 0.69, CY + 0.04, cas + 0.1, CASCO), B(0.69, CY - 0.022, cas + 0.055, 0.71, CY + 0.022, cas + 0.11, CASCO));
  // El castillo de popa, alto, con tres ventanas encendidas y el farol
  out.push(B(0.2, CY - 0.055, cas + 0.02, 0.32, CY + 0.055, cas + 0.15, CASCO), B(0.195, CY - 0.06, cas + 0.15, 0.325, CY + 0.06, cas + 0.16, LATON, P));
  for (const x of [0.215, 0.25, 0.285]) out.push(B(x, CY + 0.055, cas + 0.095, x + 0.022, CY + 0.06, cas + 0.13, CRISTAL, G));
  out.push(B(0.2, CY + 0.055, cas + 0.085, 0.32, CY + 0.06, cas + 0.09, LATON, P), B(0.2, CY + 0.055, cas + 0.135, 0.32, CY + 0.06, cas + 0.14, LATON, P));
  // El castillo de proa, más bajo
  out.push(B(0.58, CY - 0.05, cas + 0.09, 0.69, CY + 0.05, cas + 0.115, CASCO), B(0.58, CY - 0.052, cas + 0.115, 0.69, CY + 0.052, cas + 0.12, LATON, P));
  // La franja pintada, el filete dorado, las portas con sus cañoncitos y la borda
  out.push(B(0.22, CY + 0.055, cas + 0.04, 0.66, CY + 0.06, cas + 0.065, T, P));
  out.push(B(0.22, CY + 0.055, cas + 0.065, 0.66, CY + 0.06, cas + 0.07, ORO, P), B(0.22, CY + 0.055, cas + 0.034, 0.66, CY + 0.06, cas + 0.039, ORO, P));
  for (const x of [0.36, 0.42, 0.48, 0.54])
    out.push(B(x, CY + 0.055, cas + 0.074, x + 0.024, CY + 0.06, cas + 0.087, NEGRO, P), B(x + 0.006, CY + 0.06, cas + 0.077, x + 0.018, CY + 0.075, cas + 0.084, shade(NEGRO, 1.4), P));
  out.push(B(0.22, CY - 0.057, cas + 0.09, 0.66, CY + 0.057, cas + 0.097, CASCO_OSCURO, P));
  // El mascarón de proa: un libro abierto dorado
  out.push(
    B(0.71, CY - 0.02, cas + 0.1, 0.735, CY + 0.02, cas + 0.112, ORO, P),
    B(0.715, CY - 0.024, cas + 0.112, 0.74, CY - 0.002, cas + 0.13, ORO, P),
    B(0.715, CY + 0.002, cas + 0.112, 0.74, CY + 0.024, cas + 0.13, ORO, P),
  );
  if (fase < 4) return conCaja(out);
  // ── Los tres palos con sus velas a rayas, hinchadas, y las vergas ──
  const cub = cas + 0.097;
  const palos = [
    [0.27, 0.22, 0.05],
    [0.43, 0.33, 0.085],
    [0.57, 0.28, 0.07],
  ];
  for (const [mx, alto, ancho] of palos) {
    out.push(B(mx - 0.006, CY - 0.006, cub, mx + 0.006, CY + 0.006, cub + alto, NOGAL, P));
    const velas = [
      [cub + 0.035, cub + alto * 0.42, ancho],
      [cub + alto * 0.46, cub + alto * 0.72, ancho * 0.82],
      [cub + alto * 0.75, cub + alto * 0.92, ancho * 0.62],
    ];
    for (const [k, [z0, z1, w]] of velas.entries()) {
      out.push(B(mx - w - 0.008, CY - 0.004, z1, mx + w + 0.008, CY + 0.004, z1 + 0.009, NOGAL, P));
      out.push(B(mx - w, CY + 0.006, z0, mx + w, CY + 0.014, z1, VELA, P), B(mx - w * 0.85, CY + 0.014, z0 + 0.008, mx + w * 0.85, CY + 0.024, z1 - 0.008, VELA, P));
      out.push(B(mx - w * 0.7, CY + 0.024, z0 + 0.016, mx + w * 0.7, CY + 0.03, z1 - 0.016, VELA, P));
      // Rayas verticales rojas (la vela de arriba del mayor, entera de la franja)
      for (let r = -2; r <= 2; r += 2) {
        const rx = mx + (w * 0.85 * r) / 3;
        out.push(B(rx - w * 0.12, CY + 0.03, z0 + 0.018, rx + w * 0.12, CY + 0.033, z1 - 0.018, k === 1 && mx === 0.43 ? T : RAYA, P));
      }
    }
  }
  if (fase < 5) return conCaja(out);
  // ── La cofa, las banderolas, la bandera con un libro, el bauprés con sus foques, la jarcia y la guirnalda de lucecitas ──
  out.push(B(0.41, CY - 0.02, cub + 0.29, 0.45, CY + 0.02, cub + 0.304, NOGAL, P), B(0.41, CY + 0.02, cub + 0.304, 0.45, CY + 0.022, cub + 0.318, NOGAL, P));
  // La bandera del mayor: negra con un libro blanco
  out.push(B(0.436, CY - 0.002, cub + 0.33, 0.5, CY + 0.002, cub + 0.372, NEGRO, P));
  out.push(
    B(0.452, CY + 0.002, cub + 0.34, 0.466, CY + 0.005, cub + 0.362, BRILLO, P),
    B(0.47, CY + 0.002, cub + 0.34, 0.484, CY + 0.005, cub + 0.362, BRILLO, P),
    B(0.466, CY + 0.002, cub + 0.338, 0.47, CY + 0.005, cub + 0.364, shade(BRILLO, 0.7), P),
  );
  // Banderolas largas en lo alto del trinquete y del mesana
  for (const [mx, alto, c] of [
    [0.27, 0.22, T],
    [0.57, 0.28, RAYA],
  ]) {
    out.push(B(mx, CY - 0.002, cub + alto - 0.012, mx + 0.07, CY + 0.002, cub + alto, c, P), B(mx + 0.07, CY - 0.002, cub + alto - 0.009, mx + 0.1, CY + 0.002, cub + alto - 0.003, c, P));
  }
  // El bauprés y sus foques
  out.push(B(0.69, CY - 0.005, cas + 0.105, 0.8, CY + 0.005, cas + 0.115, NOGAL, P));
  for (const [x1, alto] of [
    [0.78, 0.17],
    [0.72, 0.12],
  ])
    for (let k = 0; k < 6; k += 1) {
      const z0 = cas + 0.12 + (k * alto) / 6;
      out.push(B(0.6 + (k * (x1 - 0.6)) / 8, CY + 0.006, z0, x1 - (k * (x1 - 0.6)) / 7, CY + 0.012, z0 + alto / 6, VELA, P));
    }
  // Los obenques: escalerillas del palo mayor a la borda
  for (const lado of [-1, 1]) out.push(...linea([0.43 + lado * 0.012, CY + 0.035, cub + 0.27], [0.43 + lado * 0.09, CY + 0.058, cub + 0.005], 12, 0.002, NEGRO));
  // La guirnalda de lucecitas, de la proa a lo alto de los palos y a la popa
  const tope = (k) => [palos[k][0], CY + 0.012, cub + palos[k][1]];
  for (const [a, b, n] of [
    [[0.8, CY + 0.012, cas + 0.115], tope(2), 9],
    [tope(2), tope(1), 6],
    [tope(1), tope(0), 6],
    [tope(0), [0.2, CY + 0.012, cas + 0.16], 8],
  ]) {
    const pts = linea(a, b, n, 0.0045, LUZ, G);
    pts.forEach((p, k) => {
      // La guirnalda cuelga un poco entre dos puntos
      const t = k / n;
      p.b[2] -= Math.sin(t * Math.PI) * 0.02;
      p.b[5] -= Math.sin(t * Math.PI) * 0.02;
    });
    out.push(...pts);
  }
  // Los faroles de popa
  for (const y of [CY - 0.04, CY + 0.04]) out.push(B(0.19, y - 0.012, cas + 0.16, 0.21, y + 0.012, cas + 0.2, NEGRO, P), B(0.193, y - 0.009, cas + 0.165, 0.207, y + 0.009, cas + 0.195, CRISTAL, G));
  if (fase < 6) return conCaja(out);
  // ── Acabado: el sombrero de paja sobre la botella, el cofre del tesoro abierto, el timón, el catalejo, el mapa y una gaviota ──
  const top = CZ + R + 0.004;
  out.push(...plato(0.6, CY, top, top + 0.008, 0.085, PAJA), ...plato(0.6, CY, top + 0.008, top + 0.022, 0.05, CINTA), ...plato(0.6, CY, top + 0.022, top + 0.05, 0.046, shade(PAJA, 1.05)));
  out.push(...plato(0.6, CY, top + 0.05, top + 0.056, 0.04, shade(PAJA, 1.1)));
  // El cofre, abierto, con las monedas que brillan
  out.push(B(0.06, 0.66, 0.055, 0.2, 0.78, 0.12, CASCO_OSCURO), B(0.06, 0.78, 0.06, 0.2, 0.785, 0.115, LATON, P), B(0.12, 0.785, 0.08, 0.14, 0.79, 0.1, ORO, P));
  out.push(B(0.06, 0.6, 0.12, 0.2, 0.66, 0.2, CASCO_OSCURO), B(0.06, 0.6, 0.12, 0.2, 0.61, 0.2, LATON, P));
  out.push(B(0.07, 0.67, 0.12, 0.19, 0.77, 0.135, ORO, G));
  for (let k = 0; k < 6; k += 1) out.push(B(0.075 + hash(k, 8) * 0.1, 0.68 + hash(k, 9) * 0.08, 0.135, 0.087 + hash(k, 8) * 0.1, 0.692 + hash(k, 9) * 0.08, 0.15, k % 2 ? ORO : shade(ORO, 1.1), G));
  out.push(B(0.21, 0.8, 0.055, 0.225, 0.815, 0.06, ORO, G), B(0.23, 0.84, 0.055, 0.245, 0.855, 0.06, ORO, G));
  // El timón, de pie junto al cofre
  const tc = [0.85, 0.84, 0.16];
  for (let k = 0; k < 16; k += 1) {
    const a = (k / 16) * Math.PI * 2;
    const x = tc[0] + Math.cos(a) * 0.07;
    const z = tc[2] + Math.sin(a) * 0.07;
    out.push(B(x - 0.009, tc[1] - 0.009, z - 0.009, x + 0.009, tc[1] + 0.009, z + 0.009, NOGAL, P));
  }
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    out.push(...linea([tc[0], tc[1], tc[2]], [tc[0] + Math.cos(a) * 0.1, tc[1], tc[2] + Math.sin(a) * 0.1], 6, 0.005, MADERA_CLARA));
    out.push(B(tc[0] + Math.cos(a) * 0.1 - 0.008, tc[1] - 0.008, tc[2] + Math.sin(a) * 0.1 - 0.008, tc[0] + Math.cos(a) * 0.1 + 0.008, tc[1] + 0.008, tc[2] + Math.sin(a) * 0.1 + 0.008, LATON, P));
  }
  out.push(
    B(tc[0] - 0.014, tc[1] - 0.012, tc[2] - 0.014, tc[0] + 0.014, tc[1] + 0.012, tc[2] + 0.014, LATON, P),
    B(tc[0] - 0.006, tc[1] - 0.006, 0.055, tc[0] + 0.006, tc[1] + 0.006, tc[2], NOGAL, P),
    B(tc[0] - 0.03, tc[1] - 0.02, 0.055, tc[0] + 0.03, tc[1] + 0.02, 0.07, NOGAL, P),
  );
  // El catalejo de latón y el mapa del tesoro con su camino de puntos y la cruz
  out.push(B(0.26, 0.86, 0.055, 0.42, 0.885, 0.075, LATON, P), B(0.24, 0.857, 0.053, 0.27, 0.888, 0.078, NOGAL, P), B(0.41, 0.855, 0.052, 0.44, 0.89, 0.08, shade(LATON, 1.1), P));
  out.push(B(0.5, 0.74, 0.055, 0.7, 0.9, 0.059, PERGAMINO, P), B(0.5, 0.74, 0.055, 0.52, 0.9, 0.066, shade(PERGAMINO, 0.9), P), B(0.68, 0.74, 0.055, 0.7, 0.9, 0.066, shade(PERGAMINO, 0.9), P));
  for (let k = 0; k < 6; k += 1) out.push(B(0.54 + k * 0.022, 0.87 - hash(k, 3) * 0.08, 0.059, 0.548 + k * 0.022, 0.878 - hash(k, 3) * 0.08, 0.061, TINTA, P));
  out.push(B(0.66, 0.78, 0.059, 0.682, 0.786, 0.062, CINTA, P), B(0.668, 0.772, 0.059, 0.674, 0.794, 0.062, CINTA, P));
  // Una gaviota posada en el corcho
  out.push(B(0.915, CY - 0.012, CZ + 0.054, 0.95, CY + 0.012, CZ + 0.075, GAVIOTA), B(0.94, CY - 0.008, CZ + 0.075, 0.958, CY + 0.008, CZ + 0.092, GAVIOTA, P));
  out.push(B(0.958, CY - 0.003, CZ + 0.08, 0.968, CY + 0.003, CZ + 0.085, ORO, P), B(0.9, CY - 0.014, CZ + 0.062, 0.93, CY + 0.014, CZ + 0.07, shade(GAVIOTA, 0.75), P));
  return out;
}
