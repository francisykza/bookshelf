// 1.177 · La torre del dragón en miniatura: la cuarta miniatura de la cola. Francisco, 29-11-2026: «una inspirada en alas de sangre
// que sea espectacular pero sin perder ese toque cozy»; aprobó el plan con «Sí, así». Al ver la primera lámina: «quiero que la del
// dragon sea mucho más espectacular e incluso de mas tamaño». Ocupa dos casillas (2 × 1). Solo el género (dragones y una academia
// de jinetes): la torre de piedra de una academia sobre un risco, con un dragón enorme dormido enroscado alrededor (la cola sube en
// espiral hasta el estudio), una ala abierta detrás de la torre como un dosel y la otra recogida, y la cabeza apoyada en el risco
// entre las patas; arriba, el estudio con chimenea, libros, la ventana encendida y un balconcito; en la última pieza, las brasas del
// pecho, una guirnalda de farolillos, un banco con manta y libros, té y luciérnagas. Nada de nombres, escudos, emblemas ni dragones
// reconocibles. Las mismas reglas que furniture.js, en una celda de 2 × 1. `T`: el color de las escamas del dragón.
import { hash } from '../minigames/libreria-puerto/raster';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const mezcla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const NOGAL = [104, 64, 42];
const MADERA_CLARA = [182, 132, 86];
const LATON = [214, 170, 72];
const ROCA = [112, 108, 104];
const PIEDRA = [164, 154, 138];
const LLAGA = [120, 112, 102];
const MUSGO = [96, 128, 76];
const HIERBA = [122, 150, 84];
const VIGA = [96, 62, 40];
const YESO = [234, 220, 190];
const PIZARRA = [74, 80, 96];
const LADRILLO = [150, 84, 62];
const ORO = [255, 210, 92];
const CRISTAL = [255, 224, 150];
const FUEGO = [255, 168, 84];
const BRASA = [255, 120, 48];
const MARFIL = [232, 218, 186];
const NEGRO = [40, 34, 38];
const HUMO = [214, 210, 204];
const MANTA = [150, 60, 54];
const LOMOS = [
  [150, 52, 46],
  [64, 96, 128],
  [96, 120, 74],
  [196, 150, 70],
  [110, 70, 110],
];
const FAROLILLOS = [
  [255, 214, 120],
  [255, 170, 96],
  [250, 236, 170],
];

/** La torre, a la izquierda: centro (CX, CY); radio de la piedra y del estudio. El suelo del risco, a SUELO. */
const CX = 0.6;
const CY = 0.44;
const RT = 0.17;
const RE = 0.215;
const SUELO = 0.07;
const PIEDRA_Z = 0.72;
const ESTUDIO_Z = 0.93;

/** Las fases: 1 el risco, 2 la torre, 3 el estudio y el tejado, 4 el dragón, 5 las alas y los cuernos, 6 acabada. */
export const FASES_DRAGON = 6;

function conCaja(out) {
  const CARTON = [196, 160, 112];
  out.push(B(1.78, 0.8, SUELO, 1.94, 0.94, 0.16, CARTON), B(1.78, 0.86, 0.16, 1.94, 0.87, 0.162, shade(CARTON, 0.8), P));
  out.push(B(1.78, 0.94, 0.14, 1.94, 0.97, 0.16, shade(CARTON, 1.08), P), B(1.78, 0.77, 0.14, 1.94, 0.8, 0.16, shade(CARTON, 0.92), P));
  out.push(B(1.8, 0.83, 0.16, 1.92, 0.84, 0.2, PIEDRA, P), B(1.83, 0.88, 0.16, 1.9, 0.892, 0.18, [150, 52, 46], P));
  return out;
}

/** Un cilindro de pie (franjas a lo largo de x), de `z0` a `z1`, con pocas franjas para que no pese. */
function cilindro(cx, cy, z0, z1, r, c, extra = {}, filas = 9) {
  const out = [];
  for (let k = 0; k < filas; k += 1) {
    const y0 = cy - r + (2 * r * k) / filas;
    const y1 = cy - r + (2 * r * (k + 1)) / filas;
    const dy = (y0 + y1) / 2 - cy;
    const hw = Math.sqrt(Math.max(0, r * r - dy * dy));
    out.push(B(cx - hw, y0, z0, cx + hw, y1, z1, c, extra));
  }
  return out;
}

/** Un punto en la pared de un cilindro de radio `r` alrededor de la torre, en el ángulo `a` (grados; 0 a la derecha, 90 al frente). */
const enPared = (r, a) => [CX + r * Math.cos((a * Math.PI) / 180), CY + r * Math.sin((a * Math.PI) / 180)];

/** Una línea de cubitos de `a` a `b`, tan juntos que se lee seguida (nunca un collar de cuentas). */
function linea(a, b, n, lado, c, extra = P) {
  const out = [];
  n = Math.max(n, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / lado));
  for (let k = 0; k <= n; k += 1) {
    const t = k / n;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const z = a[2] + (b[2] - a[2]) * t;
    out.push(B(x - lado, y - lado, z - lado, x + lado, y + lado, z + lado, c, extra));
  }
  return out;
}

