// «El duelo en la bruma», en miniatura, con su urna. Francisco, 3-12-2026: «otra del mismo tamaño ambientada en Mistborn que sea
// kelsier y el gobernador peleando en grande espectacular y que sea especial también»; y, de las opciones, la A: dos figuras
// anónimas, sin rostro. Como siempre con referencias, solo el género y el ambiente (una ciudad bajo la ceniza, la bruma de la noche,
// monedas empujadas por el aire): nunca sus caras, su ropa, nombres, símbolos ni la escena del libro. Una plaza de losas con ceniza
// amontonada; al fondo, una fortaleza negra de agujas y una torre; en el aire, un rebelde con capa de jirones de bruma que lanza un
// abanico de monedas (con sus líneas azules) contra un emperador alto de túnica blanca y negra que las desvía; donde chocan, un
// chispazo; la bruma sube en espiral desde el suelo y la ceniza cae por todas partes. Su expositor es una urna de hierro y cristal
// ahumado, con el cielo de ceniza y el sol rojo detrás, focos en las esquinas y una corona de agujas.
// Las mismas reglas que furniture.js: cajas en coordenadas locales, el frente en y = d y z hacia arriba. Celda de 2 × 2.
import { hash } from '../minigames/libreria-puerto/raster';
import { capsula, elipsoide, esculpir, falda } from './esculpir';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const HIERRO = [52, 50, 56];
const LATON = [214, 170, 72];
const LOSA = [104, 100, 104];
const JUNTA = [62, 60, 64];
const CENIZA = [176, 172, 168];
const CENIZA_OSCURA = [120, 116, 114];
const OBSIDIANA = [36, 34, 44];
const OBSIDIANA_CLARA = [58, 54, 70];
const RENDIJA = [226, 92, 52];
const CAPA = [146, 154, 174];
const CAPA_CLARA = [204, 210, 224];
const CHALECO = [74, 58, 52];
const CAMISA = [196, 186, 168];
const PANTALON = [58, 56, 64];
const BOTA = [92, 64, 44];
const MANGA = [70, 66, 74];
const VENDA = [206, 196, 176];
const PELO_REBELDE = [120, 84, 52];
const ORO_TUNICA = [226, 182, 86];
const CUERO = [78, 58, 48];
const PIEL = [196, 168, 140];
const TUNICA = [234, 230, 222];
const RIBETE = [28, 26, 32];
const PELO = [34, 30, 30];
const MONEDA = [222, 178, 86];
const MONEDA_OSCURA = [160, 120, 60];
const AZUL = [120, 196, 255];
const CHISPA = [255, 236, 180];
const AURA = [255, 214, 150];
const BRUMA = [150, 158, 184];
const BRUMA_CLARA = [184, 190, 210];
const FAROL = [255, 176, 90];

export const FASES_BRUMA = 6;

/** Una línea de cubitos de `a` a `b`, tan juntos que se lee seguida. */
function linea(out, a, b, lado, c, extra = P) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / lado));
  for (let k = 0; k <= n; k += 1) {
    const t = k / n;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const z = a[2] + (b[2] - a[2]) * t;
    out.push(B(x - lado, y - lado, z - lado, x + lado, y + lado, z + lado, c, extra));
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

/** Una moneda de canto o de cara, según `k`: un disco pequeño con su brillo. */
function moneda(out, x, y, z, k, r = 0.018) {
  const cara = k % 3;
  if (cara === 0) out.push(B(x - r, y - r, z - 0.004, x + r, y + r, z + 0.004, MONEDA), B(x - r * 0.5, y - r * 0.5, z + 0.004, x + r * 0.5, y + r * 0.5, z + 0.006, MONEDA_OSCURA, P));
  else if (cara === 1) out.push(B(x - 0.004, y - r, z - r, x + 0.004, y + r, z + r, MONEDA), B(x + 0.004, y - r * 0.4, z - r * 0.4, x + 0.006, y + r * 0.4, z + r * 0.4, CHISPA, G));
  else out.push(B(x - r, y - 0.004, z - r, x + r, y + 0.004, z + r, MONEDA), B(x - r * 0.4, y + 0.004, z - r * 0.4, x + r * 0.4, y + 0.006, z + r * 0.4, CHISPA, G));
}

/** Un jirón de bruma: bocanadas planas y sueltas a lo largo de `pts`, cada vez más claras. */
function bruma(out, pts, n, ancho, semilla) {
  for (let k = 0; k < n; k += 1) {
    const t = k / Math.max(1, n - 1);
    const [x0, y0, z0] = curva(pts, t);
    const x = x0 + (hash(k, semilla + 2) - 0.5) * ancho * 1.6;
    const y = y0 + (hash(k, semilla + 3) - 0.5) * ancho * 1.6;
    const z = z0 + (hash(k, semilla + 4) - 0.5) * ancho * 0.6;
    const s = ancho * (0.5 + hash(k, semilla) * 0.9);
    const c = hash(k, semilla + 1) > 0.5 ? BRUMA : BRUMA_CLARA;
    out.push(B(x - s, y - s * (0.4 + hash(k, semilla + 5) * 0.6), z - 0.005, x + s, y + s * 0.5, z + 0.007, c, P));
  }
}

/** Una aguja de la fortaleza: un fuste negro que se estrecha por escalones hasta la punta, con sus anillos. */
function aguja(out, x, y, z0, z1, r) {
  const pasos = 9;
  for (let k = 0; k < pasos; k += 1) {
    const t = k / pasos;
    const rr = r * (1 - t * 0.86);
    const za = z0 + (z1 - z0) * t;
    const zb = z0 + (z1 - z0) * (t + 1 / pasos);
    out.push(B(x - rr, y - rr, za, x + rr, y + rr, zb, k % 3 === 2 ? OBSIDIANA_CLARA : OBSIDIANA));
  }
  out.push(B(x - r * 1.25, y - r * 1.25, z0, x + r * 1.25, y + r * 1.25, z0 + 0.03, OBSIDIANA_CLARA, P));
  out.push(B(x - 0.004, y - 0.004, z1, x + 0.004, y + 0.004, z1 + 0.08, OBSIDIANA));
}

/** Las rendijas encendidas de una cara: `cara` 'S' (y = y1) o 'E' (x = x1) de `fp`, en filas. */
function rendijas(out, fp, cara, z0, z1, filas, cols, semilla) {
  const [x0, y0, x1, y1] = fp;
  for (let f = 0; f < filas; f += 1) {
    const z = z0 + ((f + 0.5) * (z1 - z0)) / filas;
    for (let i = 0; i < cols; i += 1) {
      if (hash(f * 10 + i, semilla) < 0.3) continue;
      const u = (cara === 'S' ? x0 : y0) + ((i + 0.5) * ((cara === 'S' ? x1 - x0 : y1 - y0) / cols));
      if (cara === 'S') out.push(B(u - 0.008, y1, z - 0.03, u + 0.008, y1 + 0.004, z + 0.03, RENDIJA, G));
      else out.push(B(x1, u - 0.008, z - 0.03, x1 + 0.004, u + 0.008, z + 0.03, RENDIJA, G));
    }
  }
}

/** Contrafuertes: costillas que sobresalen en la cara `cara` de `fp`, de `z0` a `z1`. */
function costillas(out, fp, cara, z0, z1, n) {
  const [x0, y0, x1, y1] = fp;
  for (let i = 0; i <= n; i += 1) {
    const u = (cara === 'S' ? x0 : y0) + (i * (cara === 'S' ? x1 - x0 : y1 - y0)) / n;
    if (cara === 'S') out.push(B(u - 0.012, y1, z0, u + 0.012, y1 + 0.022, z1, OBSIDIANA_CLARA));
    else out.push(B(x1, u - 0.012, z0, x1 + 0.022, u + 0.012, z1, OBSIDIANA_CLARA));
  }
}

/** La fortaleza del fondo a la izquierda y la torre de la derecha, con el muro almenado entre las dos. */
const TORREON = [0.1, 0.1, 0.92, 0.58];
const SEGUNDO = [0.2, 0.16, 0.78, 0.48];
const TORRE = [1.38, 0.1, 1.76, 0.4];
const PLAZA_Z = 0.07;

// ── Las figuras, esculpidas (esculpir.js) ──
// El rebelde se lanza desde abajo a la izquierda hacia el emperador, que está en el aire delante de la torre; los dos medio
// vueltos hacia quien mira. Sin cara: solo el cuerpo, la ropa y el gesto. Se calculan una vez y se guardan.
const mas = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a) => por(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const mezcla = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));

