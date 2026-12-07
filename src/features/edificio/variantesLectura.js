// Las variantes de la estantería y de la mesita del libro (docs/qa/economia-reconfortante.md, C3; Francisco, 7-12-2026: «variantes de
// muebles para la estantería y la mesita donde se coloca el libro que sean caras o se desbloqueen en ciertos niveles de reforma»).
// De las estanterías, las baldas por dentro son siempre las de `bookcase` (mismo ancho y alturas), así que tus
// libros caben igual; cambia el mueble que las rodea. Las cajas con `adorno` son libros de relleno (en tu cuarto van los tuyos).
// Las mismas reglas que furniture.js: solo cajas, x a lo ancho, y a lo hondo con el frente en y = d, z arriba; `grain: 0` en lo liso.
import { B, CREMA, CUERPO, DORADO, G, HIERRO, LATON, MARMOL, P, PIELES, PLOMO, cuerpo, hash, mezcla, relleno, shade } from './variantesComun.js';
import { estanteriaSantuario, kotatsu, libreriaBosque, mesaRaices } from './variantesMundos.js';

/** Un cuarterón en una cara de frente: marco hundido y tabla central. */
function cuarteron(x0, z0, x1, z1, y, T) {
  return [B(x0, y, z0, x1, y + 0.008, z1, shade(T, 0.72), P), B(x0 + 0.05, y + 0.008, z0 + 0.05, x1 - 0.05, y + 0.022, z1 - 0.05, shade(T, 1.06)), B(x0 + 0.11, y + 0.022, z0 + 0.11, x1 - 0.11, y + 0.03, z1 - 0.11, T)];
}

/** Lo mismo en los costados, que se ven desde el sillón: dos cuarterones por lado. */
function costados(T, tramos, w = 2) {
  const out = [];
  for (const [z0, z1] of tramos) {
    for (const [a, b, c, d] of [[-0.008, 0, -0.022, -0.008], [w, w + 0.008, w + 0.008, w + 0.022]]) {
      out.push(B(a, 0.14, z0, b, 0.86, z1, shade(T, 0.74), P));
      out.push(B(c, 0.22, z0 + 0.08, d, 0.78, z1 - 0.08, shade(T, 1.06)));
    }
  }
  return out;
}

// ── Librería de nogal, con cornisa y pilastras ───────────────────────────────────────────────────────────────────────────────

export function libreriaNogal(T) {
  const claro = shade(T, 1.18);
  const hondo = shade(T, 0.7);
  const out = [...cuerpo(T), ...costados(T, [[0.3, 1.6], [1.76, 3.16]])];
  // El zócalo, en dos escalones
  out.push(B(-0.06, 0, 0, 2.06, 1.09, 0.1, shade(T, 0.82)), B(-0.04, 0, 0.1, 2.04, 1.06, 0.15, claro));
  // Las pilastras: basa, fuste con tres acanaladuras y capitel con su voluta dorada
  for (const x of [-0.01, 1.83]) {
    out.push(B(x - 0.015, 1, 0.15, x + 0.195, 1.07, 0.34, T), B(x - 0.015, 1, 0.34, x + 0.195, 1.065, 0.38, claro));
    out.push(B(x + 0.01, 1, 0.38, x + 0.17, 1.045, 3.06, T));
    for (const dx of [0.035, 0.08, 0.125]) out.push(B(x + dx, 1.045, 0.5, x + dx + 0.022, 1.047, 2.94, hondo, P));
    out.push(B(x - 0.005, 1, 3.06, x + 0.185, 1.06, 3.1, claro), B(x + 0.005, 1, 3.1, x + 0.175, 1.055, 3.28, T), B(x - 0.02, 1, 3.28, x + 0.2, 1.075, 3.34, claro));
    out.push(B(x + 0.03, 1.055, 3.14, x + 0.07, 1.075, 3.22, DORADO, P), B(x + 0.11, 1.055, 3.14, x + 0.15, 1.075, 3.22, DORADO, P), B(x + 0.07, 1.055, 3.18, x + 0.11, 1.07, 3.24, LATON, P));
  }
  // El friso con sus dentículos y la cornisa, que sale en escalones (baja: encima cabe la hucha sin tocar el techo)
  out.push(B(0, 0, 3.4, 2, 1.04, 3.47, T), B(0, 1.04, 3.405, 2, 1.048, 3.418, DORADO, P));
  for (let x = 0.03; x < 1.95; x += 0.1) out.push(B(x, 1.04, 3.43, x + 0.055, 1.08, 3.47, claro));
  out.push(B(-0.05, 0, 3.47, 2.05, 1.1, 3.5, shade(T, 0.9)), B(-0.08, 0, 3.5, 2.08, 1.14, 3.54, T), B(-0.11, 0, 3.54, 2.11, 1.18, 3.58, claro), B(-0.12, 0, 3.58, 2.12, 1.19, 3.595, shade(T, 1.28)), B(-0.06, 0, 3.595, 2.06, 1.1, 3.6, T));
  // La venera tallada, en el centro, por delante del friso
  for (const [dx, h] of [[-0.2, 0.07], [-0.13, 0.12], [-0.06, 0.155], [0, 0.17], [0.06, 0.155], [0.13, 0.12], [0.2, 0.07]]) out.push(B(1 + dx - 0.026, 1.08, 3.31, 1 + dx + 0.026, 1.12, 3.31 + h, Math.round(dx * 100) % 2 ? LATON : DORADO, P));
  // En cada balda, su tarjetero de latón
  for (const z of [0, 1.1, 2.2]) out.push(B(0.86, 1.03, z + 0.03, 1.14, 1.04, z + 0.115, LATON, P), B(0.885, 1.04, z + 0.045, 1.115, 1.043, z + 0.1, CREMA, P));
  return [...out, ...relleno(1)];
}

// ── Estantería de arco, con luz en la clave ──────────────────────────────────────────────────────────────────────────────────

