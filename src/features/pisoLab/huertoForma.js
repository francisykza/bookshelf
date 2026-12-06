// 1.210 · Tu huertecito (docs/qa/huertecito.md; huerto.js): la forma de la jardinera de la terracita, sus macetas y cada planta en
// cada fase, con cajas de colores como los muebles (las pasa `geometryOf` de interior3d.js). La jardinera es una balda de madera
// montada a caballo sobre la barandilla de delante (no quita sitio a los muebles de la terracita), con sus escuadras de forja y seis
// macetas de barro. Cada planta, de la tierra recién sembrada con su etiqueta al brote, la plantita, la planta joven y la planta
// hecha con su fruto (sin él si ya lo has recogido hoy). Las plantas salen de la propuesta (láminas de qa-report/huertecito-propuesta/).
//
// Coordenadas de la app, en casillas: x a lo largo, y a lo ancho (la cara de la planta mira hacia -y, hacia quien está en la
// terracita), z arriba. Las macetas, con el origen en el centro de su base; las plantas, en el centro de la tierra.
import { MACETAS, PLANTAS } from '../edificio/huerto';

const B = (x0, y0, z0, x1, y1, z1, c, plano = false) => ({ b: [x0, y0, z0, x1, y1, z1], c, plano });
const tono = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));

export const BARRO = [198, 112, 78];
const TIERRA = [96, 66, 46];
const TIERRA_HUM = [58, 40, 30];
const HOJA = [86, 140, 70];
const HOJA_C = [132, 180, 94];
const HOJA_OSC = [58, 104, 62];
const MADERA = [156, 108, 68];
const MADERA_OSC = [112, 76, 50];
const MADERA_CLARA = [196, 150, 104];
const FORJA = [52, 48, 46];
export const LATON = [200, 160, 80];
export const PAPEL = [242, 234, 212];
export const AGUA = [150, 196, 226];

/** Medidas de una maceta (en casillas): radio de abajo y de arriba, y alto. */
export const MACETA = Object.freeze({ r0: 0.17, r1: 0.23, alto: 0.42 });
/** Dónde queda la tierra, desde la base de la maceta. */
export const SUELO_MACETA = MACETA.alto - 0.05;
/** La balda de la jardinera: su alto sobre el suelo de la terracita (encima del pasamanos, que llega a 1,1) y su grosor. */
export const BALDA = Object.freeze({ z: 1.1, grueso: 0.06 });
/** Lo que se separan las macetas a lo largo, y el centro de la primera desde el borde de la terracita. */
const PASO = 0.8;
const PRIMERA = 0.5;

/** El centro de la maceta `k` (1 a 6) a lo largo de la terracita, desde su borde izquierdo. */
export const xDeMaceta = (k) => PRIMERA + (k - 1) * PASO;

