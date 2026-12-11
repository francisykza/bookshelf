// «El puente de los jinetes», la primera miniatura de la serie de socio de LiboPremium+ (docs/qa/libopremium.md §2.6). Francisco,
// 11-12-2026, al verla en dibujo: «Hazla más espectacular y escenografíca, y que los dragones se vean más imponentes» y, con la
// segunda pasada, «Sí, pártela». Inspirada en «Alas de sangre», con la regla de siempre: solo el género y el ambiente (una academia
// de jinetes de dragón en un acantilado), nunca sus personajes, sus dragones con nombre o color reconocible, nombres, insignias,
// escudos ni lugares tal cual; y distinta de nuestra «Torre del dragón». Un puente de piedra estrecho y sin barandilla sobre un
// abismo con niebla, entre dos torres de una fortaleza en el acantilado; un dragón verde musgo enroscado en la torre de la derecha,
// rugiendo y echando fuego al cielo, y otro gris pizarra bajando entre las torres con las alas abiertas; un jinete diminuto y sin
// rostro, con capa granate, cruzando el puente; estandartes lisos, antorchas, braseros, una cascada y una tormenta con relámpagos.
// Su expositor: base de bronce y un cielo de tormenta pintado, enmarcado en roca negra.
// Desde la 1.244 es la serie de socio (miniatura.js, `SOCIO`): seis piezas que solo llegan con LiboPremium+ (la primera al unirte
// y una cada mes; lo montado se queda), en su expositor desde la primera.
// Las mismas reglas que furniture.js: cajas en coordenadas locales, el frente en y = d y z hacia arriba. Celda de 2 × 2. La cámara
// mira desde +x, +y: la torre A queda a la izquierda (x baja, y alta) y la B a la derecha (x alta, y baja).
import { hash } from '../minigames/libreria-puerto/raster';
import { capsula, elipsoide, esculpir } from './esculpir';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const mezcla = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const mas = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => por(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const entre = (a, b, t) => mas(a, por(menos(b, a), t));

// ── Colores ──
const ROCA = [46, 44, 52];
const ROCA_CLARA = [70, 68, 78];
const ROCA_HONDA = [30, 28, 36];
const PIEDRA = [112, 106, 102];
const PIEDRA_CLARA = [140, 134, 126];
const PIEDRA_OSCURA = [84, 80, 80];
const TEJADO = [58, 62, 74];
const NIEBLA = [206, 210, 216];
const NIEBLA_HONDA = [150, 158, 170];
const ESTANDARTE = [122, 34, 42];
const ESTANDARTE_OSCURO = [86, 24, 32];
const ASTA = [70, 54, 40];
const FUEGO = [255, 168, 72];
const FUEGO_CENTRO = [255, 226, 150];
const VENTANA = [255, 196, 110];
const MUSGO = [84, 112, 62];
const MUSGO_CLARO = [126, 152, 82];
const MUSGO_OSCURO = [52, 72, 42];
const VIENTRE_MUSGO = [168, 160, 118];
const PIZARRA = [92, 100, 112];
const PIZARRA_CLARA = [132, 140, 152];
const PIZARRA_OSCURA = [58, 64, 74];
const VIENTRE_PIZARRA = [160, 156, 150];
const MEMBRANA_MUSGO = [96, 104, 70];
const MEMBRANA_PIZARRA = [112, 104, 110];
const CUERNO = [214, 204, 180];
const OJO = [255, 196, 64];
const CAPA = [150, 30, 40];
const CUERO = [62, 46, 38];
const NUBE = [52, 54, 68];
const NUBE_CLARA = [84, 86, 104];
const RAYO = [214, 230, 255];
const RAYO_CENTRO = [255, 255, 255];
const BRONCE_DE_SIEMPRE = [168, 112, 56];

/** Las seis piezas, como las demás especiales. */
export const FASES_PUENTE = 6;

// ── El sitio de cada cosa ──
const SUELO_Z = 0.05;
// La torre A (izquierda, delante) y la B (derecha, al fondo): planta [x0, y0, x1, y1], la cima del acantilado y lo alto del muro
const TORRE_A = { fp: [0.26, 1.3, 0.62, 1.66], cima: 1.02, alto: 1.72 };
const TORRE_B = { fp: [1.34, 0.22, 1.7, 0.58], cima: 1.12, alto: 2.02 };
const centro = (t) => [(t.fp[0] + t.fp[2]) / 2, (t.fp[1] + t.fp[3]) / 2];
// El puente: de la puerta de la torre A a la de la B, un poco arqueado
const PUENTE_A = [0.62, 1.3, TORRE_A.cima + 0.1];
const PUENTE_B = [1.34, 0.58, TORRE_B.cima + 0.06];
const ANCHO_PUENTE = 0.05;
const puente = (t) => {
  const p = entre(PUENTE_A, PUENTE_B, t);
  return [p[0], p[1], p[2] + Math.sin(t * Math.PI) * 0.07];
};

/** Una línea de cubitos de `a` a `b`. */
function linea(out, a, b, lado, c, extra = P) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / lado));
  for (let k = 0; k <= n; k += 1) {
    const p = entre(a, b, k / n);
    out.push(B(p[0] - lado, p[1] - lado, p[2] - lado, p[0] + lado, p[1] + lado, p[2] + lado, c, extra));
  }
}

/** Un acantilado de roca negra, esculpido: peñas redondeadas que se amontonan y se estrechan hacia arriba, con sus estratos y
 * salientes; arriba, una explanada de losas donde se apoya la torre. */
function acantilado(out, [x0, y0, x1, y1], cima, semilla) {
  const prims = [];
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const rx = (x1 - x0) / 2;
  const ry = (y1 - y0) / 2;
  const estrato = (p) => {
    const banda = Math.floor((p[2] + hash(Math.floor(p[0] * 12) + Math.floor(p[1] * 12) * 31, semilla) * 0.05) / 0.07);
    return banda % 3 === 0 ? ROCA_CLARA : banda % 3 === 1 ? ROCA : ROCA_HONDA;
  };
  // El cuerpo: columnas de roca de varios gruesos, más anchas abajo
  for (let k = 0; k < 9; k += 1) {
    const ang = (k / 9) * Math.PI * 2 + hash(k, semilla) * 0.5;
    const d = 0.35 + hash(k, semilla + 1) * 0.35;
    const px = cx + Math.cos(ang) * rx * d;
    const py = cy + Math.sin(ang) * ry * d;
    const r0 = 0.16 + hash(k, semilla + 2) * 0.1;
    const alto = cima - 0.02 - hash(k, semilla + 3) * 0.3;
    prims.push(capsula([px + (hash(k, semilla + 4) - 0.5) * 0.08, py + (hash(k, semilla + 5) - 0.5) * 0.08, SUELO_Z + 0.05], [px, py, alto - 0.08], r0, r0 * 0.55, estrato));
  }
  prims.push(capsula([cx, cy, SUELO_Z + 0.1], [cx, cy, cima - 0.12], Math.min(rx, ry) * 0.95, Math.min(rx, ry) * 0.78, estrato));
  // Salientes sueltos en las caras que se ven
  for (let k = 0; k < 10; k += 1) {
    const z = SUELO_Z + 0.15 + hash(k, semilla + 6) * (cima - 0.35);
    const lado = k % 2;
    const u = hash(k, semilla + 7);
    const p = lado ? [x0 + (x1 - x0) * u, y1 + 0.02, z] : [x1 + 0.02, y0 + (y1 - y0) * u, z];
    prims.push(elipsoide(p, [0.08 + hash(k, semilla + 8) * 0.05, 0.07, 0.045], estrato));
  }
  out.push(
    ...esculpir(prims, {
      v: 0.02,
      luz: [-0.2, 0.7, 0.7],
      ambiente: 0.4,
      pasos: 5,
      suave: 0.05,
      contra: [{ dir: [-0.6, -0.6, 0.5], color: [170, 190, 230], fuerza: 0.35 }],
    }),
  );
  // La explanada de arriba: losas irregulares sobre la roca
  for (let i = 0; i < 6; i += 1) {
    for (let j = 0; j < 6; j += 1) {
      const lx = x0 - 0.02 + ((x1 - x0 + 0.04) * i) / 6;
      const ly = y0 - 0.02 + ((y1 - y0 + 0.04) * j) / 6;
      const w = (x1 - x0 + 0.04) / 6 - 0.006;
      const h = (y1 - y0 + 0.04) / 6 - 0.006;
      out.push(B(lx, ly, cima - 0.1, lx + w, ly + h, cima + 0.004 * hash(i * 6 + j, semilla + 9), hash(i * 6 + j, semilla + 10) > 0.5 ? PIEDRA_OSCURA : shade(PIEDRA_OSCURA, 0.85)));
    }
  }
}