const LUZ_FIGURAS = {
  v: 0.013,
  luz: [-0.2, 0.75, 0.65],
  ambiente: 0.36,
  pasos: 6,
  contra: [
    { dir: [-0.85, -0.3, 0.3], color: [255, 104, 56], fuerza: 0.55 },
    { dir: [0.2, 0.3, -0.9], color: [90, 118, 190], fuerza: 0.25 },
  ],
};

// El rebelde: se dibuja a escala 1 desde la cadera `H` y se agranda `ESC_REB` alrededor de ella. Mira hacia el emperador
// (`F`) y su izquierda (`IZ`) da a la cámara
const H = [0.5, 1.4, 0.96];
const ESC_REB = 1.3;
const F = unit([1, -0.25, 0]);
const IZ = unit([0.25, 1, 0]);
const reb = (d) => mas(H, d);
const enGrande = (p) => mas(H, por(mas(p, por(H, -1)), ESC_REB));
const PECHO_0 = reb([0.13, -0.035, 0.25]);
const MANO_0 = reb([0.46, -0.06, 0.5]);
const PIES_0 = reb([-0.24, 0.0, -0.38]);
const PECHO_REB = enGrande(PECHO_0);
const MANO_REB = enGrande(MANO_0);
const PIES_REB = enGrande(PIES_0);

// El emperador: los pies, los hombros (`ZH`), hacia dónde mira (`FE`, medio vuelto a la cámara), su costado (`LE`) y la palma
// abierta hacia el rebelde
const EMPERADOR = { x: 1.5, y: 0.92, pies: 1.32 };
const ZH = 2.15;
const FE = unit([-0.12, 1, 0]);
const LE = unit([1, 0.12, 0]);
const HACIA_REB = unit([-0.8, 0.45, -0.18]);
const HOMBRO_EMP = [EMPERADOR.x - LE[0] * 0.11, EMPERADOR.y - LE[1] * 0.11, ZH - 0.01];
const PALMA = mas(HOMBRO_EMP, por(HACIA_REB, 0.4));

/** Una mano abierta: la palma y cinco dedos separados que salen hacia `dir`. */
function manoAbierta(prims, p, dir, lado, c) {
  const d = unit(dir);
  const l = unit(lado);
  prims.push(elipsoide(p, [0.022, 0.022, 0.022], c));
  for (let k = 0; k < 4; k += 1) {
    const o = (k - 1.5) * 0.012;
    const a = mas(mas(p, por(d, 0.012)), por(l, o));
    prims.push(capsula(a, mas(mas(a, por(d, 0.036 - Math.abs(k - 1.5) * 0.004)), por(l, o * 0.7)), 0.0088, 0.0078, c));
  }
  const pul = mas(p, por(l, -0.02));
  prims.push(capsula(pul, mas(mas(pul, por(l, -0.018)), por(d, 0.02)), 0.008, 0.007, c));
}

