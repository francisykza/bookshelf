// Las paredes con revestimiento (Francisco, 7-12-2026, «Sí, las paredes»; docs/qa/economia-reconfortante.md §C1): eliges el
// revestimiento y lo tiñe el color de la pared. Cinco se compran en el almacén y cinco son los regalos a mitad de camino de la
// hucha. Cada uno es un dibujo de píxel que se pinta sobre la lámina de la pared, a la misma densidad que el suelo (32 px por
// celda), con la rampa de tonos del color elegido; la luz de la habitación (bandas de lámpara, tarde y noche) se le aplica después
// en `wallTexture`, igual que al liso. Sin imágenes: todo sale de aquí.
import { createRaster, noise, rgb } from '../minigames/libreria-puerto/raster';
// La lista (nombres, precios y regalos) está en catalog.js: REVESTIMIENTOS

const mezcla = (a, b, k) => a.map((v, i) => Math.round(v * (1 - k) + b[i] * k));
/** Un número entre 0 y 1, siempre el mismo para cada (a, b). */
const azar = (a, b) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const ORO = [214, 172, 84];
const ORO_OSCURO = [150, 108, 44];
const CREMA = [238, 226, 200];
const MADERA = [104, 66, 42];
const LADRILLO = [168, 92, 68];
const PERGAMINO = [222, 198, 154];
const TINTA = [96, 66, 44];
const NOCHE = [38, 46, 82];
const HOJA = [112, 136, 92];

/**
 * Prepara un revestimiento para el color `tono` de la pared. Devuelve `pinta(p)` con p = { x, y, s, z, w, h, luz } (píxel, celda a
 * lo largo de la pared, altura en celdas desde el suelo (y la `y` del píxel también se cuenta desde el suelo), largo y alto de la pared, y la banda de luz 0–5), que da el color
 * empaquetado de ese píxel, o null para dejar el enlucido liso de siempre. `rampOf` y `bayerAt`, los del tramado de la casa.
 */