/** Una torre de sillares: el fuste, las hiladas, las saeteras encendidas, las almenas y el tejado de pizarra en punta. */
function torre(out, { fp, cima, alto }, semilla, { saeteras = 4 } = {}) {
  const [x0, y0, x1, y1] = fp;
  out.push(B(x0, y0, cima, x1, y1, alto, PIEDRA));
  // Hiladas: sillares de tonos sueltos en las dos caras que se ven
  const hilada = 0.06;
  for (let z = cima, f = 0; z < alto - 0.01; z += hilada, f += 1) {
    for (let i = 0; i < 6; i += 1) {
      const u0 = i / 6 + (f % 2 ? 0.04 : 0);
      const u1 = Math.min(1, u0 + 1 / 6 - 0.01);
      const c = hash(f * 10 + i, semilla) > 0.66 ? PIEDRA_CLARA : hash(f * 10 + i, semilla + 1) > 0.5 ? PIEDRA : PIEDRA_OSCURA;
      out.push(B(x0 + (x1 - x0) * u0, y1, z, x0 + (x1 - x0) * u1, y1 + 0.006, z + hilada - 0.008, c, P));
      out.push(B(x1, y0 + (y1 - y0) * u0, z, x1 + 0.006, y0 + (y1 - y0) * u1, z + hilada - 0.008, c, P));
    }
  }
  // Saeteras con luz dentro
  for (let k = 0; k < saeteras; k += 1) {
    const z = cima + 0.18 + k * ((alto - cima - 0.32) / Math.max(1, saeteras - 1));
    const ux = x0 + (x1 - x0) * (k % 2 ? 0.3 : 0.62);
    const uy = y0 + (y1 - y0) * (k % 2 ? 0.66 : 0.34);
    out.push(B(ux - 0.009, y1, z, ux + 0.009, y1 + 0.009, z + 0.06, VENTANA, G));
    out.push(B(x1, uy - 0.009, z, x1 + 0.009, uy + 0.009, z + 0.06, VENTANA, G));
  }
  // Las almenas, con su cornisa
  out.push(B(x0 - 0.025, y0 - 0.025, alto, x1 + 0.025, y1 + 0.025, alto + 0.025, PIEDRA_CLARA));
  const n = 5;
  for (let i = 0; i < n; i += 1) {
    if (i % 2) continue;
    const u0 = x0 - 0.025 + ((x1 - x0 + 0.05) * i) / n;
    const v0 = y0 - 0.025 + ((y1 - y0 + 0.05) * i) / n;
    const w = (x1 - x0 + 0.05) / n;
    out.push(B(u0, y1 - 0.01, alto + 0.025, u0 + w, y1 + 0.025, alto + 0.075, PIEDRA));
    out.push(B(x1 - 0.01, v0, alto + 0.025, x1 + 0.025, v0 + w, alto + 0.075, PIEDRA));
    out.push(B(u0, y0 - 0.025, alto + 0.025, u0 + w, y0 + 0.01, alto + 0.075, PIEDRA));
    out.push(B(x0 - 0.025, v0, alto + 0.025, x0 + 0.01, v0 + w, alto + 0.075, PIEDRA));
  }
}

/** Un tejado cónico de pizarra, por escalones, con su remate de hierro. */
function tejado(out, { fp, alto }, h) {
  const [cx, cy] = [(fp[0] + fp[2]) / 2, (fp[1] + fp[3]) / 2];
  const r0 = (fp[2] - fp[0]) / 2 - 0.02;
  const pasos = 10;
  for (let k = 0; k < pasos; k += 1) {
    const t = k / pasos;
    const r = r0 * (1 - t);
    out.push(B(cx - r, cy - r, alto + 0.03 + h * t, cx + r, cy + r, alto + 0.03 + h * (t + 1 / pasos), k % 2 ? TEJADO : shade(TEJADO, 1.18)));
  }
  out.push(B(cx - 0.004, cy - 0.004, alto + 0.03 + h, cx + 0.004, cy + 0.004, alto + 0.1 + h, ASTA));
}

/** Un estandarte liso, sin dibujo: el asta, el travesaño y la tela que ondea, colgando de la cara `cara` de la torre. */
function estandarte(out, x, y, z, cara, largo = 0.3) {
  const ancho = 0.1;
  for (let k = 0; k < 10; k += 1) {
    const t = k / 10;
    const ola = Math.sin(t * 5) * 0.006;
    const c = k % 3 === 2 ? ESTANDARTE_OSCURO : ESTANDARTE;
    const za = z - largo * t;
    const zb = z - largo * (t + 0.1);
    if (cara === 'S') out.push(B(x - ancho / 2, y + 0.008 + ola, zb, x + ancho / 2, y + 0.014 + ola, za, c));
    else out.push(B(x + 0.008 + ola, y - ancho / 2, zb, x + 0.014 + ola, y + ancho / 2, za, c));
  }
  // La punta en cola de golondrina, el travesaño y el remate
  if (cara === 'S') {
    out.push(B(x - ancho / 2, y + 0.008, z - largo - 0.04, x - 0.01, y + 0.014, z - largo, ESTANDARTE));
    out.push(B(x + 0.01, y + 0.008, z - largo - 0.04, x + ancho / 2, y + 0.014, z - largo, ESTANDARTE));
    out.push(B(x - ancho / 2 - 0.01, y, z, x + ancho / 2 + 0.01, y + 0.016, z + 0.012, ASTA));
  } else {
    out.push(B(x + 0.008, y - ancho / 2, z - largo - 0.04, x + 0.014, y - 0.01, z - largo, ESTANDARTE));
    out.push(B(x + 0.008, y + 0.01, z - largo - 0.04, x + 0.014, y + ancho / 2, z - largo, ESTANDARTE));
    out.push(B(x, y - ancho / 2 - 0.01, z, x + 0.016, y + ancho / 2 + 0.01, z + 0.012, ASTA));
  }
}

/** Una antorcha de pared: el soporte de hierro y la llama encendida. */
function antorcha(out, [x, y, z]) {
  out.push(B(x - 0.006, y - 0.006, z, x + 0.006, y + 0.006, z + 0.05, ASTA));
  out.push(B(x - 0.012, y - 0.012, z + 0.05, x + 0.012, y + 0.012, z + 0.085, FUEGO, G));
  out.push(B(x - 0.006, y - 0.006, z + 0.06, x + 0.006, y + 0.006, z + 0.1, FUEGO_CENTRO, G));
}

