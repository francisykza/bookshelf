// «La arena de la laguna», en miniatura, con su cúpula. Francisco, 3-12-2026: «otra inspirada en la arena de los juegos del hambre
// en llamas (te paso foto por si te sirve de referencia) con algo más que imagines»; y, de las opciones, la A: solo inspirada. Como
// siempre con referencias, solo el género y el ambiente (una arena tropical en una isla, cerrada por una cúpula): nunca su cuerno,
// los radios rectos de la película, sus plataformas, nombres, símbolos ni personajes. Una laguna redonda con una isla en medio, con
// provisiones y una escultura dorada en forma de caracola; pasarelas de piedra irregulares hasta la playa; alrededor, un anillo de
// selva partido en doce sectores como un reloj (con sus mojones en la arena): en uno, un risco con su cascada; en otro, el árbol
// del rayo, al que le cae uno desde la cúpula; en otro, una niebla dorada que avanza. Lo que se imagina de más: paracaídas
// plateados que bajan con regalos. Su expositor es la cúpula de paneles hexagonales que brilla.
// Las mismas reglas que furniture.js: cajas en coordenadas locales, el frente en y = d y z hacia arriba. Celda de 2 × 2.
import { hash } from '../minigames/libreria-puerto/raster';
import { capsula, elipsoide, esculpir } from './esculpir';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const ACERO = [150, 156, 166];
const LATON = [214, 170, 72];
const AGUA_HONDA = [28, 96, 122];
const AGUA = [44, 134, 150];
const AGUA_CLARA = [96, 188, 186];
const ESPUMA = [226, 242, 236];
const ARENA = [226, 204, 154];
const ARENA_OSCURA = [196, 170, 120];
const TIERRA = [92, 70, 48];
const ROCA = [124, 116, 108];
const ROCA_OSCURA = [88, 82, 78];
const SELVA = [
  [44, 104, 58],
  [58, 124, 64],
  [36, 88, 52],
  [76, 138, 70],
];
const TRONCO = [116, 86, 58];
const PALMERA = [70, 140, 70];
const MUERTO = [96, 86, 78];
const ORO = [236, 190, 84];
const ORO_CLARO = [255, 226, 140];
const CAJA = [150, 112, 70];
const LONA = [96, 108, 84];
const NARANJA = [218, 120, 52];
const RAYO = [255, 252, 214];
const RAYO_HALO = [150, 196, 255];
const NIEBLA = [250, 196, 84];
const NIEBLA_CLARA = [255, 226, 140];
const SEDA = [226, 230, 236];
const SEDA_SOMBRA = [184, 190, 200];
const CUERDA = [150, 140, 120];

export const FASES_ARENA = 6;

/** El centro de la laguna, su radio, el de la playa y el de la isla. */
const C = [1, 1];
const LAGUNA = 0.6;
const PLAYA = 0.74;
const ISLA = 0.17;
const SUELO_Z = 0.03;
const AGUA_Z = 0.07;
const PLAYA_Z = 0.09;
const SELVA_Z = 0.12;
const ISLA_Z = 0.13;

const distancia = (x, y) => Math.hypot(x - C[0], y - C[1]);
const angulo = (x, y) => Math.atan2(y - C[1], x - C[0]);
/** Los sectores del reloj: 12, empezando a la derecha (x+) y girando hacia delante (y+). */
const sectorDe = (x, y) => (Math.floor(((angulo(x, y) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 6)) + 12) % 12;
const enSector = (s) => (s + 0.5) * (Math.PI / 6);
const punto = (a, r) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];

/** Los sectores con algo: el risco con la cascada (detrás a la izquierda), el árbol del rayo (detrás a la derecha) y la niebla
 * dorada (a la derecha). Detrás es y pequeño: ángulos negativos (de 6 a 11). */
const SECTOR_RISCO = 8;
const SECTOR_RAYO = 10;
const SECTOR_NIEBLA = 0;

