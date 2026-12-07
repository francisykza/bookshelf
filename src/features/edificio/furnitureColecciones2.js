// 1.222 · Las colecciones nuevas del ala del almacén (Francisco, 7-12-2026, «Rincón de la abuela» y «Estudio del escritor», a 40 y 80
// y sin rebajas, en dos habitaciones al fondo del ala nueva). Solo el género: ningún diseño reconocible.
// «El rincón de la abuela»: la mecedora de rejilla con su manta de ganchillo, el costurero, la radio de válvulas, el aparador con su
// puntilla y el reloj de cuco. Rehace la mecedora y la radio que se retiraron en la reforma de muebles (mismo id: vuelven a quien las tenía).
// «El estudio del escritor»: el secreter de persiana, la máquina de escribir, la lámpara de banquero, el corcho de ideas con sus hilos
// y la papelera de mimbre con los borradores.
// Las mismas reglas que furniture.js: solo cajas, en coordenadas locales (en el suelo, x a lo ancho, y a lo hondo con el frente en
// y = d, z arriba; en la pared, x a lo largo, y hacia fuera), `glow` en lo que se enciende y `grain: 0` en lo liso.
import { hash } from '../minigames/libreria-puerto/raster';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

// ── La paleta de las dos habitaciones ──
const LATON = [196, 156, 76];
const LATON_CLARO = [232, 196, 116];
const HIERRO = [64, 60, 66];
const PLATA = [184, 188, 194];
const CREMA = [236, 226, 200];
const PAPEL = [244, 238, 222];
const ENCAJE = [246, 242, 232];
const CANA = [214, 186, 128];
const TINTA = [36, 32, 42];
const ROJO = [176, 52, 46];
const HOJA = [86, 122, 78];
const BOMBILLA = [255, 214, 140];
const AMBAR = [255, 190, 96];
const CORCHO = [176, 126, 82];
// Los colores de la lana: mostaza, rosa viejo, salvia y azul lavado, con la crema de los bordes
const LANAS = [
  [214, 164, 72],
  [212, 140, 140],
  [140, 164, 122],
  [122, 146, 176],
];

/** Un disco de cajas (`n` tiras a lo ancho) centrado en (cx, cy), de radio `r`, entre z0 y z1. */
function disco(cx, cy, r, z0, z1, c, n = 7, extra = {}) {
  const out = [];
  for (let k = 0; k < n; k += 1) {
    const x0 = cx - r + (k * 2 * r) / n;
    const x1 = x0 + (2 * r) / n;
    const m = (x0 + x1) / 2 - cx;
    const h = Math.sqrt(Math.max(0, r * r - m * m));
    out.push(B(x0, cy - h, z0, x1, cy + h, z1, c, extra));
  }
  return out;
}

/** Una bola: discos apilados (un ovillo, una bola de papel). */
function bola(cx, cy, z0, r, c, n = 5, extra = {}) {
  const out = [];
  const capas = 4;
  for (let k = 0; k < capas; k += 1) {
    const t = (k + 0.5) / capas;
    const rr = r * Math.sqrt(1 - (2 * t - 1) ** 2) + 0.012;
    out.push(...disco(cx, cy, rr, z0 + (k * 2 * r) / capas, z0 + ((k + 1) * 2 * r) / capas, k % 2 ? shade(c, 0.94) : c, n, extra));
  }
  return out;
}

/** Un papel arrugado: un puñado de cajitas blancas, siempre las mismas para la misma semilla. */
function arrugado(cx, cy, z0, r, seed) {
  const out = [];
  for (let k = 0; k < 9; k += 1) {
    const a = hash(seed, k) * Math.PI * 2;
    const d = hash(seed, k + 20) * r * 0.55;
    const s = r * (0.35 + hash(seed, k + 40) * 0.25);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const z = z0 + r * (0.4 + hash(seed, k + 60) * 0.9);
    out.push(B(x - s, y - s, z - s, x + s, y + s, z + s, k % 3 ? PAPEL : shade(PAPEL, 0.86), P));
  }
  return out;
}

/** Un hilo rojo entre dos puntos de la pared (x, z), un poco por delante del corcho. */
function hilo(x0, z0, x1, z1, y = 0.105) {
  const out = [];
  const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.035));
  for (let k = 0; k < n; k += 1) {
    const x = x0 + ((x1 - x0) * k) / n;
    const z = z0 + ((z1 - z0) * k) / n;
    out.push(B(x - 0.012, y, z - 0.012, x + 0.012, y + 0.008, z + 0.012, ROJO, P));
  }
  return out;
}

/** Una chincheta de color en la pared. */
const chincheta = (x, z, c) => [B(x - 0.028, 0.1, z - 0.028, x + 0.028, 0.13, z + 0.028, c, P), B(x - 0.012, 0.13, z, x + 0.004, 0.135, z + 0.016, shade(c, 1.4), P)];

