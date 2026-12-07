// Las dos parejas de estantería y mesita de otros mundos (Francisco, 7-12-2026: «dos variantes más para estanteria y mesita que
// fuesen insipirada una en anime y otra en fantasia»). Del género, solo el ambiente: ni personajes ni obras concretas.
// - Anime: el kotatsu de las tardes de invierno y la estantería de un santuario en primavera.
// - Fantasía: la mesa de raíces y runas y la librería que crece dentro de un árbol viejo.
// Las baldas por dentro son las de siempre (variantesComun.js): tus libros caben igual y nada las tapa por delante.
import { B, BALDAS, CREMA, DORADO, G, LATON, P, cuerpo, hash, mezcla, relleno, shade } from './variantesComun.js';

const PETALO = [[246, 190, 204], [238, 164, 186], [252, 216, 224], [226, 138, 168]];
const LACA = [40, 34, 38];
const ROJO = [188, 58, 46];
/** Nada pasa del techo del cuarto (4,2). */
const TECHO = 4.17;

/** Una rama o una raíz: cubos que siguen unos puntos, cada vez más finos. */
function rama(puntos, g0, g1, color) {
  const out = [];
  const total = puntos.length - 1;
  for (let i = 0; i < total; i += 1) {
    const [a, b] = [puntos[i], puntos[i + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.045));
    for (let k = 0; k <= n; k += 1) {
      const g = g0 + ((g1 - g0) * (i + k / n)) / total;
      const [x, y, z] = a.map((v, e) => v + ((b[e] - v) * k) / n);
      out.push(B(x - g, Math.max(0, y - g), Math.max(0, z - g), x + g, y + g, Math.min(TECHO, z + g), shade(color, 0.88 + hash(k + i * 31, 5) * 0.26)));
    }
  }
  return out;
}

/** Un ramillete alrededor de un punto: cubitos repartidos en una bola. `color(h, k)`, según la altura (de -1 a 1). */
function ramillete(x, y, z, r, n, semilla, [t0, t1], color) {
  const out = [];
  for (let k = 0; k < n; k += 1) {
    const g = hash(k, semilla) * Math.PI * 2;
    const h = hash(k, semilla + 1) * 2 - 1;
    const lejos = r * (0.42 + hash(k, semilla + 2) * 0.6);
    const ancho = Math.sqrt(1 - h * h) * lejos;
    const t = t0 + hash(k, semilla + 3) * (t1 - t0);
    const [a, b, c] = [x + Math.cos(g) * ancho, Math.max(t, y + Math.sin(g) * ancho), Math.min(TECHO - t, z + h * lejos * 0.82)];
    out.push(B(a - t, b - t, c - t * 0.8, a + t, b + t, c + t * 0.8, color(h, k), P));
  }
  return out;
}
const flores = (x, y, z, r, n, semilla) => ramillete(x, y, z, r, n, semilla, [0.02, 0.044], (h, k) => (h > 0.3 ? PETALO[(k % 2) * 2] : h < -0.4 ? PETALO[3] : PETALO[1]));
const hojas = (x, y, z, r, n, T, semilla) => ramillete(x, y, z, r, n, semilla, [0.026, 0.056], (h, k) => shade(T, 0.76 + (h + 1) * 0.2 + hash(k, semilla + 4) * 0.2));

// ── Anime: el kotatsu ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** El estampado del edredón, en píxeles: flores de cerezo al tresbolillo sobre un acolchado en rombos. 0 a 3 (fondo, pespunte, flor y centro). */
const FLOR = ['01010', '11111', '01310', '11111', '01010'];
function estampado(i, j) {
  for (const [di, dj] of [[0, 0], [8, 9]]) {
    const a = (((i + di) % 16) + 16) % 16;
    const b = (((j + dj) % 18) + 18) % 18;
    if (a < 5 && b < 5 && FLOR[4 - b][a] !== '0') return FLOR[4 - b][a] === '3' ? 3 : 2;
  }
  return (i + j) % 8 === 0 || (((i - j) % 8) + 8) % 8 === 0 ? 1 : 0;
}