/** Una palmera: el tronco curvo por anillos y un penacho de hojas que caen en estrella. */
function palmera(out, x, y, z, alto, semilla) {
  const inclina = (hash(semilla, 1) - 0.5) * 0.12;
  const inclinaY = (hash(semilla, 2) - 0.5) * 0.12;
  const n = Math.ceil(alto / 0.025);
  for (let k = 0; k < n; k += 1) {
    const t = k / n;
    const cx = x + inclina * t * t;
    const cy = y + inclinaY * t * t;
    out.push(B(cx - 0.012, cy - 0.012, z + alto * t, cx + 0.012, cy + 0.012, z + alto * (t + 1 / n), k % 2 ? TRONCO : shade(TRONCO, 0.85)));
  }
  const top = [x + inclina, y + inclinaY, z + alto];
  for (let h = 0; h < 7; h += 1) {
    const a = (h / 7) * Math.PI * 2 + hash(semilla, 3);
    for (let k = 1; k <= 7; k += 1) {
      const t = k / 7;
      const px = top[0] + Math.cos(a) * t * 0.13;
      const py = top[1] + Math.sin(a) * t * 0.13;
      const pz = top[2] + 0.02 - t * t * 0.08;
      const s = 0.016 * (1 - t * 0.4);
      out.push(B(px - s, py - s, pz - 0.006, px + s, py + s, pz + 0.006, h % 2 ? PALMERA : shade(PALMERA, 0.82)));
    }
  }
  out.push(B(top[0] - 0.014, top[1] - 0.014, top[2] - 0.02, top[0] + 0.014, top[1] + 0.014, top[2], [120, 92, 50]));
}