export function estanteriaArco(T) {
  const claro = shade(T, 1.1);
  const hondo = shade(T, 0.78);
  const dentro = mezcla(T, [62, 72, 88], 0.72);
  const out = [...cuerpo(T, { fondo: shade(dentro, 0.8), canto: claro }), ...costados(T, [[0.3, 3.1]])];
  out.push(B(-0.04, 0, 0, 2.04, 1.07, 0.12, hondo), B(-0.02, 0, 0.12, 2.02, 1.045, 0.15, claro));
  // Los laterales, redondeados por delante, con un filete de latón
  for (const x of [0, 1.86]) out.push(B(x + 0.02, 1, 0.15, x + 0.12, 1.03, 3.36, claro), B(x + 0.06, 1.03, 0.3, x + 0.08, 1.036, 3.2, LATON, P));
  // La imposta, de donde arranca el arco
  out.push(B(-0.04, 0, 3.36, 0.14, 1.07, 3.44, claro), B(1.86, 0, 3.36, 2.04, 1.07, 3.44, claro));
  // El arco: por delante, dovelas de dos tonos; detrás, la media luna con su abanico de luz. Por arriba queda abierto
  const base = 3.44;
  const DENTRO = { a: 0.9, b: 0.58 };
  const FUERA = { a: 1.02, b: 0.7 };
  const alto = (e, dx) => (Math.abs(dx) >= e.a ? 0 : e.b * Math.sqrt(1 - (dx / e.a) ** 2));
  const PASO = 0.03;
  for (let x = -0.02; x < 2.019; x += PASO) {
    const dx = x + PASO / 2 - 1;
    const z0 = base + alto(DENTRO, dx);
    const z1 = base + alto(FUERA, dx);
    if (z1 - z0 < 0.005) continue;
    const giro = Math.atan2(z1 - base, dx);
    const dovela = Math.floor((giro / Math.PI) * 13);
    out.push(B(x, 0.82, z0, x + PASO, 1.03, z1, dovela % 2 ? T : claro));
    out.push(B(x, 1.03, z1 - 0.035, x + PASO, 1.045, z1, shade(T, 1.22), P));
    out.push(B(x, 0.86, z0 - 0.012, x + PASO, 0.99, z0, [255, 222, 152], G));
    // El abanico del fondo: rayos que salen de la clave hacia abajo, más claros cerca de ella
    const cielo = base + alto(DENTRO, dx);
    for (let z = base; z < cielo; z += 0.06) {
      const lejos = Math.hypot(dx, base + DENTRO.b - z - 0.03) / 1.05;
      const rayo = Math.floor(((Math.atan2(base + DENTRO.b + 0.12 - z, dx) / Math.PI) * 15)) % 2;
      const luz = Math.max(0, 1 - lejos) ** 1.4;
      out.push(B(x, 0, z, x + PASO, 0.1, Math.min(cielo, z + 0.06), mezcla(shade(dentro, rayo ? 1.06 : 0.9), [255, 214, 142], luz * 0.75), P));
    }
    out.push(B(x, 0, cielo, x + PASO, 0.1, z1, T));
  }
  // La clave: un bloque tallado con su aplique de latón y la bombilla
  out.push(B(0.89, 0.8, 3.98, 1.11, 1.09, 4.17, claro), B(0.86, 0.8, 4.12, 1.14, 1.11, 4.18, shade(T, 1.22)));
  out.push(B(0.93, 1.09, 4.0, 1.07, 1.12, 4.1, LATON, P), B(0.97, 1.12, 4.04, 1.03, 1.17, 4.08, LATON, P));
  out.push(B(0.91, 1.11, 3.96, 1.09, 1.25, 4.02, DORADO, P), B(0.94, 1.12, 3.9, 1.06, 1.24, 3.96, [255, 236, 186], G));
  // Cenefa en los cantos: un rombito de latón en el centro de cada balda
  for (const z of [0, 1.1, 2.2, 3.26]) for (const x of [0.97, 0.72, 1.22]) out.push(B(x, 1.03, z + 0.045, x + 0.06, 1.038, z + 0.095, x === 0.97 ? DORADO : LATON, P));
  return [...out, ...relleno(2)];
}

// ── Librería de cristal emplomado ────────────────────────────────────────────────────────────────────────────────────────────

const VIDRIO = { mar: [52, 112, 140], mar2: [74, 146, 160], espuma: [190, 224, 214], cielo: [236, 170, 92], cielo2: [226, 126, 78], sol: [255, 226, 138], faro: [240, 230, 210], rojo: [184, 62, 52], noche: [92, 76, 132] };

/** La vidriera del copete: el puerto al atardecer en teselas, con el sol sobre el mar. */
function teselaPuerto(u, v) {
  const r = Math.hypot((u - 0.5) * 3.4, v - 0.3);
  if (v < 0.3) return (Math.floor(u * 26 + (Math.floor(v * 9) % 2) * 0.5) % 3 === 0 ? VIDRIO.espuma : Math.floor(v * 9) % 2 ? VIDRIO.mar : VIDRIO.mar2);
  if (r < 0.36) return VIDRIO.sol;
  const giro = Math.atan2(v - 0.3, (u - 0.5) * 3.4) / Math.PI;
  const rayo = Math.floor(giro * 11) % 2;
  if (r > 1.25) return rayo ? VIDRIO.noche : VIDRIO.cielo2;
  return rayo ? VIDRIO.cielo : VIDRIO.cielo2;
}

/** Una hoja de puerta abierta (a lo hondo): el marco, la red de plomo con los claros vacíos y unas teselas de color. */
function hojaEmplomada(x, y0, y1, z0, z1, T) {
  const g = 0.035;
  const out = [B(x, y0, z0, x + g, y0 + 0.05, z1, T), B(x, y1 - 0.05, z0, x + g, y1, z1, T), B(x, y0, z0, x + g, y1, z0 + 0.07, T), B(x, y0, z1 - 0.07, x + g, y1, z1, T)];
  const [a0, a1, b0, b1] = [y0 + 0.05, y1 - 0.05, z0 + 0.07, z1 - 0.07];
  const N = 3;
  const M = 14;
  const e = 0.009;
  for (let i = 1; i < N; i += 1) out.push(B(x + 0.012, a0 + ((a1 - a0) * i) / N - e, b0, x + 0.024, a0 + ((a1 - a0) * i) / N + e, b1, PLOMO, P));
  for (let j = 1; j < M; j += 1) out.push(B(x + 0.012, a0, b0 + ((b1 - b0) * j) / M - e, x + 0.024, a1, b0 + ((b1 - b0) * j) / M + e, PLOMO, P));
  // Teselas de color: una cenefa arriba y abajo y una flor en medio; lo demás, vidrio claro (se ve a través)
  const pon = (i, j, c) => out.push(B(x + 0.014, a0 + ((a1 - a0) * i) / N + e, b0 + ((b1 - b0) * j) / M + e, x + 0.022, a0 + ((a1 - a0) * (i + 1)) / N - e, b0 + ((b1 - b0) * (j + 1)) / M - e, c, P));
  for (let i = 0; i < N; i += 1) {
    pon(i, 0, i === 1 ? VIDRIO.cielo : VIDRIO.mar);
    pon(i, M - 1, i === 1 ? VIDRIO.cielo : VIDRIO.mar);
  }
  for (const [i, j, c] of [[1, 6, VIDRIO.sol], [0, 6, VIDRIO.rojo], [2, 6, VIDRIO.rojo], [1, 5, VIDRIO.rojo], [1, 7, VIDRIO.rojo]]) pon(i, j, c);
  return out;
}