/** Una curva suave (Catmull-Rom) por los puntos `pts`, en `t` de 0 a 1. */
function curva(pts, t) {
  const n = pts.length - 1;
  const s = Math.min(n - 1e-9, Math.max(0, t * n));
  const i = Math.floor(s);
  const u = s - i;
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u));
}

/**
 * El cuerpo, del pecho (t = 0) a la punta de la cola (t = 1): por detrás de la torre y por la izquierda sobre el risco, y la cola
 * sube en espiral por la piedra (por encima de la puerta) hasta el estudio.
 */
const CUERPO = [
  [1.2, 0.52, 0.17],
  [1.04, 0.26, 0.165],
  [0.74, 0.12, 0.155],
  [0.38, 0.16, 0.148],
  [0.2, 0.42, 0.142],
  [0.26, 0.7, 0.134],
  [0.42, 0.8, 0.128],
  [0.47, 0.63, 0.3],
  [0.62, 0.65, 0.42],
  [0.8, 0.47, 0.53],
  [0.66, 0.235, 0.63],
  [0.44, 0.31, 0.71],
];
const grosor = (t) => 0.12 - 0.094 * t ** 0.9;

/** El cuello, del pecho a la cabeza: sube en arco y baja hasta dejarla apoyada en el risco. */
const CUELLO = [
  [1.2, 0.52, 0.2],
  [1.34, 0.46, 0.36],
  [1.5, 0.44, 0.34],
  [1.63, 0.5, 0.22],
];

/**
 * Un ala en el plano y = `y` (la membrana mira al frente): el borde de arriba va del hombro a la muñeca y a la punta del dedo más
 * largo; el de abajo, festoneado entre las puntas. `hombro`, `muneca` y cada punta son [x, z].
 */
function ala(out, { y, hombro, muneca, puntas, piel, hueso, festón = 0.05 }) {
  const porX = (pts) => pts.slice().sort((a, b) => a[0] - b[0]);
  const arriba = porX([hombro, muneca, puntas[0]]);
  const abajo = porX([...puntas, hombro]);
  const valor = (pts, u, curvo) => {
    for (let k = 0; k < pts.length - 1; k += 1) {
      const [x0, z0] = pts[k];
      const [x1, z1] = pts[k + 1];
      if (u >= x0 && u <= x1) {
        const t = (u - x0) / Math.max(1e-6, x1 - x0);
        return { z: z0 + (z1 - z0) * t + (curvo ? Math.sin(t * Math.PI) * festón : 0), k };
      }
    }
    return { z: pts[0][1], k: 0 };
  };
  const u0 = arriba[0][0];
  const u1 = arriba[arriba.length - 1][0];
  const paso = 0.022;
  for (let u = u0; u < u1; u += paso) {
    const m = u + paso / 2;
    const zt = valor(arriba, m, false).z;
    const { z: zb, k } = valor(abajo, m, true);
    if (zt <= zb) continue;
    const base = k % 2 ? shade(piel, 0.86) : piel;
    // Tres bandas, más clara hacia arriba (la luz pasa por la membrana)
    for (let b = 0; b < 3; b += 1) {
      const z0 = zb + ((zt - zb) * b) / 3;
      const z1 = zb + ((zt - zb) * (b + 1)) / 3;
      out.push(B(u, y - 0.007, z0, u + paso, y + 0.007, z1, shade(base, 0.86 + b * 0.09), P));
    }
  }
  // Los huesos, por delante de la membrana: el brazo y los dedos hasta cada punta, y la garra de la muñeca
  const yy = y + 0.012;
  out.push(...linea([hombro[0], yy, hombro[1]], [muneca[0], yy, muneca[1]], 0, 0.014, hueso));
  for (const [px, pz] of puntas) out.push(...linea([muneca[0], yy, muneca[1]], [px, yy, pz], 0, 0.007, hueso));
  out.push(B(muneca[0] - 0.012, yy - 0.01, muneca[1], muneca[0] + 0.012, yy + 0.01, muneca[1] + 0.05, MARFIL, P));
}