export function revestimiento(id, tono, { rampOf, bayerAt }) {
  if (!id || id === 'liso') return null;
  const rampa = rampOf(tono);
  const tramado = (x, y) => bayerAt(x, y) - 0.5;
  const de = (base, k = 0) => rampOf(k ? mezcla(base, tono, k) : base);
  // Lo que da la luz al propio dibujo: donde la lámpara alumbra, un tono más claro (como el liso)
  const sube = (ramp, i, luz) => ramp[Math.min(4, i + (luz >= 4 ? 1 : 0))];

  if (id === 'rayas') {
    // Rayas verticales de un cuarto de celda, la oscura con un filete claro a cada lado
    return ({ s, z, h, luz }) => {
      if (z > h - 0.22) return null;
      const k = Math.floor(s * 4);
      const dentro = s * 4 - k;
      if (k % 2 === 0) return null;
      if (dentro < 0.07 || dentro > 0.93) return rampa[4];
      return sube(rampa, 2, luz);
    };
  }

  if (id === 'ramitos') {
    // Ramitos al tresbolillo cada media celda: una flor de cinco por cinco en rosa viejo con el botón dorado, su tallo y dos hojas
    const hoja = de(HOJA, 0.2);
    const flor = de([196, 96, 100], 0.2);
    const centro = de(ORO);
    return ({ x, y, z, h, luz }) => {
      if (z > h - 0.22) return null;
      const fila = Math.floor(y / 16);
      const dx = ((x + (fila % 2) * 8) % 16) - 8;
      // La y cuenta desde el suelo: la flor arriba y el tallo por debajo
      const dy = 5 - (y % 16);
      const lejos = Math.max(Math.abs(dx), Math.abs(dy));
      if (dx === 0 && dy === 0) return centro[4];
      if (lejos === 1) return sube(flor, Math.abs(dx) + Math.abs(dy) === 2 ? 2 : 3, luz);
      if ((Math.abs(dx) === 2 && dy === 0) || (Math.abs(dy) === 2 && dx === 0)) return flor[2];
      if (dx === 0 && dy >= 3 && dy <= 6) return hoja[1];
      if ((dy === 4 && (dx === -1 || dx === -2)) || (dy === 5 && (dx === 1 || dx === 2))) return sube(hoja, Math.abs(dx) === 2 ? 3 : 2, luz);
      return null;
    };
  }

  if (id === 'friso') {
    // Hasta 1,1 de alto, friso de tablas verticales de media celda en madera (apenas teñida del color), con su moldura encima
    const madera = de(MADERA, 0.18);
    return ({ x, y, s, z, luz }) => {
      if (z > 1.22) return null;
      if (z > 1.1) return z > 1.18 ? madera[4] : sube(madera, 3, luz);
      if (z > 1.06) return madera[0];
      const n = Math.floor(s * 2);
      const tabla = s * 2 - n;
      if (tabla < 0.05) return madera[0];
      if (tabla < 0.1) return madera[3];
      // La veta: líneas finas a lo largo de cada tabla, y cada tabla de un tono algo distinto
      const veta = noise(tabla * 9 + n * 5.3, z * 1.4 + n) > 0.66 ? -1 : 0;
      const tono = azar(n, 4) > 0.6 ? 3 : 2;
      return sube(madera, tono + veta + (tramado(x, y) > 0.42 ? -1 : 0), luz);
    };
  }

  if (id === 'ladrillo') {
    // Ladrillo pintado del color: hiladas de 6 px con su llaga, al tresbolillo; cada ladrillo, su tono
    const ladrillo = de(LADRILLO, 0.45);
    const llaga = de(mezcla(tono, CREMA, 0.5));
    return ({ x, y, z, h, luz }) => {
      if (z > h - 0.2) return null;
      const fila = Math.floor(y / 6);
      const xx = x + (fila % 2) * 8;
      if (y % 6 === 5 || xx % 16 === 15) return llaga[2];
      const cual = azar(Math.floor(xx / 16), fila);
      const i = cual < 0.22 ? 1 : cual > 0.82 ? 3 : 2;
      // El canto de arriba de cada ladrillo, un pelo más claro
      return sube(ladrillo, y % 6 === 0 ? Math.min(4, i + 1) : i, luz);
    };
  }

  if (id === 'azulejo') {
    // Zócalo de azulejo hidráulico hasta 1 de alto: losetas de media celda con una flor de cuatro pétalos en el color y su cenefa
    const pieza = de(tono);
    const crema = de(CREMA);
    const oscuro = de(mezcla(tono, [40, 40, 50], 0.45));
    return ({ x, y, z, luz }) => {
      if (z > 1.08) return null;
      if (z > 1.0) return z > 1.05 ? oscuro[1] : sube(crema, 3, luz);
      const u = (x % 16) - 7.5;
      const v = (y % 16) - 7.5;
      if (Math.abs(u) > 7 || Math.abs(v) > 7) return crema[1];
      const r = Math.hypot(u, v);
      // Los pétalos (en las diagonales), un rombo en el centro y un cuarto de círculo en cada esquina, que se unen con el vecino
      if (Math.abs(u) + Math.abs(v) < 3) return oscuro[2];
      if (Math.abs(Math.abs(u) - Math.abs(v)) < 2.2 && r < 6.2 && r > 2.6) return sube(pieza, 2, luz);
      if (Math.hypot(Math.abs(u) - 7.5, Math.abs(v) - 7.5) < 4) return oscuro[3];
      return sube(crema, 3, luz);
    };
  }

  if (id === 'mapas') {
    // Papel de mapas: pergamino con costas a tinta, el mar rayado con su punteado y la retícula de meridianos
    const papel = de(PERGAMINO, 0.2);
    const tinta = de(TINTA);
    return ({ x, y, s, z, w, h, luz }) => {
      if (z > h - 0.2) return null;
      const n = noise(s * 0.55 + w, z * 0.7 + 3) * 0.75 + noise(s * 1.8 + 5, z * 2 + 1) * 0.25;
      if (Math.abs(n - 0.5) < 0.01) return tinta[1];
      const mar = n < 0.5;
      if ((x % 48 === 0 || y % 48 === 0) && (x + y) % 3 !== 0) return tinta[3];
      // En el mar, las líneas de costa que se repiten hacia fuera; en tierra, algún monte en tinta
      if (mar && Math.abs((((0.5 - n) * 60) % 2.4) - 1.2) < 0.08) return papel[1];
      if (!mar && x % 7 === 0 && y % 5 === 0 && noise(s * 2 + 7, z * 2) > 0.62) return tinta[2];
      return sube(papel, mar ? 2 : 3, luz);
    };
  }

  if (id === 'biblioteca') {
    // Paneles de madera oscura con molduras: el cuarterón de una celda con el canto claro arriba y a la izquierda
    const madera = de(MADERA, 0.12);
    return ({ x, y, s, z, h, luz }) => {
      if (z > h - 0.2) return madera[1];
      const alto = z < 1.0 ? 1.0 : (h - 1.2) / 2;
      const zz = z < 1.0 ? z : (z - 1.0) % alto;
      const ss = s - Math.floor(s);
      if (z >= 0.96 && z < 1.06) return z > 1.02 ? madera[4] : madera[0];
      const borde = Math.min(ss, 1 - ss, zz / alto, 1 - zz / alto);
      if (borde < 0.05) return madera[0];
      if (borde < 0.1) return ss < 0.1 || zz / alto > 0.9 ? madera[3] : madera[1];
      if (borde < 0.14) return madera[1];
      return sube(madera, 2 + (tramado(x, y) > 0.4 ? -1 : 0), luz);
    };
  }

  if (id === 'estrellas') {
    // Papel de noche con estrellas: el fondo, el color hondo con azul noche; estrellas doradas de dos tamaños
    const cielo = de(NOCHE, 0.3);
    const oro = de(ORO);
    return ({ x, y, z, h, luz }) => {
      if (z > h - 0.2) return null;
      const cx = Math.floor(x / 12);
      const cy = Math.floor(y / 12);
      const a = azar(cx, cy);
      const px = 2 + Math.floor(azar(cy, cx + 7) * 8);
      const py = 2 + Math.floor(azar(cx + 3, cy + 1) * 8);
      const dx = (x % 12) - px;
      const dy = (y % 12) - py;
      if (a < 0.18 && ((Math.abs(dx) <= 1 && dy === 0) || (Math.abs(dy) <= 1 && dx === 0))) return dx === 0 && dy === 0 ? oro[4] : oro[3];
      if (a >= 0.18 && a < 0.5 && dx === 0 && dy === 0) return oro[2];
      return sube(cielo, 1 + (tramado(x, y) > 0.42 ? 1 : 0), luz);
    };
  }

  if (id === 'terciopelo') {
    // Terciopelo del color, con brillos suaves en vertical; arriba, la cenefa dorada de grecas, y a media altura un junquillo de oro
    const tela = rampa;
    const oro = de(ORO);
    const fondo = de(ORO_OSCURO, 0.3);
    return ({ x, y, s, z, h, luz }) => {
      if (z > h - 0.2) return null;
      const arriba = h - 0.78;
      if (z > arriba && z < arriba + 0.36) {
        const zz = Math.floor((z - arriba) * 32);
        if (zz === 0 || zz === 10) return oro[1];
        // La greca: un meandro de 10 × 10
        const gx = x % 10;
        const gy = zz - 1;
        const greca = gy === 0 || (gx === 0 && gy < 8) || (gy === 7 && gx < 7) || (gx === 6 && gy > 2 && gy < 8) || (gy === 3 && gx > 2 && gx < 7) || (gx === 3 && gy > 2 && gy < 6);
        return greca ? oro[3] : fondo[1];
      }
      if (z > 0.96 && z < 1.04) return z > 1.0 ? oro[3] : oro[1];
      const brillo = noise(s * 1.6 + 2, 1) * 0.8 + noise(s * 6, 4) * 0.2;
      const i = (brillo > 0.62 ? 3 : brillo < 0.36 ? 1 : 2) - (tramado(x, y) > 0.38 ? 1 : 0);
      return sube(tela, i, luz);
    };
  }

  if (id === 'mural') {
    // Mural del puerto al atardecer, pintado a mano: cielo en bandas, el sol, montes, el mar con reflejos y barquitas a vela
    const banda = [
      [246, 214, 150],
      [242, 178, 128],
      [226, 140, 120],
      [176, 112, 132],
      [120, 98, 138],
    ].map((c) => rgb(...mezcla(c, tono, 0.12)));
    const monte = de([96, 82, 110], 0.15);
    const mar = de([70, 98, 136], 0.12);
    const sol = de([255, 232, 170]);
    const vela = de(CREMA);
    return ({ x, y, s, z, w, h, luz }) => {
      if (z > h - 0.2) return null;
      const horizonte = 1.35;
      const solS = w * 0.62;
      const t = tramado(x, y);
      if (z > horizonte) {
        // Los montes: dos capas de siluetas suaves
        const cima = horizonte + 0.18 + noise(s * 0.7 + w, 2) * 0.42;
        if (z < cima) return monte[z < cima - 0.12 ? 1 : 2];
        const ds = Math.hypot(s - solS, (z - (horizonte + 0.55)) * 1.1);
        if (ds < 0.34) return sol[ds < 0.26 ? 4 : 3];
        // El cielo, de arriba (malva) al horizonte (dorado), en bandas con el borde tramado
        const k = Math.max(0, Math.min(4, Math.floor(((h - z) / (h - horizonte)) * 5 + t * 0.6)));
        return banda[4 - k];
      }
      // El mar: reflejo del sol en rayas cortas, barquitas a vela de vez en cuando
      const reflejo = Math.abs(s - solS) < 0.5 - (horizonte - z) * 0.18 && Math.floor(y / 3) % 2 === 0 && azar(Math.floor(x / 4), Math.floor(y / 3)) > 0.35;
      if (reflejo) return sol[3];
      const barco = Math.floor(s / 1.7);
      const bs = s - barco * 1.7 - 0.6;
      if (azar(barco, 9) > 0.45 && z > 1.05 && z < 1.3) {
        const sz = z - 1.05;
        if (Math.abs(bs) < 0.2 - sz * 0.6 && sz > 0.06) return vela[3];
        if (sz < 0.06 && Math.abs(bs) < 0.16) return monte[0];
      }
      const ola = (x + Math.floor(y / 2) * 3) % 9 === 0 && y % 3 === 0;
      return sube(mar, ola ? 3 : z < 0.5 ? 1 : 2, luz);
    };
  }

  return null;
}