export function libreriaEmplomada(T) {
  const claro = shade(T, 1.2);
  const out = cuerpo(T);
  out.push(B(-0.05, 0, 0, 2.05, 1.06, 0.1, shade(T, 0.8)), B(-0.03, 0, 0.1, 2.03, 1.05, 0.14, claro));
  // Los costados, también de vidrio: teselas encendidas por la luz del cuarto
  for (const [a, b] of [[-0.02, 0], [2, 2.02]]) {
    out.push(B(a, 0.1, 0.3, b, 0.9, 3.16, PLOMO, P));
    for (let j = 0; j < 13; j += 1)
      for (let i = 0; i < 4; i += 1) {
        const z = 0.34 + j * 0.216;
        const y = 0.13 + i * 0.186;
        const flor = (j === 3 || j === 9) && (i === 1 || i === 2);
        const c = flor ? VIDRIO.rojo : j === 0 || j === 12 ? VIDRIO.mar : hash(i + 3, j) > 0.78 ? VIDRIO.cielo : mezcla([196, 214, 200], [222, 206, 160], hash(i, j + 5));
        out.push(B(a === 2 ? b : a - 0.006, y, z, a === 2 ? b + 0.006 : a, y + 0.17, z + 0.198, c, P));
      }
  }
  // El copete: al fondo, una vidriera encendida con el puerto al atardecer; delante queda el tablero para tus cosas
  const [vx0, vx1, vz0, vz1] = [0.1, 1.9, 3.46, 4.06];
  out.push(B(0, 0, 3.4, 2, 1.04, 3.415, claro), B(-0.03, 0, 3.36, 2.03, 1.07, 3.4, T), B(-0.03, 1.07, 3.37, 2.03, 1.078, 3.39, DORADO, P));
  out.push(B(0, 0, 3.4, 2, 0.14, 3.46, T), B(0.06, 0, 3.46, 1.94, 0.06, 4.1, PLOMO, P));
  for (const x of [0, 1.9]) out.push(B(x, 0, 3.4, x + 0.1, 0.2, 4.06, T), B(x - 0.015, 0, 4.0, x + 0.115, 0.23, 4.06, claro), B(x + 0.02, 0, 4.06, x + 0.08, 0.16, 4.13, LATON), B(x + 0.035, 0.2, 3.66, x + 0.065, 0.21, 3.84, DORADO, P));
  const NX = 48;
  const NZ = 16;
  for (let i = 0; i < NX; i += 1)
    for (let j = 0; j < NZ; j += 1) {
      const w = (vx1 - vx0) / NX;
      const h = (vz1 - vz0) / NZ;
      const c = teselaPuerto((i + 0.5) / NX, (j + 0.5) / NZ);
      out.push(B(vx0 + i * w, 0.06, vz0 + j * h, vx0 + (i + 1) * w, 0.075, vz0 + (j + 1) * h, shade(c, 0.88 + hash(i, j) * 0.16), G));
    }
  // Los plomos por encima: el horizonte, el contorno del sol y los radios
  const hz = vz0 + (vz1 - vz0) * 0.3;
  out.push(B(vx0, 0.075, hz - 0.008, vx1, 0.088, hz + 0.008, PLOMO, P));
  for (let g = 0; g <= 30; g += 1) {
    const t = (g / 30) * Math.PI;
    const [px, pz] = [1 + Math.cos(t) * 0.195, hz + Math.sin(t) * 0.22];
    out.push(B(px - 0.01, 0.075, pz - 0.01, px + 0.01, 0.09, pz + 0.01, PLOMO, P));
  }
  for (const t of [0.14, 0.3, 0.5, 0.7, 0.86].map((k) => k * Math.PI))
    for (let r = 0.22; r < 1; r += 0.016) {
      const [px, pz] = [1 + Math.cos(t) * r, hz + Math.sin(t) * r];
      if (px < vx0 || px > vx1 || pz > vz1) break;
      out.push(B(px - 0.008, 0.075, pz - 0.008, px + 0.008, 0.088, pz + 0.008, PLOMO, P));
    }
  // El remate, en tres escalones
  out.push(B(0.06, 0, 4.06, 1.94, 0.18, 4.1, T), B(0.4, 0, 4.1, 1.6, 0.17, 4.14, claro), B(0.8, 0, 4.14, 1.2, 0.16, 4.18, T));
  // Las dos puertas, abiertas del todo
  out.push(...hojaEmplomada(-0.005, 1.0, 1.44, 0.16, 3.36, T), ...hojaEmplomada(1.97, 1.0, 1.44, 0.16, 3.36, T));
  for (const x of [0.03, 1.955]) out.push(B(x, 1.4, 1.7, x + 0.015, 1.425, 1.86, LATON, P));
  for (const x of [0.02, 1.95]) for (const z of [0.5, 1.75, 3.0]) out.push(B(x, 0.985, z, x + 0.03, 1.025, z + 0.12, LATON, P));
  return [...out, ...relleno(3)];
}

// ── La gran librería, hasta el techo, con su escalerita (tres casillas: tus libros a la izquierda) ───────────────────────────