/** Niebla: bocanadas planas y sueltas en una caja, más claras arriba. */
function niebla(out, [x0, y0, z0, x1, y1, z1], n, semilla) {
  for (let k = 0; k < n; k += 1) {
    const x = x0 + hash(k, semilla) * (x1 - x0);
    const y = y0 + hash(k, semilla + 1) * (y1 - y0);
    const t = hash(k, semilla + 2);
    const z = z0 + t * (z1 - z0);
    const s = 0.03 + hash(k, semilla + 3) * 0.05;
    out.push(B(x - s, y - s * 0.7, z - 0.006, x + s, y + s * 0.7, z + 0.008, mezcla(NIEBLA_HONDA, NIEBLA, t * 0.7 + hash(k, semilla + 4) * 0.3), P));
  }
}

// ── Los dragones, esculpidos (esculpir.js): formas redondas con su luz, su sombra y el contraluz del relámpago ──
const LUZ_DRAGONES = {
  v: 0.011,
  luz: [-0.15, 0.7, 0.7],
  ambiente: 0.34,
  pasos: 6,
  suave: 0.016,
  contra: [
    { dir: [-0.6, -0.6, 0.5], color: [190, 210, 255], fuerza: 0.5 },
    { dir: [0.4, 0.4, -0.8], color: [255, 160, 80], fuerza: 0.2 },
  ],
};

/** Una lámina de grosor `g` (la membrana de un ala): distancia a un triángulo. */
function lamina(a, b, c, g, color) {
  const lo = [0, 1, 2].map((k) => Math.min(a[k], b[k], c[k]) - g);
  const hi = [0, 1, 2].map((k) => Math.max(a[k], b[k], c[k]) + g);
  const ba = menos(b, a);
  const cb = menos(c, b);
  const ac = menos(a, c);
  const nor = cruz(ba, ac);
  const d2 = (v) => dot(v, v);
  const cl = (v) => Math.max(0, Math.min(1, v));
  return {
    caja: [...lo, ...hi],
    d(p) {
      const pa = menos(p, a);
      const pb = menos(p, b);
      const pc = menos(p, c);
      const s = Math.sign(dot(cruz(ba, nor), pa)) + Math.sign(dot(cruz(cb, nor), pb)) + Math.sign(dot(cruz(ac, nor), pc));
      const q =
        s < 2
          ? Math.min(d2(menos(por(ba, cl(dot(ba, pa) / d2(ba))), pa)), d2(menos(por(cb, cl(dot(cb, pb) / d2(cb))), pb)), d2(menos(por(ac, cl(dot(ac, pc) / d2(ac))), pc)))
          : (dot(nor, pa) * dot(nor, pa)) / d2(nor);
      return Math.sqrt(q) - g;
    },
    color: () => color,
  };
}

/** Un cuerpo de dragón a lo largo de `pts` (de la cabeza a la cola): cápsulas que adelgazan, vientre claro por debajo y una
 * cresta de púas por el lomo. `arriba(t)` dice hacia dónde queda el lomo en cada punto. */
function cuerpo(prims, pts, r0, r1, piel, vientre, arriba) {
  const n = pts.length - 1;
  for (let k = 0; k < n; k += 1) {
    const ta = k / n;
    const tb = (k + 1) / n;
    const ra = r0 + (r1 - r0) * ta;
    const rb = r0 + (r1 - r0) * tb;
    const a = pts[k];
    const b = pts[k + 1];
    const up = unit(arriba(ta));
    prims.push(
      capsula(a, b, ra, rb, (p, t) => {
        const eje = entre(a, b, t);
        const lado = dot(unit(menos(p, eje)), up);
        if (lado < -0.35) return vientre;
        // Escamas: bandas alternas a lo largo del cuerpo
        return Math.floor((ta + (tb - ta) * t) * n * 3) % 2 ? piel.base : piel.clara;
      }),
    );
    // Púas del lomo, cada dos tramos
    if (k % 2 === 0 && k < n - 1) {
      const raiz = mas(a, por(up, ra * 0.85));
      prims.push(capsula(raiz, mas(raiz, mas(por(up, ra * 0.9 + 0.02), por(unit(menos(b, a)), 0.02))), 0.012, 0.003, piel.oscura));
    }
  }
}

/** La cabeza: el cráneo, el hocico, la mandíbula (abierta `boca`, con sus colmillos y la garganta encendida si echa fuego), los
 * cuernos hacia atrás, la gorguera de púas y las crestas de los carrillos. Sin parecerse a nadie. */
function cabeza(prims, cuello, mira, arriba, escala, piel, cuerno, { boca = 0, garganta = null } = {}) {
  const f = unit(mira);
  const u = unit(arriba);
  const l = unit(cruz(f, u));
  const k = escala;
  const craneo = mas(cuello, por(f, 0.05 * k));
  const hocico = mas(craneo, por(f, 0.12 * k));
  prims.push(elipsoide(craneo, [0.056 * k, 0.056 * k, 0.05 * k], piel.base));
  // La quijada de arriba, con su ceja marcada sobre los ojos
  prims.push(capsula(craneo, hocico, 0.044 * k, 0.024 * k, piel.clara));
  for (const s of [1, -1]) prims.push(capsula(mas(mas(craneo, por(u, 0.032 * k)), por(l, s * 0.03 * k)), mas(mas(craneo, por(u, 0.026 * k)), mas(por(f, 0.07 * k), por(l, s * 0.018 * k))), 0.012 * k, 0.006 * k, piel.oscura));
  // La mandíbula, girada hacia abajo `boca`
  const abajo = unit(mas(por(f, Math.cos(boca)), por(u, -Math.sin(boca))));
  const bisagra = mas(craneo, por(u, -0.03 * k));
  const menton = mas(bisagra, por(abajo, 0.12 * k));
  prims.push(capsula(bisagra, menton, 0.028 * k, 0.014 * k, piel.vientre));
  if (boca > 0.1) {
    if (garganta) prims.push(elipsoide(mas(entre(bisagra, hocico, 0.35), por(u, -0.012 * k)), [0.02 * k, 0.02 * k, 0.02 * k], garganta));
    // Los colmillos, de arriba y de abajo
    for (let i = 0; i < 4; i += 1) {
      for (const s of [1, -1]) {
        const t = 0.35 + i * 0.18;
        const a = mas(mas(entre(craneo, hocico, t), por(u, -0.022 * k)), por(l, s * 0.014 * k));
        prims.push(capsula(a, mas(a, por(u, -0.022 * k)), 0.004 * k, 0.0012 * k, cuerno));
        const b = mas(mas(entre(bisagra, menton, t), por(u, 0.006 * k)), por(l, s * 0.012 * k));
        prims.push(capsula(b, mas(b, por(unit(mas(u, por(abajo, -0.2))), 0.02 * k)), 0.004 * k, 0.0012 * k, cuerno));
      }
    }
  }
  for (const s of [1, -1]) {
    // Dos pares de cuernos, largos y curvados hacia atrás
    const raiz = mas(mas(craneo, por(u, 0.036 * k)), por(l, s * 0.03 * k));
    const medio = mas(mas(raiz, por(f, -0.08 * k)), mas(por(u, 0.05 * k), por(l, s * 0.02 * k)));
    prims.push(capsula(raiz, medio, 0.014 * k, 0.009 * k, cuerno), capsula(medio, mas(mas(medio, por(f, -0.09 * k)), mas(por(u, -0.005 * k), por(l, s * 0.02 * k))), 0.009 * k, 0.002 * k, cuerno));
    const raiz2 = mas(mas(craneo, por(u, 0.012 * k)), por(l, s * 0.048 * k));
    prims.push(capsula(raiz2, mas(mas(raiz2, por(f, -0.1 * k)), mas(por(u, 0.01 * k), por(l, s * 0.04 * k))), 0.009 * k, 0.002 * k, cuerno));
    // La gorguera: púas que se abren detrás de la quijada
    for (let i = 0; i < 4; i += 1) {
      const p = mas(mas(craneo, por(f, -0.03 * k)), mas(por(l, s * 0.045 * k), por(u, (-0.03 + i * 0.016) * k)));
      prims.push(capsula(p, mas(p, mas(por(f, -0.06 * k), por(l, s * 0.035 * k))), 0.007 * k, 0.0015 * k, piel.oscura));
    }
  }
  return { craneo, hocico, f, u, l };
}