// Solo por sus rampas de tonos y su tramado, como en materials.js
let sonda = null;
const raster = () => (sonda ??= createRaster({ W: 2, H: 2, S: 1, yaw: 0, ox: 0, oy: 0 }));
const muestras = new Map();

/**
 * 1.218 · La muestra de una pared (para Decorar y el muestrario del almacén): un trozo de 2 × 2 celdas, del zócalo hacia arriba,
 * con el revestimiento (o liso, con null) en ese color. Devuelve la dirección de la imagen (se guarda: se pide muchas veces).
 */
export function muestraPared(id, tono, lado = 64) {
  const clave = `${id ?? 'liso'}:${tono.join(',')}:${lado}`;
  if (muestras.has(clave)) return muestras.get(clave);
  const r = raster();
  const pinta = revestimiento(id, tono, r);
  const rampa = r.rampOf(tono);
  const px = new Uint32Array(lado * lado);
  const k = 64 / lado;
  for (let y = 0; y < lado; y += 1)
    for (let x = 0; x < lado; x += 1) {
      // Una pared de 2 de largo y 2,6 de alto, vista de 0,5 a 2,5: se ve el zócalo, el friso y el cielo del mural
      const X = Math.floor(x * k);
      const Y = Math.floor(y * k);
      const s = (X + 0.5) / 32;
      const z = 2.5 - (Y + 0.5) / 32;
      const propio = pinta?.({
        x: X,
        y: Math.floor(z * 32),
        s,
        z,
        w: 2,
        h: 2.6,
        luz: 0,
      });
      // El liso, de un solo tono: en tan poco sitio, las manchas del enlucido parecían humedades
      px[y * lado + x] = propio ?? rampa[3];
    }
  let url = null;
  try {
    const lienzo = document.createElement('canvas');
    lienzo.width = lado;
    lienzo.height = lado;
    lienzo.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), lado, lado), 0, 0);
    url = lienzo.toDataURL();
  } catch {
    url = null;
  }
  muestras.set(clave, url);
  return url;
}