let rebeldeCache = null;
function rebeldeEsculpido() {
  if (rebeldeCache) return rebeldeCache;
  const P = [];
  const cad = reb([0, 0, 0]);
  const cin = reb([0.05, -0.012, 0.11]);
  const pec = reb([0.11, -0.03, 0.23]);
  const cue = reb([0.16, -0.045, 0.33]);
  const cab = reb([0.2, -0.055, 0.42]);
  const hI = mas(pec, mas(por(IZ, 0.105), [0.02, 0, 0.06]));
  const hD = mas(pec, mas(por(IZ, -0.105), [0.01, 0, 0.055]));
  // La capa de bruma: el cuello de la capa sobre los hombros y treinta jirones que salen juntos (una tela con sus pliegues) y
  // se abren en tiras al final, hacia atrás y abajo, ondeando. Sin salirse de la urna
  const espalda = por(F, -0.05);
  P.push(capsula(mas(hD, espalda), mas(hI, espalda), 0.054, 0.054, CAPA));
  const vuelo = unit([-0.5, 0.32, -0.72]);
  const dentroX = H[0] + (0.12 - H[0]) / ESC_REB;
  const dentroY = H[1] + (1.9 - H[1]) / ESC_REB;
  for (let j = 0; j < 30; j += 1) {
    const u = j / 29;
    const base = mas(mas(mas(hD, por(mas(hI, por(hD, -1)), u)), espalda), [0, 0, -0.01]);
    const largo = 0.5 + hash(j, 41) * 0.24;
    const pts = [];
    for (let k = 0; k <= 7; k += 1) {
      const t = k / 7;
      const abre = por(IZ, (u - 0.5) * 0.5 * t + Math.sin(t * 5 + j * 0.9) * 0.02 * t);
      const ola = por(F, Math.sin(t * 6 + j * 0.5) * 0.04 * t);
      const p = mas(mas(mas(base, por(vuelo, largo * t)), abre), mas(ola, [0, 0, Math.sin(u * Math.PI * 6) * 0.012 * t]));
      pts.push([Math.max(dentroX, p[0]), Math.min(dentroY, p[1]), p[2]]);
    }
    for (let k = 0; k < 7; k += 1) {
      const t0 = k / 7;
      const t1 = (k + 1) / 7;
      if (pts[k + 1][2] < H[2] - (H[2] - PLAZA_Z - 0.08) / ESC_REB) break;
      const col = (p, t) => mezcla(CAPA, CAPA_CLARA, Math.min(1, Math.round((t0 + (t1 - t0) * t) * 4) / 3));
      P.push(capsula(pts[k], pts[k + 1], 0.03 * (1 - t0 * 0.7), 0.03 * (1 - t1 * 0.7), col));
    }
  }
  // Las piernas: la de la cámara recogida hacia delante y la otra estirada atrás; pantalón, rodilla y botas con su vuelta
  for (const [cade, rod, tob, pun] of [
    [reb([0.02, 0.05, -0.02]), reb([0.16, 0.06, -0.13]), reb([0.1, 0.08, -0.29]), reb([0.16, 0.06, -0.33])],
    [reb([-0.02, -0.05, -0.02]), reb([-0.1, -0.04, -0.21]), reb([-0.21, -0.02, -0.33]), PIES_0],
  ]) {
    P.push(capsula(cade, rod, 0.05, 0.038, PANTALON));
    P.push(capsula(rod, tob, 0.037, 0.03, (p, t) => (t > 0.55 ? (t < 0.66 ? shade(BOTA, 1.25) : BOTA) : PANTALON)));
    P.push(capsula(tob, pun, 0.031, 0.024, BOTA));
  }
  // El cuerpo: la cadera con el cinturón, el chaleco abierto con la camisa clara asomando, los hombros y el cuello
  P.push(capsula(cad, cin, 0.072, 0.07, (p, t) => (t > 0.6 ? CUERO : PANTALON)));
  const camisa = (p) => {
    const rel = mas(p, por(pec, -1));
    const delante = rel[0] * F[0] + rel[1] * F[1];
    const lado = Math.abs(rel[0] * IZ[0] + rel[1] * IZ[1]);
    return delante > 0.03 && lado < 0.026 + Math.max(0, rel[2]) * 0.3 ? CAMISA : CHALECO;
  };
  P.push(capsula(cin, pec, 0.07, 0.086, camisa));
  P.push(capsula(hD, hI, 0.048, 0.048, CHALECO));
  P.push(elipsoide(mas(cin, mas(por(F, 0.066), [0, 0, -0.012])), [0.018, 0.018, 0.016], LATON));
  P.push(elipsoide(mas(cad, mas(por(IZ, 0.072), [0, 0, 0.03])), [0.03, 0.03, 0.036], CUERO));
  P.push(capsula(pec, cue, 0.034, 0.03, PIEL));
  // Los brazos: el de la cámara estirado hacia el emperador con la mano abierta; el otro abierto atrás para equilibrarse
  const codoI = reb([0.3, 0.02, 0.39]);
  const munI = reb([0.42, -0.04, 0.47]);
  P.push(capsula(hI, codoI, 0.035, 0.03, MANGA));
  P.push(capsula(codoI, munI, 0.03, 0.024, (p, t) => (t > 0.6 ? VENDA : MANGA)));
  manoAbierta(P, MANO_0, mas(MANO_0, por(munI, -1)), [0.3, 0.85, -0.3], PIEL);
  const codoD = reb([-0.02, -0.26, 0.22]);
  const munD = reb([-0.12, -0.33, 0.15]);
  P.push(capsula(hD, codoD, 0.034, 0.029, MANGA));
  P.push(capsula(codoD, munD, 0.029, 0.023, (p, t) => (t > 0.6 ? VENDA : MANGA)));
  manoAbierta(P, reb([-0.15, -0.36, 0.13]), [-0.6, -0.4, -0.3], [0.2, -0.3, 0.9], PIEL);
  // La cabeza, echada hacia delante, con el pelo corto revuelto hacia atrás y la capucha caída sobre la espalda
  P.push(elipsoide(cab, [0.056, 0.056, 0.066], PIEL));
  P.push(elipsoide(mas(cab, mas(por(F, -0.014), [0, 0, 0.022])), [0.058, 0.058, 0.054], PELO_REBELDE));
  for (let k = 0; k < 6; k += 1) {
    const a = mas(cab, mas(por(IZ, (k - 2.5) * 0.018), [0, 0, 0.046 - Math.abs(k - 2.5) * 0.006]));
    P.push(capsula(a, mas(mas(a, por(F, -0.075)), [0, 0, -0.012 + hash(k, 44) * 0.03]), 0.017, 0.005, PELO_REBELDE));
  }
  P.push(elipsoide(mas(cue, mas(por(F, -0.075), [0, 0, -0.012])), [0.072, 0.072, 0.046], shade(CAPA, 0.86)));
  rebeldeCache = esculpir(P, {
    ...LUZ_FIGURAS,
    v: LUZ_FIGURAS.v / ESC_REB,
    centro: H,
    escala: ESC_REB,
    puntos: [
      { p: PALMA, color: [255, 196, 110], fuerza: 0.6, alcance: 1.0 },
      { p: PECHO_REB, color: [110, 170, 255], fuerza: 0.6, alcance: 0.2 },
    ],
  });
  return rebeldeCache;
}