/** Una cuadrícula de mimbre o rejilla sobre una cara: líneas oscuras finas en x y en otro eje. */
function rejilla({ x0, x1, a0, a1, fijo, eje, paso = 0.06, c }) {
  const out = [];
  for (let x = x0 + paso / 2; x < x1; x += paso) out.push(eje === 'y' ? B(x, a0, fijo, x + 0.014, a1, fijo + 0.004, c, P) : B(x, fijo, a0, x + 0.014, fijo + 0.004, a1, c, P));
  for (let a = a0 + paso / 2; a < a1; a += paso) out.push(eje === 'y' ? B(x0, a, fijo, x1, a + 0.014, fijo + 0.004, c, P) : B(x0, fijo, a, x1, fijo + 0.004, a + 0.014, c, P));
  return out;
}

export const SHAPES_COLECCIONES_2 = {};
const S = SHAPES_COLECCIONES_2;

// ═══ «El rincón de la abuela»: maderas de siempre, rejilla, ganchillo, puntilla y el tic tac del cuco ═══

S.mecedora = (T) => {
  const osc = shade(T, 0.82);
  const out = [];
  // Los dos patines curvos, que suben por delante y por detrás
  for (const x of [0.1, 0.8]) {
    for (let k = 0; k < 11; k += 1) {
      const y0 = -0.04 + k * 0.1;
      const m = (y0 + 0.05 - 0.48) / 0.52;
      const z = 0.01 + 0.2 * m * m;
      out.push(B(x, y0, z, x + 0.1, y0 + 0.1, z + 0.07, osc));
    }
  }
  // Las patas torneadas, del patín al asiento
  for (const x of [0.12, 0.8]) for (const y of [0.16, 0.78]) out.push(B(x, y, 0.07, x + 0.08, y + 0.08, 0.56, T), B(x - 0.01, y - 0.01, 0.3, x + 0.09, y + 0.09, 0.34, shade(T, 1.1)));
  // El asiento: el bastidor y la rejilla de caña con su trama
  out.push(B(0.08, 0.14, 0.54, 0.92, 0.88, 0.62, T), B(0.16, 0.22, 0.62, 0.84, 0.8, 0.63, CANA, P));
  out.push(...rejilla({ x0: 0.16, x1: 0.84, a0: 0.22, a1: 0.8, fijo: 0.63, eje: 'y', c: shade(CANA, 0.72) }));
  // El respaldo: los dos postes, el copete curvo arriba y el panel de rejilla
  out.push(B(0.12, 0.1, 0.62, 0.2, 0.2, 2.02, T), B(0.8, 0.1, 0.62, 0.88, 0.2, 2.02, T));
  out.push(B(0.1, 0.09, 1.88, 0.9, 0.21, 2.0, T), B(0.24, 0.1, 2.0, 0.76, 0.2, 2.06, T), B(0.36, 0.1, 2.06, 0.64, 0.2, 2.1, shade(T, 1.08)));
  out.push(B(0.2, 0.12, 0.8, 0.8, 0.18, 0.86, T));
  out.push(B(0.2, 0.13, 0.86, 0.8, 0.17, 1.88, CANA, P));
  out.push(...rejilla({ x0: 0.2, x1: 0.8, a0: 0.86, a1: 1.88, fijo: 0.17, eje: 'z', c: shade(CANA, 0.72) }));
  // Los brazos con su apoyo delantero, torneado
  for (const x of [0.06, 0.82]) out.push(B(x, 0.18, 1.0, x + 0.12, 0.88, 1.08, shade(T, 1.06)), B(x + 0.03, 0.78, 0.62, x + 0.09, 0.84, 1.0, T));
  // El cojín de ganchillo, de cuadritos de colores con borde crema
  out.push(B(0.22, 0.28, 0.63, 0.78, 0.78, 0.7, CREMA));
  for (let i = 0; i < 3; i += 1)
    for (let j = 0; j < 3; j += 1) out.push(B(0.25 + i * 0.18, 0.31 + j * 0.16, 0.7, 0.39 + i * 0.18, 0.43 + j * 0.16, 0.72, LANAS[(i + j * 2) % 4], P));
  // La manta de ganchillo echada sobre el respaldo, que cae por detrás
  const manta = (x0, z0, i, j) => {
    const c = LANAS[(i * 3 + j) % 4];
    return [B(x0, 0.2, z0, x0 + 0.15, 0.225, z0 + 0.15, CREMA, P), B(x0 + 0.025, 0.225, z0 + 0.025, x0 + 0.125, 0.23, z0 + 0.125, c, P), B(x0 + 0.055, 0.23, z0 + 0.055, x0 + 0.095, 0.232, z0 + 0.095, CREMA, P)];
  };
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 3; j += 1) out.push(...manta(0.2 + i * 0.15, 1.42 + j * 0.15, i, j));
  out.push(B(0.2, 0.04, 1.86, 0.8, 0.22, 1.9, CREMA, P), B(0.2, 0.02, 1.0, 0.8, 0.1, 1.86, shade(LANAS[0], 0.9)));
  // Los flecos de la manta
  for (let x = 0.22; x < 0.8; x += 0.07) out.push(B(x, 0.2, 1.32, x + 0.025, 0.22, 1.42, CREMA, P));
  return out;
};