/** Los dos colores de cada regalo de la hucha: el del papel y el de su dibujo (para el rollo de la caja). */
const ROLLO = {
  mapas: [PERGAMINO, TINTA],
  biblioteca: [MADERA, ORO],
  estrellas: [NOCHE, ORO],
  terciopelo: [[60, 96, 76], ORO],
  mural: [
    [226, 140, 120],
    [70, 98, 136],
  ],
};

/**
 * 1.218 · Lo que sale de la caja con un regalo de pared: un rollo de papel pintado, de pie, con dos vueltas de su dibujo y la
 * punta desenrollada. En cajas como las de furniture.js ({ b: [x0, y0, z0, x1, y1, z1], c }), con el centro en el origen.
 */
export function rolloDePared(id) {
  const [papel, dibujo] = ROLLO[id] ?? [CREMA, ORO];
  const claro = papel.map((v) => Math.min(255, Math.round(v * 1.12)));
  const r = 0.09;
  const out = [];
  // El rollo: tres cajas cruzadas que hacen de cilindro
  for (const [a, b] of [
    [r, r * 0.6],
    [r * 0.6, r],
    [r * 0.82, r * 0.82],
  ])
    out.push({ b: [-a, -b, 0, a, b, 0.5], c: papel });
  // Dos vueltas del dibujo, una arriba y otra abajo
  for (const z of [0.07, 0.4])
    out.push(
      {
        b: [-r - 0.004, -r * 0.62, z, r + 0.004, r * 0.62, z + 0.035],
        c: dibujo,
      },
      {
        b: [-r * 0.62, -r - 0.004, z, r * 0.62, r + 0.004, z + 0.035],
        c: dibujo,
      },
    );
  // La punta desenrollada, como una hoja que cae por delante
  out.push({
    b: [-r * 0.7, r, 0.02, r * 0.7, r + 0.012, 0.46],
    c: claro,
    plano: true,
  });
  out.push({
    b: [-r * 0.7, r + 0.013, 0.2, r * 0.7, r + 0.016, 0.24],
    c: dibujo,
    plano: true,
  });
  return out;
}