export function granLibreria(T) {
  const claro = shade(T, 1.2);
  const hondo = shade(T, 0.66);
  const ALTO = 4.18;
  const out = cuerpo(T);
  // El cuerpo de la derecha: un armario con cuarterones abajo y dos baldas de tomos grandes arriba
  out.push(B(2, 0, 0, 3, 0.14, CUERPO, shade(T, 0.5)), B(2.88, 0, 0, 3, 1, CUERPO, T), B(2, 0.14, 0, 2.88, 0.98, 1.1, shade(T, 0.9)));
  for (const z of [1.1, 2.2, 3.26]) out.push(B(2, 0.14, z, 2.88, 1, z + 0.14, shade(T, 0.94)), B(2, 1, z + 0.02, 2.88, 1.02, z + 0.12, claro));
  out.push(...cuarteron(2.05, 0.2, 2.43, 1.02, 0.98, T), ...cuarteron(2.47, 0.2, 2.85, 1.02, 0.98, T));
  out.push(B(2.395, 1.01, 0.6, 2.415, 1.04, 0.68, LATON, P), B(2.485, 1.01, 0.6, 2.505, 1.04, 0.68, LATON, P));
  let x = 2.05;
  for (let k = 0; x < 2.72; k += 1) {
    const t = 0.12 + hash(k, 31) * 0.05;
    const h = 0.7 + hash(k, 32) * 0.16;
    const c = PIELES[k % PIELES.length];
    out.push(B(x, 0.24, 1.24, x + t - 0.015, 0.88, 1.24 + h, c));
    for (const f of [0.16, 0.5, 0.82]) out.push(B(x + 0.005, 0.88, 1.24 + h * f, x + t - 0.02, 0.89, 1.24 + h * f + 0.025, DORADO, P));
    x += t;
  }
  // Arriba, un globo terráqueo pequeño y unos tomos tumbados
  out.push(B(2.1, 0.3, 2.34, 2.5, 0.84, 2.44, PIELES[1]), B(2.12, 0.32, 2.44, 2.48, 0.82, 2.52, PIELES[4]), B(2.1, 0.84, 2.37, 2.5, 0.85, 2.41, CREMA, P));
  out.push(B(2.6, 0.5, 2.34, 2.78, 0.68, 2.38, LATON), B(2.675, 0.575, 2.38, 2.705, 0.605, 2.48, LATON, P));
  for (const [r, z0, z1] of [[0.07, 2.46, 2.5], [0.12, 2.5, 2.56], [0.145, 2.56, 2.68], [0.12, 2.68, 2.74], [0.07, 2.74, 2.78]]) out.push(B(2.69 - r, 0.59 - r, z0, 2.69 + r, 0.59 + r, z1, [74, 120, 140]));
  out.push(B(2.6, 0.734, 2.6, 2.7, 0.742, 2.68, [150, 160, 96], P), B(2.7, 0.734, 2.56, 2.78, 0.742, 2.62, [190, 162, 98], P));

  // El zócalo corrido, las tres pilastras y los costados
  out.push(B(-0.05, 0, 0, 3.05, 1.08, 0.1, shade(T, 0.8)), B(-0.03, 0, 0.1, 3.03, 1.055, 0.15, claro), ...costados(T, [[0.3, 1.6], [1.76, 3.16]], 3));
  for (const px of [0, 1.87, 2.87]) {
    out.push(B(px - 0.01, 1, 0.15, px + 0.14, 1.055, 0.36, T), B(px + 0.01, 1, 0.36, px + 0.12, 1.035, 3.3, T), B(px + 0.04, 1.035, 0.46, px + 0.055, 1.037, 3.2, hondo, P), B(px + 0.075, 1.035, 0.46, px + 0.09, 1.037, 3.2, hondo, P));
    out.push(B(px - 0.015, 1, 3.3, px + 0.145, 1.06, 3.4, claro));
  }
  // El piso de arriba: una hornacina corrida para tus cosas (y la hucha), hasta el techo
  out.push(B(0, 0, CUERPO, 3, 0.1, 4.04, shade(T, 0.62)));
  for (const [a, b] of [[0.16, 0.9], [1.06, 1.8], [2.1, 2.84]]) out.push(B(a, 0.1, 3.48, b, 0.115, 3.98, shade(T, 0.78)), B(a + 0.05, 0.115, 3.53, b - 0.05, 0.125, 3.93, shade(T, 0.68), P));
  for (const px of [0, 1.96, 2.94]) out.push(B(px, 0.1, CUERPO, px + 0.06, 0.98, 4.04, shade(T, 0.92)), B(px - 0.005, 0.92, CUERPO, px + 0.065, 1.03, 4.04, T), B(px - 0.015, 0.9, 3.97, px + 0.075, 1.05, 4.04, claro));
  out.push(B(-0.02, 0.8, 4.02, 3.02, 1.05, 4.08, T), B(-0.02, 0, 4.02, 3.02, 0.12, ALTO, T), B(-0.05, 0.78, 4.08, 3.05, 1.1, 4.13, shade(T, 0.9)), B(-0.08, 0.76, 4.13, 3.08, 1.15, ALTO, claro));
  for (const [a, b] of [[-0.05, 0.1], [2.9, 3.05]]) out.push(B(a, 0.1, 4.04, b, 0.8, ALTO, T));
  out.push(B(-0.02, 1.05, 4.035, 3.02, 1.06, 4.05, DORADO, P));
  for (let dx = 0.02; dx < 2.98; dx += 0.12) out.push(B(dx, 1.05, 4.065, dx + 0.06, 1.09, 4.085, claro));

  // Dos apliques de cuadro que alumbran los lomos
  for (const lx of [0.5, 1.5, 2.44]) out.push(B(lx - 0.02, 1.0, 3.38, lx + 0.02, 1.16, 3.4, LATON, P), B(lx - 0.16, 1.1, 3.35, lx + 0.16, 1.18, 3.39, DORADO), B(lx - 0.14, 1.11, 3.33, lx + 0.14, 1.17, 3.35, [255, 230, 170], G));
  // El riel de latón y la escalera, apoyada en el cuerpo de la derecha
  out.push(B(0.02, 1.07, 3.2, 2.98, 1.1, 3.235, LATON, P));
  for (const rx of [0.07, 1.93, 2.93]) out.push(B(rx - 0.025, 1.0, 3.19, rx + 0.025, 1.1, 3.245, DORADO, P));
  const N = 36;
  const yEn = (t) => 1.4 - t * 0.3;
  for (const ex of [2.2, 2.66]) {
    for (let k = 0; k < N; k += 1) {
      const t = k / N;
      out.push(B(ex, yEn(t) - 0.045, 0.05 + t * 3.2, ex + 0.05, yEn(t) + 0.03, 0.05 + (t + 1 / N) * 3.2, claro, P));
    }
    out.push(B(ex - 0.01, 1.35, 0, ex + 0.06, 1.46, 0.06, HIERRO), B(ex + 0.005, 1.06, 3.16, ex + 0.045, 1.13, 3.28, DORADO, P));
  }
  for (let k = 1; k <= 8; k += 1) {
    const t = (k * 0.36 - 0.05) / 3.2;
    out.push(B(2.22, yEn(t) - 0.07, k * 0.36, 2.69, yEn(t) + 0.045, k * 0.36 + 0.035, shade(T, 1.32)));
  }
  return [...out, ...relleno(4)];
}