let emperadorCache = null;
function emperadorEsculpido() {
  if (emperadorCache) return emperadorCache;
  const P = [];
  const E = EMPERADOR;
  const zc = E.pies + 0.5;
  const z1t = zc + 0.32;
  const radioTunica = (z) => 0.19 - 0.09 * Math.max(0, Math.min(1, (z - E.pies) / (z1t - E.pies)));
  const frente = Math.atan2(FE[1] / 0.88, FE[0]);
  const giro = (ang) => Math.abs(Math.atan2(Math.sin(ang - frente), Math.cos(ang - frente)));
  // La capa: sale de los hombros y cae ondeando hacia atrás y al lado del viento en pliegues hondos; blanca con el bajo de oro
  const atras = unit([0.7, -0.8, 0]);
  for (let j = 0; j < 24; j += 1) {
    const u = j / 23;
    const pts = [];
    for (let k = 0; k <= 7; k += 1) {
      const t = k / 7;
      const fuera = 0.07 + t * 0.24 + Math.sin(t * 3.5 + u * 2.5) * 0.05 * t;
      const lado = (u - 0.5) * (0.24 + t * 0.2) + Math.sin(t * 4 + 1) * 0.04 * t;
      const pliegue = Math.sin(u * Math.PI * 6 + t * 2) * 0.065 * (0.25 + t);
      pts.push([E.x + atras[0] * (fuera + pliegue) + LE[0] * lado, E.y + atras[1] * (fuera + pliegue) + LE[1] * lado, ZH - 0.01 - t * 0.8 + Math.sin(t * 5 + u * 7) * 0.04 * t + (u - 0.5) * (u - 0.5) * 0.2 * t]);
    }
    for (let k = 0; k < 7; k += 1) {
      const t1 = (k + 1) / 7;
      P.push(capsula(pts[k], pts[k + 1], 0.026, 0.026, (p, t) => ((k + t) / 7 > 0.96 ? ORO_TUNICA : shade(TUNICA, 0.97 - t1 * 0.08))));
    }
  }
  // La túnica: blanca, larga, ancha abajo y con pliegues; el bajo ribeteado de negro y oro, ondeando
  P.push(
    falda({
      x: E.x,
      y: E.y,
      z0: E.pies,
      z1: z1t,
      radio: (t) => radioTunica(E.pies + t * (z1t - E.pies)),
      n: 16,
      hondo: 0.01,
      ay: 0.88,
      onda: 0.045,
      c: (ang, t) => (t < 0.035 ? ORO_TUNICA : shade(TUNICA, 0.94 + t * 0.06)),
    }),
  );
  // El sobretodo negro con filos de oro, abierto por delante (la túnica blanca asoma), de los hombros a media pierna, siempre
  // por fuera de la túnica para que no se pisen
  const z0r = E.pies + 0.3;
  const z1r = ZH - 0.02;
  P.push(
    falda({
      x: E.x,
      y: E.y,
      z0: z0r,
      z1: z1r,
      radio: (t) => (radioTunica(z0r + t * (z1r - z0r)) + 0.042) * (t > 0.78 ? 1 - ((t - 0.78) / 0.22) ** 2 * 0.45 : 1),
      n: 10,
      hondo: 0.008,
      ay: 0.88,
      onda: 0.02,
      c: (ang, t) => (giro(ang) < 0.62 ? TUNICA : giro(ang) < 0.8 || t < 0.05 ? ORO_TUNICA : RIBETE),
    }),
  );
  // El fajín, los hombros con las hombreras redondas, el cuello alto negro con su anillo de oro
  P.push(elipsoide([E.x, E.y, zc + 0.06], [0.15, 0.135, 0.03], ORO_TUNICA));
  P.push(capsula([E.x - LE[0] * 0.12, E.y - LE[1] * 0.12, ZH - 0.01], [E.x + LE[0] * 0.12, E.y + LE[1] * 0.12, ZH - 0.01], 0.062, 0.062, RIBETE));
  for (const s of [-1, 1]) P.push(elipsoide([E.x + LE[0] * 0.135 * s, E.y + LE[1] * 0.135 * s, ZH + 0.005], [0.054, 0.054, 0.036], ORO_TUNICA));
  P.push(capsula([E.x, E.y, ZH + 0.02], [E.x, E.y, ZH + 0.09], 0.052, 0.046, (p, t) => (t > 0.78 ? ORO_TUNICA : RIBETE)));
  // La cabeza, alta y serena, con el pelo negro echado atrás por el viento en mechones largos
  const cab = [E.x + FE[0] * 0.012, E.y + FE[1] * 0.012, ZH + 0.17];
  P.push(elipsoide(cab, [0.057, 0.057, 0.068], PIEL));
  P.push(elipsoide(mas(cab, mas(por(FE, -0.014), [0, 0, 0.022])), [0.06, 0.06, 0.056], PELO));
  for (let k = 0; k < 9; k += 1) {
    const a = (k / 8 - 0.5) * 1.8;
    const p0 = mas(cab, mas(mas(por(FE, -0.03), por(LE, Math.sin(a) * 0.045)), [0, 0, 0.035 - Math.abs(a) * 0.02]));
    const p1 = mas(p0, mas(mas(por(atras, 0.1), por(LE, Math.sin(a) * 0.02)), [0, 0, -0.03]));
    const p2 = mas(p1, mas(mas(por(atras, 0.09 + hash(k, 49) * 0.07), por(LE, Math.sin(a) * 0.03)), [0, 0, -0.05]));
    P.push(capsula(p0, p1, 0.021, 0.015, PELO), capsula(p1, p2, 0.015, 0.006, PELO));
  }
  // El brazo que se alza hacia el rebelde: la manga ancha blanca que se abre hacia la muñeca, el puño de oro y la palma abierta
  const codo = mas(HOMBRO_EMP, mas(por(HACIA_REB, 0.17), [0, 0, 0.04]));
  const muneca = mas(PALMA, por(HACIA_REB, -0.06));
  P.push(capsula(HOMBRO_EMP, codo, 0.044, 0.042, TUNICA));
  P.push(capsula(codo, muneca, 0.044, 0.068, (p, t) => (t > 0.86 ? ORO_TUNICA : shade(TUNICA, 0.98 - t * 0.06))));
  manoAbierta(P, PALMA, HACIA_REB, [0.25, 0.4, 0.88], PIEL);
  // El otro brazo, abajo y un poco abierto, sereno, con su manga y la mano cerrada
  const h2 = [E.x + LE[0] * 0.11, E.y + LE[1] * 0.11, ZH - 0.01];
  const c2 = mas(h2, mas(mas(por(LE, 0.06), por(FE, 0.02)), [0, 0, -0.17]));
  const m2 = mas(c2, mas(mas(por(LE, 0.03), por(FE, 0.03)), [0, 0, -0.16]));
  P.push(capsula(h2, c2, 0.044, 0.042, TUNICA), capsula(c2, m2, 0.042, 0.064, (p, t) => (t > 0.86 ? ORO_TUNICA : shade(TUNICA, 0.96))));
  P.push(elipsoide([m2[0], m2[1], m2[2] - 0.042], [0.025, 0.025, 0.03], PIEL));
  emperadorCache = esculpir(P, { ...LUZ_FIGURAS, puntos: [{ p: PALMA, color: [255, 196, 110], fuerza: 0.7, alcance: 0.45 }] });
  return emperadorCache;
}