/** Los ojos encendidos, fuera del esculpido para que brillen. */
function ojos(out, { craneo, f, u, l }, k) {
  for (const s of [1, -1]) {
    const p = mas(mas(mas(craneo, por(f, 0.045 * k)), por(u, 0.02 * k)), por(l, s * 0.04 * k));
    const r = 0.004 * k;
    out.push(B(p[0] - r, p[1] - r, p[2] - r * 0.7, p[0] + r, p[1] + r, p[2] + r * 0.7, OJO, G));
  }
}

/** Un ala: el brazo (hombro, codo, muñeca), los dedos y la membrana tendida entre ellos hasta `cadera`; `g` es el grosor. */
function ala(prims, hombro, codo, muneca, dedos, cadera, hueso, membrana, g = 1) {
  prims.push(capsula(hombro, codo, 0.034 * g, 0.026 * g, hueso), capsula(codo, muneca, 0.026 * g, 0.018 * g, hueso));
  prims.push(capsula(muneca, mas(muneca, por(unit(menos(muneca, codo)), 0.05 * g)), 0.012 * g, 0.003, hueso));
  for (const d of dedos) prims.push(capsula(muneca, d, 0.014 * g, 0.004, hueso));
  // La membrana, con un borde de jirones entre dedo y dedo (se queda un poco corta del todo)
  const tela = (a, b, c) => prims.push(lamina(a, b, c, 0.007, membrana));
  tela(hombro, codo, muneca);
  const borde = [muneca, ...dedos, cadera];
  for (let i = 0; i < borde.length - 1; i += 1) {
    const a = borde[i];
    const b = borde[i + 1];
    const medio = entre(entre(a, b, 0.5), hombro, 0.16);
    tela(hombro, a, medio);
    tela(hombro, medio, b);
  }
}

/** Una pata: muslo, espinilla y tres garras abiertas; `g` es el grosor. */
function pata(prims, cadera, rodilla, pie, delante, piel, garra, g = 1) {
  prims.push(capsula(cadera, rodilla, 0.044 * g, 0.028 * g, piel), capsula(rodilla, pie, 0.026 * g, 0.018 * g, piel));
  const f = unit(delante);
  const l = unit(cruz(f, [0, 0, 1]));
  for (const s of [-1, 0, 1]) prims.push(capsula(pie, mas(mas(pie, por(f, 0.06 * g)), mas(por(l, s * 0.03 * g), [0, 0, -0.016 * g])), 0.01 * g, 0.003, garra));
}

// Las dos posiciones que comparten los dragones y el fuego
const BOCA_VERDE = { cuello: [1.66, 0.84, 2.12], mira: [0.14, -0.06, 0.98], escala: 2.6 };
const PECHO_GRIS = [0.64, 0.64, 1.96];

// El dragón verde musgo, enroscado en la torre B: enorme y pesado, sube en espiral desde la cima del acantilado, se agarra a las
// almenas, levanta las alas y alza la cabeza hacia la tormenta, rugiendo y echando fuego al cielo
let enroscadoCache = null;
function dragonEnroscado() {
  if (enroscadoCache) return enroscadoCache;
  const prims = [];
  const [cx, cy] = centro(TORRE_B);
  const piel = { base: MUSGO, clara: MUSGO_CLARO, oscura: MUSGO_OSCURO, vientre: VIENTRE_MUSGO };
  // Del pecho a la cola, en espiral alrededor de la torre (la cara de delante primero)
  const pts = [];
  const n = 26;
  for (let k = 0; k <= n; k += 1) {
    const t = k / n;
    const ang = Math.PI * 0.3 + t * Math.PI * 2.3;
    const r = 0.28 + t * 0.01;
    const z = TORRE_B.alto - 0.02 - t * (TORRE_B.alto - TORRE_B.cima - 0.14);
    pts.push([cx + Math.cos(ang) * r, Math.max(0.16, cy + Math.sin(ang) * r), z]);
  }
  // La cola cae por el borde del acantilado, delante, y se enrosca en la punta
  const ultimo = pts[pts.length - 1];
  pts.push(mas(ultimo, [0.04, 0.12, -0.08]), mas(ultimo, [0.06, 0.24, -0.24]), mas(ultimo, [0.0, 0.3, -0.42]), mas(ultimo, [-0.08, 0.26, -0.54]), mas(ultimo, [-0.1, 0.18, -0.58]));
  cuerpo(prims, pts, 0.13, 0.02, piel, VIENTRE_MUSGO, (t) => {
    const k = Math.min(pts.length - 1, Math.round(t * (pts.length - 1)));
    return menos(pts[k], [cx, cy, pts[k][2] - 0.25]);
  });
  // El pecho, ancho, y el cuello largo que sube por encima de la torre, con su cresta
  prims.push(elipsoide(mas(pts[0], [0, 0, 0.02]), [0.16, 0.15, 0.14], MUSGO));
  const { cuello, mira, escala } = BOCA_VERDE;
  const c1 = mas(pts[0], [-0.03, 0.06, 0.16]);
  const c2 = entre(c1, cuello, 0.5);
  prims.push(capsula(pts[0], c1, 0.12, 0.1, MUSGO_CLARO), capsula(c1, c2, 0.1, 0.085, MUSGO), capsula(c2, cuello, 0.085, 0.07, MUSGO_CLARO));
  for (const q of [c1, c2, cuello]) prims.push(capsula(mas(q, [0.05, -0.05, 0.06]), mas(q, [0.09, -0.09, 0.14]), 0.022, 0.004, MUSGO_OSCURO));
  const cab = cabeza(prims, cuello, mira, [-0.62, -0.62, 0.25], escala, piel, CUERNO, { boca: 0.75, garganta: FUEGO_CENTRO });
  // Las patas de delante, agarradas a las almenas de la cara que se ve
  for (const s of [1, -1]) {
    const hom = mas(pts[0], [s * 0.09, s * 0.02, -0.06]);
    pata(prims, hom, mas(hom, [s * 0.06, 0.1, 0.03]), [cx + s * 0.1, TORRE_B.fp[3] + 0.03, TORRE_B.alto + 0.08], [0, 1, 0], MUSGO, CUERNO, 1.4);
  }
  // Las de atrás, en la espiral, arañando la piedra
  for (const i of [9, 15]) {
    const cad = pts[i];
    pata(prims, cad, mas(cad, [0.07, 0.05, -0.08]), mas(cad, [0.05, 0.02, -0.2]), [1, 0.3, 0], MUSGO, CUERNO, 1.3);
  }
  // Las alas, levantadas y medio abiertas: la derecha hacia el borde, la izquierda alzada hacia delante
  const hombro = pts[2];
  ala(prims, hombro, mas(hombro, [0.14, -0.14, 0.34]), mas(hombro, [0.24, -0.34, 0.56]), [[1.9, 0.12, 2.46], [1.9, 0.16, 2.16], [1.88, 0.26, 1.92], [1.84, 0.4, 1.78]], pts[7], MUSGO_OSCURO, MEMBRANA_MUSGO, 1.3);
  ala(prims, hombro, mas(hombro, [0.06, 0.1, 0.36]), mas(hombro, [0.14, 0.16, 0.62]), [mas(hombro, [0.3, 0.24, 0.52]), mas(hombro, [0.32, 0.22, 0.3]), mas(hombro, [0.26, 0.14, 0.1])], pts[5], MUSGO_OSCURO, MEMBRANA_MUSGO, 1.3);
  const esc = esculpir(prims, {
    ...LUZ_DRAGONES,
    puntos: [
      { p: mas(cab.hocico, por(cab.f, 0.15)), color: [255, 170, 80], fuerza: 0.9, alcance: 0.7 },
      { p: [cx, cy + 0.35, TORRE_B.cima + 0.3], color: [255, 170, 90], fuerza: 0.3, alcance: 0.5 },
    ],
  });
  const brillo = [];
  ojos(brillo, cab, escala);
  enroscadoCache = [...esc, ...brillo];
  return enroscadoCache;
}