function azar(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Un disco (cilindro bajo) de tiras a lo ancho. */
function disco(cx, cy, r, z0, z1, c, n = 11, plano = false) {
  const out = [];
  for (let k = 0; k < n; k += 1) {
    const x0 = cx - r + (k * 2 * r) / n;
    const x1 = x0 + (2 * r) / n;
    const m = (x0 + x1) / 2 - cx;
    const h = Math.sqrt(Math.max(0, r * r - m * m));
    out.push(B(x0, cy - h, z0, x1, cy + h, z1, c, plano));
  }
  return out;
}

/** Un anillo (el borde de una maceta): tiras a lo ancho, partidas donde cae el hueco de dentro. */
function anillo(cx, cy, r, ri, z0, z1, c, n = 15) {
  const out = [];
  for (let k = 0; k < n; k += 1) {
    const x0 = cx - r + (k * 2 * r) / n;
    const x1 = x0 + (2 * r) / n;
    const m = Math.abs((x0 + x1) / 2 - cx);
    const h = Math.sqrt(Math.max(0, r * r - m * m));
    if (m >= ri) out.push(B(x0, cy - h, z0, x1, cy + h, z1, c, true));
    else {
      const hi = Math.sqrt(ri * ri - m * m);
      out.push(B(x0, cy - h, z0, x1, cy - hi, z1, c, true), B(x0, cy + hi, z0, x1, cy + h, z1, c, true));
    }
  }
  return out;
}

/** La maceta de barro `k` con su tierra (húmeda si se ha regado hoy), sin planta. Origen en el centro de su base. */
export function cajasMaceta(k, { humeda = false } = {}) {
  const { r0, r1, alto: h } = MACETA;
  const out = [];
  const pisos = 6;
  for (let p = 0; p < pisos; p += 1) out.push(...disco(0, 0, r0 + ((r1 - r0) * (p + 0.5)) / pisos, (h * p) / pisos, (h * (p + 1)) / pisos - (p === pisos - 1 ? 0.07 : 0), tono(BARRO, 0.97 + (p % 2) * 0.03), 15, true));
  out.push(...anillo(0, 0, r1 + 0.03, r1 - 0.025, h - 0.09, h, tono(BARRO, 1.08)));
  out.push(...disco(0, 0, r0 + 0.02, 0, 0.03, tono(BARRO, 0.7), 15, true));
  const suelo = SUELO_MACETA;
  const tierra = humeda ? TIERRA_HUM : TIERRA;
  out.push(...disco(0, 0, r1 - 0.02, suelo - 0.03, suelo, tierra, 15));
  const rnd = azar(31 + k * 17);
  for (let n = 0; n < 12; n += 1) {
    const a = rnd() * Math.PI * 2;
    const d = rnd() * (r1 - 0.06);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    out.push(B(x - 0.011, y - 0.011, suelo, x + 0.011, y + 0.011, suelo + 0.011, tono(tierra, rnd() > 0.5 ? 1.3 : 0.75), true));
  }
  return out;
}

/** Un puñado de hojas en una copa (un elipsoide), siempre las mismas para la misma semilla. */
function copa(cx, cy, z0, z1, r, n, seed, tonos, s = 0.075) {
  const rnd = azar(seed);
  const out = [];
  for (let k = 0; k < n; k += 1) {
    const a = rnd() * Math.PI * 2;
    const t = rnd();
    const z = z0 + (z1 - z0) * t;
    const rr = r * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (0.45 + 0.55 * rnd());
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    const c = tonos[Math.floor(rnd() * tonos.length)];
    out.push(B(x - s / 2, y - s / 2, z - s * 0.18, x + s / 2, y + s / 2, z + s * 0.18, c));
  }
  return out;
}

const tallo = (x, y, z0, z1, c = HOJA_OSC, g = 0.014) => B(x - g, y - g, z0, x + g, y + g, z1, c, true);

/** La etiqueta de madera clavada en la tierra, con el color de su planta. */
function etiqueta(x, y, color) {
  return [B(x - 0.011, y - 0.006, -0.06, x + 0.011, y + 0.006, 0.1, MADERA_CLARA, true), B(x - 0.055, y - 0.008, 0.1, x + 0.055, y + 0.008, 0.19, MADERA_CLARA), B(x - 0.028, y - 0.01, 0.125, x + 0.028, y - 0.008, 0.165, color, true)];
}
const COLOR_ETIQUETA = { albahaca: [86, 150, 70], fresas: [214, 58, 44], girasol: [244, 178, 40], menta: [64, 176, 140], tomatitos: [236, 104, 44], lavanda: [146, 104, 196] };

function brote() {
  return [tallo(0, 0, 0, 0.13, HOJA_C), B(-0.1, -0.035, 0.11, -0.01, 0.035, 0.14, HOJA_C), B(0.01, -0.035, 0.12, 0.1, 0.035, 0.15, HOJA)];
}
function plantita(alto = 0.3) {
  const out = [tallo(0, 0, 0, alto)];
  for (const [k, zz] of [0.1, 0.18, 0.26].map((z) => z * (alto / 0.3)).entries()) {
    const s = 0.12 - k * 0.02;
    out.push(B(-s, -0.03, zz, -0.01, 0.04, zz + 0.025, k % 2 ? HOJA : HOJA_C), B(0.01, -0.04, zz + 0.02, s, 0.03, zz + 0.045, k % 2 ? HOJA_C : HOJA));
  }
  return out;
}

function albahaca(recogida) {
  const out = [tallo(-0.05, 0, 0, 0.3), tallo(0.06, 0.02, 0, 0.34), tallo(0, -0.06, 0, 0.28)];
  // Recogida hoy, con menos hojas (las de arriba se han ido al ramito) y sin las flores
  out.push(...copa(0, 0, 0.06, recogida ? 0.36 : 0.48, recogida ? 0.24 : 0.3, recogida ? 55 : 90, 11, [HOJA_C, [150, 196, 104], HOJA], 0.09));
  if (!recogida)
    for (const [dx, dy] of [
      [-0.05, -0.02],
      [0.08, 0.04],
    ])
      out.push(B(dx - 0.02, dy - 0.02, 0.45, dx + 0.02, dy + 0.02, 0.6, [244, 240, 230]));
  return out;
}

function fresas(conFruto) {
  const out = copa(0, 0, 0.03, 0.22, 0.32, 70, 13, [HOJA, HOJA_OSC, HOJA_C], 0.08);
  if (conFruto)
    for (const [a, k] of [
      [-2.6, 0],
      [-1.9, 1],
      [-1.2, 0],
      [-0.5, 1],
      [0.4, 0],
      [3.0, 1],
    ]) {
      const x = Math.cos(a) * 0.31;
      const y = Math.sin(a) * 0.31;
      const zz = -0.04 - k * 0.07;
      out.push(B(x - 0.035, y - 0.035, zz - 0.07, x + 0.035, y + 0.035, zz, [222, 44, 52]), B(x - 0.025, y - 0.025, zz - 0.1, x + 0.025, y + 0.025, zz - 0.07, [200, 36, 46]), B(x - 0.03, y - 0.03, zz, x + 0.03, y + 0.03, zz + 0.015, HOJA_C, true));
      out.push(B(x - 0.005, y - 0.036, zz - 0.06, x + 0.005, y - 0.035, zz - 0.05, [250, 220, 120], true));
    }
  for (const [dx, dy] of [
    [-0.12, -0.08],
    [0.1, 0.1],
    [0.04, -0.14],
  ])
    out.push(B(dx - 0.035, dy - 0.035, 0.22, dx + 0.035, dy + 0.035, 0.24, [248, 246, 240]), B(dx - 0.012, dy - 0.012, 0.24, dx + 0.012, dy + 0.012, 0.25, [246, 200, 60], true));
  return out;
}

// 1.213 · Las tres plantas de los sobres de don Celestino
const MENTA = [104, 192, 120];
const MENTA_C = [150, 216, 150];
const MENTA_OSC = [62, 140, 92];
const LILA = [176, 150, 214];

/** La menta: una mata baja de hojitas claras que se descuelgan por el borde de la maceta (recogida hoy, más rala). */
function menta(recogida) {
  const out = copa(0, 0, 0.02, recogida ? 0.18 : 0.26, recogida ? 0.24 : 0.3, recogida ? 55 : 85, 17, [MENTA, MENTA_C, MENTA_OSC], 0.075);
  // Los tallos que caen por fuera del borde, con sus hojas
  const rnd = azar(23);
  const caen = recogida ? 4 : 7;
  for (let n = 0; n < caen; n += 1) {
    const a = -Math.PI * 0.95 + (n / (caen - 1)) * Math.PI * 1.9 + (rnd() - 0.5) * 0.3;
    const largo = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < largo; k += 1) {
      const r = 0.25 + k * 0.025;
      const z = 0.03 - k * 0.07;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      out.push(B(x - 0.04, y - 0.04, z - 0.012, x + 0.04, y + 0.04, z + 0.012, k % 2 ? MENTA_C : MENTA));
    }
  }
  if (!recogida)
    for (const [dx, dy] of [
      [-0.08, -0.06],
      [0.1, 0.02],
      [0.0, 0.12],
    ])
      out.push(tallo(dx, dy, 0.2, 0.31, MENTA_OSC, 0.008), B(dx - 0.016, dy - 0.016, 0.29, dx + 0.016, dy + 0.016, 0.36, LILA));
  return out;
}