S.costurero = (T) => {
  const forro = [214, 150, 150];
  const out = [];
  // Las cuatro patas, un poco abiertas, con su travesaño
  for (const [x, y] of [
    [0.16, 0.24],
    [0.78, 0.24],
    [0.16, 0.72],
    [0.78, 0.72],
  ])
    out.push(B(x, y, 0, x + 0.06, y + 0.06, 0.62, shade(T, 0.86)));
  out.push(B(0.18, 0.26, 0.2, 0.82, 0.32, 0.24, shade(T, 0.86)), B(0.18, 0.72, 0.2, 0.82, 0.78, 0.24, shade(T, 0.86)));
  // La caja con su cajón delantero y su tirador de latón
  out.push(B(0.12, 0.2, 0.62, 0.88, 0.82, 1.0, T), B(0.18, 0.82, 0.68, 0.82, 0.84, 0.9, shade(T, 1.08)), B(0.46, 0.84, 0.76, 0.54, 0.88, 0.82, LATON));
  // La tapa abierta hacia atrás, acolchada por dentro con sus botones
  out.push(B(0.12, 0.12, 1.0, 0.88, 0.2, 1.62, T), B(0.16, 0.2, 1.04, 0.84, 0.23, 1.58, forro));
  for (const x of [0.3, 0.5, 0.7]) for (const z of [1.18, 1.42]) out.push(B(x - 0.02, 0.23, z - 0.02, x + 0.02, 0.24, z + 0.02, shade(forro, 0.75), P));
  // La bandeja de dentro, forrada, con sus departamentos
  out.push(B(0.16, 0.24, 0.98, 0.84, 0.78, 1.0, forro, P), B(0.48, 0.24, 1.0, 0.5, 0.78, 1.06, shade(T, 0.9)), B(0.16, 0.5, 1.0, 0.48, 0.52, 1.06, shade(T, 0.9)));
  // Los carretes de hilo, de pie, con sus cantos de madera
  for (const [x, y, c] of [
    [0.2, 0.28, [176, 52, 46]],
    [0.3, 0.28, [70, 96, 140]],
    [0.4, 0.28, [214, 164, 72]],
    [0.2, 0.38, [86, 122, 78]],
    [0.3, 0.38, [236, 226, 200]],
  ])
    out.push(B(x, y, 1.0, x + 0.07, y + 0.07, 1.02, [196, 160, 112]), B(x + 0.005, y + 0.005, 1.02, x + 0.065, y + 0.065, 1.1, c), B(x, y, 1.1, x + 0.07, y + 0.07, 1.12, [196, 160, 112]));
  // El acerico de tomate, con sus alfileres y su rabito verde
  out.push(...bola(0.66, 0.62, 1.0, 0.09, [196, 58, 52], 5));
  out.push(B(0.64, 0.6, 1.18, 0.68, 0.64, 1.21, HOJA, P));
  for (const [dx, dy] of [
    [-0.05, 0],
    [0.04, -0.03],
    [0.02, 0.05],
  ])
    out.push(B(0.66 + dx, 0.62 + dy, 1.14, 0.672 + dx, 0.632 + dy, 1.24, PLATA, P), B(0.656 + dx, 0.616 + dy, 1.24, 0.676 + dx, 0.636 + dy, 1.26, [240, 230, 120], P));
  // Las tijeras de sastre, abiertas sobre la bandeja, y un dedal
  out.push(B(0.2, 0.58, 1.0, 0.42, 0.6, 1.02, PLATA, P), B(0.22, 0.62, 1.0, 0.42, 0.64, 1.02, PLATA, P), B(0.16, 0.56, 1.0, 0.22, 0.66, 1.025, [40, 40, 44], P));
  out.push(B(0.72, 0.3, 1.0, 0.78, 0.36, 1.06, LATON_CLARO));
  // Un ovillo en el suelo, al lado, con sus dos agujas de punto
  out.push(...bola(0.82, 0.88, 0, 0.1, LANAS[1], 5));
  out.push(B(0.7, 0.86, 0.16, 0.96, 0.875, 0.175, [220, 200, 150], P), B(0.78, 0.78, 0.12, 0.795, 0.98, 0.135, [220, 200, 150], P));
  return out;
};