/** Kotatsu: el tablero, el edredón que cae con sus pliegues y alguien durmiendo al calor. */
export function kotatsu(T) {
  const telas = [T, shade(T, 0.8), mezcla(PETALO[2], CREMA, 0.4), DORADO];
  const tabla = [156, 104, 62];
  const out = [B(0.16, 0.14, 0.02, 1.84, 0.86, 0.6, shade(T, 0.6))];
  // El edredón: en tiras, con los pliegues marcados y más vuelo cuanto más abajo
  const ALTO = 0.585;
  const NZ = 18;
  const PX = 0.03;
  const tono = (i, j, pliegue) => shade(j < 1 ? CREMA : j < 2 ? shade(T, 0.66) : telas[estampado(i, j - 4)], 0.92 + pliegue * 0.09);
  // Por donde asoma el gato, el edredón hace un hueco
  const hueco = (x, z) => x > 1.24 && x < 1.64 && z < 0.235 - ((x - 1.44) / 0.2) ** 2 * 0.06;
  for (let j = 0; j < NZ; j += 1) {
    const z0 = (ALTO * j) / NZ;
    const z1 = (ALTO * (j + 1)) / NZ;
    const cae = 1 - (j + 0.5) / NZ;
    const vuelo = 0.02 + 0.11 * cae ** 0.8;
    for (let i = 0; i < 72; i += 1) {
      const x = -0.08 + i * PX;
      if (x < 0.1 - vuelo || x + PX > 1.9 + vuelo) continue;
      const pliegue = Math.sin(x * 11.5) * 0.6 + Math.sin(x * 5 + 2) * 0.4;
      const fuera = vuelo + pliegue * 0.022 * cae;
      const c = tono(i, j, pliegue);
      if (!hueco(x + PX / 2, (z0 + z1) / 2)) out.push(B(x, 0.8, z0, x + PX, 0.93 + fuera, z1, c, P));
      out.push(B(x, Math.max(0, 0.07 - fuera * 0.6), z0, x + PX, 0.2, z1, c, P));
    }
    for (let i = 0; i < 32; i += 1) {
      const y = 0.01 + i * PX;
      const pliegue = Math.sin(y * 12 + 1) * 0.7;
      const fuera = vuelo + pliegue * 0.02 * cae;
      const c = shade(tono(i + 5, j, pliegue), 0.94);
      out.push(B(0.1 - fuera, y, z0, 0.22, y + PX, z1, c, P), B(1.78, y, z0, 1.9 + fuera, y + PX, z1, c, P));
    }
  }
  // El calorcito de dentro, y el gato que se ha quedado dormido asomado
  const gato = [168, 160, 158];
  const raya = [112, 104, 108];
  const blanco = [242, 238, 232];
  out.push(B(1.22, 0.8, 0, 1.66, 0.86, 0.24, [206, 92, 40], G), B(1.27, 0.86, 0, 1.61, 0.87, 0.16, [255, 168, 84], G));
  out.push(B(1.31, 0.86, 0, 1.57, 1.04, 0.12, gato), B(1.335, 0.98, 0.025, 1.545, 1.16, 0.175, gato), B(1.35, 0.99, 0.175, 1.53, 1.14, 0.19, shade(gato, 1.06)));
  for (const x of [1.345, 1.475]) out.push(B(x, 1.02, 0.18, x + 0.06, 1.08, 0.212, gato), B(x + 0.015, 1.02, 0.212, x + 0.045, 1.07, 0.232, raya), B(x + 0.018, 1.08, 0.184, x + 0.042, 1.083, 0.208, [226, 168, 168], P));
  for (const x of [1.405, 1.435, 1.465]) out.push(B(x - 0.006, 1.0, 0.19, x + 0.01, 1.145, 0.193, raya, P), B(x - 0.006, 1.16, 0.135, x + 0.01, 1.163, 0.175, raya, P));
  out.push(B(1.39, 1.16, 0.025, 1.49, 1.18, 0.085, blanco), B(1.428, 1.18, 0.066, 1.452, 1.185, 0.082, [214, 130, 130], P));
  for (const [x, s] of [[1.375, -1], [1.505, 1]]) out.push(B(x - 0.02, 1.16, 0.092, x + 0.02, 1.163, 0.1, LACA, P), B(x + s * 0.02 - 0.006, 1.16, 0.1, x + s * 0.02 + 0.006, 1.163, 0.108, LACA, P));
  for (const x of [1.33, 1.47]) out.push(B(x, 1.1, 0, x + 0.08, 1.22, 0.035, blanco));
  // El tablero, de esquinas suaves, con veta larga y una flor de cerezo de taracea
  out.push(B(0.06, 0.03, 0.585, 1.94, 0.97, 0.605, shade(T, 0.82)), B(0.1, 0.05, 0.605, 1.9, 0.95, 0.64, shade(tabla, 0.74)));
  out.push(B(0.04, 0.05, 0.64, 1.96, 0.95, 0.698, tabla), B(0.08, 0.02, 0.64, 1.92, 0.98, 0.698, tabla));
  for (let k = 0; k < 15; k += 1) out.push(B(0.08, 0.05 + k * 0.06, 0.698, 1.92, 0.11 + k * 0.06, 0.7, shade(tabla, 0.96 + hash(k, 3) * 0.16)));
  for (let k = 0; k < 22; k += 1) {
    const x = 0.1 + hash(k, 21) * 1.4;
    const y = 0.06 + hash(k, 22) * 0.86;
    out.push(B(x, y, 0.7, x + 0.12 + hash(k, 23) * 0.28, y + 0.008, 0.7008, shade(tabla, 0.8), P));
  }
  for (let k = 0; k < 5; k += 1) {
    const g = (k / 5) * Math.PI * 2 + 0.3;
    const [x, y] = [1.16 + Math.cos(g) * 0.052, 0.78 + Math.sin(g) * 0.052];
    out.push(B(x - 0.03, y - 0.03, 0.7, x + 0.03, y + 0.03, 0.7012, PETALO[k % 2], P));
  }
  out.push(B(1.14, 0.76, 0.7, 1.18, 0.8, 0.7018, DORADO, P));
  // El cuenco de mandarinas, en la esquina del fondo
  const [mx, my] = [1.74, 0.24];
  const disco = (r, z0, z1, c, e) => out.push(B(mx - r, my - r * 0.7, z0, mx + r, my + r * 0.7, z1, c, e), B(mx - r * 0.7, my - r, z0, mx + r * 0.7, my + r, z1, c, e));
  disco(0.06, 0.7, 0.715, LACA);
  disco(0.095, 0.715, 0.735, LACA);
  disco(0.12, 0.735, 0.757, LACA);
  disco(0.123, 0.757, 0.767, ROJO, P);
  for (const [dx, dy, z] of [[-0.05, 0.035, 0.755], [0.055, 0.03, 0.755], [0, -0.05, 0.755], [0.005, 0.01, 0.81]]) {
    const [x, y] = [mx + dx, my + dy];
    out.push(B(x - 0.045, y - 0.032, z, x + 0.045, y + 0.032, z + 0.066, [236, 142, 46], P), B(x - 0.032, y - 0.045, z, x + 0.032, y + 0.045, z + 0.066, [240, 152, 54], P));
    out.push(B(x - 0.028, y - 0.028, z + 0.066, x + 0.028, y + 0.028, z + 0.076, [246, 168, 72], P), B(x - 0.012, y - 0.012, z + 0.076, x + 0.012, y + 0.012, z + 0.084, [86, 128, 66], P));
  }
  return out;
}

// ── Anime: la estantería del santuario en flor ───────────────────────────────────────────────────────────────────────────────