/** Los tomatitos: la mata trepando por su caña con lazos de rafia; flores amarillas y, hechos, racimos de tomatitos rojos. */
function tomatitos(fase, recogida) {
  const alto = fase >= 5 ? 0.8 : 0.66;
  const out = [B(0.07, 0.06, -0.1, 0.095, 0.085, alto, MADERA_CLARA, true), B(0.06, 0.05, alto - 0.015, 0.105, 0.095, alto + 0.01, MADERA)];
  out.push(...copa(0, 0, 0.04, alto - 0.08, 0.2, fase >= 5 ? 95 : 70, 29, [HOJA, HOJA_OSC, HOJA_C], 0.075));
  // La rafia que la ata a la caña
  for (const z of [0.22, 0.42, alto - 0.14]) out.push(B(0.05, 0.04, z, 0.115, 0.105, z + 0.025, [222, 196, 132], true));
  const flores = [
    [-0.12, -0.12, 0.34],
    [0.14, -0.06, 0.5],
    [-0.05, -0.16, 0.56],
  ];
  if (fase < 5 || recogida) for (const [x, y, z] of flores) out.push(B(x - 0.022, y - 0.022, z - 0.022, x + 0.022, y + 0.022, z + 0.022, [248, 214, 60]));
  if (fase >= 5) {
    // Los racimos, por la cara que se ve (hacia -y); recogidos hoy, solo quedan los verdes
    for (const [cx, cz, n] of [
      [-0.14, 0.28, 4],
      [0.1, 0.4, 3],
      [-0.06, 0.52, 3],
      [0.16, 0.6, 2],
    ])
      for (let k = 0; k < n; k += 1) {
        const x = cx + (k % 2) * 0.05 - 0.02;
        const z = cz - k * 0.045;
        const y = -0.19 + (k % 2) * 0.02;
        const verde = recogida ? k === n - 1 : k === n - 1 && n > 3;
        if (recogida && !verde) continue;
        out.push(B(x - 0.028, y - 0.028, z - 0.028, x + 0.028, y + 0.028, z + 0.028, verde ? [150, 186, 70] : k % 2 ? [214, 48, 34] : [232, 64, 40]));
      }
  }
  return out;
}