S.radio = (T) => {
  const osc = shade(T, 0.74);
  const tela = [212, 190, 150];
  const out = [
    // El tapete de ganchillo de debajo, redondo, con su borde de picos
    ...disco(0.5, 0.52, 0.42, 0, 0.012, ENCAJE, 9, P),
    // El zócalo y la caja, con su arco de catedral escalonado arriba
    B(0.14, 0.3, 0.012, 0.86, 0.76, 0.08, osc),
    B(0.16, 0.32, 0.08, 0.84, 0.74, 0.6, T),
    B(0.2, 0.32, 0.6, 0.8, 0.74, 0.7, T),
    B(0.28, 0.32, 0.7, 0.72, 0.74, 0.78, T),
    B(0.38, 0.32, 0.78, 0.62, 0.74, 0.83, T),
    // El filo claro del arco
    B(0.19, 0.74, 0.58, 0.81, 0.76, 0.6, shade(T, 1.2), P),
    // La tela del altavoz, también en arco, y la celosía de madera delante
    B(0.24, 0.74, 0.3, 0.76, 0.75, 0.6, tela, P),
    B(0.3, 0.74, 0.6, 0.7, 0.75, 0.68, tela, P),
    B(0.4, 0.74, 0.68, 0.6, 0.75, 0.74, tela, P),
  ];
  for (const x of [0.33, 0.42, 0.5, 0.58, 0.67]) {
    const alto = 0.74 - Math.abs(x - 0.5) * 0.7;
    out.push(B(x - 0.018, 0.75, 0.3, x + 0.018, 0.77, alto, osc));
  }
  out.push(B(0.24, 0.75, 0.44, 0.76, 0.77, 0.47, osc));
  // El dial encendido, en media luna, con su aguja, y los dos mandos
  out.push(B(0.36, 0.74, 0.13, 0.64, 0.765, 0.26, AMBAR, G), B(0.4, 0.765, 0.15, 0.6, 0.77, 0.155, shade(AMBAR, 0.7), P), B(0.495, 0.766, 0.15, 0.51, 0.772, 0.25, TINTA, P));
  for (const x of [0.2, 0.7]) out.push(B(x, 0.74, 0.14, x + 0.1, 0.8, 0.24, shade(T, 0.55)), B(x + 0.03, 0.8, 0.17, x + 0.07, 0.81, 0.21, LATON, P));
  // Los picos del tapete, asomando delante
  for (let x = 0.16; x < 0.86; x += 0.1) out.push(B(x, 0.9, 0, x + 0.05, 0.96, 0.012, ENCAJE, P));
  return out;
};

S['aparador-puntillas'] = (T) => {
  const claro = shade(T, 1.1);
  const osc = shade(T, 0.82);
  const out = [];
  // Las patas torneadas, cortas, y el cuerpo con su zócalo
  for (const x of [0.1, 1.78]) for (const y of [0.12, 0.78]) out.push(B(x, y, 0, x + 0.12, y + 0.1, 0.2, osc), B(x - 0.01, y - 0.01, 0.08, x + 0.13, y + 0.11, 0.12, claro));
  out.push(B(0.06, 0.08, 0.2, 1.94, 0.92, 1.3, T), B(0.04, 0.06, 0.2, 1.96, 0.94, 0.28, osc));
  // La tapa, con su moldura, y la galería tallada de atrás
  out.push(B(0.02, 0.04, 1.3, 1.98, 0.97, 1.4, claro), B(0.02, 0.95, 1.3, 1.98, 0.97, 1.33, osc, P));
  out.push(B(0.08, 0.04, 1.4, 1.92, 0.1, 1.5, T), B(0.7, 0.04, 1.5, 1.3, 0.1, 1.58, T), B(0.86, 0.04, 1.58, 1.14, 0.1, 1.64, claro));
  // Las dos puertas con su cuarterón en relieve y su bocallave
  for (const x0 of [0.12, 1.32]) {
    out.push(B(x0, 0.92, 0.34, x0 + 0.56, 0.94, 1.24, shade(T, 0.96)));
    out.push(B(x0 + 0.08, 0.94, 0.44, x0 + 0.48, 0.96, 1.14, claro), B(x0 + 0.14, 0.96, 0.52, x0 + 0.42, 0.97, 1.06, T));
    const bx = x0 === 0.12 ? x0 + 0.48 : x0 + 0.04;
    out.push(B(bx, 0.94, 0.78, bx + 0.04, 0.98, 0.86, LATON));
  }
  // Los tres cajones del centro, con sus tiradores
  for (const [k, z] of [0.98, 0.7, 0.42].entries()) {
    out.push(B(0.74, 0.92, z, 1.26, 0.95, z + 0.24, k === 0 ? claro : shade(T, 0.98)));
    out.push(B(0.96, 0.95, z + 0.09, 1.04, 0.99, z + 0.15, LATON));
  }
  // La puntilla: el tapete largo de encaje sobre la tapa, que cae por delante en picos
  out.push(B(0.36, 0.16, 1.4, 1.64, 0.97, 1.405, ENCAJE, P), B(0.6, 0.97, 1.16, 1.4, 0.985, 1.405, ENCAJE, P));
  for (let x = 0.6; x < 1.4; x += 0.08) out.push(B(x + 0.01, 0.97, 1.1, x + 0.06, 0.985, 1.16, ENCAJE, P));
  // Los agujeritos del encaje, en fila, en lo que cae
  for (let x = 0.64; x < 1.38; x += 0.08) out.push(B(x + 0.01, 0.985, 1.26, x + 0.04, 0.988, 1.29, shade(ENCAJE, 0.8), P));
  return out;
};