// ── Mesitas (2 × 1; la celda más cerca del sillón es la del libro) ───────────────────────────────────────────────────────────

/** Un cordón de forja: la curva `puntos` ([x, z]) en cubitos, centrada a lo hondo en `y`. */
function forja(puntos, y, g, c) {
  const out = [];
  for (let k = 0; k + 1 < puntos.length; k += 1) {
    const [[ax, az], [bx, bz]] = [puntos[k], puntos[k + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (g * 0.8)));
    for (let i = 0; i < n; i += 1) {
      const x = ax + ((bx - ax) * i) / n;
      const z = az + ((bz - az) * i) / n;
      out.push(B(x - g / 2, y - g / 2, z - g / 2, x + g / 2, y + g / 2, z + g / 2, c, P));
    }
  }
  return out;
}
const espiral = (cx, cz, r0, r1, a0, vueltas, n = 26) => Array.from({ length: n + 1 }, (_, k) => {
  const t = k / n;
  const a = a0 + t * vueltas * Math.PI * 2;
  const r = r0 + (r1 - r0) * t;
  return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
});

/** Velador de mármol con pie de forja. El tono es el del mármol. */
export function veladorMarmol(T) {
  const out = [];
  // El tablero, ovalado: un canto de latón y el mármol con su bocel
  const tapa = (a, b, z0, z1, c, extra) => {
    const PASO = 0.04;
    for (let y = 0.5 - b; y < 0.5 + b - 0.001; y += PASO) {
      const v = (y + PASO / 2 - 0.5) / b;
      const half = a * Math.max(0, 1 - Math.abs(v) ** 2.6) ** (1 / 2.6);
      if (half > 0.02) out.push(B(1 - half, y, z0, 1 + half, Math.min(0.5 + b, y + PASO), z1, c, extra));
    }
  };
  tapa(0.86, 0.38, 0.585, 0.61, LATON, P);
  tapa(0.92, 0.44, 0.61, 0.685, shade(T, 0.94), P);
  tapa(0.9, 0.42, 0.685, 0.7, T, P);
  // Las vetas, finas y quebradas
  for (const [x, y, dx, dy, n, k] of [[0.2, 0.36, 0.05, 0.02, 9, 0.8], [0.7, 0.16, 0.035, 0.035, 12, 0.76], [1.2, 0.7, 0.05, -0.028, 10, 0.82], [1.36, 0.3, 0.04, 0.03, 8, 0.84]]) {
    let [vx, vy] = [x, y];
    for (let i = 0; i < n; i += 1) {
      const nx = vx + dx * (0.6 + hash(i, n) * 0.8);
      out.push(B(vx, vy, 0.7, nx + 0.012, vy + 0.013, 0.702, shade(T, k), P));
      vx = nx;
      vy += dy * (0.3 + hash(n, i) * 1.4);
    }
  }
  // El pie: dos columnas torneadas unidas por roleos, y cuatro patas que acaban en caracol
  for (const cx of [0.52, 1.48]) {
    out.push(B(cx - 0.035, 0.465, 0.1, cx + 0.035, 0.535, 0.585, HIERRO), B(cx - 0.06, 0.44, 0.3, cx + 0.06, 0.56, 0.36, HIERRO), B(cx - 0.065, 0.435, 0.32, cx + 0.065, 0.565, 0.34, LATON, P), B(cx - 0.1, 0.3, 0.55, cx + 0.1, 0.7, 0.585, HIERRO));
    for (const s of [-1, 1]) {
      for (let k = 0; k <= 12; k += 1) {
        const t = k / 12;
        const y = 0.5 + s * (0.05 + t * 0.29);
        const z = 0.04 + (1 - t) ** 2 * 0.16;
        out.push(B(cx - 0.028, y - 0.026, z, cx + 0.028, y + 0.026, z + 0.05, HIERRO, P));
      }
      out.push(B(cx - 0.042, 0.5 + s * 0.35 - 0.042, 0, cx + 0.042, 0.5 + s * 0.35 + 0.042, 0.08, HIERRO), B(cx - 0.043, 0.5 + s * 0.35 - 0.02, 0.03, cx + 0.043, 0.5 + s * 0.35 + 0.02, 0.06, DORADO, P));
    }
  }
  const g = 0.034;
  out.push(...forja(espiral(0.75, 0.29, 0.15, 0.025, Math.PI, -1.6), 0.5, g, HIERRO), ...forja(espiral(1.25, 0.29, 0.15, 0.025, 0, 1.6), 0.5, g, HIERRO));
  out.push(...forja([[0.52, 0.12], [1.48, 0.12]], 0.5, g, HIERRO), B(0.95, 0.46, 0.2, 1.05, 0.54, 0.38, HIERRO), B(0.965, 0.455, 0.255, 1.035, 0.545, 0.325, DORADO, P));
  return out;
}