/** Una mata de selva: bultos verdes de distintos tonos apilados. */
function mata(out, x, y, z, r, semilla) {
  for (let k = 0; k < 4; k += 1) {
    const dx = (hash(semilla, k) - 0.5) * r;
    const dy = (hash(semilla, k + 9) - 0.5) * r;
    const s = r * (0.45 + hash(semilla, k + 20) * 0.4);
    const h = s * (0.8 + hash(semilla, k + 30) * 0.8);
    out.push(B(x + dx - s, y + dy - s, z, x + dx + s, y + dy + s, z + h, SELVA[(semilla + k) % SELVA.length]));
  }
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

/** Un paracaídas plateado con su regalo colgado: la campana de gajos, las cuerdas y la cajita. */
function paracaidas(out, x, y, z, semilla) {
  const r = 0.1;
  for (let k = 0; k < 4; k += 1) {
    const rr = r * Math.cos((k / 4) * (Math.PI / 2));
    const zz = z + 0.08 * Math.sin((k / 4) * (Math.PI / 2));
    for (let g = 0; g < 12; g += 1) {
      const a = (g / 12) * Math.PI * 2;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      out.push(B(px - 0.02, py - 0.02, zz, px + 0.02, py + 0.02, zz + 0.022, g % 2 ? SEDA : SEDA_SOMBRA));
    }
  }
  out.push(B(x - 0.02, y - 0.02, z + 0.08, x + 0.02, y + 0.02, z + 0.1, SEDA));
  const caja = [x, y, z - 0.2];
  for (const a of [0.3, 2.2, 4.1]) {
    const p = [x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, z];
    const n = 10;
    for (let k = 0; k <= n; k += 1) {
      const t = k / n;
      out.push(B(p[0] + (caja[0] - p[0]) * t - 0.002, p[1] + (caja[1] - p[1]) * t - 0.002, p[2] + (caja[2] - p[2]) * t - 0.002, p[0] + (caja[0] - p[0]) * t + 0.002, p[1] + (caja[1] - p[1]) * t + 0.002, p[2] + (caja[2] - p[2]) * t + 0.002, CUERDA, P));
    }
  }
  out.push(B(caja[0] - 0.028, caja[1] - 0.028, caja[2] - 0.05, caja[0] + 0.028, caja[1] + 0.028, caja[2], semilla % 2 ? [196, 200, 210] : NARANJA));
  out.push(B(caja[0] - 0.006, caja[1] - 0.029, caja[2] - 0.05, caja[0] + 0.006, caja[1] + 0.029, caja[2], ORO, P), B(caja[0] - 0.029, caja[1] - 0.006, caja[2] - 0.05, caja[0] + 0.029, caja[1] + 0.006, caja[2], ORO, P));
}

// ── Lo esculpido (esculpir.js): la caracola y la niebla, con volumen y luz propia. Se calculan una vez y se guardan ──
const LUZ_ARENA = { v: 0.011, luz: [-0.25, 0.7, 0.7], ambiente: 0.5, pasos: 5 };

let caracolaCache = null;
/**
 * La caracola dorada: una concha marina tumbada en la isla, en espiral (tres vueltas que se estrechan hacia la punta, detrás),
 * con nudos en el hombro de cada vuelta y la boca ancha y oscura hacia la playa. Una caracola, no un cuerno.
 */
function caracolaEsculpida() {
  if (caracolaCache) return caracolaCache;
  const base = ISLA_Z + 0.006;
  const eje = (t) => [C[0] + t * 0.03, C[1] + 0.07 - t * 0.17, base + 0.085 + t * t * 0.13];
  const vueltas = 3;
  const giro = (t) => [Math.pow(1 - t, 1.3) * 0.062, t * Math.PI * 2 * vueltas];
  const espira = (t) => {
    const [R, a] = giro(t);
    const e = eje(t);
    return [e[0] + Math.cos(a) * R, e[1], e[2] + Math.sin(a) * R];
  };
  const tubo = (t) => 0.05 * Math.pow(1 - t, 1.25) + 0.006;
  const prims = [];
  const N = 72;
  for (let k = 0; k < N; k += 1) {
    const t0 = k / N;
    const t1 = (k + 1) / N;
    prims.push(capsula(espira(t0), espira(t1), tubo(t0), tubo(t1), () => (Math.floor(k / 3) % 4 === 0 ? ORO_CLARO : ORO)));
    // Los nudos del hombro, uno de cada pocos tramos, por fuera de la vuelta
    if (k % 6 === 3 && t0 < 0.8) {
      const p = espira(t0);
      const e = eje(t0);
      const fuera = [p[0] - e[0], 0, p[2] - e[2]];
      const l = Math.hypot(fuera[0], fuera[2]) || 1;
      const r = tubo(t0);
      prims.push(elipsoide([p[0] + (fuera[0] / l) * r * 0.9, p[1], p[2] + (fuera[2] / l) * r * 0.9], [r * 0.38, r * 0.38, r * 0.38], ORO_CLARO));
    }
  }
  // El labio de la boca, ancho y vuelto hacia fuera, y la peana de roca dorada donde se apoya
  const boca = [C[0], C[1] + 0.1, base + 0.085];
  prims.push(elipsoide(boca, [0.082, 0.016, 0.07], ORO_CLARO));
  prims.push(elipsoide([C[0], C[1] - 0.01, base + 0.02], [0.1, 0.11, 0.03], shade(ORO, 0.85)));
  caracolaCache = esculpir(prims, { ...LUZ_ARENA, v: 0.008, ambiente: 0.42, puntos: [{ p: [C[0] + 0.3, C[1] + 0.3, 0.6], color: [255, 240, 200], fuerza: 0.35, alcance: 0.9 }] });
  // La boca, oscura por dentro, delante del labio
  caracolaCache.push(B(boca[0] - 0.05, boca[1] + 0.014, boca[2] - 0.045, boca[0] + 0.05, boca[1] + 0.018, boca[2] + 0.045, shade(ORO, 0.3), P));
  caracolaCache.push(B(boca[0] - 0.028, boca[1] + 0.018, boca[2] - 0.026, boca[0] + 0.028, boca[1] + 0.02, boca[2] + 0.026, [60, 40, 20], P));
  return caracolaCache;
}

let nieblaCache = null;
/** La niebla dorada: bocanadas redondas y achatadas que se amontonan más altas en la selva y bajan hacia la playa. */
function nieblaEsculpida() {
  if (nieblaCache) return nieblaCache;
  const an = enSector(SECTOR_NIEBLA);
  const prims = [];
  for (let k = 0; k < 56; k += 1) {
    const a = an + (hash(k, 141) - 0.5) * (Math.PI / 6) * 1.25;
    const r = PLAYA - 0.02 + hash(k, 142) * 0.4;
    const [x, y] = punto(a, r);
    if (x > 1.9 || y > 1.9 || x < 0.1 || y < 0.1) continue;
    const alto = Math.max(0.25, 1 - (r - PLAYA) / 0.5);
    const s = 0.045 + hash(k, 143) * 0.06 * alto;
    const z = SELVA_Z + 0.04 + hash(k, 144) * 0.26 * alto;
    prims.push(elipsoide([x, y, z], [s, s, s * 0.7], hash(k, 145) > 0.55 ? NIEBLA_CLARA : NIEBLA));
  }
  nieblaCache = esculpir(prims, { ...LUZ_ARENA, ambiente: 0.66, suave: 0.03, contra: [{ dir: [-0.6, -0.6, 0.5], color: [255, 236, 170], fuerza: 0.4 }] });
  return nieblaCache;
}

/** `fase`: cuántas piezas lleva montadas (1 a 6). */
export function arenaLaguna(fase = FASES_ARENA) {
  const out = [];
  // ── 1 · La peana de acero con su placa, la laguna (honda en el centro, clara en la orilla) y la playa con sus mojones ──
  out.push(B(0.02, 0.02, 0, 1.98, 1.98, SUELO_Z, ACERO), B(0.02, 1.98, 0, 1.98, 1.99, 0.026, shade(ACERO, 1.18), P), B(1.98, 0.02, 0, 1.99, 1.98, 0.026, shade(ACERO, 1.18), P));
  out.push(B(0.85, 1.975, 0.008, 1.15, 1.995, 0.024, LATON, P));
  out.push(B(0.04, 0.04, SUELO_Z, 1.96, 1.96, AGUA_Z - 0.01, TIERRA));
  const lado = 0.04;
  for (let i = 0; i < 48; i += 1) {
    for (let j = 0; j < 48; j += 1) {
      const x = 0.04 + i * lado;
      const y = 0.04 + j * lado;
      const d = distancia(x + lado / 2, y + lado / 2);
      if (d < LAGUNA) {
        const c = d < LAGUNA * 0.55 ? AGUA_HONDA : d < LAGUNA * 0.85 ? AGUA : AGUA_CLARA;
        out.push(B(x, y, AGUA_Z - 0.01, x + lado, y + lado, AGUA_Z, hash(i * 50 + j, 1) > 0.9 ? shade(c, 1.12) : c, P));
      } else if (d < PLAYA) {
        out.push(B(x, y, AGUA_Z - 0.01, x + lado, y + lado, PLAYA_Z, hash(i * 50 + j, 2) > 0.7 ? ARENA_OSCURA : ARENA, P));
      } else {
        out.push(B(x, y, AGUA_Z - 0.01, x + lado, y + lado, SELVA_Z, shade(TIERRA, 0.9 + hash(i * 50 + j, 3) * 0.3), P));
      }
    }
  }
  // La espuma en la orilla y unas ondas en el agua
  for (let k = 0; k < 72; k += 1) {
    const a = (k / 72) * Math.PI * 2;
    const [x, y] = punto(a, LAGUNA - 0.01);
    if (hash(k, 4) < 0.35) continue;
    out.push(B(x - 0.02, y - 0.02, AGUA_Z, x + 0.02, y + 0.02, AGUA_Z + 0.005, ESPUMA, P));
  }
  for (let k = 0; k < 30; k += 1) {
    const a = hash(k, 5) * Math.PI * 2;
    const r = ISLA + 0.05 + hash(k, 6) * (LAGUNA - ISLA - 0.1);
    const [x, y] = punto(a, r);
    out.push(B(x - 0.03, y - 0.004, AGUA_Z, x + 0.03, y + 0.004, AGUA_Z + 0.003, AGUA_CLARA, P));
  }
  // Los doce mojones del reloj, en la arena
  for (let s = 0; s < 12; s += 1) {
    const [x, y] = punto(s * (Math.PI / 6), (LAGUNA + PLAYA) / 2);
    out.push(B(x - 0.014, y - 0.014, PLAYA_Z, x + 0.014, y + 0.014, PLAYA_Z + 0.05, ROCA), B(x - 0.018, y - 0.018, PLAYA_Z + 0.05, x + 0.018, y + 0.018, PLAYA_Z + 0.06, ROCA_OSCURA, P));
  }
  if (fase < 2) return out;

  // ── 2 · La isla de roca en medio y las pasarelas de piedra irregulares hasta la playa ──
  for (let k = 0; k < 4; k += 1) {
    const r = ISLA - k * 0.025;
    for (let g = 0; g < 24; g += 1) {
      const a = (g / 24) * Math.PI * 2;
      const [x, y] = punto(a, r * (0.94 + hash(g, 11 + k) * 0.12));
      out.push(B(x - 0.03, y - 0.03, AGUA_Z - 0.01, x + 0.03, y + 0.03, ISLA_Z - 0.03 + k * 0.012, k % 2 ? ROCA : ROCA_OSCURA));
    }
  }
  out.push(B(C[0] - ISLA * 0.8, C[1] - ISLA * 0.8, AGUA_Z, C[0] + ISLA * 0.8, C[1] + ISLA * 0.8, ISLA_Z, ROCA));
  out.push(B(C[0] - ISLA * 0.7, C[1] - ISLA * 0.7, ISLA_Z, C[0] + ISLA * 0.7, C[1] + ISLA * 0.7, ISLA_Z + 0.006, ARENA, P));
  // Seis pasarelas: cada una sigue una curva propia, con losas sueltas de distinto tamaño y algún hueco
  for (let p = 0; p < 6; p += 1) {
    const a = p * (Math.PI / 3) + 0.3 + (hash(p, 21) - 0.5) * 0.3;
    const quiebro = (hash(p, 22) - 0.5) * 0.5;
    const pts = [punto(a, ISLA - 0.02), punto(a + quiebro * 0.4, ISLA + 0.15), punto(a + quiebro, ISLA + 0.3), punto(a + quiebro * 0.6, LAGUNA + 0.02)];
    const n = 22;
    for (let k = 0; k <= n; k += 1) {
      if (hash(p * 30 + k, 23) < 0.12) continue;
      const [x, y] = curva(pts, k / n);
      const s = 0.018 + hash(p * 30 + k, 24) * 0.014;
      out.push(B(x - s, y - s, AGUA_Z - 0.006, x + s, y + s, AGUA_Z + 0.014 + hash(p * 30 + k, 25) * 0.006, shade(ROCA, 0.86 + hash(p * 30 + k, 26) * 0.28)));
    }
  }
  if (fase < 3) return out;

  // ── 3 · La selva: el anillo de matas y palmeras, partido en doce sectores por sendas de arena; el risco con la cascada ──
  for (let s = 0; s < 12; s += 1) {
    const a = s * (Math.PI / 6);
    for (let k = 0; k < 14; k += 1) {
      const [x, y] = punto(a, PLAYA + k * 0.04);
      if (x < 0.05 || y < 0.05 || x > 1.95 || y > 1.95) break;
      out.push(B(x - 0.016, y - 0.016, SELVA_Z, x + 0.016, y + 0.016, SELVA_Z + 0.004, ARENA_OSCURA, P));
    }
  }
  for (let k = 0; k < 260; k += 1) {
    const x = 0.08 + hash(k, 31) * 1.84;
    const y = 0.08 + hash(k, 32) * 1.84;
    const d = distancia(x, y);
    if (d < PLAYA + 0.04) continue;
    const s = sectorDe(x, y);
    const a = ((angulo(x, y) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 6);
    if (Math.abs(a - Math.round(a)) < 0.12) continue;
    if (s === SECTOR_RISCO || (s === SECTOR_NIEBLA && hash(k, 33) < 0.5)) continue;
    mata(out, x, y, SELVA_Z, 0.05 + hash(k, 34) * 0.04, k);
  }
  for (let k = 0; k < 34; k += 1) {
    const x = 0.08 + hash(k, 35) * 1.84;
    const y = 0.08 + hash(k, 36) * 1.84;
    const d = distancia(x, y);
    const s = sectorDe(x, y);
    if (d < PLAYA + 0.04 || s === SECTOR_RISCO || s === SECTOR_RAYO) continue;
    palmera(out, x, y, SELVA_Z, 0.32 + hash(k, 37) * 0.3, k);
  }
  // El risco: una roca escalonada en su sector, con la cascada que cae a la laguna y la poza de espuma
  const ar = enSector(SECTOR_RISCO);
  for (let k = 0; k < 6; k += 1) {
    const [x, y] = punto(ar, PLAYA + 0.12 + k * 0.04);
    const h = 0.3 + k * 0.12;
    const w = 0.16 - k * 0.012;
    out.push(B(x - w, y - w, SELVA_Z, x + w, y + w, SELVA_Z + h, k % 2 ? ROCA : ROCA_OSCURA));
  }
  const [rx, ry] = punto(ar, PLAYA + 0.1);
  const [cx, cy] = punto(ar, LAGUNA - 0.02);
  for (let k = 0; k < 14; k += 1) {
    const t = k / 13;
    const x = rx + (cx - rx) * t * 0.6;
    const y = ry + (cy - ry) * t * 0.6;
    const z = SELVA_Z + 0.58 - t * 0.5;
    out.push(B(x - 0.04, y - 0.04, z - 0.04, x + 0.04, y + 0.04, z + 0.02, k % 2 ? ESPUMA : AGUA_CLARA, P));
  }
  for (let k = 0; k < 10; k += 1) {
    const a = hash(k, 38) * Math.PI * 2;
    out.push(B(cx + Math.cos(a) * 0.06 - 0.02, cy + Math.sin(a) * 0.06 - 0.02, AGUA_Z, cx + Math.cos(a) * 0.06 + 0.02, cy + Math.sin(a) * 0.06 + 0.02, AGUA_Z + 0.02, ESPUMA, P));
  }
  if (fase < 4) return out;

  // ── 4 · En la isla: la caracola dorada (esculpida, en espiral), las cajas, los fardos y las mochilas ──
  const base = ISLA_Z + 0.006;
  out.push(...caracolaEsculpida());
  for (const [dx, dy, w, d, h, c] of [
    [0.08, 0.06, 0.05, 0.04, 0.05, CAJA],
    [0.1, -0.04, 0.04, 0.05, 0.04, CAJA],
    [-0.1, 0.07, 0.05, 0.04, 0.035, LONA],
    [-0.08, -0.09, 0.04, 0.04, 0.05, NARANJA],
    [0.04, 0.11, 0.035, 0.03, 0.04, LONA],
    [-0.12, -0.01, 0.03, 0.03, 0.06, [110, 120, 128]],
  ]) {
    out.push(B(C[0] + dx - w / 2, C[1] + dy - d / 2, base, C[0] + dx + w / 2, C[1] + dy + d / 2, base + h, c));
    out.push(B(C[0] + dx - w / 2, C[1] + dy - 0.004, base + h, C[0] + dx + w / 2, C[1] + dy + 0.004, base + h + 0.004, shade(c, 0.7), P));
  }
  if (fase < 5) return out;

  // ── 5 · El árbol del rayo, muerto y alto en su sector, y la niebla dorada que avanza por el suyo ──
  const [tx, ty] = punto(enSector(SECTOR_RAYO), PLAYA + 0.16);
  for (let k = 0; k < 30; k += 1) {
    const t = k / 30;
    const r = 0.04 * (1 - t * 0.6);
    out.push(B(tx - r, ty - r, SELVA_Z + t * 0.86, tx + r, ty + r, SELVA_Z + (t + 1 / 30) * 0.86, k % 3 ? MUERTO : shade(MUERTO, 0.8)));
  }
  for (const [a, z, l] of [
    [0.4, 0.5, 0.24],
    [2.6, 0.64, 0.2],
    [4.3, 0.78, 0.22],
    [1.4, 0.9, 0.16],
    [5.4, 0.42, 0.18],
  ]) {
    for (let k = 0; k <= 10; k += 1) {
      const t = k / 10;
      const x = tx + Math.cos(a) * l * t;
      const y = ty + Math.sin(a) * l * t;
      const zz = SELVA_Z + z + t * l * 0.5;
      const r = 0.016 * (1 - t * 0.5);
      out.push(B(x - r, y - r, zz - r, x + r, y + r, zz + r, MUERTO));
    }
  }
  // La niebla dorada: una ola baja y espesa de bocanadas redondas (esculpida) que avanza por su sector hacia la playa, con
  // motas de luz sueltas delante
  out.push(...nieblaEsculpida());
  const an = enSector(SECTOR_NIEBLA);
  for (let k = 0; k < 46; k += 1) {
    const a = an + (hash(k, 41) - 0.5) * (Math.PI / 6) * 1.2;
    const r = PLAYA - 0.06 + hash(k, 42) * 0.4;
    const [x, y] = punto(a, r);
    if (x > 1.95 || y > 1.95 || x < 0.05 || y < 0.05) continue;
    const s = 0.006 + hash(k, 43) * 0.006;
    const z = SELVA_Z + 0.05 + hash(k, 44) * 0.36;
    out.push(B(x - s, y - s, z - s, x + s, y + s, z + s, hash(k, 45) > 0.5 ? NIEBLA : NIEBLA_CLARA, G));
  }
  if (fase < 6) return out;

  // ── 6 · Acabada: el rayo que cae sobre el árbol desde lo alto, los paracaídas con sus regalos y los pájaros ──
  const pts = [[tx + 0.04, ty - 0.02, 1.9]];
  for (let k = 1; k <= 9; k += 1) pts.push([tx + (k % 2 ? 1 : -1) * 0.05 * (k < 9), ty + (hash(k, 52) - 0.5) * 0.06 * (k < 9), 1.9 - k * ((1.9 - SELVA_Z - 0.86) / 9)]);
  // Una rama del rayo que se abre a un lado
  const rama = [pts[3], [pts[3][0] - 0.12, pts[3][1] + 0.04, pts[3][2] - 0.12], [pts[3][0] - 0.16, pts[3][1] + 0.1, pts[3][2] - 0.26]];
  for (const [a, b] of [...pts.slice(0, -1).map((q, i) => [q, pts[i + 1]]), [rama[0], rama[1]], [rama[1], rama[2]]]) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.012);
    for (let k = 0; k <= n; k += 1) {
      const t = k / n;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      out.push(B(x - 0.013, y - 0.013, z - 0.013, x + 0.013, y + 0.013, z + 0.013, RAYO_HALO, G), B(x - 0.008, y - 0.009, z - 0.009, x + 0.009, y + 0.009, z + 0.009, RAYO, G));
    }
  }
  for (let k = 0; k < 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const x = tx + Math.cos(a) * 0.06;
    const y = ty + Math.sin(a) * 0.06;
    out.push(B(x - 0.01, y - 0.01, SELVA_Z + 0.86, x + 0.01, y + 0.01, SELVA_Z + 0.9, RAYO, G));
  }
  paracaidas(out, 0.62, 1.32, 1.3, 1);
  paracaidas(out, 1.3, 0.62, 1.55, 2);
  paracaidas(out, 1.38, 1.4, 1.05, 3);
  // Unas aves blancas que huyen del rayo
  for (let k = 0; k < 7; k += 1) {
    const x = 0.4 + hash(k, 61) * 1.2;
    const y = 0.3 + hash(k, 62) * 0.8;
    const z = 1.0 + hash(k, 63) * 0.6;
    out.push(B(x - 0.02, y - 0.004, z, x - 0.004, y + 0.004, z + 0.012, ESPUMA, P), B(x + 0.004, y - 0.004, z, x + 0.02, y + 0.004, z + 0.012, ESPUMA, P), B(x - 0.004, y - 0.004, z - 0.004, x + 0.004, y + 0.004, z + 0.006, ESPUMA, P));
  }
  return out;
}