S['reloj-cuco'] = (T) => {
  const osc = shade(T, 0.7);
  const claro = shade(T, 1.16);
  const out = [
    // La casita: la caja, con la esfera crema, sus números y sus agujas
    B(0.24, 0, 1.72, 0.76, 0.2, 2.3, T),
    B(0.34, 0.2, 1.84, 0.66, 0.22, 2.14, CREMA, P),
    B(0.49, 0.22, 1.98, 0.51, 0.226, 2.11, TINTA, P),
    B(0.5, 0.22, 1.98, 0.6, 0.226, 2.0, TINTA, P),
  ];
  for (let k = 0; k < 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const x = 0.5 + Math.sin(a) * 0.13;
    const z = 1.99 + Math.cos(a) * 0.12;
    out.push(B(x - 0.008, 0.22, z - 0.008, x + 0.008, 0.224, z + 0.008, TINTA, P));
  }
  // El tejado a dos aguas, en escalones, con sus tejas de madera
  for (let k = 0; k < 5; k += 1) out.push(B(0.12 + k * 0.08, -0.01, 2.28 + k * 0.07, 0.88 - k * 0.08, 0.27, 2.36 + k * 0.07, k % 2 ? osc : shade(T, 0.78)));
  // La puertita del cuco abierta, con el pájaro asomado
  out.push(B(0.42, 0.2, 2.16, 0.58, 0.22, 2.28, shade(T, 0.4), P), B(0.38, 0.2, 2.16, 0.42, 0.26, 2.28, claro));
  out.push(B(0.44, 0.22, 2.18, 0.56, 0.3, 2.26, [222, 186, 90]), B(0.47, 0.3, 2.2, 0.53, 0.34, 2.23, [230, 130, 50], P), B(0.465, 0.27, 2.235, 0.48, 0.3, 2.25, TINTA, P));
  // Las hojas talladas a los lados y el pajarito de madera arriba
  for (const [x, z, s] of [
    [0.2, 2.16, 0.08],
    [0.18, 1.98, 0.07],
    [0.22, 1.8, 0.06],
    [0.8, 2.16, 0.08],
    [0.82, 1.98, 0.07],
    [0.78, 1.8, 0.06],
    [0.32, 1.7, 0.06],
    [0.68, 1.7, 0.06],
  ])
    // Cada hoja, un rombo tallado (tres franjas que se estrechan arriba y abajo) con su nervio oscuro
    out.push(
      B(x - s, 0.06, z - s * 0.25, x + s, 0.17, z + s * 0.25, claro),
      B(x - s * 0.65, 0.06, z + s * 0.25, x + s * 0.65, 0.16, z + s * 0.6, claro),
      B(x - s * 0.65, 0.06, z - s * 0.6, x + s * 0.65, 0.16, z - s * 0.25, claro),
      B(x - s * 0.25, 0.06, z + s * 0.6, x + s * 0.25, 0.15, z + s * 0.9, shade(T, 1.05)),
      B(x - s * 0.25, 0.06, z - s * 0.9, x + s * 0.25, 0.15, z - s * 0.6, shade(T, 1.05)),
      B(x - s * 0.06, 0.17, z - s * 0.7, x + s * 0.06, 0.175, z + s * 0.7, osc, P),
    );
  out.push(B(0.42, 0.06, 2.63, 0.6, 0.18, 2.72, claro), B(0.56, 0.08, 2.68, 0.64, 0.16, 2.76, claro), B(0.38, 0.08, 2.66, 0.43, 0.16, 2.7, claro));
  // El péndulo con su hoja de latón y las dos piñas colgadas de sus cadenas (una más baja: le dieron cuerda hace poco)
  out.push(B(0.49, 0.08, 1.24, 0.51, 0.1, 1.72, LATON), B(0.43, 0.06, 1.12, 0.57, 0.12, 1.26, LATON_CLARO));
  for (const [x, z] of [
    [0.33, 0.86],
    [0.67, 1.12],
  ]) {
    for (let zz = z + 0.2; zz < 1.72; zz += 0.04) out.push(B(x - 0.008, 0.1, zz, x + 0.008, 0.12, zz + 0.025, HIERRO, P));
    for (let k = 0; k < 5; k += 1) {
      const ancho = [0.03, 0.045, 0.05, 0.045, 0.03][k];
      out.push(B(x - ancho, 0.07, z + k * 0.04, x + ancho, 0.16, z + (k + 1) * 0.04, k % 2 ? [120, 82, 52] : [96, 64, 42]));
    }
  }
  return out;
};

// ═══ «El estudio del escritor»: nogal, cuero verde, latón, papel y tinta, a la luz de la lámpara ═══