/** Mesita de costura, con su cajón entreabierto, el tapete de ganchillo y la bolsa de las labores debajo. */
export function mesitaCostura(T) {
  const claro = shade(T, 1.16);
  const out = [];
  // Patas torneadas, con su anillo y su taco
  for (const x of [0.16, 1.72])
    for (const y of [0.16, 0.72]) {
      out.push(B(x, y, 0.36, x + 0.12, y + 0.12, 0.6, T), B(x + 0.025, y + 0.025, 0.08, x + 0.095, y + 0.095, 0.36, shade(T, 0.92)), B(x + 0.005, y + 0.005, 0.28, x + 0.115, y + 0.115, 0.32, claro), B(x + 0.01, y + 0.01, 0.12, x + 0.11, y + 0.11, 0.16, claro), B(x + 0.02, y + 0.02, 0, x + 0.1, y + 0.1, 0.08, LATON));
    }
  // La caja con el cajón, los laterales y el tablero con bocel
  out.push(B(0.2, 0.2, 0.36, 1.8, 0.8, 0.6, shade(T, 0.86)), B(0.06, 0.07, 0.6, 1.94, 0.93, 0.64, shade(T, 0.94)), B(0.03, 0.04, 0.64, 1.97, 0.96, 0.685, T));
  // El cajón, a medio abrir: bobinas de hilo, un dedal y las tijeras
  out.push(B(0.5, 0.8, 0.385, 1.5, 0.96, 0.4, shade(T, 0.7)), B(0.5, 0.8, 0.385, 0.53, 0.96, 0.54, T), B(1.47, 0.8, 0.385, 1.5, 0.96, 0.54, T), B(0.46, 0.96, 0.375, 1.54, 1.0, 0.585, claro), B(0.52, 1.0, 0.42, 1.48, 1.006, 0.54, T));
  out.push(B(0.96, 1.006, 0.455, 1.04, 1.05, 0.505, LATON));
  for (const [k, c] of [[0, [176, 64, 56]], [1, [72, 110, 130]], [2, [222, 176, 84]], [3, [118, 142, 100]], [4, [160, 92, 130]]].values()) {
    const x = 0.58 + k * 0.15;
    out.push(B(x, 0.84, 0.4, x + 0.1, 0.94, 0.43, claro, P), B(x + 0.01, 0.85, 0.43, x + 0.09, 0.93, 0.53, c), B(x, 0.84, 0.53, x + 0.1, 0.94, 0.555, claro, P));
  }
  out.push(B(1.34, 0.86, 0.5, 1.4, 0.92, 0.56, LATON, P));
  // El tapete: un óvalo calado que cuelga por delante y por detrás en puntas
  const hilo = [246, 240, 226];
  const PASO = 0.036;
  for (let x = 0.2; x < 1.8; x += PASO)
    for (let y = 0.04; y < 0.96; y += PASO) {
      const u = (x + PASO / 2 - 1) / 0.78;
      const v = (y + PASO / 2 - 0.5) / 0.5;
      const r = Math.hypot(u, v * 0.86);
      if (r > 1) continue;
      const anillo = r * 8.5;
      const giro = Math.atan2(v, u) / (Math.PI * 2);
      const hueco = anillo % 2 > 1.1 && Math.floor(giro * (12 + Math.floor(anillo) * 4) + 40) % 2 === 0 && r < 0.94 && r > 0.2;
      if (!hueco) out.push(B(x, y, 0.685, x + PASO, Math.min(0.96, y + PASO), 0.695, anillo % 2 < 0.5 ? shade(hilo, 0.94) : hilo, P));
    }
  for (let k = 0; k < 11; k += 1) {
    const x = 0.45 + k * 0.1;
    for (const [w, z] of [[0.1, 0.655], [0.068, 0.625], [0.032, 0.595]]) for (const [a, b] of [[0.96, 0.97], [0.03, 0.04]]) out.push(B(x + 0.05 - w / 2, a, z, x + 0.05 + w / 2, b, z + 0.03, hilo, P));
  }
  // Debajo, la bolsa de tela con sus ovillos y las agujas
  const tela = [184, 104, 92];
  out.push(B(0.6, 0.3, 0.12, 1.4, 0.7, 0.36, tela), B(0.66, 0.34, 0.06, 1.34, 0.66, 0.12, shade(tela, 0.82)), B(0.58, 0.28, 0.31, 1.42, 0.72, 0.345, hilo));
  for (let x = 0.66; x < 1.36; x += 0.12) for (const z of [0.15, 0.23]) out.push(B(x + (z > 0.2 ? 0.05 : 0), 0.7, z, x + 0.035 + (z > 0.2 ? 0.05 : 0), 0.706, z + 0.035, hilo, P));
  return out;
}

/** Baúl de viaje, con correas, cantoneras y las etiquetas de los puertos. */
export function baulViaje(T) {
  const claro = shade(T, 1.16);
  const madera = [150, 102, 62];
  const cuero = [74, 44, 32];
  const out = [B(0.08, 0.08, 0.05, 1.92, 0.92, 0.46, T), B(0.07, 0.07, 0.48, 1.93, 0.93, 0.69, T), B(0.1, 0.1, 0.46, 1.9, 0.9, 0.48, cuero, P)];
  for (const x of [0.14, 1.7]) for (const y of [0.14, 0.7]) out.push(B(x, y, 0, x + 0.16, y + 0.16, 0.05, HIERRO));
  // Los listones de madera, a lo largo y por encima
  for (const z of [0.07, 0.4, 0.5, 0.63]) out.push(B(0.05, 0.05, z, 1.95, 0.95, z + 0.05, madera));
  for (const y of [0.08, 0.475, 0.87]) out.push(B(0.07, y, 0.69, 1.93, y + 0.05, 0.7, madera));
  for (const x of [0.07, 1.88]) out.push(B(x, 0.07, 0.69, x + 0.05, 0.93, 0.7, madera));
  // Cantoneras de latón con su clavo
  for (const x of [0.03, 1.83])
    for (const [z0, z1] of [[0.04, 0.17], [0.57, 0.705]]) for (const y of [0.03, 0.83]) {
      out.push(B(x, y, z0, x + 0.14, y + 0.14, z1, LATON), B(x + 0.05, y > 0.5 ? y + 0.14 : y - 0.008, z0 + 0.045, x + 0.09, y > 0.5 ? y + 0.148 : y, z0 + 0.085, DORADO, P));
    }
  // Las dos correas, con hebilla y la punta colgando
  for (const x of [0.4, 1.46]) {
    out.push(B(x, 0.03, 0.04, x + 0.14, 0.97, 0.715, cuero), B(x + 0.012, 0.03, 0.04, x + 0.02, 0.975, 0.717, claro, P), B(x + 0.12, 0.03, 0.04, x + 0.128, 0.975, 0.717, claro, P));
    out.push(B(x - 0.025, 0.97, 0.49, x + 0.165, 0.995, 0.62, DORADO), B(x + 0.02, 0.975, 0.52, x + 0.12, 1.0, 0.59, cuero), B(x + 0.06, 0.99, 0.5, x + 0.08, 1.006, 0.6, DORADO, P), B(x + 0.01, 0.97, 0.22, x + 0.13, 0.988, 0.49, shade(cuero, 1.2)));
    for (const z of [0.26, 0.33, 0.4]) out.push(B(x + 0.06, 0.988, z, x + 0.08, 0.991, z + 0.02, LATON, P));
  }
  // El cierre y las asas de los lados
  out.push(B(0.91, 0.93, 0.36, 1.09, 0.975, 0.58, LATON), B(0.95, 0.975, 0.4, 1.05, 0.99, 0.5, DORADO), B(0.985, 0.99, 0.43, 1.015, 0.993, 0.47, cuero, P));
  for (const [a, b] of [[0.015, 0.05], [1.95, 1.985]]) out.push(B(a, 0.34, 0.28, b, 0.66, 0.33, cuero), B(a, 0.34, 0.28, b, 0.39, 0.38, LATON), B(a, 0.61, 0.28, b, 0.66, 0.38, LATON));
  // Las etiquetas: un faro, un sol sobre el mar, un sello redondo y una de rayas, algo torcidas en escalón
  const y = 0.92;
  const eti = (x, z, w, h, c) => out.push(B(x - 0.012, y + 0.032, z - 0.012, x + w + 0.012, y + 0.036, z + h + 0.012, CREMA, P), B(x, y + 0.036, z, x + w, y + 0.04, z + h, c, P));
  eti(0.62, 0.14, 0.24, 0.2, [72, 120, 142]);
  out.push(B(0.72, y + 0.04, 0.15, 0.77, y + 0.044, 0.3, CREMA, P), B(0.72, y + 0.044, 0.2, 0.77, y + 0.046, 0.23, [184, 62, 52], P), B(0.715, y + 0.04, 0.3, 0.775, y + 0.046, 0.325, DORADO, P), B(0.62, y + 0.04, 0.14, 0.86, y + 0.043, 0.165, [60, 92, 72], P));
  eti(1.14, 0.17, 0.26, 0.18, [226, 138, 84]);
  out.push(B(1.23, y + 0.04, 0.23, 1.31, y + 0.044, 0.31, [255, 226, 138], P), B(1.14, y + 0.04, 0.17, 1.4, y + 0.045, 0.23, [58, 104, 128], P), B(1.18, y + 0.045, 0.2, 1.24, y + 0.047, 0.21, CREMA, P), B(1.3, y + 0.045, 0.19, 1.36, y + 0.047, 0.2, CREMA, P));
  eti(1.66, 0.2, 0.15, 0.15, [118, 142, 100]);
  out.push(B(1.69, y + 0.04, 0.23, 1.78, y + 0.044, 0.32, CREMA, P), B(1.715, y + 0.044, 0.255, 1.755, y + 0.046, 0.295, [184, 62, 52], P));
  eti(0.2, 0.22, 0.15, 0.13, CREMA);
  for (const [k, c] of [[0, [184, 62, 52]], [1, [72, 120, 142]], [2, [184, 62, 52]]]) out.push(B(0.2 + k * 0.055, y + 0.04, 0.22, 0.23 + k * 0.055, y + 0.044, 0.35, c, P));
  // Y dos arriba, en la tapa, por donde no va el libro
  out.push(B(0.92, 0.2, 0.7, 1.12, 0.38, 0.703, CREMA, P), B(0.935, 0.215, 0.703, 1.105, 0.365, 0.705, [160, 92, 130], P));
  return out;
}