/** Un torii que enmarca las baldas, con el papel de los biombos encendido detrás de los libros y un cerezo que sube por el costado. */
export function estanteriaSantuario(T) {
  const cedro = [142, 96, 60];
  const liston = [96, 62, 42];
  const claro = shade(T, 1.2);
  const piedra = [146, 144, 142];
  const out = cuerpo(cedro, { fondo: [92, 62, 42], canto: [186, 138, 90] });
  // Detrás de los libros, papel con luz y su retícula de listones
  for (const [z0, z1] of [[0.14, 1.1], [1.24, 2.2], [2.34, 3.26]]) {
    out.push(B(0.14, 0.14, z0, 1.86, 0.146, z1, [226, 184, 124], G));
    for (let k = 1; k < 8; k += 1) out.push(B(0.13 + k * 0.215, 0.146, z0, 0.15 + k * 0.215, 0.16, z1, liston, P));
    for (let k = 1; k < 4; k += 1) out.push(B(0.14, 0.146, z0 + ((z1 - z0) * k) / 4 - 0.009, 1.86, 0.158, z0 + ((z1 - z0) * k) / 4 + 0.009, liston, P));
  }
  // Los costados, biombos de papel
  for (const [a, b, c, d] of [[-0.012, 0, -0.026, -0.012], [2, 2.012, 2.012, 2.026]]) {
    out.push(B(a, 0.1, 0.3, b, 0.9, 3.16, [232, 220, 192], P));
    for (const y of [0.08, 0.28, 0.49, 0.7, 0.9]) out.push(B(c, y - 0.012, 0.28, d, y + 0.012, 3.18, liston, P));
    for (let k = 0; k <= 9; k += 1) out.push(B(c, 0.08, 0.28 + k * 0.32, d, 0.92, 0.302 + k * 0.32, liston, P));
    out.push(B(c, 0.07, 0.28, d, 0.93, 0.86, shade(cedro, 0.86)));
  }
  // Los escalones de piedra, con su musgo
  out.push(B(-0.1, 0, 0, 2.1, 1.2, 0.05, shade(piedra, 0.86)), B(-0.07, 0, 0.05, 2.07, 1.15, 0.1, piedra), B(-0.05, 0, 0.1, 2.05, 1.06, 0.13, shade(piedra, 1.1)));
  for (const [x, w] of [[0.34, 0.16], [1.02, 0.1], [1.5, 0.2]]) out.push(B(x, 1.15, 0.052, x + w, 1.153, 0.075, [112, 132, 86], P));
  // Las columnas del torii, redondeadas, con su basa negra
  for (const x of [0.035, 1.965]) {
    out.push(B(x - 0.085, 0.98, 0.1, x + 0.085, 1.1, 0.4, LACA), B(x - 0.06, 0.96, 0.1, x + 0.06, 1.125, 0.4, shade(LACA, 1.2)), B(x - 0.09, 0.97, 0.385, x + 0.09, 1.13, 0.41, DORADO, P));
    out.push(B(x - 0.07, 0.99, 0.41, x + 0.07, 1.09, 3.98, shade(T, 0.92)), B(x - 0.045, 0.97, 0.41, x + 0.045, 1.115, 3.98, T), B(x - 0.03, 1.115, 0.41, x - 0.01, 1.117, 3.98, claro, P));
  }
  // La viga de abajo, a la altura del tablero de arriba: pasa las columnas y lleva sus cuñas negras
  out.push(B(-0.2, 1.0, 3.25, 2.2, 1.09, 3.41, T), B(-0.2, 1.09, 3.385, 2.2, 1.096, 3.41, claro, P), B(-0.215, 0.995, 3.24, -0.18, 1.1, 3.42, LACA), B(2.18, 0.995, 3.24, 2.215, 1.1, 3.42, LACA));
  for (const x of [-0.085, 0.115, 1.845, 2.045]) out.push(B(x, 0.985, 3.41, x + 0.04, 1.115, 3.445, LACA));
  out.push(B(0, 0, 3.4, 2, 1, 3.405, shade(cedro, 1.1)));
  // El dintel: la viga roja y el tejadillo negro, que se levantan en las puntas
  for (let i = 0; i < 65; i += 1) {
    const x = -0.3 + i * 0.04;
    const u = Math.abs(x + 0.02 - 1) / 1.3;
    const z = 3.975 + 0.062 * u ** 3;
    if (u < 0.94) out.push(B(x, 0.96, z, x + 0.04, 1.12, z + 0.065, T), B(x, 1.12, z + 0.05, x + 0.04, 1.126, z + 0.065, claro, P));
    out.push(B(x, 0.92, z + 0.065, x + 0.04, 1.16, z + 0.1, shade(T, 0.84)), B(x, 0.88, z + 0.1, x + 0.04, 1.2, z + 0.13, LACA), B(x, 1.2, z + 0.1, x + 0.04, 1.206, z + 0.112, DORADO, P));
  }
  // La placa del centro: un libro abierto en oro
  out.push(B(0.87, 1.12, 3.93, 1.13, 1.15, 4.1, LACA), B(0.885, 1.15, 3.945, 1.115, 1.156, 4.085, shade(T, 0.7), P), B(0.993, 1.156, 3.975, 1.007, 1.16, 4.045, LATON, P));
  for (const x of [0.915, 1.007]) out.push(B(x, 1.156, 3.985, x + 0.078, 1.162, 4.055, DORADO, P), B(x + 0.014, 1.162, 4.02, x + 0.064, 1.164, 4.03, shade(T, 0.7), P));
  // La cuerda de paja, con sus papeles en zigzag
  for (let k = 0; k < 44; k += 1) {
    const u = (k + 0.5) / 44;
    const panza = 1 - (u * 2 - 1) ** 2;
    const x = 0.13 + u * 1.74;
    const z = 3.34 - 0.07 * panza;
    const g = 0.019 + 0.014 * panza;
    out.push(B(x - 0.021, 1.096, z - g, x + 0.021, 1.096 + g * 1.7, z + g, k % 2 ? [214, 186, 122] : [182, 150, 92], P));
  }
  for (const x of [0.5, 1, 1.5]) for (let k = 0; k < 4; k += 1) out.push(B(x - 0.03 + (k % 2) * 0.022, 1.12 + k * 0.004, 3.215 - k * 0.026, x + 0.008 + (k % 2) * 0.022, 1.126 + k * 0.004, 3.245 - k * 0.026, [250, 248, 240], P));
  // Los farolillos, colgados por delante de las columnas
  for (const x of [0.035, 1.965]) {
    out.push(B(x - 0.006, 1.17, 3.2, x + 0.006, 1.182, 3.3, LACA, P), B(x - 0.006, 1.09, 3.29, x + 0.006, 1.182, 3.302, LACA, P));
    out.push(B(x - 0.045, 1.13, 3.175, x + 0.045, 1.22, 3.2, LACA), B(x - 0.045, 1.13, 2.86, x + 0.045, 1.22, 2.885, LACA));
    for (let k = 0; k < 10; k += 1) {
      const r = 0.05 + 0.042 * Math.sin(((k + 0.5) / 10) * Math.PI) ** 0.7;
      const z = 2.885 + k * 0.029;
      const c = k % 2 ? [255, 206, 136] : [250, 186, 108];
      out.push(B(x - r, 1.175 - r * 0.7, z, x + r, 1.175 + r * 0.7, z + 0.029, c, G), B(x - r * 0.7, 1.175 - r, z, x + r * 0.7, 1.175 + r, z + 0.029, c, G));
    }
    out.push(B(x - 0.03, 1.266, 2.99, x + 0.03, 1.27, 3.07, ROJO, P), B(x - 0.008, 1.168, 2.78, x + 0.008, 1.182, 2.86, ROJO, P));
  }
  // El cerezo: sube por el costado, asoma por detrás y cae en flor sobre el dintel
  const corteza = [88, 62, 56];
  out.push(...rama([[-0.12, 0.34, 0.02], [-0.1, 0.4, 0.9], [-0.13, 0.5, 1.7], [-0.09, 0.42, 2.6], [-0.12, 0.3, 3.3], [0.04, 0.16, 3.75], [0.5, 0.1, 3.98]], 0.062, 0.028, corteza));
  out.push(...rama([[-0.13, 0.5, 1.7], [-0.16, 0.8, 2.1], [-0.15, 0.95, 2.4]], 0.03, 0.014, corteza), ...rama([[-0.1, 0.4, 2.8], [-0.17, 0.7, 3.2], [-0.16, 0.98, 3.6]], 0.03, 0.016, corteza));
  out.push(...rama([[0.5, 0.1, 3.98], [1.1, 0.08, 3.9], [1.7, 0.12, 3.98]], 0.028, 0.012, corteza));
  const RAMILLETES = [[-0.15, 0.95, 2.42, 0.13, 30], [-0.14, 0.72, 2.12, 0.09, 16], [-0.17, 0.98, 3.64, 0.17, 46], [-0.1, 0.55, 3.5, 0.17, 40], [0.06, 0.22, 3.86, 0.19, 46], [0.42, 0.12, 4.0, 0.15, 34], [0.82, 0.09, 3.96, 0.1, 18], [1.28, 0.09, 3.92, 0.1, 20], [1.72, 0.13, 3.96, 0.17, 42], [1.9, 0.3, 3.84, 0.12, 22], [0.06, 1.16, 4.04, 0.12, 26], [0.3, 1.18, 4.09, 0.07, 12]];
  for (const [k, [x, y, z, r, n]] of RAMILLETES.entries()) out.push(...flores(x, y, z, r, n, k * 9 + 2));
  // Pétalos caídos: en los escalones, en el tablero de arriba y en alguna balda
  for (let k = 0; k < 26; k += 1) {
    const x = 0.06 + hash(k, 61) ** 1.5 * 1.84;
    const y = k % 2 ? 1.07 + hash(k, 62) * 0.05 : 0.3 + hash(k, 63) * 0.6;
    const z = k % 2 ? 0.1 : 3.405;
    out.push(B(x, y, z, x + 0.028, y + 0.02, z + 0.004, PETALO[k % 3], P));
  }
  for (const [x, z] of [[0.24, 1.24], [0.33, 1.24], [1.7, 2.34], [0.2, 2.34], [1.2, 0.14]]) out.push(B(x, 0.95, z, x + 0.028, 0.975, z + 0.004, PETALO[1], P));
  // La campanilla de viento, en el hueco de arriba
  out.push(B(1.7, 1.0, 3.86, 1.706, 1.006, 3.98, LACA, P), B(1.665, 0.965, 3.83, 1.741, 1.041, 3.86, [150, 206, 222], P), B(1.65, 0.95, 3.765, 1.756, 1.056, 3.83, [176, 222, 234], P), B(1.645, 0.945, 3.765, 1.761, 1.061, 3.777, [92, 152, 186], P));
  out.push(B(1.69, 1.056, 3.785, 1.716, 1.06, 3.81, [226, 96, 96], P), B(1.7, 1.0, 3.7, 1.706, 1.006, 3.765, LACA, P), B(1.68, 1.0, 3.56, 1.726, 1.005, 3.7, [250, 244, 228], P), B(1.69, 1.005, 3.63, 1.716, 1.008, 3.66, PETALO[3], P));
  return [...out, ...relleno(5)];
}