S['secreter-persiana'] = (T) => {
  const claro = shade(T, 1.12);
  const osc = shade(T, 0.78);
  const cuero = [52, 94, 66];
  const out = [];
  // Los dos pedestales de cajones y el hueco de las rodillas
  for (const x0 of [0.06, 1.38]) {
    out.push(B(x0, 0.08, 0, x0 + 0.56, 0.92, 1.1, T), B(x0 - 0.02, 0.06, 0, x0 + 0.58, 0.94, 0.08, osc));
    for (const z of [0.14, 0.46, 0.78]) out.push(B(x0 + 0.04, 0.92, z, x0 + 0.52, 0.94, z + 0.28, claro), B(x0 + 0.22, 0.94, z + 0.11, x0 + 0.34, 0.97, z + 0.16, LATON));
  }
  out.push(B(0.62, 0.1, 0.0, 1.38, 0.14, 1.1, osc), B(0.62, 0.84, 0.94, 1.38, 0.92, 1.1, T), B(0.94, 0.92, 0.98, 1.06, 0.95, 1.04, LATON));
  // El tablero, con el cuero verde de escribir y su filete dorado
  out.push(B(0.02, 0.04, 1.1, 1.98, 0.97, 1.22, claro), B(0.14, 0.44, 1.22, 1.86, 0.92, 1.224, cuero, P));
  out.push(B(0.16, 0.46, 1.224, 1.84, 0.475, 1.226, LATON, P), B(0.16, 0.885, 1.224, 1.84, 0.9, 1.226, LATON, P));
  // El cuerpo de arriba: los costados en curva (la persiana baja por ellos) y el sombrerete
  for (const x0 of [0.04, 1.86]) {
    out.push(B(x0, 0.04, 1.22, x0 + 0.1, 0.44, 1.5, T));
    out.push(B(x0, 0.04, 1.5, x0 + 0.1, 0.4, 1.9, T), B(x0, 0.04, 1.9, x0 + 0.1, 0.34, 2.14, T), B(x0, 0.04, 2.14, x0 + 0.1, 0.28, 2.3, T));
  }
  out.push(B(0.02, 0.02, 2.3, 1.98, 0.3, 2.4, claro), B(0.0, 0.0, 2.4, 2.0, 0.32, 2.44, osc));
  // La persiana subida: sus listones asoman arriba, enrollados
  for (let k = 0; k < 4; k += 1) out.push(B(0.14, 0.2 + k * 0.025, 2.16 + k * 0.035, 1.86, 0.3 + k * 0.025, 2.2 + k * 0.035, k % 2 ? shade(T, 0.9) : T));
  // Los casilleros: el fondo, la balda y los separadores
  out.push(B(0.14, 0.04, 1.22, 1.86, 0.08, 2.3, osc));
  out.push(B(0.14, 0.08, 1.62, 1.86, 0.38, 1.66, T));
  for (const x of [0.5, 0.84, 1.16, 1.5]) out.push(B(x, 0.08, 1.66, x + 0.03, 0.36, 2.16, T));
  // Abajo, los cajoncitos de los lados y el hueco del centro
  for (const x0 of [0.16, 1.5]) for (const z of [1.24, 1.43]) out.push(B(x0, 0.32, z, x0 + 0.34, 0.38, z + 0.17, claro), B(x0 + 0.15, 0.38, z + 0.07, x0 + 0.19, 0.4, z + 0.11, LATON, P));
  // Lo que hay en los casilleros: cartas, sobres, un mazo atado con su cinta roja, el tintero y la pluma
  out.push(B(0.18, 0.12, 1.66, 0.46, 0.3, 1.96, PAPEL, P), B(0.2, 0.14, 1.66, 0.44, 0.32, 1.86, shade(PAPEL, 0.9), P));
  out.push(B(0.56, 0.12, 1.66, 0.8, 0.28, 1.78, [222, 206, 166]), B(0.56, 0.12, 1.78, 0.8, 0.28, 1.88, [232, 220, 186]), B(0.66, 0.11, 1.66, 0.7, 0.29, 1.89, ROJO, P));
  out.push(B(0.9, 0.12, 1.66, 1.1, 0.32, 2.06, [140, 60, 50]), B(0.92, 0.32, 1.7, 1.08, 0.33, 2.02, [170, 140, 70], P));
  out.push(B(1.22, 0.16, 1.66, 1.32, 0.26, 1.74, [40, 44, 60]), B(1.25, 0.19, 1.74, 1.29, 0.23, 1.78, [40, 44, 60]), B(1.34, 0.2, 1.7, 1.36, 0.22, 2.02, PAPEL, P));
  out.push(B(1.56, 0.12, 1.66, 1.82, 0.3, 1.72, [196, 170, 120]), B(1.58, 0.12, 1.72, 1.8, 0.3, 1.78, [120, 90, 60]), B(1.57, 0.12, 1.78, 1.81, 0.3, 1.84, [86, 110, 140]));
  out.push(B(0.7, 0.12, 1.26, 1.3, 0.3, 1.32, [222, 206, 166]), B(0.72, 0.12, 1.32, 1.28, 0.3, 1.36, PAPEL, P));
  return out;
};