/** La lavanda: una mata gris verdosa de hojas finas; luego, sus espigas, verdes y al final moradas (recogida hoy, menos). */
function lavanda(fase, recogida) {
  const out = [];
  const rnd = azar(41);
  const verdes = [
    [120, 152, 112],
    [100, 134, 100],
    [140, 168, 128],
  ];
  for (let n = 0; n < 46; n += 1) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 0.2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    const h = 0.12 + rnd() * 0.16;
    out.push(B(x - 0.012, y - 0.012, 0, x + 0.012, y + 0.012, h, verdes[n % 3], true));
  }
  if (fase <= 4) return out;
  const espigas = fase >= 6 && recogida ? 6 : 13;
  for (let n = 0; n < espigas; n += 1) {
    const a = (n / espigas) * Math.PI * 2 + rnd() * 0.4;
    const r = 0.06 + rnd() * 0.14;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    const top = 0.42 + rnd() * 0.16;
    out.push(B(x - 0.007, y - 0.007, 0.1, x + 0.007, y + 0.007, top, HOJA_OSC, true));
    const morada = fase >= 6;
    for (let k = 0; k < 4; k += 1) {
      const z = top + k * 0.032;
      const g = 0.02 - k * 0.003;
      out.push(B(x - g, y - g, z, x + g, y + g, z + 0.028, morada ? (k % 2 ? [128, 88, 184] : [152, 112, 206]) : k % 2 ? [120, 156, 104] : [140, 176, 118]));
    }
  }
  return out;
}

/** El girasol: en la fase 4, un tallo con hojas; en la 5, con el capullo; en la 6, la flor (cosechada hoy, sin sus pipas). */
function girasol(fase, recogida) {
  const alto = fase <= 4 ? 0.5 : fase === 5 ? 0.68 : 0.78;
  const out = [B(-0.03, -0.03, 0, 0.03, 0.03, alto, HOJA_OSC)];
  for (const [k, zz] of [0.18, 0.34, 0.5].entries()) {
    if (zz > alto - 0.05) continue;
    const sg = k % 2 ? 1 : -1;
    out.push(B(sg > 0 ? 0.03 : -0.2, -0.07, zz, sg > 0 ? 0.2 : -0.03, 0.07, zz + 0.03, k === 1 ? HOJA_C : HOJA));
  }
  if (fase === 5) out.push(B(-0.06, -0.06, alto, 0.06, 0.06, alto + 0.1, HOJA), B(-0.04, -0.07, alto + 0.03, 0.04, -0.06, alto + 0.08, [214, 190, 70], true));
  if (fase >= 6) {
    // La flor, de cara a quien mira (hacia -y): el botón de semillas y los pétalos alrededor
    const fy = -0.07;
    const fz = alto + 0.08;
    out.push(B(-0.09, fy - 0.04, fz - 0.09, 0.09, fy + 0.02, fz + 0.09, recogida ? [150, 112, 70] : [104, 66, 36]));
    out.push(B(-0.05, fy - 0.05, fz - 0.05, 0.05, fy - 0.04, fz + 0.05, recogida ? [176, 136, 90] : [82, 50, 30], true));
    for (let k = 0; k < 14; k += 1) {
      const a = (k / 14) * Math.PI * 2;
      const x = Math.cos(a) * 0.15;
      const zz = fz + Math.sin(a) * 0.15;
      out.push(B(x - 0.045, fy - 0.025, zz - 0.045, x + 0.045, fy + 0.01, zz + 0.045, k % 2 ? [250, 200, 50] : [244, 178, 40]));
    }
    out.push(B(-0.035, 0.05, alto - 0.12, 0.035, 0.12, alto - 0.06, HOJA_C));
  }
  return out;
}