/** `T`: el color de las escamas; `fase`: cuántas piezas lleva montadas (1 a 6). */
export function torreDragonMiniatura(T, fase = FASES_DRAGON) {
  const out = [];
  const ESCAMA = T;
  const ESCAMA_OSCURA = shade(T, 0.66);
  const PIEL = mezcla(shade(T, 1.3), [236, 120, 96], 0.28);
  const HUESO = shade(T, 0.52);
  const VIENTRE = mezcla(T, [236, 176, 104], 0.62);
  // ── El risco: la peana de nogal con su canto claro y la placa de latón; encima, la roca con peñas, musgo, hierba y el camino ──
  out.push(B(0.02, 0.04, 0, 1.98, 0.98, 0.03, NOGAL), B(0.02, 0.98, 0, 1.98, 0.992, 0.026, MADERA_CLARA, P));
  out.push(B(0.85, 0.97, 0.008, 1.15, 0.995, 0.024, LATON, P), B(0.88, 0.995, 0.013, 1.12, 0.997, 0.016, shade(LATON, 0.7), P), B(0.9, 0.995, 0.018, 1.1, 0.997, 0.02, shade(LATON, 0.7), P));
  out.push(B(0.05, 0.07, 0.03, 1.95, 0.95, SUELO, ROCA));
  // Losas de la roca de distinto tono, para que no sea un tablero liso
  for (let k = 0; k < 34; k += 1) {
    const x = 0.06 + hash(k, 1) * 1.8;
    const y = 0.08 + hash(k, 2) * 0.82;
    out.push(B(x, y, SUELO, x + 0.06 + hash(k, 3) * 0.08, Math.min(0.94, y + 0.05 + hash(k, 4) * 0.06), SUELO + 0.004, shade(ROCA, 0.88 + hash(k, 5) * 0.24), P));
  }
  // Peñas sueltas por el borde, de distinto alto, alguna con musgo
  for (let k = 0; k < 26; k += 1) {
    const borde = k % 4;
    const s = 0.035 + hash(k, 6) * 0.04;
    const x = borde < 2 ? 0.08 + hash(k, 7) * 1.84 : borde === 2 ? 0.08 + hash(k, 7) * 0.06 : 1.86 + hash(k, 7) * 0.06;
    const y = borde === 0 ? 0.1 + hash(k, 8) * 0.06 : borde === 1 ? 0.86 + hash(k, 8) * 0.06 : 0.12 + hash(k, 8) * 0.76;
    if (borde === 1 && x > 0.5 && x < 0.72) continue;
    const alto = SUELO + 0.02 + hash(k, 9) * 0.07;
    out.push(B(x - s, Math.max(0.06, y - s), SUELO - 0.01, x + s, Math.min(0.95, y + s), alto, shade(ROCA, 0.82 + hash(k, 10) * 0.3)));
    if (hash(k, 11) > 0.45) out.push(B(x - s * 0.8, Math.max(0.06, y - s * 0.6), alto, x + s * 0.5, Math.min(0.95, y + s * 0.6), alto + 0.006, MUSGO, P));
  }
  // El resalte del risco donde apoya la cabeza
  out.push(B(1.44, 0.42, SUELO, 1.92, 0.94, SUELO + 0.02, shade(ROCA, 1.06)), B(1.46, 0.44, SUELO + 0.02, 1.9, 0.93, SUELO + 0.024, shade(ROCA, 1.12), P));
  for (let k = 0; k < 16; k += 1) {
    const x = 0.08 + hash(k, 12) * 1.8;
    const y = 0.62 + hash(k, 13) * 0.3;
    if (x > 0.5 && x < 0.72) continue;
    out.push(B(x, y, SUELO, x + 0.03, y + 0.022, SUELO + 0.012 + hash(k, 14) * 0.014, k % 3 ? HIERBA : MUSGO, P));
  }
  for (let k = 0; k < 5; k += 1) {
    const y = CY + RT + 0.03 + k * 0.065;
    out.push(B(CX - 0.05 + hash(k, 21) * 0.012, y, SUELO - 0.004, CX + 0.045 + hash(k, 22) * 0.012, y + 0.05, SUELO + 0.006, shade(PIEDRA, 1.05 - k * 0.03), P));
  }
  if (fase < 2) return conCaja(out);
  // ── La torre: piedra que se estrecha al subir, con las hiladas, piedras salientes, la puerta en arco y saeteras encendidas ──
  const radio = (z) => (z < 0.3 ? RT + 0.014 : z < 0.52 ? RT + 0.005 : RT - 0.004);
  for (const [z0, z1] of [
    [SUELO, 0.3],
    [0.3, 0.52],
    [0.52, PIEDRA_Z],
  ])
    out.push(...cilindro(CX, CY, z0, z1, radio(z0), PIEDRA));
  out.push(...cilindro(CX, CY, SUELO, SUELO + 0.035, RT + 0.026, shade(PIEDRA, 0.86)));
  for (let z = 0.14; z < PIEDRA_Z; z += 0.075) out.push(...cilindro(CX, CY, z, z + 0.007, radio(z) + 0.003, LLAGA, P));
  for (let k = 0; k < 34; k += 1) {
    const a = -45 + hash(k, 31) * 220;
    const z = 0.1 + hash(k, 32) * 0.58;
    const [x, y] = enPared(radio(z) + 0.002, a);
    out.push(B(x - 0.02, y - 0.02, z, x + 0.02, y + 0.02, z + 0.03, shade(PIEDRA, 0.86 + hash(k, 33) * 0.26), P));
  }
  // La puerta en arco, de roble con herrajes, y la luz por el montante
  const fy = CY + RT + 0.014;
  out.push(B(CX - 0.06, fy - 0.01, SUELO, CX + 0.06, fy + 0.014, 0.25, shade(PIEDRA, 0.82)));
  out.push(B(CX - 0.048, fy, SUELO, CX + 0.048, fy + 0.016, 0.21, VIGA), B(CX - 0.036, fy, 0.21, CX + 0.036, fy + 0.016, 0.23, VIGA));
  out.push(B(CX - 0.048, fy + 0.016, 0.1, CX + 0.048, fy + 0.019, 0.112, NEGRO, P), B(CX - 0.048, fy + 0.016, 0.165, CX + 0.048, fy + 0.019, 0.177, NEGRO, P));
  out.push(B(CX - 0.03, fy + 0.016, 0.19, CX + 0.03, fy + 0.018, 0.206, CRISTAL, G), B(CX + 0.026, fy + 0.016, 0.13, CX + 0.038, fy + 0.024, 0.142, LATON, P));
  for (const [a, z] of [
    [70, 0.36],
    [20, 0.46],
    [110, 0.56],
    [-20, 0.3],
    [40, 0.62],
  ]) {
    const [x, y] = enPared(radio(z) + 0.002, a);
    out.push(B(x - 0.018, y - 0.018, z - 0.012, x + 0.018, y + 0.018, z + 0.085, shade(PIEDRA, 0.8)));
    out.push(B(x - 0.01 + (a < 45 ? 0.012 : 0), y - 0.01 + (a >= 45 ? 0.012 : 0), z, x + 0.01 + (a < 45 ? 0.012 : 0), y + 0.01 + (a >= 45 ? 0.012 : 0), z + 0.07, CRISTAL, G));
  }
  if (fase < 3) return conCaja(out);
  // ── El estudio de arriba: canecillos, el muro de yeso con entramado, la ventana grande con libros, el balcón, la chimenea y el tejado ──
  for (let k = 0; k < 12; k += 1) {
    const [x, y] = enPared(RT + 0.014, k * 30 + 8);
    out.push(B(x - 0.018, y - 0.018, PIEDRA_Z - 0.04, x + 0.018, y + 0.018, PIEDRA_Z, shade(PIEDRA, 0.9)));
  }
  out.push(...cilindro(CX, CY, PIEDRA_Z, PIEDRA_Z + 0.022, RE + 0.012, VIGA));
  out.push(...cilindro(CX, CY, PIEDRA_Z + 0.022, ESTUDIO_Z, RE, YESO, {}, 11));
  out.push(...cilindro(CX, CY, ESTUDIO_Z - 0.004, ESTUDIO_Z + 0.018, RE + 0.014, VIGA, {}, 11));
  for (let k = 0; k < 12; k += 1) {
    const [x, y] = enPared(RE + 0.003, k * 30 + 24);
    out.push(B(x - 0.009, y - 0.009, PIEDRA_Z + 0.022, x + 0.009, y + 0.009, ESTUDIO_Z, VIGA, P));
  }
  for (const a of [-60, 160, 196, -100]) {
    const [x0, y0] = enPared(RE + 0.003, a - 12);
    const [x1, y1] = enPared(RE + 0.003, a + 12);
    out.push(...linea([x0, y0, PIEDRA_Z + 0.03], [x1, y1, ESTUDIO_Z - 0.01], 0, 0.006, VIGA));
  }
  // La ventana grande del frente: el cerco, la luz, el parteluz y las baldas de libros de dentro
  const ey = CY + RE;
  const wz = PIEDRA_Z + 0.04;
  out.push(B(CX - 0.085, ey - 0.01, wz, CX + 0.085, ey + 0.014, wz + 0.15, VIGA));
  out.push(B(CX - 0.072, ey + 0.008, wz + 0.01, CX + 0.072, ey + 0.015, wz + 0.14, CRISTAL, G));
  for (const [z, n] of [
    [wz + 0.014, 13],
    [wz + 0.056, 12],
  ])
    for (let k = 0; k < n; k += 1) {
      const x = CX - 0.07 + k * 0.0107;
      out.push(B(x, ey + 0.012, z, x + 0.0085, ey + 0.017, z + 0.028 + hash(k, z * 100) * 0.01, LOMOS[(k + Math.round(z * 100)) % LOMOS.length], P));
    }
  out.push(B(CX - 0.075, ey + 0.014, wz + 0.05, CX + 0.075, ey + 0.019, wz + 0.056, VIGA, P), B(CX - 0.005, ey + 0.014, wz + 0.01, CX + 0.005, ey + 0.019, wz + 0.14, VIGA, P));
  out.push(B(CX - 0.075, ey + 0.014, wz + 0.096, CX + 0.075, ey + 0.019, wz + 0.102, VIGA, P));
  // El balconcito: el suelo de tablas, la barandilla y una lámpara
  out.push(B(CX - 0.1, ey, PIEDRA_Z + 0.004, CX + 0.1, ey + 0.07, PIEDRA_Z + 0.022, VIGA));
  for (const [x, y] of [
    [CX - 0.095, ey + 0.065],
    [CX - 0.03, ey + 0.065],
    [CX + 0.03, ey + 0.065],
    [CX + 0.095, ey + 0.065],
    [CX - 0.095, ey + 0.02],
    [CX + 0.095, ey + 0.02],
  ])
    out.push(B(x - 0.005, y - 0.005, PIEDRA_Z + 0.022, x + 0.005, y + 0.005, PIEDRA_Z + 0.075, VIGA, P));
  out.push(B(CX - 0.1, ey + 0.06, PIEDRA_Z + 0.07, CX + 0.1, ey + 0.07, PIEDRA_Z + 0.08, MADERA_CLARA, P));
  out.push(B(CX - 0.1, ey, PIEDRA_Z + 0.07, CX - 0.09, ey + 0.07, PIEDRA_Z + 0.08, MADERA_CLARA, P), B(CX + 0.09, ey, PIEDRA_Z + 0.07, CX + 0.1, ey + 0.07, PIEDRA_Z + 0.08, MADERA_CLARA, P));
  // La ventana del lado: dentro arde la chimenea (el resplandor y la repisa)
  const [wx, wy] = enPared(RE, 0);
  out.push(B(wx - 0.012, wy - 0.06, wz, wx + 0.012, wy + 0.06, wz + 0.14, VIGA));
  out.push(B(wx + 0.008, wy - 0.048, wz + 0.01, wx + 0.015, wy + 0.048, wz + 0.13, FUEGO, G), B(wx + 0.012, wy - 0.05, wz + 0.06, wx + 0.018, wy + 0.05, wz + 0.066, VIGA, P));
  out.push(B(wx + 0.012, wy - 0.004, wz + 0.01, wx + 0.018, wy + 0.004, wz + 0.13, VIGA, P));
  // El tejado cónico de pizarra, en anillos, con su remate dorado y una banderola lisa
  const anillos = 10;
  for (let k = 0; k < anillos; k += 1) {
    const r = (RE + 0.05) * (1 - k / anillos) + 0.014;
    out.push(...cilindro(CX, CY, ESTUDIO_Z + 0.018 + k * 0.026, ESTUDIO_Z + 0.018 + (k + 1) * 0.026, r, k % 2 ? PIZARRA : shade(PIZARRA, 1.12), {}, Math.max(4, Math.round(11 - k * 0.7))));
  }
  const cima = ESTUDIO_Z + 0.018 + anillos * 0.026;
  out.push(B(CX - 0.007, CY - 0.007, cima, CX + 0.007, CY + 0.007, cima + 0.12, ORO, P), B(CX - 0.014, CY - 0.014, cima + 0.03, CX + 0.014, CY + 0.014, cima + 0.044, ORO, P));
  out.push(
    B(CX + 0.007, CY - 0.002, cima + 0.08, CX + 0.07, CY + 0.002, cima + 0.115, [150, 52, 46], P),
    B(CX + 0.07, CY - 0.002, cima + 0.088, CX + 0.095, CY + 0.002, cima + 0.106, [150, 52, 46], P),
  );
  // La chimenea de ladrillo, atrás a la derecha
  out.push(B(CX + 0.09, CY - 0.15, ESTUDIO_Z - 0.03, CX + 0.17, CY - 0.07, cima - 0.02, LADRILLO), B(CX + 0.084, CY - 0.156, cima - 0.02, CX + 0.176, CY - 0.064, cima, shade(LADRILLO, 0.8)));
  for (let z = ESTUDIO_Z; z < cima - 0.02; z += 0.03) out.push(B(CX + 0.09, CY - 0.07, z, CX + 0.17, CY - 0.068, z + 0.004, shade(LADRILLO, 1.25), P));
  out.push(B(CX + 0.105, CY - 0.135, cima, CX + 0.155, CY - 0.085, cima + 0.02, BRASA, G));
  if (fase < 4) return conCaja(out);
  // ── El dragón, dormido: el cuerpo enroscado alrededor de la torre, el anca, el cuello en arco, la cabeza apoyada y las patas ──
  const N = 130;
  for (let k = 0; k <= N; k += 1) {
    const t = k / N;
    const [x, y, z] = curva(CUERPO, t);
    const h = grosor(t);
    out.push(B(x - h, y - h, z - h * 0.8, x + h, y + h, z + h * 0.8, k % 2 ? ESCAMA : shade(ESCAMA, 0.9)));
    // Las placas del vientre, abajo, mientras va por el suelo (al subir, el vientre mira a la piedra), y el lomo más oscuro
    if (z < 0.2) out.push(B(x - h - 0.004, y - h - 0.004, z - h * 0.8, x + h + 0.004, y + h + 0.004, z - h * 0.34, k % 2 ? VIENTRE : shade(VIENTRE, 0.9), P));
    out.push(B(x - h * 0.55, y - h * 0.55, z + h * 0.8, x + h * 0.55, y + h * 0.55, z + h * 0.94, ESCAMA_OSCURA, P));
  }
  // La punta de la cola, en forma de hoja
  const [qx, qy, qz] = curva(CUERPO, 1);
  out.push(B(qx - 0.05, qy - 0.014, qz - 0.035, qx + 0.01, qy + 0.014, qz + 0.035, ESCAMA_OSCURA, P), B(qx - 0.07, qy - 0.01, qz - 0.018, qx - 0.05, qy + 0.01, qz + 0.018, ESCAMA_OSCURA, P));
  // El anca y la pata de atrás, con sus garras
  out.push(B(0.96, 0.12, SUELO, 1.16, 0.32, 0.32, shade(ESCAMA, 0.95)), B(0.98, 0.14, 0.32, 1.14, 0.3, 0.35, ESCAMA_OSCURA, P));
  out.push(B(1.12, 0.3, SUELO, 1.24, 0.4, 0.12, ESCAMA));
  for (const y of [0.31, 0.345, 0.38]) out.push(B(1.24, y, SUELO, 1.262, y + 0.018, 0.095, MARFIL, P));
  // El cuello, del pecho a la cabeza
  for (let k = 0; k <= 34; k += 1) {
    const t = k / 34;
    const [x, y, z] = curva(CUELLO, t);
    const h = 0.11 - 0.035 * t;
    out.push(B(x - h, y - h, z - h * 0.82, x + h, y + h, z + h * 0.82, k % 2 ? ESCAMA : shade(ESCAMA, 0.9)));
    out.push(B(x - h - 0.004, y + h * 0.3, z - h * 0.82, x + h + 0.004, y + h + 0.004, z - h * 0.1, k % 2 ? VIENTRE : shade(VIENTRE, 0.9), P));
  }
  // Las patas de delante: una a cada lado de la cabeza, con la barbilla apoyada entre ellas
  out.push(...linea([1.24, 0.56, 0.14], [1.42, 0.72, 0.1], 0, 0.045, ESCAMA), B(1.36, 0.68, SUELO + 0.02, 1.52, 0.82, 0.14, ESCAMA));
  out.push(...linea([1.26, 0.44, 0.14], [1.76, 0.52, 0.1], 0, 0.04, shade(ESCAMA, 0.92)), B(1.74, 0.5, SUELO + 0.02, 1.88, 0.66, 0.13, shade(ESCAMA, 0.95)));
  for (const x of [1.375, 1.415, 1.455, 1.495]) out.push(B(x, 0.82, SUELO + 0.02, x + 0.02, 0.85, 0.11, MARFIL, P));
  for (const y of [0.52, 0.56, 0.6, 0.64]) out.push(B(1.88, y, SUELO + 0.02, 1.91, y + 0.02, 0.105, MARFIL, P));
  // La cabeza, mirando al frente: el cráneo, las cejas, el hocico en dos alturas, la mandíbula clara, la boca, los ollares y los ojos
  const hz = SUELO + 0.024;
  out.push(B(1.54, 0.44, hz + 0.02, 1.74, 0.66, hz + 0.21, ESCAMA), B(1.555, 0.46, hz + 0.21, 1.725, 0.64, hz + 0.226, ESCAMA_OSCURA, P));
  out.push(B(1.56, 0.66, hz + 0.03, 1.72, 0.88, hz + 0.15, ESCAMA), B(1.58, 0.66, hz + 0.15, 1.7, 0.86, hz + 0.166, shade(ESCAMA, 0.92), P));
  out.push(B(1.57, 0.88, hz + 0.03, 1.71, 0.935, hz + 0.13, ESCAMA), B(1.55, 0.5, hz, 1.73, 0.93, hz + 0.04, VIENTRE, P));
  for (const [x0, x1] of [
    [1.535, 1.565],
    [1.715, 1.745],
  ]) {
    out.push(B(x0, 0.56, hz + 0.17, x1, 0.67, hz + 0.215, ESCAMA_OSCURA, P));
    // La boca, una línea oscura a cada lado del hocico, y el ojo cerrado bajo la ceja
    const cara = x0 < 1.6 ? [1.556, 1.561] : [1.719, 1.724];
    out.push(B(cara[0], 0.6, hz + 0.058, cara[1], 0.93, hz + 0.065, NEGRO, P));
    const ojo = x0 < 1.6 ? [1.536, 1.541] : [1.739, 1.744];
    out.push(B(ojo[0], 0.58, hz + 0.145, ojo[1], 0.645, hz + 0.152, NEGRO, P), B(ojo[0], 0.575, hz + 0.152, ojo[1], 0.65, hz + 0.168, shade(ESCAMA, 1.2), P));
  }
  for (const x of [1.59, 1.665]) out.push(B(x, 0.905, hz + 0.13, x + 0.025, 0.925, hz + 0.137, NEGRO, P));
  for (const y of [0.7, 0.75, 0.8, 0.85]) out.push(B(1.72, y, hz + 0.035, 1.725, y + 0.012, hz + 0.055, MARFIL, P), B(1.555, y, hz + 0.035, 1.56, y + 0.012, hz + 0.055, MARFIL, P));
  if (fase < 5) return conCaja(out);
  // ── Las alas: la abierta, detrás de la torre como un dosel, y la recogida a la derecha; los cuernos, la gola y las púas ──
  ala(out, {
    y: 0.19,
    hombro: [1.14, 0.34],
    muneca: [0.78, 1.44],
    puntas: [
      [0.04, 0.92],
      [0.14, 0.56],
      [0.36, 0.44],
      [0.62, 0.42],
      [0.9, 0.4],
    ],
    piel: PIEL,
    hueso: HUESO,
    festón: 0.09,
  });
  ala(out, {
    y: 0.3,
    hombro: [1.25, 0.36],
    muneca: [1.5, 0.9],
    puntas: [
      [1.96, 0.52],
      [1.9, 0.32],
      [1.76, 0.25],
      [1.6, 0.27],
    ],
    piel: shade(PIEL, 0.94),
    hueso: HUESO,
    festón: 0.05,
  });
  // Los cuernos, largos, hacia atrás y arriba, y dos más pequeños debajo
  for (const x of [1.575, 1.705]) {
    const s = x < 1.6 ? -1 : 1;
    out.push(...linea([x, 0.47, hz + 0.21], [x + s * 0.02, 0.36, hz + 0.27], 0, 0.016, MARFIL));
    out.push(...linea([x + s * 0.02, 0.36, hz + 0.27], [x + s * 0.03, 0.29, hz + 0.37], 0, 0.011, MARFIL));
    out.push(...linea([x + s * 0.03, 0.29, hz + 0.37], [x + s * 0.032, 0.27, hz + 0.43], 0, 0.007, shade(MARFIL, 0.9)));
    out.push(...linea([x, 0.46, hz + 0.14], [x + s * 0.04, 0.38, hz + 0.16], 0, 0.009, MARFIL));
  }
  // La gola: aletas a los lados de la mandíbula
  for (const [x, s] of [
    [1.54, -1],
    [1.74, 1],
  ])
    for (const [y, z] of [
      [0.5, hz + 0.06],
      [0.54, hz + 0.11],
      [0.48, hz + 0.16],
    ])
      out.push(B(Math.min(x, x + s * 0.05), y - 0.008, z, Math.max(x, x + s * 0.05), y + 0.008, z + 0.035, PIEL, P));
  // Las púas del lomo, a lo largo del cuerpo y del cuello
  for (let k = 3; k < N; k += 4) {
    const t = k / N;
    const [x, y, z] = curva(CUERPO, t);
    const h = grosor(t);
    const alto = 0.016 + h * 0.42;
    out.push(
      B(x - 0.009, y - 0.009, z + h * 0.9, x + 0.009, y + 0.009, z + h * 0.9 + alto, HUESO, P),
      B(x - 0.004, y - 0.004, z + h * 0.9 + alto, x + 0.004, y + 0.004, z + h * 0.9 + alto * 1.3, shade(HUESO, 0.8), P),
    );
  }
  for (let k = 2; k < 30; k += 4) {
    const [x, y, z] = curva(CUELLO, k / 34);
    out.push(B(x - 0.009, y - 0.009, z + 0.085, x + 0.009, y + 0.009, z + 0.13, HUESO, P));
  }
  if (fase < 6) return conCaja(out);
  // ── Acabada: las brasas del pecho y del cuello, el humo, las chispas, la hiedra, la guirnalda, el banco con manta y libros, té y luciérnagas ──
  for (let k = 0; k < 12; k += 1) {
    const t = k / N;
    const [x, y, z] = curva(CUERPO, t);
    const h = grosor(t);
    out.push(B(x - h - 0.006, y + h * 0.2, z - h * 0.62, x + h + 0.006, y + h + 0.006, z - h * 0.36, k % 2 ? BRASA : FUEGO, G));
    if (k % 3 === 0) out.push(B(x - 0.016, y + h, z - 0.02 + hash(k, 40) * 0.05, x + 0.016, y + h + 0.006, z + hash(k, 40) * 0.05, FUEGO, G));
  }
  for (let k = 0; k < 14; k += 1) {
    const t = k / 34;
    const [x, y, z] = curva(CUELLO, t);
    const h = 0.11 - 0.035 * t + 0.006;
    if (k % 2) out.push(B(x - h, y + h * 0.5, z - h * 0.6, x + h, y + h, z - h * 0.42, BRASA, G));
    out.push(B(x - 0.014, y + h - 0.002, z - 0.02 + hash(k, 41) * 0.05, x + 0.014, y + h + 0.002, z + hash(k, 41) * 0.05, FUEGO, G));
  }
  // El resplandor de las brasas sobre la roca, bajo el pecho
  out.push(B(1.08, 0.62, SUELO, 1.34, 0.74, SUELO + 0.004, mezcla(ROCA, BRASA, 0.35), P));
  // Dos hilillos de humo de los ollares, que se enroscan hacia arriba
  for (const x of [1.6, 1.675])
    for (let k = 0; k < 6; k += 1)
      out.push(B(x + Math.sin(k) * 0.012, 0.93 + k * 0.006, hz + 0.15 + k * 0.024, x + 0.018 + Math.sin(k) * 0.012, 0.948 + k * 0.006, hz + 0.168 + k * 0.024, shade(HUMO, 1 - k * 0.04), P));
  // Las chispas de la chimenea
  for (let k = 0; k < 8; k += 1)
    out.push(
      B(
        CX + 0.11 + hash(k, 61) * 0.05,
        CY - 0.13 + hash(k, 62) * 0.05,
        cima + 0.03 + k * 0.016,
        CX + 0.12 + hash(k, 61) * 0.05,
        CY - 0.12 + hash(k, 62) * 0.05,
        cima + 0.04 + k * 0.016,
        k % 2 ? ORO : BRASA,
        G,
      ),
    );
  // La hiedra que trepa por la torre, por el lado de la izquierda
  for (let k = 0; k < 30; k += 1) {
    const a = 112 + hash(k, 71) * 62;
    const z = 0.24 + hash(k, 72) * 0.44;
    const [x, y] = enPared(radio(z) + 0.016, a);
    out.push(B(x - 0.016, y - 0.016, z, x + 0.016, y + 0.016, z + 0.024, k % 3 ? MUSGO : HIERBA, P));
  }
  // El poste del farol, a la izquierda del camino, y la guirnalda de farolillos que baja del balcón hasta él
  const poste = [0.2, 0.86];
  out.push(
    B(poste[0] - 0.008, poste[1] - 0.008, SUELO, poste[0] + 0.008, poste[1] + 0.008, 0.36, NEGRO, P),
    B(poste[0] - 0.022, poste[1] - 0.022, 0.36, poste[0] + 0.022, poste[1] + 0.022, 0.372, NEGRO, P),
  );
  out.push(
    B(poste[0] - 0.018, poste[1] - 0.018, 0.372, poste[0] + 0.018, poste[1] + 0.018, 0.42, CRISTAL, G),
    B(poste[0] - 0.022, poste[1] - 0.022, 0.42, poste[0] + 0.022, poste[1] + 0.022, 0.434, NEGRO, P),
  );
  const desde = [CX - 0.1, ey + 0.07, PIEDRA_Z + 0.08];
  const hasta = [poste[0], poste[1], 0.36];
  for (let k = 0; k <= 22; k += 1) {
    const t = k / 22;
    const x = desde[0] + (hasta[0] - desde[0]) * t;
    const y = desde[1] + (hasta[1] - desde[1]) * t;
    const z = desde[2] + (hasta[2] - desde[2]) * t - Math.sin(t * Math.PI) * 0.09;
    out.push(B(x - 0.003, y - 0.003, z, x + 0.003, y + 0.003, z + 0.006, NEGRO, P));
    if (k % 3 === 1) out.push(B(x - 0.009, y - 0.009, z - 0.022, x + 0.009, y + 0.009, z - 0.002, FAROLILLOS[k % 3], G));
  }
  // El banco junto a la puerta, con una manta de cuadros, una pila de libros y la taza de té
  out.push(B(0.3, 0.8, SUELO, 0.31, 0.84, 0.12, VIGA, P), B(0.45, 0.8, SUELO, 0.46, 0.84, 0.12, VIGA, P));
  out.push(B(0.29, 0.79, 0.12, 0.47, 0.86, 0.135, NOGAL), B(0.29, 0.79, 0.135, 0.3, 0.86, 0.2, NOGAL, P), B(0.29, 0.79, 0.19, 0.47, 0.8, 0.2, NOGAL, P));
  out.push(B(0.33, 0.792, 0.135, 0.42, 0.865, 0.145, MANTA, P), B(0.33, 0.86, 0.09, 0.42, 0.866, 0.145, MANTA, P));
  for (const x of [0.35, 0.39]) out.push(B(x, 0.792, 0.1445, x + 0.008, 0.867, 0.146, MARFIL, P));
  out.push(B(0.425, 0.8, 0.135, 0.465, 0.84, 0.15, LOMOS[1], P), B(0.428, 0.802, 0.15, 0.462, 0.836, 0.163, LOMOS[0], P), B(0.432, 0.805, 0.163, 0.458, 0.832, 0.172, LOMOS[3], P));
  out.push(B(0.48, 0.82, SUELO, 0.505, 0.845, 0.094, MARFIL, P), B(0.484, 0.824, 0.094, 0.501, 0.841, 0.095, [150, 96, 60], P), B(0.505, 0.828, 0.078, 0.512, 0.836, 0.088, MARFIL, P));
  // Una vela en una piedra, junto al hocico
  out.push(
    B(1.4, 0.88, SUELO, 1.44, 0.92, SUELO + 0.02, shade(ROCA, 1.1)),
    B(1.414, 0.894, SUELO + 0.02, 1.426, 0.906, SUELO + 0.05, MARFIL, P),
    B(1.416, 0.896, SUELO + 0.05, 1.424, 0.904, SUELO + 0.062, ORO, G),
  );
  // Las luciérnagas alrededor
  for (let k = 0; k < 14; k += 1) {
    const x = 0.1 + hash(k, 81) * 1.8;
    const y = 0.35 + hash(k, 82) * 0.6;
    const z = 0.3 + hash(k, 83) * 0.7;
    out.push(B(x - 0.005, y - 0.005, z, x + 0.005, y + 0.005, z + 0.01, [236, 248, 150], G));
  }
  return out;
}