S['maquina-escribir'] = (T) => {
  const osc = shade(T, 0.7);
  const tecla = [236, 230, 214];
  const out = [
    // La base y el cuerpo, que sube en escalones hacia atrás
    B(0.14, 0.42, 0, 0.86, 0.98, 0.06, osc),
    B(0.16, 0.44, 0.06, 0.84, 0.96, 0.16, T),
    B(0.18, 0.44, 0.16, 0.82, 0.74, 0.26, T),
    B(0.2, 0.44, 0.26, 0.8, 0.64, 0.36, T),
    // El filo de cromo y la barra espaciadora
    B(0.16, 0.955, 0.12, 0.84, 0.965, 0.14, PLATA, P),
    B(0.32, 0.9, 0.16, 0.68, 0.94, 0.18, tecla),
  ];
  // Las teclas redondas, en tres filas que suben
  for (const [k, [y, z]] of [
    [0.8, 0.16],
    [0.72, 0.2],
    [0.64, 0.26],
  ].entries())
    for (let i = 0; i < 7; i += 1) {
      const x = 0.23 + i * 0.08 + (k % 2) * 0.04;
      if (x > 0.76) break;
      out.push(B(x, y, z, x + 0.05, y + 0.05, z + 0.03, osc), B(x + 0.008, y + 0.008, z + 0.03, x + 0.042, y + 0.042, z + 0.034, tecla, P));
    }
  // La cesta de los tipos, en abanico, y el rodillo negro con sus mandos
  out.push(B(0.32, 0.6, 0.36, 0.68, 0.66, 0.4, shade(T, 0.5)));
  for (let x = 0.34; x < 0.66; x += 0.04) out.push(B(x, 0.6, 0.4, x + 0.015, 0.64, 0.46, PLATA, P));
  out.push(B(0.1, 0.48, 0.4, 0.9, 0.58, 0.5, [30, 28, 32]), B(0.04, 0.5, 0.42, 0.1, 0.56, 0.48, osc), B(0.9, 0.5, 0.42, 0.96, 0.56, 0.48, osc));
  // La palanca de volver el carro, de cromo
  out.push(B(0.06, 0.54, 0.5, 0.09, 0.57, 0.58, PLATA), B(0.06, 0.57, 0.56, 0.09, 0.7, 0.59, PLATA));
  // La hoja metida, con sus primeras líneas escritas
  out.push(B(0.3, 0.5, 0.5, 0.7, 0.52, 0.9, PAPEL, P));
  for (const [k, ancho] of [0.32, 0.36, 0.3, 0.2].entries()) out.push(B(0.34, 0.52, 0.82 - k * 0.05, 0.34 + ancho, 0.524, 0.835 - k * 0.05, shade(TINTA, 1.6), P));
  return out;
};

S['lampara-banquero'] = (T) => {
  const out = [
    // El pie de latón en dos escalones, el tallo y el brazo que sostiene la pantalla
    B(0.28, 0.5, 0, 0.72, 0.86, 0.05, LATON),
    B(0.32, 0.54, 0.05, 0.68, 0.82, 0.1, LATON_CLARO),
    B(0.475, 0.65, 0.1, 0.525, 0.7, 0.6, LATON),
    B(0.46, 0.64, 0.3, 0.54, 0.71, 0.34, LATON_CLARO),
    B(0.22, 0.65, 0.58, 0.78, 0.7, 0.62, LATON),
    // La bombilla encendida bajo la pantalla
    B(0.26, 0.6, 0.6, 0.74, 0.76, 0.62, BOMBILLA, G),
    // La pantalla de cristal verde, en media caña, con su brillo arriba y el canto claro
    B(0.18, 0.54, 0.62, 0.82, 0.82, 0.68, T),
    B(0.2, 0.56, 0.68, 0.8, 0.8, 0.74, T),
    B(0.24, 0.6, 0.74, 0.76, 0.76, 0.78, T),
    B(0.26, 0.64, 0.78, 0.74, 0.72, 0.8, shade(T, 1.3), P),
    B(0.18, 0.54, 0.62, 0.82, 0.55, 0.64, [244, 232, 196], P),
    B(0.18, 0.81, 0.62, 0.82, 0.82, 0.64, [244, 232, 196], P),
    // La cadenita de encender, con su bellota
    B(0.62, 0.78, 0.4, 0.628, 0.786, 0.62, LATON, P),
    B(0.61, 0.77, 0.36, 0.638, 0.796, 0.4, LATON_CLARO, P),
  ];
  // El brillo del cristal, una raya clara de lado a lado
  out.push(B(0.22, 0.82, 0.66, 0.78, 0.823, 0.67, shade(T, 1.6), P));
  return out;
};