/**
 * La planta de una maceta ({ planta, fase, fases, recogida }), con el origen en el centro de la tierra; [] si está vacía. Fase 1:
 * la tierra con su etiqueta; 2, el brote; 3, la plantita; luego la planta joven y, en su última fase, hecha y con fruto (sin él, si
 * se ha recogido hoy).
 */
export function cajasPlanta(m) {
  if (!m?.planta || !PLANTAS[m.planta]) return [];
  const p = PLANTAS[m.planta];
  const fase = Math.max(1, Math.min(p.fases, m.fase || 1));
  const out = [...etiqueta(0.12, -0.1, COLOR_ETIQUETA[p.id])];
  if (fase === 1) {
    // Recién sembrada: el montoncito de tierra con las marcas de la mano
    out.push(...disco(0, 0, 0.13, 0, 0.02, tono(TIERRA, 1.1)));
    return out;
  }
  if (fase === 2) return [...out, ...brote()];
  if (fase === 3) return [...out, ...plantita()];
  if (p.id === 'albahaca') return [...out, ...albahaca(m.recogida)];
  if (p.id === 'fresas') return [...out, ...fresas(fase >= p.fases && !m.recogida)];
  if (p.id === 'menta') return [...out, ...menta(m.recogida)];
  if (p.id === 'tomatitos') return [...out, ...tomatitos(fase, fase >= p.fases && m.recogida)];
  if (p.id === 'lavanda') return [...out, ...lavanda(fase, fase >= p.fases && m.recogida)];
  return [...out, ...girasol(fase, m.recogida)];
}

/** 1.212 · El dorado de la planta perfecta (huerto.js), con el origen en la tierra: un aro de latón bajo el borde de la maceta y
 * unas chispitas alrededor de la planta que se encienden (`glow`). */
export const DORADO = [255, 214, 110];
export function cajasPerfecta() {
  const r = MACETA.r1 + 0.035;
  const g = 0.025;
  const z0 = MACETA.alto - 0.13 - SUELO_MACETA;
  const z1 = z0 + 0.04;
  const out = [B(-r, -r, z0, r, -r + g, z1, LATON, true), B(-r, r - g, z0, r, r, z1, LATON, true), B(-r, -r, z0, -r + g, r, z1, LATON, true), B(r - g, -r, z0, r, r, z1, LATON, true)];
  for (const [x, y, z] of [
    [-0.3, -0.1, 0.35],
    [0.28, 0.05, 0.52],
    [-0.12, 0.26, 0.66],
    [0.16, -0.24, 0.42],
  ])
    out.push({ ...B(x - 0.022, y - 0.022, z - 0.022, x + 0.022, y + 0.022, z + 0.022, DORADO, true), glow: true });
  return out;
}

/**
 * La jardinera, sin macetas, para una terracita de `ancho` casillas: la balda de tablas a caballo sobre el pasamanos (que va de
 * y = 0 a y = 0,12), sus escuadras de forja por los dos lados y un listón que impide que las macetas resbalen. Origen: el borde
 * izquierdo de la barandilla de delante, a ras del suelo de la terracita.
 */