// ── La cúpula de paneles hexagonales ──
const CIELO_ALTO = [70, 132, 186];
const CIELO_BAJO = [168, 214, 222];
const HEX = [176, 232, 246];
const BRILLO = [240, 250, 252];
const VIDRIO = [200, 226, 232];
const LUZ = [214, 248, 255];

/** El suelo de dentro, el techo de las paredes de cristal y la escala de la miniatura, como el pabellón de la casa de baños. */
export const CUPULA = { suelo: 0.4, techo: 1.42, s: 0.92 };
const aLaCupula = (box) => {
  const { suelo, s } = CUPULA;
  const [x0, y0, z0, x1, y1, z1] = box.b;
  return { ...box, b: [1 + (x0 - 1) * s, 1 + (y0 - 1) * s, suelo + z0 * s, 1 + (x1 - 1) * s, 1 + (y1 - 1) * s, suelo + z1 * s] };
};

/** Las líneas hexagonales de una pared del fondo (`eje` 'x' para la de x = 0.08, 'y' para la de y = 0.08), de `z0` a `z1`. */
function panal(out, eje, z0, z1) {
  const r = 0.16;
  const w = r * Math.sqrt(3);
  for (let fila = 0; z0 + fila * r * 1.5 < z1; fila += 1) {
    const zc = z0 + fila * r * 1.5;
    for (let u = 0.12 + (fila % 2) * (w / 2); u < 1.9; u += w) {
      for (let k = 0; k < 6; k += 1) {
        const a0 = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const a1 = ((k + 1) / 6) * Math.PI * 2 + Math.PI / 6;
        for (let s = 0; s <= 4; s += 1) {
          const t = s / 4;
          const uu = u + Math.cos(a0 + (a1 - a0) * t) * r * 0.98;
          const zz = zc + Math.sin(a0 + (a1 - a0) * t) * r * 0.98;
          if (zz < z0 || zz > z1 || uu < 0.1 || uu > 1.9) continue;
          if (eje === 'x') out.push(B(0.08, uu - 0.003, zz - 0.003, 0.084, uu + 0.003, zz + 0.003, HEX, P));
          else out.push(B(uu - 0.003, 0.08, zz - 0.003, uu + 0.003, 0.084, zz + 0.003, HEX, P));
        }
      }
    }
  }
}