// El dragón gris pizarra, bajando del cielo en el hueco del fondo entre las dos torres, de cara a quien mira: las alas abiertas de
// par en par (de una torre a la otra), las patas de atrás tendidas hacia el puente, la cola en curva detrás y la cabeza rugiendo
let aterrizaCache = null;
function dragonAterriza() {
  if (aterrizaCache) return aterrizaCache;
  const prims = [];
  const piel = { base: PIZARRA, clara: PIZARRA_CLARA, oscura: PIZARRA_OSCURA, vientre: VIENTRE_PIZARRA };
  const pecho = PECHO_GRIS;
  const delante = unit([0.6, 0.6, -0.3]);
  const lado = unit([0.7, -0.7, 0]);
  const arriba = [0, 0, 1];
  // El cuerpo y la cola, detrás y abajo, que se curva hacia el abismo
  const pts = [pecho, mas(pecho, [-0.1, -0.1, 0.02]), mas(pecho, [-0.21, -0.2, -0.02]), mas(pecho, [-0.3, -0.28, -0.12]), mas(pecho, [-0.36, -0.36, -0.26]), mas(pecho, [-0.34, -0.42, -0.42]), mas(pecho, [-0.24, -0.44, -0.56]), mas(pecho, [-0.12, -0.42, -0.64]), mas(pecho, [-0.02, -0.36, -0.68])];
  cuerpo(prims, pts, 0.13, 0.018, piel, VIENTRE_PIZARRA, () => [0.3, 0.3, 1]);
  prims.push(elipsoide(mas(pecho, [0.02, 0.02, 0.0]), [0.15, 0.15, 0.14], PIZARRA));
  // Cuello y cabeza, alzados y hacia quien mira
  const c1 = mas(pecho, [0.07, 0.07, 0.15]);
  const c2 = mas(c1, [0.08, 0.08, 0.1]);
  prims.push(capsula(pecho, c1, 0.12, 0.095, PIZARRA_CLARA), capsula(c1, c2, 0.095, 0.075, PIZARRA));
  for (const q of [pecho, c1, c2]) prims.push(capsula(mas(q, [-0.05, -0.05, 0.07]), mas(q, [-0.09, -0.09, 0.15]), 0.02, 0.004, PIZARRA_OSCURA));
  const cab = cabeza(prims, c2, [0.62, 0.62, -0.3], [-0.25, -0.25, 1], 2.7, piel, CUERNO, { boca: 0.55, garganta: [120, 40, 40] });
  // Las alas, abiertas de par en par: van de una torre a la otra por encima del puente
  for (const s of [1, -1]) {
    const l = por(lado, s);
    const atras = [-0.05, -0.05, 0];
    const hom = mas(mas(mas(pecho, por(l, 0.1)), [0, 0, 0.08]), atras);
    const codo = mas(hom, mas(mas(por(l, 0.24), por(arriba, 0.3)), [0.04, 0.04, 0]));
    const muneca = mas(codo, mas(mas(por(l, 0.24), por(arriba, 0.16)), [0.06, 0.06, 0]));
    const dedos = [
      mas(muneca, mas(mas(por(l, 0.14), por(arriba, 0.2)), [0.03, 0.03, 0])),
      mas(muneca, mas(mas(por(l, 0.24), por(arriba, -0.02)), [0.06, 0.06, 0])),
      mas(muneca, mas(mas(por(l, 0.2), por(arriba, -0.26)), [0.08, 0.08, 0])),
      mas(muneca, mas(mas(por(l, 0.08), por(arriba, -0.42)), [0.08, 0.08, 0])),
    ];
    const lim = (p) => [Math.min(1.9, Math.max(0.1, p[0])), Math.min(1.9, Math.max(0.1, p[1])), p[2]];
    ala(prims, hom, codo, lim(muneca), dedos.map(lim), mas(pts[3], por(l, 0.05)), PIZARRA_OSCURA, MEMBRANA_PIZARRA, 1.4);
  }
  // Las patas de atrás, tendidas hacia el puente con las garras abiertas; las de delante, recogidas bajo el pecho
  for (const s of [1, -1]) {
    const cad = mas(mas(pts[2], por(lado, s * 0.09)), [0, 0, -0.06]);
    const rod = mas(cad, [0.08, 0.08, -0.08]);
    pata(prims, cad, rod, mas(rod, [0.1, 0.1, -0.16]), delante, PIZARRA, CUERNO, 1.5);
    const hom = mas(mas(pecho, por(lado, s * 0.09)), [0.04, 0.04, -0.08]);
    pata(prims, hom, mas(hom, [0.09, 0.09, -0.03]), mas(hom, [0.12, 0.12, -0.13]), delante, PIZARRA, CUERNO, 1.3);
  }
  const esc = esculpir(prims, {
    ...LUZ_DRAGONES,
    puntos: [
      { p: mas(BOCA_VERDE.cuello, [-0.2, 0.2, 0.5]), color: [255, 160, 80], fuerza: 0.55, alcance: 1.1 },
      { p: [1.0, 0.2, 2.8], color: [190, 210, 255], fuerza: 0.4, alcance: 0.9 },
    ],
  });
  const brillo = [];
  ojos(brillo, cab, 2.7);
  aterrizaCache = [...esc, ...brillo];
  return aterrizaCache;
}

/** El fuego del dragón verde: un chorro que sale de su boca hacia el cielo, blanco al salir, luego ámbar y rojo, y que se deshace
 * en humo arriba. */
function fuego(out) {
  const { cuello, mira, escala } = BOCA_VERDE;
  const f = unit(mira);
  const boca = mas(cuello, por(f, 0.17 * escala));
  const l = unit(cruz(f, [0, 0, 1]));
  const u = unit(cruz(l, f));
  const largo = 0.62;
  for (let k = 0; k < 420; k += 1) {
    const t = Math.pow(hash(k, 501), 0.8);
    const ancho = 0.012 + t * 0.13;
    const a = hash(k, 502) * Math.PI * 2;
    const r = Math.sqrt(hash(k, 503)) * ancho;
    // El chorro se dobla un poco con el viento
    const p = mas(mas(boca, por(f, largo * t)), mas(mas(por(l, Math.cos(a) * r + t * t * 0.08), por(u, Math.sin(a) * r)), [0, 0, t * t * 0.04]));
    if (p[2] > 3.28 || p[0] > 1.92 || p[1] > 1.92) continue;
    const s = 0.008 + t * 0.022 * (0.5 + hash(k, 504));
    const humo = t > 0.86 && hash(k, 505) > 0.4;
    const c = humo ? mezcla([70, 56, 56], [110, 90, 84], hash(k, 506)) : t < 0.18 || r < ancho * 0.3 ? FUEGO_CENTRO : t < 0.55 ? FUEGO : mezcla([236, 96, 40], [180, 50, 30], (t - 0.55) * 2);
    out.push(B(p[0] - s, p[1] - s, p[2] - s, p[0] + s, p[1] + s, p[2] + s, c, humo ? P : G));
  }
  // Chispas sueltas alrededor del chorro
  for (let k = 0; k < 60; k += 1) {
    const t = hash(k, 511);
    const p = mas(mas(boca, por(f, largo * t)), mas(por(l, (hash(k, 512) - 0.5) * 0.36 * t), [0, 0, (hash(k, 513) - 0.3) * 0.3 * t]));
    if (p[2] > 3.28) continue;
    out.push(B(p[0] - 0.004, p[1] - 0.004, p[2] - 0.004, p[0] + 0.004, p[1] + 0.004, p[2] + 0.004, FUEGO_CENTRO, G));
  }
}