export function cajasJardinera(ancho) {
  const out = [];
  const x0 = 0.12;
  const x1 = ancho - 0.12;
  const y0 = -0.22;
  const y1 = 0.34;
  const z = BALDA.z;
  const g = BALDA.grueso;
  for (let k = 0; k < 4; k += 1) {
    const ya = y0 + (k * (y1 - y0)) / 4;
    const yb = y0 + ((k + 1) * (y1 - y0)) / 4 - 0.01;
    out.push(B(x0, ya, z, x1, yb, z + g, k % 2 ? MADERA : MADERA_CLARA));
  }
  // El canto y los listones de los bordes
  out.push(B(x0, y0 - 0.02, z - 0.02, x1, y0, z + g + 0.06, MADERA_OSC), B(x0, y1, z - 0.02, x1, y1 + 0.02, z + g + 0.06, MADERA_OSC));
  out.push(B(x0 - 0.02, y0 - 0.02, z - 0.02, x0, y1 + 0.02, z + g + 0.06, MADERA_OSC), B(x1, y0 - 0.02, z - 0.02, x1 + 0.02, y1 + 0.02, z + g + 0.06, MADERA_OSC));
  // Las escuadras de forja, por dentro y por fuera, entre maceta y maceta
  for (let k = 0; k <= MACETAS; k += 1) {
    const x = Math.min(x1 - 0.03, Math.max(x0 + 0.03, xDeMaceta(k + 0.5)));
    for (const [ya, yb] of [
      [y0 + 0.02, 0],
      [0.12, y1 - 0.02],
    ]) {
      out.push(B(x - 0.015, ya, z - 0.025, x + 0.015, yb, z, FORJA));
      const yy = ya < 0 ? ya + 0.02 : yb - 0.04;
      out.push(B(x - 0.015, yy, z - 0.2, x + 0.015, yy + 0.02, z - 0.025, FORJA));
    }
  }
  // Una plaquita de latón con un brote, en el canto de dentro, en medio
  const xm = ancho / 2;
  out.push(B(xm - 0.12, y0 - 0.03, z + 0.005, xm + 0.12, y0 - 0.02, z + 0.06, LATON, true), B(xm - 0.02, y0 - 0.032, z + 0.015, xm + 0.02, y0 - 0.031, z + 0.05, HOJA_OSC, true));
  return out;
}

/** La regadera de latón, de pie, con el pitorro hacia -x (se inclina para regar). Origen: el centro de su base. */
export function cajasRegadera() {
  const out = [];
  for (let k = 0; k < 6; k += 1) out.push(...disco(0, 0, 0.22, k * 0.07, (k + 1) * 0.07, k % 3 === 2 ? tono(LATON, 1.12) : LATON, 11));
  const top = 0.42;
  out.push(...disco(0, 0, 0.12, top, top + 0.03, tono(LATON, 0.8)));
  // El asa en arco, de una pieza
  for (let k = 0; k < 16; k += 1) {
    const a = (k / 15) * Math.PI;
    out.push(B(Math.cos(a) * 0.17 - 0.03, -0.025, top + Math.sin(a) * 0.17 - 0.005, Math.cos(a) * 0.17 + 0.03, 0.025, top + Math.sin(a) * 0.17 + 0.045, tono(LATON, 0.9)));
  }
  const n = 9;
  for (let k = 0; k < n; k += 1) {
    const x = -0.2 - k * 0.05;
    const zz = 0.08 + k * 0.04;
    out.push(B(x - 0.03, -0.025, zz, x + 0.03, 0.025, zz + 0.05, LATON));
  }
  const ax = -0.2 - n * 0.05;
  const az = 0.08 + n * 0.04;
  out.push(B(ax - 0.04, -0.06, az - 0.04, ax + 0.02, 0.06, az + 0.09, tono(LATON, 1.15)));
  return out;
}
/** Dónde sale el agua de la regadera (la alcachofa), en sus coordenadas. */
export const BOCA_REGADERA = Object.freeze([-0.67, 0, 0.47]);

/** El sobre de semillas, de pie, con su dibujo del color de la planta. Origen: el centro de su base. */
export function cajasSobre(planta) {
  const c = COLOR_ETIQUETA[planta] ?? HOJA;
  return [B(-0.08, -0.01, 0, 0.08, 0.01, 0.22, PAPEL), B(-0.08, -0.012, 0.2, 0.08, 0.012, 0.23, tono(PAPEL, 0.86)), B(-0.05, -0.013, 0.05, 0.05, -0.011, 0.15, c, true), B(-0.02, -0.014, 0.08, 0.02, -0.013, 0.12, tono(c, 0.7), true)];
}

/** Las monedas del cartel y los frutos que saltan al recoger: el color de cada fruto. */
export const COLOR_FRUTO = Object.freeze({ albahaca: [132, 190, 96], fresas: [222, 44, 52], girasol: [104, 66, 36], menta: [150, 216, 150], tomatitos: [226, 58, 38], lavanda: [140, 100, 196] });
/** 1.213 · El color de cada planta (su etiqueta y su sobre), para la app. */
export const COLOR_PLANTA = Object.freeze(COLOR_ETIQUETA);