// ── Fantasía: lo común ───────────────────────────────────────────────────────────────────────────────────────────────────────

const BRILLO = [112, 236, 214];
const BRILLO2 = [72, 190, 186];
const BLANCO_BRILLO = [196, 252, 236];
const VENTANA = [255, 214, 124];
const AMATISTA = [[126, 84, 178], [164, 116, 214], [206, 168, 240]];
const CORTEZA = [104, 76, 54];
const MUSGO = [[92, 126, 62], [116, 150, 74], [74, 104, 56]];
const SETA_ROJA = [198, 74, 58];
/** Runas inventadas, en 3 × 5. */
const RUNAS = ['101111010010010', '010111101010010', '110101110100100', '100110101011001', '111010010010111', '001011101110100', '010101010101010', '101101111001001'];

/** Pinta una runa: `pon(columna, fila desde abajo)` por cada píxel. */
function runa(k, pon) {
  const dibujo = RUNAS[k % RUNAS.length];
  for (let f = 0; f < 5; f += 1) for (let c = 0; c < 3; c += 1) if (dibujo[f * 3 + c] === '1') pon(c, 4 - f);
}

/** Un cristal en punta: tramos que se estrechan, con una cara clara. */
function cristal(x, y, r, alto) {
  const out = [];
  for (const [a, b, s] of [[0, 0.62, 1], [0.62, 0.8, 0.72], [0.8, 0.92, 0.44], [0.92, 1, 0.2]]) {
    out.push(B(x - r * s, y - r * s, alto * a, x + r * s, y + r * s, alto * b, AMATISTA[a ? 1 : 0], G), B(x - r * s * 0.5, y + r * s, alto * a, x + r * s * 0.1, y + r * s + 0.004, alto * b, AMATISTA[2], G));
  }
  return out;
}