/** Una cascada que cae del acantilado de la torre A al abismo y se deshace en la niebla. */
function cascada(out) {
  const [x, y] = [0.86, 1.62];
  for (let z = SUELO_Z + 0.2, k = 0; z < TORRE_A.cima - 0.06; z += 0.02, k += 1) {
    const t = (z - SUELO_Z) / TORRE_A.cima;
    const sale = (1 - t) * (1 - t) * 0.12;
    const w = 0.05 + (1 - t) * 0.04;
    const c = hash(k, 521) > 0.6 ? [226, 238, 246] : hash(k, 522) > 0.5 ? [168, 196, 214] : [130, 164, 190];
    out.push(B(x + sale, y - w, z, x + sale + 0.02, y + w, z + 0.022, c, P));
  }
  for (let k = 0; k < 30; k += 1) {
    const p = [x + 0.08 + hash(k, 523) * 0.2, y - 0.12 + hash(k, 524) * 0.24, SUELO_Z + 0.12 + hash(k, 525) * 0.16];
    out.push(B(p[0] - 0.03, p[1] - 0.02, p[2] - 0.006, p[0] + 0.03, p[1] + 0.02, p[2] + 0.008, NIEBLA, P));
  }
}

/** Un brasero en lo alto de una torre: el cuenco de hierro y las llamas. */
function brasero(out, [x, y, z]) {
  out.push(B(x - 0.012, y - 0.012, z, x + 0.012, y + 0.012, z + 0.05, ASTA), B(x - 0.04, y - 0.04, z + 0.05, x + 0.04, y + 0.04, z + 0.075, [40, 36, 40]));
  for (let k = 0; k < 18; k += 1) {
    const a = hash(k, 531) * Math.PI * 2;
    const r = hash(k, 532) * 0.03;
    const h = hash(k, 533) * 0.09;
    const s = 0.012 * (1 - h * 6);
    if (s <= 0.002) continue;
    const p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.08 + h];
    out.push(B(p[0] - s, p[1] - s, p[2] - s, p[0] + s, p[1] + s, p[2] + s, h < 0.03 ? FUEGO_CENTRO : FUEGO, G));
  }
}

/** Una bandada de dragones lejanos: siluetas pequeñas que cruzan el cielo al fondo, entre las nubes. */
function bandada(out) {
  for (const [x, y, z, k] of [
    [0.24, 0.3, 2.62, 1],
    [0.36, 0.18, 2.78, 0.8],
    [0.14, 0.46, 2.88, 0.65],
  ]) {
    const c = [40, 42, 58];
    out.push(B(x - 0.012 * k, y - 0.05 * k, z - 0.008 * k, x + 0.012 * k, y + 0.05 * k, z + 0.008 * k, c, P));
    // Las dos alas, una algo más alta que la otra (en pleno aleteo)
    for (let i = 0; i < 6; i += 1) {
      const d = (i + 1) * 0.02 * k;
      out.push(B(x - d - 0.012 * k, y - 0.02 * k, z + d * 0.5, x - d + 0.012 * k, y + 0.03 * k - i * 0.004 * k, z + d * 0.5 + 0.008 * k, c, P));
      out.push(B(x + d - 0.012 * k, y - 0.02 * k, z + d * 0.3, x + d + 0.012 * k, y + 0.03 * k - i * 0.004 * k, z + d * 0.3 + 0.008 * k, c, P));
    }
  }
}

/** El jinete: diminuto, sin rostro (la capucha), con su capa granate al viento, cruzando el puente hacia la torre B. */
function jinete(out, t) {
  const p = puente(t);
  const dir = unit(menos(PUENTE_B, PUENTE_A));
  const z = p[2] + 0.02;
  const [x, y] = [p[0], p[1]];
  // Botas, piernas (un paso), cuerpo, brazos, capucha
  out.push(B(x - 0.012, y - 0.006, z, x - 0.002, y + 0.006, z + 0.035, CUERO));
  out.push(B(x + 0.002 + dir[0] * 0.01, y - 0.006 + dir[1] * 0.01, z, x + 0.012 + dir[0] * 0.01, y + 0.006 + dir[1] * 0.01, z + 0.035, CUERO));
  out.push(B(x - 0.015, y - 0.01, z + 0.035, x + 0.015, y + 0.01, z + 0.085, shade(CUERO, 1.25)));
  out.push(B(x - 0.012, y - 0.012, z + 0.085, x + 0.012, y + 0.012, z + 0.112, CAPA), B(x - 0.008, y - 0.008, z + 0.112, x + 0.008, y + 0.008, z + 0.12, CAPA));
  out.push(B(x - 0.006 + dir[0] * 0.012, y - 0.006 + dir[1] * 0.012, z + 0.09, x + 0.006 + dir[0] * 0.012, y + 0.006 + dir[1] * 0.012, z + 0.1, [26, 20, 22], P));
  // La capa: tiras que salen de los hombros hacia atrás (contra la marcha) y ondean
  for (let k = 0; k < 9; k += 1) {
    const u = k / 8;
    const atras = por(dir, -0.02 - u * 0.09);
    const c = mas([x, y, z + 0.08 - u * 0.05], mas(atras, [0, 0, Math.sin(u * 5) * 0.008]));
    out.push(B(c[0] - 0.016, c[1] - 0.016, c[2] - 0.02, c[0] + 0.016, c[1] + 0.016, c[2] + 0.012, k % 3 === 2 ? shade(CAPA, 0.75) : CAPA));
  }
}

/** La tormenta: un techo de nubes negras al fondo, con la panza encendida donde nacen los rayos, y tres relámpagos; uno cae sobre
 * la aguja de la torre B. */
function tormenta(out) {
  for (let k = 0; k < 130; k += 1) {
    const x = 0.06 + hash(k, 201) * 1.86;
    const y = 0.06 + hash(k, 202) * 1.86;
    // Solo al fondo: en una L pegada a las dos paredes de atrás
    if (x > 0.36 && y > 0.36) continue;
    const z = 3.06 + hash(k, 203) * 0.16;
    const s = 0.07 + hash(k, 204) * 0.08;
    const luz = Math.hypot(x - 1.62, y - 0.18) < 0.35 || Math.hypot(x - 0.2, y - 1.3) < 0.3;
    const c = luz && z < 3.12 ? [150, 160, 200] : hash(k, 205) > 0.6 ? NUBE_CLARA : NUBE;
    out.push(B(x - s, y - s * 0.8, z - s * 0.22, x + s, y + s * 0.8, z + s * 0.22, c, P));
  }
  const rayo = (p0, pasos, semilla, ramas) => {
    let p = p0;
    for (let k = 0; k < pasos; k += 1) {
      const q = [p[0] + (hash(k, semilla) - 0.5) * 0.12, p[1] + (hash(k, semilla + 1) - 0.5) * 0.08, p[2] - 0.13 - hash(k, semilla + 2) * 0.07];
      linea(out, p, q, 0.009, RAYO_CENTRO, G);
      linea(out, mas(p, [0.01, 0.01, 0]), mas(q, [0.01, 0.01, 0]), 0.007, RAYO, G);
      if (ramas.includes(k)) linea(out, q, mas(q, [(hash(k, semilla + 3) - 0.5) * 0.24, 0.06, -0.16]), 0.006, RAYO, G);
      p = q;
    }
    return p;
  };
  // El que cae sobre la torre B: termina en la punta del tejado, con su chispazo
  const punta = [(TORRE_B.fp[0] + TORRE_B.fp[2]) / 2, (TORRE_B.fp[1] + TORRE_B.fp[3]) / 2, TORRE_B.alto + 0.45];
  let p = [1.72, 0.14, 3.04];
  const pasos = 5;
  for (let k = 0; k < pasos; k += 1) {
    const q = k === pasos - 1 ? punta : entre(p, punta, 1 / (pasos - k)).map((v, i) => v + (i < 2 ? (hash(k, 241 + i) - 0.5) * 0.1 : 0));
    linea(out, p, q, 0.01, RAYO_CENTRO, G);
    linea(out, mas(p, [0.012, 0, 0]), mas(q, [0.012, 0, 0]), 0.008, RAYO, G);
    p = q;
  }
  for (let k = 0; k < 16; k += 1) {
    const a = hash(k, 251) * Math.PI * 2;
    const fin = mas(punta, [Math.cos(a) * 0.08, Math.sin(a) * 0.08, (hash(k, 252) - 0.3) * 0.1]);
    linea(out, punta, fin, 0.005, RAYO, G);
  }
  rayo([0.16, 1.32, 3.04], 9, 211, [2, 5]);
  rayo([0.9, 0.14, 3.04], 7, 223, [3]);
}