/** Dónde se apoya el libro en la mesa de atril: el centro de la tabla, en casillas de la mesa, y su inclinación (radianes). */
export const ATRIL = Object.freeze({ x: 0.52, y: 0.5, z: 0.955, giro: 0.5, celda: [0, 0] });

/** Mesa de atril: la tabla inclinada a la izquierda, con su tope, y el cajoncito de los lápices. */
export function mesaAtril(T) {
  const claro = shade(T, 1.16);
  const hondo = shade(T, 0.74);
  const out = [];
  // Patas en lira, con travesaño de latón
  for (const x of [0.2, 1.66]) {
    out.push(B(x, 0.12, 0, x + 0.14, 0.88, 0.07, hondo), B(x - 0.01, 0.1, 0, x + 0.15, 0.2, 0.09, T), B(x - 0.01, 0.8, 0, x + 0.15, 0.9, 0.09, T));
    for (const [y0, z0, z1] of [[0.3, 0.07, 0.2], [0.24, 0.2, 0.42], [0.3, 0.42, 0.56]]) out.push(B(x + 0.03, y0, z0, x + 0.11, y0 + 0.09, z1, T), B(x + 0.03, 1 - y0 - 0.09, z0, x + 0.11, 1 - y0, z1, T));
    out.push(B(x + 0.01, 0.2, 0.5, x + 0.13, 0.8, 0.56, claro), B(x + 0.05, 0.43, 0.2, x + 0.09, 0.57, 0.44, LATON, P));
  }
  out.push(B(0.34, 0.47, 0.28, 1.66, 0.53, 0.33, LATON, P), B(0.97, 0.45, 0.26, 1.03, 0.55, 0.35, DORADO));
  // El tablero y, a la derecha, el cajoncito con una cinta asomando
  out.push(B(0.06, 0.08, 0.6, 1.94, 0.92, 0.66, T), B(0.03, 0.05, 0.66, 1.97, 0.95, 0.7, claro), B(0.14, 0.14, 0.54, 1.86, 0.86, 0.6, hondo));
  out.push(B(1.1, 0.86, 0.44, 1.8, 0.89, 0.6, hondo), B(1.12, 0.3, 0.45, 1.78, 0.86, 0.59, shade(T, 0.84)), B(1.12, 0.89, 0.455, 1.78, 0.925, 0.59, claro), B(1.41, 0.925, 0.5, 1.49, 0.965, 0.545, LATON), B(1.62, 0.925, 0.4, 1.66, 0.935, 0.56, [176, 64, 56], P));
  // La ranura de los lápices, al fondo del tablero
  out.push(B(1.1, 0.09, 0.7, 1.86, 0.2, 0.703, hondo, P));
  for (const [k, c] of [[0, [222, 176, 84]], [1, [176, 64, 56]], [2, [72, 110, 130]]]) {
    const x = 1.16 + k * 0.06;
    out.push(B(x, 0.1 + k * 0.032, 0.703, x + 0.46, 0.122 + k * 0.032, 0.725, c, P), B(x + 0.46, 0.103 + k * 0.032, 0.705, x + 0.5, 0.119 + k * 0.032, 0.721, CREMA, P), B(x + 0.5, 0.107 + k * 0.032, 0.708, x + 0.515, 0.115 + k * 0.032, 0.717, HIERRO, P));
  }
  // El atril: la tabla sube hacia el fondo; debajo, su soporte con arco y la cremallera de latón
  const z = (y) => ATRIL.z - 0.02 - (y - ATRIL.y) * Math.tan(ATRIL.giro);
  const N = 36;
  const [y0, y1] = [0.14, 0.86];
  for (let k = 0; k < N; k += 1) {
    const a = y0 + ((y1 - y0) * k) / N;
    const b = y0 + ((y1 - y0) * (k + 1)) / N;
    const alto = z((a + b) / 2);
    const borde = k < 2 || k >= N - 2;
    out.push(B(0.1, a, alto - 0.05, 0.94, b, alto, borde ? claro : T, P));
    if (!borde) out.push(B(0.13, a, alto, 0.15, b, alto + 0.004, LATON, P), B(0.89, a, alto, 0.91, b, alto + 0.004, LATON, P));
    if (a > 0.2 && a < 0.8 && alto - 0.05 > 0.74) for (const x of [0.16, 0.83]) out.push(B(x, a, 0.7, x + 0.05, b, alto - 0.05, hondo, P));
  }
  // El tope, donde se apoya el pie del libro
  out.push(B(0.08, 0.85, 0.7, 0.96, 0.91, z(0.86) + 0.07, claro), B(0.2, 0.91, 0.74, 0.84, 0.915, 0.79, LATON, P));
  for (const x of [0.28, 0.74]) out.push(B(x, 0.84, z(0.86) + 0.07, x + 0.03, 0.9, z(0.86) + 0.12, LATON, P));
  return out;
}