/** Una setita: el pie y el sombrero en escalones, con motas. `luz`: de las que brillan. */
function seta(x, y, r, alto, color, luz = false) {
  const e = luz ? G : P;
  const [a, b, c] = [alto, alto + r * 0.5, alto + r * 0.85];
  return [
    B(x - r * 0.25, y - r * 0.25, 0, x + r * 0.25, y + r * 0.25, a, [226, 214, 188], P),
    B(x - r, y - r * 0.7, a, x + r, y + r * 0.7, b, color, e),
    B(x - r * 0.7, y - r, a, x + r * 0.7, y + r, b, color, e),
    B(x - r * 0.6, y - r * 0.6, b, x + r * 0.6, y + r * 0.6, c, shade(color, 1.14), e),
    B(x - r * 0.5, y + r, a + r * 0.12, x - r * 0.15, y + r + 0.004, a + r * 0.36, [246, 250, 240], P),
    B(x + r * 0.2, y + r, a + r * 0.2, x + r * 0.45, y + r + 0.004, a + r * 0.42, [246, 250, 240], P),
  ];
}

// ── Fantasía: la mesa de raíces y runas ──────────────────────────────────────────────────────────────────────────────────────

/** Una rodaja de árbol viejo, partida por un río de luz, con su círculo de runas y lo que crece entre las raíces. */
export function mesaRaices(T) {
  const corteza = mezcla(CORTEZA, T, 0.25);
  const out = [];
  const PASO = 0.04;
  const borde = (x, s) => 0.49 * Math.sqrt(Math.max(0, 1 - (Math.abs(x - 1) / 0.98) ** 4)) - 0.03 * (0.5 + 0.5 * Math.sin(x * 9 + s * 2)) - 0.015 * hash(Math.round(x * 25), s);
  const rio = (y) => 1.04 + Math.sin(y * 5 + 0.6) * 0.07 + (y - 0.5) * 0.18;
  for (let i = 0; i < 49; i += 1) {
    const x = 0.02 + i * PASO;
    const [y0, y1] = [0.5 - borde(x + 0.02, 1), 0.5 + borde(x + 0.02, 2)];
    if (y1 - y0 < 0.1) continue;
    out.push(B(x, y0 + 0.02, 0.585, x + PASO, y1 - 0.02, 0.61, shade(corteza, 0.6)), B(x, y0 - 0.005, 0.61, x + PASO, y1 + 0.005 + hash(i, 72) * 0.012, 0.675, shade(corteza, 0.82 + hash(i, 71) * 0.34)), B(x, y0 + 0.012, 0.675, x + PASO, y1 - 0.012, 0.692, shade(T, 1.1)));
    // El tablero: los anillos del árbol alrededor del corazón, y el río que lo cruza
    const [a, b] = [y0 + 0.015, y1 - 0.015];
    const n = Math.max(1, Math.round((b - a) / PASO));
    for (let j = 0; j < n; j += 1) {
      const y = a + ((b - a) * j) / n;
      const yy = a + ((b - a) * (j + 1)) / n;
      const m = (y + yy) / 2;
      const cerca = Math.abs(x + 0.02 - rio(m)) < 0.14;
      // Junto al río, las teselas van a la mitad: la orilla sale curva
      for (const [x0, x1] of cerca ? [[x, x + PASO / 2], [x + PASO / 2, x + PASO]] : [[x, x + PASO]])
        for (const [v0, v1] of cerca ? [[y, m], [m, yy]] : [[y, yy]]) {
          const [cxx, cyy] = [(x0 + x1) / 2, (v0 + v1) / 2];
          const d = Math.abs(cxx - rio(cyy)) + Math.sin(cyy * 23) * 0.008;
          if (d < 0.066) {
            out.push(B(x0, v0, 0.69, x1, v1, 0.696, d > 0.045 ? BRILLO2 : hash(Math.round(cxx * 100), Math.round(cyy * 100)) > 0.8 || d < 0.01 ? BLANCO_BRILLO : BRILLO, G));
            continue;
          }
          const r = Math.hypot((cxx - 0.6) * 0.72, cyy - 0.46) + Math.sin(Math.atan2(cyy - 0.46, cxx - 0.62) * 3) * 0.018;
          out.push(B(x0, v0, 0.69, x1, v1, 0.7, shade(T, d < 0.085 ? 0.66 : r < 0.05 ? 0.66 : Math.floor(r * 24) % 2 ? 1.18 : 0.98), P));
        }
    }
    // Musgo por el canto
    if (Math.sin(x * 4.2 + 1) > 0.35) out.push(B(x, y1 - 0.02, 0.67 - hash(i, 91) * 0.06, x + PASO, y1 + 0.026, 0.699, MUSGO[i % 3], P));
  }
  // El río rebosa por el canto de delante, en hilos de distinto largo
  const yc = 0.5 + borde(rio(0.95), 2);
  for (let k = -3; k < 3; k += 1) out.push(B(rio(0.95) + k * 0.02, yc - 0.02, 0.6 - hash(k + 5, 44) * 0.1, rio(0.95) + (k + 1) * 0.02, yc + 0.03, 0.697, k === -3 || k === 2 ? BRILLO2 : BRILLO, G));
  // El círculo de runas, a la derecha del río
  const [cx, cy] = [1.5, 0.5];
  for (let k = 0; k < 64; k += 1) {
    const g = (k / 64) * Math.PI * 2;
    for (const r of [0.2, 0.33]) out.push(B(cx + Math.cos(g) * r - 0.007, cy + Math.sin(g) * r - 0.007, 0.7, cx + Math.cos(g) * r + 0.007, cy + Math.sin(g) * r + 0.007, 0.7012, r < 0.25 ? BRILLO2 : BRILLO, G));
  }
  for (let k = 0; k < 8; k += 1) {
    const g = (k / 8) * Math.PI * 2 + 0.2;
    const [x, y] = [cx + Math.cos(g) * 0.265 - 0.021, cy + Math.sin(g) * 0.265 + 0.035];
    runa(k, (i, j) => out.push(B(x + i * 0.014, y - (j + 1) * 0.014, 0.7, x + (i + 1) * 0.014, y - j * 0.014, 0.7014, BRILLO, G)));
  }
  // Las raíces: salen del corazón de la mesa y se abren hasta el suelo
  const PATAS = [
    [[0.7, 0.5, 0.55], [0.5, 0.62, 0.42], [0.36, 0.78, 0.2], [0.2, 0.9, 0.05], [0.08, 0.94, 0.03]],
    [[0.66, 0.46, 0.55], [0.46, 0.34, 0.4], [0.32, 0.22, 0.2], [0.14, 0.12, 0.04]],
    [[1.3, 0.5, 0.55], [1.5, 0.64, 0.42], [1.62, 0.8, 0.22], [1.8, 0.9, 0.05], [1.94, 0.93, 0.03]],
    [[1.34, 0.46, 0.55], [1.54, 0.34, 0.4], [1.7, 0.22, 0.2], [1.88, 0.12, 0.04]],
    [[0.8, 0.54, 0.55], [0.84, 0.66, 0.3], [0.72, 0.82, 0.1], [0.62, 0.96, 0.03]],
    [[1.2, 0.54, 0.55], [1.14, 0.68, 0.32], [1.26, 0.84, 0.1], [1.38, 0.97, 0.03]],
    [[0.74, 0.5, 0.54], [1, 0.46, 0.4], [1.26, 0.5, 0.54]],
    [[0.36, 0.78, 0.2], [0.66, 0.6, 0.34], [1, 0.52, 0.4]],
    [[1.62, 0.8, 0.22], [1.3, 0.62, 0.3], [1, 0.46, 0.4]],
  ];
  for (const [k, r] of PATAS.entries()) out.push(...rama(r, k < 4 ? 0.065 : 0.05, 0.026, corteza));
  // Al abrigo de las raíces: cristales, setas que brillan y musgo
  out.push(...cristal(1.0, 0.72, 0.055, 0.34), ...cristal(0.91, 0.78, 0.038, 0.2), ...cristal(1.09, 0.8, 0.034, 0.16), ...cristal(1.06, 0.62, 0.04, 0.25));
  out.push(...seta(0.46, 0.9, 0.06, 0.09, BRILLO2, true), ...seta(0.36, 0.98, 0.036, 0.05, BRILLO, true), ...seta(1.58, 0.95, 0.05, 0.1, SETA_ROJA), ...seta(1.68, 1.0, 0.034, 0.05, SETA_ROJA));
  for (let k = 0; k < 34; k += 1) {
    const x = 0.2 + hash(k, 81) * 1.6;
    const y = 0.62 + hash(k, 83) * 0.34;
    const t = 0.03 + hash(k, 82) * 0.04;
    out.push(B(x, y, 0, x + t * 1.6, y + 0.04, t * 0.5, MUSGO[k % 3], P));
  }
  return out;
}