/** La miniatura entera hasta la pieza `fase` (de 1 a 6), sin el expositor. */
export function puenteJinetes(fase = FASES_PUENTE) {
  const out = [];
  // ── 1 · El suelo del abismo, los dos acantilados y la niebla que llena el hueco ──
  out.push(B(0.04, 0.04, 0, 1.96, 1.96, SUELO_Z, ROCA_HONDA));
  acantilado(out, [0.1, 1.12, 0.82, 1.9], TORRE_A.cima, 301);
  acantilado(out, [1.18, 0.1, 1.9, 0.82], TORRE_B.cima, 311);
  // Peñascos sueltos en el fondo del abismo
  for (let k = 0; k < 7; k += 1) {
    const x = 0.9 + hash(k, 321) * 0.9;
    const y = 0.9 + hash(k, 322) * 0.9;
    const h = 0.1 + hash(k, 323) * 0.25;
    out.push(B(x - 0.06, y - 0.06, SUELO_Z, x + 0.06, y + 0.06, SUELO_Z + h, ROCA), B(x - 0.04, y - 0.04, SUELO_Z + h, x + 0.04, y + 0.04, SUELO_Z + h + 0.05, ROCA_CLARA));
  }
  niebla(out, [0.7, 0.7, 0.12, 1.9, 1.9, 0.62], 150, 331);
  niebla(out, [0.9, 0.5, 0.2, 1.3, 1.1, 0.85], 50, 341);
  niebla(out, [0.82, 0.82, 0.7, 1.5, 1.5, 1.0], 40, 345);
  cascada(out);
  if (fase < 2) return out;

  // ── 2 · La torre A, con su puerta al puente, sus antorchas y su estandarte ──
  torre(out, TORRE_A, 351, { saeteras: 3 });
  const [ax0, ay0, ax1] = TORRE_A.fp;
  out.push(B(ax1, ay0 + 0.02, TORRE_A.cima, ax1 + 0.008, ay0 + 0.1, TORRE_A.cima + 0.16, ROCA_HONDA, P));
  antorcha(out, [ax1 + 0.01, ay0 + 0.13, TORRE_A.cima + 0.12]);
  estandarte(out, (ax0 + ax1) / 2, TORRE_A.fp[3] + 0.006, TORRE_A.alto - 0.06, 'S', 0.32);
  estandarte(out, ax1 + 0.006, (ay0 + TORRE_A.fp[3]) / 2 + 0.04, TORRE_A.alto - 0.06, 'E', 0.4);
  brasero(out, [TORRE_A.fp[2] - 0.05, TORRE_A.fp[3] - 0.05, TORRE_A.alto + 0.025]);
  if (fase < 3) return out;

  // ── 3 · El puente, estrecho y sin barandilla, con sus dovelas y lo que cuelga por debajo; y el jinete ──
  const tramos = 40;
  const dir = unit(menos(PUENTE_B, PUENTE_A));
  const lado = unit(cruz(dir, [0, 0, 1]));
  for (let k = 0; k < tramos; k += 1) {
    const p = puente(k / tramos);
    const q = puente((k + 1) / tramos);
    const w = por(lado, ANCHO_PUENTE / 2);
    const x0 = Math.min(p[0] - Math.abs(w[0]), q[0] - Math.abs(w[0]));
    const x1 = Math.max(p[0] + Math.abs(w[0]), q[0] + Math.abs(w[0]));
    const y0 = Math.min(p[1] - Math.abs(w[1]), q[1] - Math.abs(w[1]));
    const y1 = Math.max(p[1] + Math.abs(w[1]), q[1] + Math.abs(w[1]));
    const z = Math.min(p[2], q[2]);
    out.push(B(x0, y0, z - 0.035, x1, y1, z, k % 3 === 1 ? PIEDRA_OSCURA : PIEDRA));
    out.push(B(x0, y0, z, x1, y1, z + 0.006, k % 2 ? PIEDRA_CLARA : PIEDRA, P));
    // Por debajo, el arco de dovelas cuelga más hacia los extremos
    const cuelga = 0.03 + (1 - Math.sin((k / tramos) * Math.PI)) * 0.12;
    out.push(B(x0 + 0.005, y0 + 0.005, z - 0.035 - cuelga, x1 - 0.005, y1 - 0.005, z - 0.035, k % 2 ? ROCA : PIEDRA_OSCURA));
  }
  for (let k = 0; k < 6; k += 1) {
    const p = puente(0.15 + k * 0.14);
    const h = 0.04 + hash(k, 361) * 0.08;
    out.push(B(p[0] - 0.006, p[1] - 0.006, p[2] - 0.08 - h, p[0] + 0.006, p[1] + 0.006, p[2] - 0.07, ROCA_HONDA, P));
  }
  jinete(out, 0.46);
  if (fase < 4) return out;

  // ── 4 · La torre B, más alta, con su tejado en punta, su puerta, sus antorchas y dos estandartes ──
  torre(out, TORRE_B, 371, { saeteras: 5 });
  tejado(out, TORRE_B, 0.32);
  tejado(out, TORRE_A, 0.0);
  const [bx0, by0, bx1, by1] = TORRE_B.fp;
  out.push(B(bx0 + 0.02, by1, TORRE_B.cima, bx0 + 0.1, by1 + 0.008, TORRE_B.cima + 0.16, ROCA_HONDA, P));
  antorcha(out, [bx0 + 0.13, by1 + 0.01, TORRE_B.cima + 0.12]);
  estandarte(out, bx1 + 0.006, (by0 + by1) / 2 + 0.06, TORRE_B.alto - 0.1, 'E', 0.38);
  estandarte(out, (bx0 + bx1) / 2 + 0.06, by1 + 0.006, TORRE_B.alto - 0.42, 'S', 0.26);
  if (fase < 5) return out;

  // ── 5 · El dragón verde musgo, enroscado en la torre B, rugiendo y echando fuego al cielo ──
  out.push(...dragonEnroscado());
  fuego(out);
  if (fase < 6) return out;

  // ── 6 · El dragón gris pizarra bajando entre las torres, la tormenta y la bandada lejana ──
  out.push(...dragonAterriza());
  tormenta(out);
  bandada(out);
  return out;
}

// ── El expositor de roca negra con base de bronce ──
export const EXPOSITOR_PUENTE = { suelo: 0.34, s: 0.8 };
const alExpositor = (box) => {
  const { suelo, s } = EXPOSITOR_PUENTE;
  const [x0, y0, z0, x1, y1, z1] = box.b;
  return { ...box, b: [1 + (x0 - 1) * s, 1 + (y0 - 1) * s, suelo + z0 * s, 1 + (x1 - 1) * s, 1 + (y1 - 1) * s, suelo + z1 * s] };
};