// ── Las fichas ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

const NOGAL = [110, 70, 46];
const CAOBA = [118, 54, 40];
const ROBLE = [166, 118, 74];
const base = { cat: 'mesas', capa: 'suelo' };

export const VARIANTES_LECTURA = [
  { id: 'velador-marmol', rareza: 'raro', precio: 300, rol: 'mesita', nombre: 'Velador de mármol', ...base, w: 2, d: 1, sup: 0.7, tonos: [MARMOL, [170, 190, 176], [86, 82, 90]], forma: veladorMarmol },
  { id: 'mesita-costura', rareza: 'raro', precio: 450, rol: 'mesita', nombre: 'Mesita de costura', ...base, w: 2, d: 1, sup: 0.7, tonos: [ROBLE, NOGAL, [196, 204, 184]], forma: mesitaCostura },
  { id: 'baul-viaje', rareza: 'especial', hito: { obras: 1 }, guino: 'El regalo de tu primera obra', rol: 'mesita', nombre: 'Baúl de viaje', ...base, w: 2, d: 1, sup: 0.72, tonos: [[74, 96, 88], [134, 74, 48], [66, 78, 108]], forma: baulViaje },
  { id: 'mesa-atril', rareza: 'especial', hito: { reformas: 2 }, guino: 'El regalo de tu galería', rol: 'mesita', nombre: 'Mesa de atril', ...base, w: 2, d: 1, sup: 0.7, atril: ATRIL, tonos: [CAOBA, NOGAL, ROBLE], forma: mesaAtril },
  { id: 'libreria-nogal', rareza: 'raro', precio: 600, rol: 'estanteria', nombre: 'Librería de nogal', ...base, w: 2, d: 1, sup: 3.6, accion: 'libreria', tonos: [NOGAL, CAOBA, ROBLE], forma: libreriaNogal },
  { id: 'estanteria-arco', rareza: 'raro', precio: 900, rol: 'estanteria', nombre: 'Estantería de arco', ...base, w: 2, d: 1, sup: 3.4, hornacina: true, accion: 'libreria', luz: [1, 1.5, 3.05], tonos: [[222, 208, 182], [142, 160, 132], [128, 82, 54]], forma: estanteriaArco },
  { id: 'libreria-emplomada', rareza: 'especial', hito: { obras: 2 }, guino: 'El regalo de tu segunda obra', rol: 'estanteria', nombre: 'Librería de cristal emplomado', ...base, w: 2, d: 1, sup: 3.42, accion: 'libreria', luz: [1, 1.5, 3.05], tonos: [[96, 58, 42], [56, 78, 66], [58, 52, 60]], forma: libreriaEmplomada },
  { id: 'gran-libreria', rareza: 'especial', hito: { obras: 3 }, guino: 'El regalo de tu tercera obra', rol: 'estanteria', nombre: 'La gran librería', ...base, w: 3, d: 1, sup: 3.4, hornacina: true, accion: 'libreria', luz: [1.2, 1.35, 3.2], tonos: [[98, 60, 42], CAOBA, [58, 80, 68]], forma: granLibreria },
  // Las dos parejas de otros mundos (variantesMundos.js): anime y fantasía
  { id: 'kotatsu', rareza: 'raro', precio: 500, rol: 'mesita', nombre: 'Kotatsu con su edredón', ...base, w: 2, d: 1, sup: 0.7, tonos: [[172, 62, 60], [64, 92, 134], [98, 124, 92]], forma: kotatsu },
  { id: 'estanteria-santuario', rareza: 'raro', precio: 1000, rol: 'estanteria', nombre: 'Estantería del santuario en flor', ...base, w: 2, d: 1, sup: 3.41, hornacina: true, accion: 'libreria', luz: [1, 1.5, 3.05], tonos: [[190, 58, 42], [58, 68, 104], [86, 112, 92]], forma: estanteriaSantuario },
  { id: 'mesa-raices', rareza: 'raro', precio: 500, rol: 'mesita', nombre: 'Mesa de raíces y runas', ...base, w: 2, d: 1, sup: 0.7, tonos: [[158, 112, 70], [104, 76, 66], [186, 176, 160]], forma: mesaRaices },
  { id: 'libreria-bosque', rareza: 'raro', precio: 1000, rol: 'estanteria', nombre: 'Librería del bosque encantado', ...base, w: 2, d: 1, sup: 3.41, hornacina: true, accion: 'libreria', luz: [1, 1.5, 3.05], tonos: [[92, 138, 74], [206, 116, 52], [118, 108, 178]], forma: libreriaBosque },
];
/**
 * Cifras e hitos aprobados por Francisco (7-12-2026, «Sí, constrúyelas»), los mismos que en el servidor
 * (20270129120000_variantes_lectura.sql): `precio`, en el almacén, y como lo premium nunca se rebaja ni sale en sobres; `hito`, la
 * obra o la reforma que la regala (no se vende: llega envuelta junto a la puerta, también a quien ya la había hecho).
 */
export const PIEZAS_LECTURA = Object.fromEntries(VARIANTES_LECTURA.filter((v) => v.precio).map((v) => [v.id, v.precio]));
export const HITOS_LECTURA = VARIANTES_LECTURA.filter((v) => v.hito).map((v) => ({ id: v.id, ...v.hito }));
/** Sus fichas para el catálogo, sin el dibujo. */
export const FICHAS_LECTURA = VARIANTES_LECTURA.map(({ forma: _forma, precio: _precio, hito: _hito, ...ficha }) => ficha);
export const ESTANTERIAS_LECTURA = VARIANTES_LECTURA.filter((v) => v.rol === 'estanteria').map((v) => v.id);
export const MESITAS_LECTURA = VARIANTES_LECTURA.filter((v) => v.rol === 'mesita').map((v) => v.id);