// ── Fantasía: la librería del bosque encantado ───────────────────────────────────────────────────────────────────────────────

/** Un tronco a cada lado (`s`: -1 el izquierdo, 1 el derecho), con las costillas de la corteza; ensancha en las raíces. */
function tronco(s) {
  const out = [];
  const PZ = 0.1;
  for (let k = 0; k < 35; k += 1) {
    const z = k * PZ;
    const pie = z < 0.6 ? 0.1 * (1 - z / 0.6) ** 2 : 0;
    const copa = z > 2.9 ? 0.05 * ((z - 2.9) / 0.6) ** 2 : 0;
    const fuera = 0.1 + pie + copa + 0.018 * Math.sin(z * 2.6 + s);
    const frente = 1.07 + pie * 0.9 + 0.012 * Math.sin(z * 3.4 + s * 2);
    const [x0, x1] = s < 0 ? [-fuera, 0.11] : [1.89, 2 + fuera];
    out.push(B(x0 + 0.02, 0.02, z, x1 - 0.02, frente - 0.02, z + PZ, shade(CORTEZA, 0.72)));
    const costilla = (i, lado) => hash(i + s * 7 + lado * 40, Math.floor((z + hash(i, s + 4 + lado) * 0.7) / 0.55));
    const w = (x1 - x0) / 5;
    for (let i = 0; i < 5; i += 1) {
      const h = costilla(i, 0);
      out.push(B(x0 + i * w + 0.004, frente - 0.03, z, x0 + (i + 1) * w - 0.004, frente + (h > 0.45 ? 0.014 : -0.004), z + PZ, shade(CORTEZA, 0.8 + h * 0.42)));
    }
    const d = (frente - 0.04) / 8;
    for (let i = 0; i < 8; i += 1) {
      const h = costilla(i, 1);
      const sale = h > 0.45 ? 0.014 : 0;
      const [a, b] = s < 0 ? [x0 - sale, x0 + 0.03] : [x1 - 0.03, x1 + sale];
      out.push(B(a, 0.02 + i * d + 0.004, z, b, 0.02 + (i + 1) * d - 0.004, z + PZ, shade(CORTEZA, 0.8 + h * 0.42)));
    }
  }
  return out;
}