S['corcho-ideas'] = (T) => {
  const out = [
    // El marco de madera y el corcho, con su grano
    B(0.08, 0, 1.46, 1.92, 0.06, 2.66, T),
    B(0.14, 0, 1.52, 1.86, 0.08, 2.6, CORCHO, P),
  ];
  for (let k = 0; k < 70; k += 1) {
    const x = 0.16 + hash(k, 7) * 1.66;
    const z = 1.54 + hash(k, 9) * 1.03;
    out.push(B(x, 0.08, z, x + 0.025, 0.083, z + 0.025, hash(k, 11) > 0.5 ? shade(CORCHO, 0.78) : shade(CORCHO, 1.14), P));
  }
  // Las fichas: una foto de una casa junto al mar, fichas rayadas, un recorte de mapa, una nota amarilla y un billete de tren
  const ficha = (x0, z0, x1, z1, c, y = 0.09) => B(x0, 0.08, z0, x1, y, z1, c, P);
  out.push(ficha(0.24, 2.1, 0.62, 2.5, PAPEL), ficha(0.28, 2.18, 0.58, 2.46, [120, 160, 190], 0.092), ficha(0.28, 2.18, 0.58, 2.26, [90, 128, 150], 0.094));
  out.push(B(0.36, 0.08, 2.26, 0.48, 0.095, 2.36, [236, 226, 200], P), B(0.34, 0.08, 2.36, 0.5, 0.096, 2.4, ROJO, P));
  out.push(ficha(0.84, 2.26, 1.2, 2.52, [246, 240, 226]));
  for (let k = 0; k < 4; k += 1) out.push(B(0.88, 0.09, 2.3 + k * 0.05, 1.16, 0.092, 2.31 + k * 0.05, [150, 170, 200], P));
  out.push(B(0.88, 0.09, 2.45, 1.08, 0.094, 2.465, shade(TINTA, 1.4), P));
  out.push(ficha(1.38, 2.06, 1.78, 2.44, [226, 212, 170]));
  for (const [x0, z0, x1, z1] of [
    [1.42, 2.1, 1.6, 2.14],
    [1.5, 2.14, 1.54, 2.36],
    [1.54, 2.28, 1.74, 2.32],
  ])
    out.push(B(x0, 0.09, z0, x1, 0.093, z1, [120, 150, 110], P));
  out.push(B(1.62, 0.09, 2.2, 1.66, 0.095, 2.24, ROJO, P));
  out.push(ficha(0.3, 1.62, 0.64, 1.92, [246, 220, 110]));
  for (let k = 0; k < 3; k += 1) out.push(B(0.34, 0.09, 1.82 - k * 0.06, 0.58, 0.093, 1.835 - k * 0.06, shade(TINTA, 1.6), P));
  out.push(ficha(0.9, 1.66, 1.3, 1.96, [246, 240, 226]));
  for (let k = 0; k < 4; k += 1) out.push(B(0.94, 0.09, 1.7 + k * 0.05, 1.24, 0.092, 1.71 + k * 0.05, [150, 170, 200], P));
  out.push(ficha(1.46, 1.62, 1.76, 1.82, [214, 186, 150]), B(1.5, 0.09, 1.7, 1.72, 0.093, 1.73, [140, 70, 50], P));
  // Las chinchetas y los hilos rojos que lo unen todo
  const puntos = [
    [0.43, 2.48, ROJO],
    [1.02, 2.5, [70, 110, 170]],
    [1.58, 2.42, [214, 164, 72]],
    [0.47, 1.9, ROJO],
    [1.1, 1.94, [86, 122, 78]],
    [1.61, 1.8, ROJO],
  ];
  out.push(...hilo(0.43, 2.48, 1.1, 1.94), ...hilo(1.02, 2.5, 1.58, 2.42), ...hilo(0.47, 1.9, 1.1, 1.94), ...hilo(1.1, 1.94, 1.61, 1.8), ...hilo(1.58, 2.42, 1.61, 1.8));
  for (const [x, z, c] of puntos) out.push(...chincheta(x, z, c));
  return out;
};

S['papelera-mimbre'] = (T) => {
  const out = [];
  // El cesto: aros de mimbre trenzado que se abren hacia arriba, con las varillas a la vista
  for (let k = 0; k < 10; k += 1) {
    const z0 = 0.02 + k * 0.066;
    const r = 0.27 + k * 0.007;
    out.push(...disco(0.48, 0.5, r, z0, z0 + 0.066, k % 2 ? shade(T, 0.86) : T, 9));
  }
  out.push(...disco(0.48, 0.5, 0.26, 0, 0.03, shade(T, 0.66), 9));
  for (let k = 0; k < 9; k += 1) {
    const a = (k / 9) * Math.PI + 0.1;
    const x = 0.48 + Math.cos(a) * 0.3;
    const y = 0.5 + Math.sin(a) * 0.3;
    out.push(B(x - 0.014, y - 0.014, 0.02, x + 0.014, y + 0.014, 0.68, shade(T, 0.62), P));
  }
  // El borde, una trenza más gruesa
  out.push(...disco(0.48, 0.5, 0.35, 0.68, 0.72, shade(T, 1.12), 9));
  // Los borradores arrugados que asoman, y uno que no acertó y se quedó en el suelo
  out.push(...arrugado(0.4, 0.46, 0.6, 0.12, 3), ...arrugado(0.58, 0.56, 0.62, 0.11, 8), ...arrugado(0.5, 0.36, 0.64, 0.1, 13));
  out.push(...arrugado(0.86, 0.88, 0, 0.09, 21));
  return out;
};