/** `fase`: cuántas piezas lleva montadas (1 a 6). */
export function dueloBruma(fase = FASES_BRUMA) {
  const out = [];
  // ── 1 · La peana de hierro con su placa, la plaza de losas, la ceniza amontonada, el farol y las monedas caídas ──
  out.push(B(0.02, 0.02, 0, 1.98, 1.98, 0.03, HIERRO), B(0.02, 1.98, 0, 1.98, 1.99, 0.026, shade(HIERRO, 1.3), P), B(1.98, 0.02, 0, 1.99, 1.98, 0.026, shade(HIERRO, 1.3), P));
  out.push(B(0.85, 1.975, 0.008, 1.15, 1.995, 0.024, LATON, P));
  out.push(B(0.04, 0.04, 0.03, 1.96, 1.96, PLAZA_Z - 0.006, JUNTA));
  for (let fila = 0; fila < 16; fila += 1) {
    for (let col = 0; col < 16; col += 1) {
      const x = 0.05 + col * 0.119 + (fila % 2) * 0.04;
      const y = 0.05 + fila * 0.119;
      if (x + 0.11 > 1.96) continue;
      out.push(B(x, y, PLAZA_Z - 0.006, x + 0.11, y + 0.11, PLAZA_Z, shade(LOSA, 0.86 + hash(fila * 20 + col, 3) * 0.26)));
    }
  }
  for (let k = 0; k < 26; k += 1) {
    const x = 0.08 + hash(k, 11) * 1.8;
    const y = 0.66 + hash(k, 12) * 1.26;
    const l = 0.06 + hash(k, 13) * 0.14;
    out.push(B(x, y, PLAZA_Z, Math.min(1.94, x + l), Math.min(1.94, y + l * 0.6), PLAZA_Z + 0.006 + hash(k, 14) * 0.01, hash(k, 15) > 0.4 ? CENIZA : CENIZA_OSCURA, P));
  }
  // El farol de hierro, delante a la izquierda
  out.push(B(0.2, 1.72, PLAZA_Z, 0.28, 1.8, PLAZA_Z + 0.03, HIERRO), B(0.228, 1.748, PLAZA_Z + 0.03, 0.252, 1.772, PLAZA_Z + 0.56, HIERRO));
  out.push(B(0.21, 1.73, PLAZA_Z + 0.56, 0.27, 1.79, PLAZA_Z + 0.57, HIERRO), B(0.214, 1.734, PLAZA_Z + 0.65, 0.266, 1.786, PLAZA_Z + 0.67, HIERRO));
  out.push(B(0.236, 1.756, PLAZA_Z + 0.67, 0.244, 1.764, PLAZA_Z + 0.71, HIERRO, P));
  out.push(B(0.218, 1.738, PLAZA_Z + 0.57, 0.262, 1.782, PLAZA_Z + 0.65, fase >= 6 ? FAROL : shade(FAROL, 0.5), fase >= 6 ? G : {}));
  for (let k = 0; k < 14; k += 1) moneda(out, 0.3 + hash(k, 21) * 1.3, 1.2 + hash(k, 22) * 0.68, PLAZA_Z + 0.004, 0, 0.014);
  // Unas púas de hierro clavadas entre las losas
  for (const [x, y, h] of [
    [1.52, 1.62, 0.16],
    [1.6, 1.7, 0.11],
    [0.42, 1.06, 0.13],
  ])
    linea(out, [x, y, PLAZA_Z], [x + 0.02, y - 0.01, PLAZA_Z + h], 0.008, HIERRO, {});
  if (fase < 2) return out;

  // ── 2 · La fortaleza: el cuerpo negro con sus contrafuertes, el portón y el muro almenado hasta la torre ──
  out.push(B(TORREON[0], TORREON[1], PLAZA_Z, TORREON[2], TORREON[3], 1.5, OBSIDIANA));
  costillas(out, TORREON, 'S', PLAZA_Z, 1.5, 6);
  costillas(out, TORREON, 'E', PLAZA_Z, 1.5, 3);
  out.push(B(TORREON[0] - 0.02, TORREON[1] - 0.02, 1.5, TORREON[2] + 0.02, TORREON[3] + 0.02, 1.54, OBSIDIANA_CLARA));
  out.push(B(0.4, TORREON[3], PLAZA_Z, 0.62, TORREON[3] + 0.026, 0.42, [18, 16, 22]), B(0.38, TORREON[3], 0.42, 0.64, TORREON[3] + 0.03, 0.47, OBSIDIANA_CLARA));
  out.push(B(0.92, 0.18, PLAZA_Z, 1.38, 0.32, 0.5, OBSIDIANA));
  for (let k = 0; k < 6; k += 1) out.push(B(0.94 + k * 0.076, 0.18, 0.5, 0.98 + k * 0.076, 0.32, 0.56, OBSIDIANA_CLARA));
  out.push(B(TORRE[0], TORRE[1], PLAZA_Z, TORRE[2], TORRE[3], 1.66, OBSIDIANA));
  costillas(out, TORRE, 'S', PLAZA_Z, 1.66, 3);
  costillas(out, TORRE, 'E', PLAZA_Z, 1.66, 2);
  out.push(B(TORRE[0] - 0.02, TORRE[1] - 0.02, 1.66, TORRE[2] + 0.02, TORRE[3] + 0.02, 1.7, OBSIDIANA_CLARA));
  if (fase < 3) return out;

  // ── 3 · El segundo cuerpo, las agujas y las rendijas encendidas ──
  out.push(B(SEGUNDO[0], SEGUNDO[1], 1.54, SEGUNDO[2], SEGUNDO[3], 2.04, OBSIDIANA));
  costillas(out, SEGUNDO, 'S', 1.54, 2.04, 4);
  out.push(B(SEGUNDO[0] - 0.02, SEGUNDO[1] - 0.02, 2.04, SEGUNDO[2] + 0.02, SEGUNDO[3] + 0.02, 2.08, OBSIDIANA_CLARA));
  aguja(out, 0.49, 0.32, 2.08, 3.0, 0.1);
  aguja(out, 0.27, 0.22, 2.08, 2.56, 0.05);
  aguja(out, 0.72, 0.22, 2.08, 2.62, 0.05);
  aguja(out, 0.27, 0.43, 2.08, 2.44, 0.045);
  aguja(out, 0.72, 0.43, 2.08, 2.5, 0.045);
  for (const [x, y] of [
    [0.14, 0.14],
    [0.88, 0.14],
    [0.14, 0.54],
    [0.88, 0.54],
  ])
    aguja(out, x, y, 1.54, 1.98, 0.04);
  aguja(out, 1.57, 0.25, 1.7, 2.46, 0.08);
  rendijas(out, TORREON, 'S', 0.5, 1.45, 4, 7, 31);
  rendijas(out, TORREON, 'E', 0.5, 1.45, 4, 3, 32);
  rendijas(out, SEGUNDO, 'S', 1.6, 2.0, 2, 5, 33);
  rendijas(out, TORRE, 'S', 0.5, 1.6, 4, 3, 34);
  rendijas(out, TORRE, 'E', 0.5, 1.6, 4, 2, 35);
  if (fase < 4) return out;

  // ── 4 · El rebelde, lanzándose hacia arriba desde la plaza, con su capa de jirones de bruma abierta detrás ──
  // Esculpido (esculpir.js): formas redondas con su luz, su sombra y el contraluz del sol rojo
  out.push(...rebeldeEsculpido());
  for (let k = 0; k < 16; k += 1) {
    const a = hash(k, 46) * Math.PI * 2;
    const rr = 0.014 + hash(k, 47) * 0.026;
    const p = [PECHO_REB[0] + Math.cos(a) * rr * 0.5, PECHO_REB[1] + Math.cos(a) * rr, PECHO_REB[2] + Math.sin(a) * rr];
    out.push(B(p[0] - 0.005, p[1] - 0.005, p[2] - 0.005, p[0] + 0.005, p[1] + 0.005, p[2] + 0.005, AZUL, G));
  }
  if (fase < 5) return out;

  // ── 5 · El emperador, de pie en el aire delante de la torre, alto, con la túnica blanca y el sobretodo negro de filos
  // dorados, la capa larga que ondea detrás y el pelo echado atrás por el viento; delante de la palma, el escudo de oro ──
  out.push(...emperadorEsculpido());
  const palma = PALMA;
  const zh = ZH;
  const E = EMPERADOR;
  for (let k = 0; k < 70; k += 1) {
    const a = hash(k, 45) * Math.PI * 2;
    const rr = Math.sqrt(hash(k, 46)) * 0.14;
    const x = palma[0] - 0.07;
    const y = palma[1] + Math.cos(a) * rr;
    const z = palma[2] + Math.sin(a) * rr;
    out.push(B(x - 0.004, y - 0.008, z - 0.008, x + 0.004, y + 0.008, z + 0.008, rr > 0.1 ? AURA : CHISPA, G));
  }
  if (fase < 6) return out;

  // ── 6 · Las monedas: el abanico que lanza el rebelde, con sus líneas azules, el chispazo, las que salen desviadas, la bruma
  // que sube en espiral desde el suelo y la ceniza que cae ──
  const mano = MANO_REB;
  const pecho = PECHO_REB;
  const choque = [palma[0] - 0.07, palma[1] + 0.02, palma[2]];
  for (let k = 0; k < 18; k += 1) {
    const t = 0.12 + (k / 17) * 0.86;
    const abre = (k % 2 ? 1 : -1) * (0.05 + hash(k, 51) * 0.16) * Math.sin(t * Math.PI);
    const x = mano[0] + (choque[0] - mano[0]) * t + abre * 0.3;
    const y = mano[1] + (choque[1] - mano[1]) * t + abre * 0.7;
    const z = mano[2] + (choque[2] - mano[2]) * t + abre;
    moneda(out, x, y, z, k, 0.022);
    if (k % 2 === 0) linea(out, pecho, [x, y, z], 0.004, AZUL, G);
  }
  // Desde el emperador, líneas azules a monedas que se le acercan: las empuja de vuelta
  const hombro = [E.x - 0.06, E.y + 0.04, zh];
  for (let k = 0; k < 4; k += 1) {
    const p = [choque[0] - 0.04 - k * 0.05, choque[1] + 0.06 + (k % 2) * 0.08, choque[2] - 0.12 + k * 0.08];
    moneda(out, ...p, 2, 0.02);
    linea(out, hombro, p, 0.004, AZUL, G);
  }
  // El chispazo donde chocan: un estallido de cubitos que salen del centro
  out.push(B(choque[0] - 0.04, choque[1] - 0.04, choque[2] - 0.04, choque[0] + 0.04, choque[1] + 0.04, choque[2] + 0.04, CHISPA, G));
  for (let k = 0; k < 26; k += 1) {
    const a = hash(k, 61) * Math.PI * 2;
    const b = (hash(k, 62) - 0.5) * Math.PI;
    const rr = 0.07 + hash(k, 63) * 0.16;
    const fin = [choque[0] + Math.cos(a) * Math.cos(b) * rr, choque[1] + Math.sin(a) * Math.cos(b) * rr, choque[2] + Math.sin(b) * rr];
    linea(out, choque, fin, 0.0045, hash(k, 64) > 0.5 ? CHISPA : AURA, G);
  }
  // Las desviadas, que salen despedidas a los lados
  for (let k = 0; k < 12; k += 1) {
    const a = hash(k, 71) * Math.PI * 2;
    const rr = 0.25 + hash(k, 72) * 0.35;
    const p = [choque[0] + Math.cos(a) * rr * 0.6, choque[1] + Math.sin(a) * rr, choque[2] + (hash(k, 73) - 0.4) * 0.6];
    if (p[1] > 1.9 || p[0] < 0.1) continue;
    moneda(out, ...p, k + 1, 0.016);
  }
  // La bruma: sube en espiral desde la plaza hasta los pies del rebelde y se tiende por el suelo
  const pies = PIES_REB;
  bruma(out, [[0.2, 1.86, 0.1], [0.7, 1.84, 0.14], [0.86, 1.5, 0.24], [0.52, 1.4, 0.38], [0.3, 1.62, 0.52], pies], 130, 0.036, 81);
  bruma(out, [[0.1, 1.0, 0.1], [0.6, 0.8, 0.12], [1.2, 1.2, 0.1], [1.4, 1.7, 0.12], [1.9, 1.86, 0.1]], 120, 0.04, 83);
  // La ceniza que cae: copos sueltos por todo el aire (sin meterse en la fortaleza)
  for (let k = 0; k < 170; k += 1) {
    const x = 0.08 + hash(k, 91) * 1.84;
    const y = 0.08 + hash(k, 92) * 1.84;
    const z = 0.2 + hash(k, 93) * 2.9;
    if (x < 0.96 && y < 0.62 && z < 3.05) continue;
    if (x > 1.34 && y < 0.44 && z < 2.5) continue;
    const s = hash(k, 94) > 0.7 ? 0.009 : 0.006;
    out.push(B(x - s, y - s, z - s * 0.4, x + s, y + s, z + s * 0.4, hash(k, 95) > 0.5 ? CENIZA : CENIZA_OSCURA, P));
  }
  return out;
}