/** El búho que duerme en el claro de la copa. */
function buho(x, y, z) {
  const pluma = [142, 108, 78];
  const out = [B(x - 0.085, y - 0.07, z, x + 0.085, y + 0.07, z + 0.19, pluma), B(x - 0.095, y - 0.05, z + 0.03, x + 0.095, y + 0.05, z + 0.16, shade(pluma, 0.82)), B(x - 0.06, y + 0.07, z + 0.01, x + 0.06, y + 0.082, z + 0.13, [214, 188, 148]), B(x - 0.08, y - 0.06, z + 0.19, x + 0.08, y + 0.07, z + 0.29, shade(pluma, 1.08))];
  for (const s of [-1, 1]) {
    const o = x + s * 0.04;
    out.push(B(o - 0.032, y + 0.07, z + 0.205, o + 0.032, y + 0.08, z + 0.275, [226, 204, 168], P), B(o - 0.02, y + 0.08, z + 0.233, o + 0.02, y + 0.084, z + 0.241, [60, 42, 34], P));
    out.push(B(x + s * 0.062 - 0.016, y - 0.01, z + 0.29, x + s * 0.062 + 0.016, y + 0.03, z + 0.32, shade(pluma, 0.8)), B(x + s * 0.035 - 0.015, y + 0.06, z - 0.008, x + s * 0.035 + 0.015, y + 0.1, z + 0.006, [214, 160, 70], P));
  }
  out.push(B(x - 0.01, y + 0.08, z + 0.208, x + 0.01, y + 0.098, z + 0.232, [214, 160, 70], P));
  for (const [dx, dz] of [[-0.03, 0.09], [0.015, 0.09], [-0.01, 0.055], [0.035, 0.055], [-0.05, 0.055]]) out.push(B(x + dx, y + 0.082, z + dz, x + dx + 0.014, y + 0.085, z + dz + 0.012, pluma, P));
  return out;
}