/** El expositor: la base de bronce con su placa y, al fondo, el cielo de tormenta pintado en dos lienzos (de añil arriba al brillo
 * del fuego abajo), con montañas lejanas, una fortaleza en el horizonte con sus ventanas, relámpagos pintados y un marco de roca
 * negra mordida que lo enmarca por los lados y por arriba. */
export function expositorPuente(miniatura = [], BRONCE = BRONCE_DE_SIEMPRE) {
  const out = [];
  const { suelo } = EXPOSITOR_PUENTE;
  const claro = shade(BRONCE, 1.3);
  const oscuro = shade(BRONCE, 0.62);
  const alto = 3.16;
  // La base de bronce: el pie, el cuerpo con sus molduras y remaches, y la placa lisa delante
  out.push(B(0.06, 0.06, 0, 1.94, 1.94, 0.05, oscuro), B(0.02, 0.02, 0.05, 1.98, 1.98, 0.27, BRONCE));
  out.push(B(0.01, 0.01, 0.27, 1.99, 1.99, 0.3, claro, P), B(0.02, 0.02, 0.08, 1.98, 1.98, 0.095, claro, P));
  out.push(B(0.03, 0.03, 0.3, 1.97, 1.97, suelo, shade(BRONCE, 0.8)));
  for (let k = 0; k < 14; k += 1) {
    const u = 0.14 + k * 0.13;
    out.push(B(u - 0.009, 1.98, 0.2, u + 0.009, 1.988, 0.22, claro, P), B(1.98, u - 0.009, 0.2, 1.988, u + 0.009, 0.22, claro, P));
  }
  out.push(B(0.76, 1.98, 0.12, 1.24, 1.99, 0.18, shade(BRONCE, 1.45), P));
  // El cielo pintado, por bandas
  const CIELO = [
    [0, [150, 84, 62]],
    [0.18, [96, 70, 84]],
    [0.4, [56, 58, 92]],
    [0.7, [34, 36, 66]],
    [1, [20, 20, 40]],
  ];
  const cielo = (t) => {
    for (let i = 0; i < CIELO.length - 1; i += 1) if (t <= CIELO[i + 1][0]) return mezcla(CIELO[i][1], CIELO[i + 1][1], (t - CIELO[i][0]) / (CIELO[i + 1][0] - CIELO[i][0]));
    return CIELO[CIELO.length - 1][1];
  };
  const pared = (u0, u1, z0, z1, c, eje, d = 0, extra = P) =>
    eje === 'x' ? out.push(B(u0, 0.06 + d, z0, u1, 0.07 + d, z1, c, extra)) : out.push(B(0.06 + d, u0, z0, 0.07 + d, u1, z1, c, extra));
  const bandas = 24;
  for (const eje of ['x', 'y']) {
    for (let k = 0; k < bandas; k += 1) {
      const za = suelo + ((alto - suelo) * k) / bandas;
      const zb = suelo + ((alto - suelo) * (k + 1)) / bandas;
      pared(0.06, 1.94, za, zb, cielo(k / (bandas - 1)), eje);
    }
    // Montañas lejanas: dos filas de picos, la de atrás más clara
    for (const [fila, c, base, h] of [
      [0, [70, 64, 88], 0.75, 0.55],
      [1, [44, 40, 60], 0.55, 0.42],
    ]) {
      for (let i = 0; i < 46; i += 1) {
        const u = 0.06 + i * 0.04;
        const pico = Math.abs(Math.sin(i * 0.37 + fila * 2 + (eje === 'x' ? 0 : 1.3))) * h + hash(i, 541 + fila) * 0.1;
        pared(u, u + 0.04, suelo, suelo + base + pico, c, eje, 0.004 + fila * 0.004);
      }
    }
  }
  // La fortaleza del horizonte, en la pared de la izquierda: torres en silueta con ventanas encendidas
  for (const [u, w, h] of [
    [1.1, 0.08, 1.5],
    [1.2, 0.14, 1.3],
    [1.36, 0.06, 1.7],
    [1.44, 0.18, 1.25],
    [1.64, 0.07, 1.55],
  ]) {
    pared(u, u + w, suelo, suelo + h, [30, 28, 44], 'y', 0.012);
    pared(u + w * 0.3, u + w * 0.7, suelo + h, suelo + h + 0.12, [30, 28, 44], 'y', 0.012);
    for (let k = 0; k < 4; k += 1) if (hash(k, u * 100) > 0.35) pared(u + w * 0.4, u + w * 0.6, suelo + h - 0.2 - k * 0.2, suelo + h - 0.16 - k * 0.2, VENTANA, 'y', 0.014, G);
  }
  // Relámpagos pintados en la pared del fondo
  for (const [u0, semilla] of [
    [0.5, 551],
    [1.35, 561],
  ]) {
    let u = u0;
    let z = alto - 0.3;
    for (let k = 0; k < 9; k += 1) {
      const u2 = u + (hash(k, semilla) - 0.5) * 0.12;
      const z2 = z - 0.1;
      for (let s = 0; s <= 5; s += 1) pared(u + ((u2 - u) * s) / 5 - 0.006, u + ((u2 - u) * s) / 5 + 0.006, z - (0.1 * s) / 5 - 0.02, z - (0.1 * s) / 5, RAYO, 'x', 0.012, G);
      u = u2;
      z = z2;
    }
  }
  // Nubes pintadas arriba
  for (let k = 0; k < 70; k += 1) {
    const u = 0.06 + hash(k, 571) * 1.86;
    const z = alto - 0.55 + hash(k, 572) * 0.45;
    const s = 0.05 + hash(k, 573) * 0.08;
    pared(Math.max(0.06, u - s), Math.min(1.94, u + s), z - s * 0.4, z + s * 0.4, hash(k, 574) > 0.5 ? [40, 42, 66] : [58, 60, 86], k % 2 ? 'x' : 'y', 0.016);
  }
  // El marco de roca negra: columnas mordidas en los extremos y una cresta por arriba
  for (const eje of ['x', 'y']) {
    for (let k = 0; k < 18; k += 1) {
      const u0 = 0.03 + k * 0.108;
      const u1 = u0 + 0.108;
      const borde = k < 2 || k > 15;
      const g = 0.07 + hash(k, 403) * 0.05;
      const z0 = borde ? suelo : alto - 0.1 - hash(k, eje === 'x' ? 401 : 402) * 0.22;
      const z1 = alto + (k < 2 ? 0.1 : 0) + hash(k, 404) * 0.08 - (k > 15 ? (k - 15) * 0.25 : 0);
      if (eje === 'x') out.push(B(u0, 0.02, z0, u1, 0.02 + g, z1, k % 2 ? ROCA : ROCA_CLARA));
      else out.push(B(0.02, u0, z0, 0.02 + g, u1, z1, k % 2 ? ROCA_CLARA : ROCA));
      if (borde && k % 2) {
        if (eje === 'x') out.push(B(u0 + 0.03, 0.02 + g, suelo + 0.5 + hash(k, 405) * 1.4, u0 + 0.04, 0.026 + g, suelo + 0.7 + hash(k, 405) * 1.4, claro, P));
        else out.push(B(0.02 + g, u0 + 0.03, suelo + 0.5 + hash(k, 406) * 1.4, 0.026 + g, u0 + 0.04, suelo + 0.7 + hash(k, 406) * 1.4, claro, P));
      }
    }
  }
  for (const box of miniatura) out.push(alExpositor(box));
  return out;
}

/** La miniatura en su expositor hasta la pieza `fase`, como se ve en tu casa (`T`: el tono del bronce). */
export const puenteEnExpositor = (fase = FASES_PUENTE, T = BRONCE_DE_SIEMPRE) => expositorPuente(puenteJinetes(fase), Array.isArray(T) ? T : BRONCE_DE_SIEMPRE);