/** `T`: el metal de la cúpula (acero, oro viejo o pizarra); `miniatura`: las cajas de la arena tal como va. */
export function cupulaArena(T, miniatura = []) {
  const out = [];
  const { suelo, techo } = CUPULA;
  const claro = shade(T, 1.25);
  // ── El zócalo: el pie, el cuerpo de metal con su línea de luz, la placa ──
  out.push(B(0.08, 0.08, 0, 1.92, 1.92, 0.05, shade(T, 0.6)), B(0.03, 0.03, 0.05, 1.97, 1.97, 0.32, T));
  out.push(B(0.02, 0.02, 0.32, 1.98, 1.98, 0.35, claro, P), B(0.03, 0.03, 0.08, 1.97, 1.97, 0.095, claro, P));
  out.push(B(0.035, 0.035, 0.35, 1.965, 1.965, suelo, shade(T, 0.7)));
  out.push(B(0.06, 1.97, 0.2, 1.94, 1.976, 0.215, LUZ, G), B(1.97, 0.06, 0.2, 1.976, 1.94, 0.215, LUZ, G));
  out.push(B(0.78, 1.97, 0.1, 1.22, 1.98, 0.16, LATON, P), B(0.82, 1.98, 0.118, 1.18, 1.984, 0.132, shade(LATON, 0.7), P));
  // ── Dentro: el suelo y el cielo de la arena en las dos paredes de atrás, con su panal de luz ──
  out.push(B(0.08, 0.08, suelo - 0.004, 1.92, 1.92, suelo, shade(T, 0.5), P));
  const bandas = 8;
  for (let k = 0; k < bandas; k += 1) {
    const t = k / (bandas - 1);
    const c = CIELO_BAJO.map((v, i) => Math.round(v + (CIELO_ALTO[i] - v) * t));
    const za = suelo + ((techo - suelo) * k) / bandas;
    const zb = suelo + ((techo - suelo) * (k + 1)) / bandas;
    out.push(B(0.06, 0.06, za, 1.94, 0.08, zb, c), B(0.06, 0.06, za, 0.08, 1.94, zb, c));
  }
  panal(out, 'x', suelo + 0.3, techo - 0.02);
  panal(out, 'y', suelo + 0.3, techo - 0.02);
  for (const box of miniatura) out.push(aLaCupula(box));
  // ── Los montantes y el aro de arriba, con los cantos y brillos del cristal ──
  const m = 0.045;
  for (const [a, b] of [
    [0.03, 0.03],
    [1.97 - m, 0.03],
    [0.03, 1.97 - m],
    [1.97 - m, 1.97 - m],
  ])
    out.push(B(a, b, suelo, a + m, b + m, techo, T), B(a - 0.006, b - 0.006, suelo, a + m + 0.006, b + m + 0.006, suelo + 0.05, claro, P));
  out.push(B(0.03, 1.97 - m, techo - 0.02, 1.97, 1.97, techo + 0.05, T), B(1.97 - m, 0.03, techo - 0.02, 1.97, 1.97, techo + 0.05, T));
  out.push(B(0.03, 0.03, techo - 0.02, 1.97, 0.03 + m, techo + 0.05, T), B(0.03, 0.03, techo - 0.02, 0.03 + m, 1.97, techo + 0.05, T));
  out.push(B(0.08, 1.962, suelo, 1.92, 1.968, suelo + 0.006, BRILLO, P), B(1.962, 0.08, suelo, 1.968, 1.92, suelo + 0.006, BRILLO, P));
  for (let k = 0; k < 6; k += 1) {
    const z = techo - 0.25 - k * 0.11;
    out.push(B(0.2 + k * 0.05, 1.966, z, 0.23 + k * 0.05, 1.97, z + 0.1, BRILLO, P), B(1.966, 1.5 + k * 0.05, z - 0.4, 1.97, 1.53 + k * 0.05, z - 0.3, BRILLO, P));
  }
  out.push(B(1.966, 0.08, suelo + 0.02, 1.97, 0.12, techo - 0.04, VIDRIO, P), B(0.08, 1.966, suelo + 0.02, 0.12, 1.97, techo - 0.04, VIDRIO, P));
  // ── La cúpula: nervios de metal que suben de las esquinas y del aro hasta el remate, y entre ellos el panal que brilla ──
  const z0 = techo + 0.05;
  const alto = 0.9;
  const R = 0.97;
  const nervios = 12;
  for (let g = 0; g < nervios; g += 1) {
    const a = (g / nervios) * Math.PI * 2;
    for (let k = 0; k <= 60; k += 1) {
      const t = k / 60;
      const phi = (t * Math.PI) / 2;
      const r = R * Math.cos(phi);
      const x = 1 + Math.cos(a) * r;
      const y = 1 + Math.sin(a) * r;
      const z = z0 + alto * Math.sin(phi);
      out.push(B(x - 0.009, y - 0.009, z - 0.009, x + 0.009, y + 0.009, z + 0.009, g % 2 ? claro : T));
    }
  }
  // Los anillos, al tresbolillo entre nervio y nervio, para que se lea el panal
  for (let anillo = 1; anillo <= 5; anillo += 1) {
    const phi = (anillo / 6) * (Math.PI / 2);
    const r = R * Math.cos(phi);
    const z = z0 + alto * Math.sin(phi);
    const pasos = Math.max(24, Math.round(170 * Math.cos(phi)));
    for (let k = 0; k < pasos; k += 1) {
      const a = (k / pasos) * Math.PI * 2;
      const tramo = Math.floor((a / (Math.PI * 2)) * nervios * 2);
      if ((tramo + anillo) % 2 === 0) continue;
      const x = 1 + Math.cos(a) * r;
      const y = 1 + Math.sin(a) * r;
      out.push(B(x - 0.006, y - 0.006, z - 0.006, x + 0.006, y + 0.006, z + 0.006, HEX, G));
    }
  }
  // El aro de la base de la cúpula, sobre las esquinas, y el remate con su luz
  for (let k = 0; k < 96; k += 1) {
    const a = (k / 96) * Math.PI * 2;
    out.push(B(1 + Math.cos(a) * R - 0.014, 1 + Math.sin(a) * R - 0.014, z0 - 0.02, 1 + Math.cos(a) * R + 0.014, 1 + Math.sin(a) * R + 0.014, z0 + 0.01, claro));
  }
  out.push(B(0.93, 0.93, z0 + alto - 0.02, 1.07, 1.07, z0 + alto + 0.04, T), B(0.96, 0.96, z0 + alto + 0.04, 1.04, 1.04, z0 + alto + 0.12, LUZ, G), B(0.98, 0.98, z0 + alto + 0.12, 1.02, 1.02, z0 + alto + 0.2, claro));
  return out;
}

/** La arena en la fase `fase` (1 a 6) dentro de su cúpula: lo que será cada fase en el catálogo. `T`: el metal de la cúpula. */
export const arenaEnCupula = (T, fase) => cupulaArena(T, arenaLaguna(fase));