/** Las baldas crecen dentro de un árbol viejo, con su puertecita, sus setas y sus luciérnagas. `T` es el color de las hojas. */
export function libreriaBosque(T) {
  const out = [...cuerpo([84, 60, 44], { fondo: [46, 40, 36], canto: [178, 132, 82] }), ...tronco(-1), ...tronco(1)];
  // Raíces que corren por el zócalo
  out.push(B(0.05, 0, 0, 1.95, 1.05, 0.05, shade(CORTEZA, 0.7)));
  for (const r of [[[0.0, 1.06, 0.16], [0.26, 1.1, 0.07], [0.6, 1.08, 0.04], [0.86, 1.12, 0.02]], [[1.98, 1.04, 0.18], [1.7, 1.1, 0.07], [1.36, 1.07, 0.05], [1.12, 1.1, 0.02]], [[-0.1, 0.9, 0.12], [-0.18, 1.04, 0.05], [-0.2, 1.16, 0.02]]]) out.push(...rama(r, 0.05, 0.02, CORTEZA));
  // En los cantos, runas encendidas y musgo que cae a los lados
  const px = 0.016;
  for (const [k, z] of [1.1, 2.2, 3.26].entries())
    for (let i = 0; i < 7; i += 1) runa(i + k * 3, (c, f) => out.push(B(0.67 + i * 0.1 + c * px, 1.03, z + 0.03 + f * px, 0.67 + i * 0.1 + (c + 1) * px, 1.036, z + 0.03 + (f + 1) * px, i === 3 ? BLANCO_BRILLO : BRILLO, G)));
  for (const [k, z] of BALDAS.entries())
    for (let i = 0; i < 43; i += 1) {
      const x = 0.14 + i * 0.04;
      const lado = Math.abs(x + 0.02 - 1) / 0.86;
      if (lado < 0.5 + hash(i, k + 3) * 0.25) continue;
      out.push(B(x, 1.0, z + 0.105 - hash(i, k + 8) * 0.07 * lado, x + 0.04, 1.05, z + 0.146, MUSGO[(i + k) % 3], P));
    }
  // El tablero de arriba, cubierto de musgo
  for (let i = 0; i < 25; i += 1) for (let j = 0; j < 12; j += 1) out.push(B(i * 0.08, j * 0.085, 3.4, (i + 1) * 0.08, (j + 1) * 0.085, 3.402 + hash(i, j) * 0.008, shade(MUSGO[Math.floor(hash(i + 3, j) * 3)], 0.9), P));
  // La copa: las ramas se juntan por arriba y dejan un claro
  out.push(...rama([[-0.02, 0.9, 3.4], [0.06, 0.94, 3.72], [0.34, 0.96, 3.96], [0.8, 0.98, 4.07], [1.2, 0.98, 4.07]], 0.07, 0.03, CORTEZA), ...rama([[2.02, 0.9, 3.4], [1.94, 0.94, 3.72], [1.66, 0.96, 3.96], [1.2, 0.98, 4.07]], 0.07, 0.03, CORTEZA));
  out.push(...rama([[0.02, 0.2, 3.4], [0.1, 0.12, 3.8], [0.6, 0.08, 4.04], [1.4, 0.08, 4.04], [1.9, 0.12, 3.8], [1.98, 0.2, 3.4]], 0.06, 0.05, shade(CORTEZA, 0.86)));
  for (let k = 0; k < 15; k += 1) {
    const g = Math.PI * (k / 14);
    const [dx, dz] = [Math.cos(g) * 1.06, Math.sin(g) * 0.64];
    out.push(...hojas(1 + dx, 0.98, 3.48 + dz, 0.155, 34, T, k * 13 + 5), ...hojas(1 + dx * 0.98, 0.14, 3.46 + dz, 0.15, 20, shade(T, 0.78), k * 17 + 6));
    if (k < 4 || k > 10) out.push(...hojas(1 + dx * 1.04, 0.56, 3.5 + dz, 0.17, 24, shade(T, 0.9), k * 19 + 7));
  }
  // Semillas encendidas que cuelgan de la copa, y luciérnagas
  for (const [x, y, z, largo] of [[0.54, 1.06, 3.84, 0.12], [1.7, 1.06, 3.56, 0.26], [1.52, 1.06, 3.74, 0.14], [-0.06, 1.2, 3.02, 0.36], [2.06, 1.2, 2.92, 0.44]]) {
    out.push(B(x - 0.004, y - 0.004, z, x + 0.004, y + 0.004, z + largo, MUSGO[2], P), B(x - 0.036, y - 0.036, z - 0.014, x + 0.036, y + 0.036, z + 0.008, MUSGO[0], P));
    out.push(B(x - 0.032, y - 0.022, z - 0.075, x + 0.032, y + 0.022, z - 0.014, [255, 216, 124], G), B(x - 0.022, y - 0.032, z - 0.075, x + 0.022, y + 0.032, z - 0.014, [255, 228, 150], G), B(x - 0.012, y - 0.012, z - 0.095, x + 0.012, y + 0.012, z - 0.075, [255, 240, 190], G));
  }
  for (const [x, y, z] of [[0.46, 1.12, 3.86], [0.62, 1.04, 3.54], [1.3, 1.16, 3.94], [1.82, 1.2, 3.72], [-0.22, 0.8, 2.3], [-0.2, 0.5, 1.4], [-0.16, 1.18, 1.9], [2.2, 0.9, 1.7], [2.14, 1.2, 2.4], [0.1, 1.24, 0.62]]) out.push(B(x - 0.011, y - 0.011, z - 0.011, x + 0.011, y + 0.011, z + 0.011, [226, 250, 150], G));
  // Setas de repisa que brillan, escalonadas por delante y por fuera del tronco de la izquierda
  for (const [x, z, r] of [[0.0, 1.02, 0.075], [-0.06, 1.2, 0.06], [0.04, 1.34, 0.045], [-0.02, 1.96, 0.065], [0.05, 2.1, 0.042]]) {
    out.push(B(x - r, 1.06, z, x + r, 1.1 + r * 0.6, z + 0.022, BRILLO2, G), B(x - r * 0.7, 1.06, z, x + r * 0.7, 1.1 + r, z + 0.022, BRILLO2, G), B(x - r * 0.75, 1.06, z + 0.022, x + r * 0.75, 1.09 + r * 0.6, z + 0.042, BRILLO, G), B(x - r * 0.6, 1.06, z - 0.014, x + r * 0.6, 1.08 + r * 0.5, z, [222, 246, 232], P));
  }
  for (const [y, z, r] of [[0.5, 1.5, 0.08], [0.62, 1.66, 0.055], [0.3, 2.3, 0.07], [0.44, 2.44, 0.05]]) out.push(B(-0.13 - r, y - r * 0.8, z, -0.08, y + r * 0.8, z + 0.022, BRILLO2, G), B(-0.12 - r * 0.7, y - r * 0.6, z + 0.022, -0.08, y + r * 0.6, z + 0.042, BRILLO, G));
  // La puertecita, al pie del tronco de la derecha, con las ventanas encendidas
  const y = 1.17;
  const marco = shade(CORTEZA, 1.22);
  const puerta = [166, 62, 48];
  out.push(B(1.895, 1.04, 0.04, 2.125, y, 0.5, marco), B(1.925, 1.04, 0.5, 2.095, y, 0.54, marco), B(1.925, y, 0.06, 2.095, y + 0.012, 0.44, puerta), B(1.945, y, 0.44, 2.075, y + 0.012, 0.49, puerta), B(1.92, 1.1, 0, 2.1, 1.28, 0.05, [150, 146, 138]));
  for (const x of [1.962, 2.005, 2.048]) out.push(B(x, y + 0.012, 0.06, x + 0.006, y + 0.014, 0.46, [112, 38, 34], P));
  out.push(B(1.982, y + 0.012, 0.33, 2.038, y + 0.018, 0.4, VENTANA, G), B(2.007, y + 0.018, 0.33, 2.013, y + 0.021, 0.4, marco, P), B(2.06, y + 0.012, 0.22, 2.078, y + 0.028, 0.24, DORADO, P));
  out.push(B(1.96, 1.04, 0.7, 2.06, 1.115, 0.82, marco), B(1.975, 1.115, 0.715, 2.045, 1.12, 0.805, VENTANA, G), B(2.006, 1.12, 0.715, 2.014, 1.123, 0.805, marco, P), B(1.975, 1.12, 0.756, 2.045, 1.123, 0.764, marco, P), B(1.95, 1.08, 0.82, 2.07, 1.16, 0.84, puerta));
  out.push(...seta(1.86, 1.24, 0.04, 0.06, SETA_ROJA), ...seta(2.16, 1.2, 0.032, 0.05, SETA_ROJA));
  // Cristales al pie del otro tronco, y el búho
  out.push(...cristal(0.02, 1.2, 0.055, 0.4), ...cristal(0.12, 1.22, 0.038, 0.24), ...cristal(-0.08, 1.21, 0.04, 0.28), ...cristal(0.2, 1.2, 0.026, 0.13), ...buho(0.36, 0.8, 3.41));
  return [...out, ...relleno(6)];
}