// ── La urna de hierro y cristal ahumado ──
const CIELO_ALTO = [44, 30, 40];
const CIELO_MEDIO = [96, 48, 46];
const CIELO_BAJO = [158, 84, 58];
const SOL = [236, 92, 52];
const SOL_CENTRO = [255, 170, 110];
const VIDRIO = [168, 164, 170];
const BRILLO = [222, 220, 226];
const LUZ = [255, 200, 140];
const LAMPARA = [255, 168, 96];

/** El suelo de dentro, el techo de la urna y la escala de la miniatura, como el pabellón de la casa de baños. */
export const URNA_BRUMA = { suelo: 0.4, techo: 2.9, s: 0.76 };
const aLaUrna = (box) => {
  const { suelo, s } = URNA_BRUMA;
  const [x0, y0, z0, x1, y1, z1] = box.b;
  return { ...box, b: [1 + (x0 - 1) * s, 1 + (y0 - 1) * s, suelo + z0 * s, 1 + (x1 - 1) * s, 1 + (y1 - 1) * s, suelo + z1 * s] };
};

/** `T`: el metal de la urna (hierro, bronce o peltre); `miniatura`: las cajas del duelo tal como va. */
export function urnaBruma(T, miniatura = []) {
  const out = [];
  const { suelo, techo } = URNA_BRUMA;
  const claro = shade(T, 1.35);
  // ── El zócalo: el pie, el cuerpo de metal con su banda de remaches, las lucecitas y la placa ──
  out.push(B(0.08, 0.08, 0, 1.92, 1.92, 0.05, shade(T, 0.6)), B(0.03, 0.03, 0.05, 1.97, 1.97, 0.32, T));
  out.push(B(0.02, 0.02, 0.32, 1.98, 1.98, 0.35, claro, P), B(0.03, 0.03, 0.08, 1.97, 1.97, 0.095, claro, P));
  out.push(B(0.035, 0.035, 0.35, 1.965, 1.965, suelo, shade(T, 0.7)));
  for (let k = 0; k < 15; k += 1) {
    const u = 0.12 + k * 0.126;
    out.push(B(u - 0.01, 1.97, 0.26, u + 0.01, 1.978, 0.28, claro, P), B(1.97, u - 0.01, 0.26, 1.978, u + 0.01, 0.28, claro, P));
    if (k % 2 === 0) out.push(B(u - 0.012, 1.97, 0.16, u + 0.012, 1.978, 0.19, LUZ, G), B(1.97, u - 0.012, 0.16, 1.978, u + 0.012, 0.19, LUZ, G));
  }
  out.push(B(0.78, 1.97, 0.1, 1.22, 1.98, 0.15, LATON, P), B(0.82, 1.98, 0.118, 1.18, 1.984, 0.132, shade(LATON, 0.7), P));
  // ── Dentro: el suelo, el cielo de ceniza al fondo (de rojo abajo a oscuro arriba), el sol rojo y la ceniza pintada ──
  out.push(B(0.08, 0.08, suelo - 0.004, 1.92, 1.92, suelo, [24, 22, 26], P));
  const bandas = 8;
  for (let k = 0; k < bandas; k += 1) {
    const t = k / (bandas - 1);
    const c = t < 0.5 ? CIELO_BAJO.map((v, i) => Math.round(v + (CIELO_MEDIO[i] - v) * t * 2)) : CIELO_MEDIO.map((v, i) => Math.round(v + (CIELO_ALTO[i] - v) * (t - 0.5) * 2));
    const za = suelo + ((techo - suelo) * k) / bandas;
    const zb = suelo + ((techo - suelo) * (k + 1)) / bandas;
    out.push(B(0.06, 0.06, za, 1.94, 0.08, zb, c), B(0.06, 0.06, za, 0.08, 1.94, zb, c));
  }
  // El sol, un disco rojo grande en la pared de la izquierda, con su centro más claro
  const [sy, sz, sr] = [0.92, 1.62, 0.34];
  for (let f = -sr; f <= sr; f += 0.02) {
    const w = Math.sqrt(Math.max(0, sr * sr - f * f));
    out.push(B(0.08, sy - w, sz + f, 0.086, sy + w, sz + f + 0.02, SOL, G));
    const w2 = Math.sqrt(Math.max(0, (sr * 0.55) ** 2 - f * f));
    if (w2 > 0) out.push(B(0.086, sy - w2, sz + f, 0.09, sy + w2, sz + f + 0.02, SOL_CENTRO, G));
  }
  // Dos bandas de calima que cruzan el sol y la ceniza pintada en el fondo
  for (const [z, c] of [
    [1.56, shade(CIELO_BAJO, 0.92)],
    [1.8, shade(CIELO_MEDIO, 1.05)],
  ])
    out.push(B(0.09, 0.3, z, 0.094, 1.8, z + 0.05, c, P));
  for (let k = 0; k < 80; k += 1) {
    const u = 0.12 + hash(k, 101) * 1.76;
    const z = suelo + 0.2 + hash(k, 102) * (techo - suelo - 0.3);
    const s = hash(k, 103) > 0.8 ? 0.01 : 0.006;
    const c = hash(k, 104) > 0.5 ? CENIZA : CENIZA_OSCURA;
    out.push(k % 2 ? B(u - s, 0.08, z - s, u + s, 0.086, z + s, c, P) : B(0.08, u - s, z - s, 0.086, u + s, z + s, c, P));
  }
  for (const box of miniatura) out.push(aLaUrna(box));
  // ── Los montantes de metal con sus remaches, el marco de arriba, el cristal ahumado (cantos y brillos) ──
  const m = 0.05;
  for (const [a, b] of [
    [0.03, 0.03],
    [1.97 - m, 0.03],
    [0.03, 1.97 - m],
    [1.97 - m, 1.97 - m],
  ]) {
    out.push(B(a, b, suelo, a + m, b + m, techo, T));
    for (let z = suelo + 0.15; z < techo - 0.1; z += 0.3) out.push(B(a - 0.006, b - 0.006, z, a + m + 0.006, b + m + 0.006, z + 0.03, claro, P));
  }
  out.push(B(0.03, 1.97 - m, techo - 0.02, 1.97, 1.97, techo + 0.06, T), B(1.97 - m, 0.03, techo - 0.02, 1.97, 1.97, techo + 0.06, T));
  out.push(B(0.03, 0.03, techo - 0.02, 1.97, 0.03 + m, techo + 0.06, T), B(0.03, 0.03, techo - 0.02, 0.03 + m, 1.97, techo + 0.06, T));
  out.push(B(0.08, 1.962, suelo, 1.92, 1.968, suelo + 0.006, BRILLO, P), B(1.962, 0.08, suelo, 1.968, 1.92, suelo + 0.006, BRILLO, P));
  for (let k = 0; k < 6; k += 1) {
    const z = techo - 0.25 - k * 0.11;
    out.push(B(0.2 + k * 0.05, 1.966, z, 0.23 + k * 0.05, 1.97, z + 0.1, BRILLO, P), B(1.966, 1.5 + k * 0.05, z - 0.4, 1.97, 1.53 + k * 0.05, z - 0.3, BRILLO, P));
  }
  out.push(B(1.966, 0.08, suelo + 0.02, 1.97, 0.12, techo - 0.04, VIDRIO, P), B(0.08, 1.966, suelo + 0.02, 0.12, 1.97, techo - 0.04, VIDRIO, P));
  // Las luces: un foco en cada esquina de arriba, apuntando a las figuras
  for (const [x, y] of [
    [0.16, 0.16],
    [1.84, 0.16],
    [0.16, 1.84],
    [1.84, 1.84],
  ]) {
    out.push(B(x - 0.04, y - 0.04, techo - 0.1, x + 0.04, y + 0.04, techo - 0.02, claro), B(x - 0.03, y - 0.03, techo - 0.11, x + 0.03, y + 0.03, techo - 0.1, LUZ, G));
  }
  // ── Arriba: el marco abierto en anillo (para que desde arriba se vean las agujas), una aguja en cada esquina y la corona de
  // agujas con una lámpara colgada en medio ──
  const z0 = techo + 0.06;
  const hueco = 0.36;
  out.push(B(-0.04, -0.04, z0, 2.04, hueco, z0 + 0.06, T), B(-0.04, 2 - hueco, z0, 2.04, 2.04, z0 + 0.06, T), B(-0.04, hueco, z0, hueco, 2 - hueco, z0 + 0.06, T), B(2 - hueco, hueco, z0, 2.04, 2 - hueco, z0 + 0.06, T));
  out.push(B(hueco - 0.02, hueco - 0.02, z0 + 0.06, 2 - hueco + 0.02, hueco, z0 + 0.09, claro), B(hueco - 0.02, 2 - hueco, z0 + 0.06, 2 - hueco + 0.02, 2 - hueco + 0.02, z0 + 0.09, claro));
  out.push(B(hueco - 0.02, hueco, z0 + 0.06, hueco, 2 - hueco, z0 + 0.09, claro), B(2 - hueco, hueco, z0 + 0.06, 2 - hueco + 0.02, 2 - hueco, z0 + 0.09, claro));
  const pinchos = (x, y, alto, r) => {
    for (let k = 0; k < 6; k += 1) {
      const t = k / 6;
      const rr = r * (1 - t * 0.85);
      out.push(B(x - rr, y - rr, z0 + 0.075 + alto * t, x + rr, y + rr, z0 + 0.075 + alto * (t + 1 / 6), k % 2 ? claro : T));
    }
  };
  for (const [x, y] of [
    [0.06, 0.06],
    [1.94, 0.06],
    [0.06, 1.94],
    [1.94, 1.94],
  ])
    pinchos(x, y, 0.36, 0.04);
  for (let k = 0; k < 7; k += 1) {
    const u = hueco + 0.1 + k * ((2 - 2 * hueco - 0.2) / 6);
    pinchos(u, 1.96, 0.12 + (k % 2) * 0.06, 0.016);
    pinchos(1.96, u, 0.12 + (k % 2) * 0.06, 0.016);
  }
  // La corona: cuatro brazos de metal de las esquinas del hueco al centro, una aguja alta y la lámpara colgada
  const base = z0 + 0.09;
  const cima = base + 0.4;
  for (const [x, y] of [
    [hueco, hueco],
    [2 - hueco, hueco],
    [hueco, 2 - hueco],
    [2 - hueco, 2 - hueco],
  ]) {
    for (let k = 0; k <= 24; k += 1) {
      const t = k / 24;
      const px = x + (1 - x) * t;
      const py = y + (1 - y) * t;
      const pz = base + (cima - base) * Math.sin((t * Math.PI) / 2);
      out.push(B(px - 0.012, py - 0.012, pz - 0.012, px + 0.012, py + 0.012, pz + 0.012, T));
    }
  }
  for (let k = 0; k < 8; k += 1) {
    const t = k / 8;
    const rr = 0.04 * (1 - t * 0.85);
    out.push(B(1 - rr, 1 - rr, cima + 0.3 * t, 1 + rr, 1 + rr, cima + 0.3 * (t + 1 / 8), k % 2 ? claro : T));
  }
  out.push(B(0.996, 0.996, cima - 0.14, 1.004, 1.004, cima, T, P));
  out.push(B(0.94, 0.94, cima - 0.16, 1.06, 1.06, cima - 0.14, T, P), B(0.95, 0.95, cima - 0.28, 1.05, 1.05, cima - 0.16, LAMPARA, G), B(0.94, 0.94, cima - 0.3, 1.06, 1.06, cima - 0.28, T, P));
  return out;
}

/** El duelo en la fase `fase` (1 a 6) dentro de su urna: lo que será cada fase en el catálogo. `T`: el metal de la urna. */
export const dueloEnUrna = (T, fase) => urnaBruma(T, dueloBruma(fase));
