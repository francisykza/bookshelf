// 1.204 · Las vistas de la terracita: un panorama de píxel que la rodea por delante y por los lados, más allá de la barandilla.
// Cielo con nubes (o estrellas de noche), montes al fondo, el mar con sus brillos y un par de barcas, y los tejados del barrio
// bajando hacia el puerto, con sus ventanas encendidas al caer la tarde. Los mismos colores y la misma luz de la hora que lo que
// se ve por las ventanas (exterior.js). Se pinta en un lienzo; quien lo usa lo pone en un cilindro abierto alrededor de la
// terracita (interior3d.js) y lo repinta al cambiar la hora.
// 1.205 · Con vida (Francisco: «el fondo de la terraza se ve demasiado estático»): cuatro fases que se van turnando (los brillos
// del mar corren, las barcas se mecen, sale humo de las chimeneas y de noche titilan las estrellas) y las nubes en su propia
// capa (`pintarNubes`), que pasa despacio por delante del cielo.
// 1.206 · Con fondo (Francisco: «la terraza se sigue viendo muy plana y vacía en cuanto al fondo»): tres capas a distinta
// distancia (CAPAS_VISTA), el puerto con su faro, islas y un ferri, un campanario, gaviotas y las azoteas de al lado.
import { LEAF } from '../edificio/facade';
import { hash, noise, rgb } from '../minigames/libreria-puerto/raster';
import { GLINT, LIT, MOUNT, RIDGE, SKY, TILE, TINT, WALLS, WATER, toCanvas } from './exterior';

/**
 * El cilindro de la vista: radio y alto (en celdas), y de dónde a dónde llega. 1.205: 196° y no 205°: con más, sus bordes
 * volvían por detrás de la fachada y se metían en la esquina de tu cuarto (una franja de cielo junto a la pared).
 */
export const VISTA = Object.freeze({ radio: 9, y0: -6, y1: 10, abre: (196 * Math.PI) / 180 });
/** Cuántas fases tiene la vista (se turnan) y cada cuánto se pasa a la siguiente. */
export const VISTA_FASES = 4;
/** Píxeles del lienzo por celda: la misma finura que el resto de la escena. */
const PX = 20;
/** El horizonte, a la altura de los ojos de pie. */
const HORIZONTE = 2.05;

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const tinte = (c, hora) => c.map((v, i) => v * TINT[hora][i]);

const medidas = () => {
  const W = Math.round(VISTA.radio * VISTA.abre * PX);
  const H = Math.round((VISTA.y1 - VISTA.y0) * PX);
  return { W, H, hz: Math.round((VISTA.y1 - HORIZONTE) * PX) };
};

/** Las nubes, en un lienzo transparente del mismo tamaño que la vista: van en su capa y se desplazan. De noche, pocas y oscuras. */
export function pintarNubes(hora) {
  const { W, H, hz } = medidas();
  const pix = new Uint32Array(W * H);
  const pon = (x, y, c) => {
    if (y >= 0 && y < H) pix[y * W + ((x % W) + W) % W] = rgb(...c);
  };
  const nube = { alba: [255, 210, 192], dia: [246, 244, 236], tarde: [250, 206, 170], noche: [58, 62, 92] }[hora];
  const sombra = { alba: [190, 143, 184], dia: [214, 222, 228], tarde: [214, 150, 150], noche: [44, 46, 74] }[hora];
  const cuantas = hora === 'noche' ? 4 : 9;
  for (let n = 0; n < cuantas; n += 1) {
    const cx = Math.floor(hash(n, 3) * W);
    const cy = Math.floor(20 + hash(n, 7) * (hz - 70));
    const largo = 40 + Math.floor(hash(n, 11) * 70);
    for (let x = -largo; x < largo; x += 1) {
      const alto = Math.floor(10 * Math.sqrt(Math.max(0, 1 - (x / largo) ** 2)) * (0.6 + 0.4 * noise((cx + x) / 9, n)));
      for (let y = -alto; y <= 2; y += 1) pon(cx + x, cy + y, y > 0 ? sombra : nube);
    }
  }
  return toCanvas(W, H, pix);
}

/**
 * 1.206 · Con fondo (Francisco, 4-12-2026: «la terraza se sigue viendo muy plana y vacía en cuanto al fondo»): además del
 * panorama de siempre (lo lejano), dos capas más cerca, cada una en su cilindro, que al andar o girar se mueven distinto (se nota la
 * distancia): `medio`, los tejados de media distancia con el campanario y las gaviotas; `cerca`, los tejados de al lado, con sus
 * azoteas (ropa tendida, macetas, el depósito del agua, antenas y un gato dormido). `radio`: el del cilindro; `extra`: píxeles de
 * más por abajo (lo de cerca se ve más hacia abajo). Todas se pintan con el mismo ancho en píxeles: desde el centro de la terracita,
 * cada píxel se ve del mismo tamaño en todas.
 */
export const CAPAS_VISTA = Object.freeze([Object.freeze({ capa: 'medio', radio: 6.4, extra: 60 }), Object.freeze({ capa: 'cerca', radio: 4.6, extra: 170 })]);

/**
 * Dónde va el cilindro de una capa de radio `radio`: su alto (en celdas) y la altura de su centro, para que su horizonte quede a la
 * altura de los ojos como el del lejano (lo que está más cerca, a escala: igual de grande visto desde el centro).
 */
export function cilindroDeCapa(radio, extra = 0) {
  const { H, hz } = medidas();
  const k = radio / VISTA.radio;
  const arriba = HORIZONTE + (hz / PX) * k;
  const alto = ((H + extra) / PX) * k;
  return { alto, centro: arriba - alto / 2 };
}

/** Las filas del barrio, de la más lejana a la más cercana (cada una más grande y más abajo). */
const filasDelBarrio = (hz, mar) => [
  { arriba: hz + mar - 4, alto: 22, ancho: [18, 30], semilla: 1 },
  { arriba: hz + mar + 12, alto: 34, ancho: [26, 42], semilla: 2 },
  { arriba: hz + mar + 34, alto: 50, ancho: [36, 58], semilla: 3 },
  { arriba: hz + mar + 66, alto: 80, ancho: [50, 80], semilla: 4 },
];

/**
 * Una fila de casas: tejado a dos aguas con sus hiladas, fachada con ventanas (encendidas al caer la tarde), chimeneas con humo y
 * algún árbol. Con `azoteas` (las de al lado), algunas son azoteas planas con su vida y las de tejado llevan antena.
 */
function filaDeCasas(pon, { arriba, alto, ancho, semilla }, { W, H, hora, fase, fondoCielo, azoteas = false }) {
  let x = -Math.floor(hash(semilla, 1) * ancho[1]);
  let n = 0;
  while (x < W) {
    n += 1;
    const w = ancho[0] + Math.floor(hash(semilla * 13, n) * (ancho[1] - ancho[0]));
    const sube = Math.floor(hash(semilla, n * 3) * alto * 0.35);
    const techo = arriba - sube;
    const pared = tinte(WALLS[Math.floor(hash(n, semilla * 7) * WALLS.length)], hora);
    const teja = tinte(TILE, hora);
    const tejaOscura = tinte(TILE.map((v) => v * 0.72), hora);
    const plana = azoteas && hash(n, semilla * 29) > 0.45;
    const caida = plana ? 0 : Math.max(4, Math.floor(w * 0.22));
    if (plana) {
      // La azotea: el pretil, con su remate, y lo que hay encima
      const pretil = pared.map((v) => v * 0.9);
      for (let y = techo - 4; y < techo; y += 1) for (let k = 0; k < w; k += 1) pon(x + k, y, y === techo - 4 ? pared.map((v) => Math.min(255, v * 1.08)) : pretil);
      azotea(pon, x, w, techo - 4, { n, semilla, hora, fase });
    } else {
      // El tejado a dos aguas, con hiladas de tejas
      for (let y = 0; y < caida; y += 1) {
        const m = Math.floor(((caida - y) / caida) * (w / 2)) - 1;
        for (let k = Math.max(0, m - 1); k < w - m + 1; k += 1) pon(x + k, techo + y, y % 3 === 2 ? tejaOscura : teja);
      }
      // La antena de las de al lado
      if (azoteas && hash(n, semilla * 31) > 0.5) {
        const ax = x + Math.floor(w / 2);
        const hierro = tinte([70, 70, 78], hora);
        for (let y = techo - 16; y < techo; y += 1) pon(ax, y, hierro);
        for (const [dy, l] of [[14, 7], [10, 5], [6, 3]]) for (let k = -l; k <= l; k += 1) pon(ax + k, techo - dy, hierro);
      }
    }
    // La fachada, con ventanas (encendidas al caer la tarde) y alguna chimenea
    for (let y = techo + caida; y < H; y += 1) for (let k = 0; k < w; k += 1) pon(x + k, y, pared);
    const vw = Math.max(2, Math.floor(w / 9));
    const vh = Math.max(3, Math.floor(vw * 1.6));
    for (let y = techo + caida + 3; y < H - vh; y += vh * 2 + 2) {
      for (let k = 3; k < w - vw - 2; k += vw * 2 + 3) {
        const luz = hora !== 'dia' && hash(x + k, y * 3 + semilla) > (hora === 'noche' ? 0.45 : 0.7);
        const c = luz ? LIT : pared.map((v) => v * 0.42);
        for (let a = 0; a < vh; a += 1) for (let b = 0; b < vw; b += 1) pon(x + k + b, y + a, c);
        // Las de cerca, con su contraventana verde a un lado
        if (azoteas && vw >= 4) for (let a = 0; a < vh; a += 1) pon(x + k + vw, y + a, tinte([70, 112, 84], hora));
      }
    }
    if (!plana && hash(n, semilla * 5) > 0.6) {
      const cx = x + Math.floor(w * (0.25 + hash(n, 9) * 0.5));
      for (let y = techo - 5; y < techo + 2; y += 1) for (let b = 0; b < 3; b += 1) pon(cx + b, y, tejaOscura);
      // Algunas echan humo: tres bocanadas que suben y se deshacen, una fase cada vez
      if (hash(n, semilla * 23) > 0.45) {
        const humo = mix(hora === 'noche' ? [96, 98, 120] : [208, 204, 200], fondoCielo, 0.35);
        for (let b = 0; b < 3; b += 1) {
          const subeHumo = ((fase + b) % VISTA_FASES) * 4 + 7;
          const anchoHumo = 1 + ((fase + b) % VISTA_FASES > 1 ? 1 : 0);
          const deriva = Math.floor(subeHumo / 6);
          for (let a = 0; a < 2; a += 1) for (let e = -anchoHumo; e <= anchoHumo; e += 1) pon(cx + 1 + e + deriva, techo - subeHumo - a, humo);
        }
      }
    }
    // Entre casa y casa, a veces un árbol que asoma
    if (hash(n, semilla * 17) > 0.7) {
      const hoja = tinte(LEAF, hora);
      const r = Math.floor(alto * 0.22);
      const tx = x + w;
      for (let a = -r; a <= r; a += 1) for (let b = -r; b <= r; b += 1) if (a * a + b * b <= r * r * (0.7 + 0.3 * hash(a, b))) pon(tx + a, arriba + b - 2, hoja);
    }
    x += w;
  }
}

/** Lo que hay en una azotea de al lado: ropa tendida que se mece, macetas, el depósito del agua o un gato dormido al sol. */
function azotea(pon, x, w, suelo, { n, semilla, hora, fase }) {
  const que = Math.floor(hash(n, semilla * 37) * 4);
  const cuerda = tinte([92, 84, 76], hora);
  if (que === 0 || que === 3) {
    // La ropa tendida entre dos palos: cada prenda se mece un píxel, a su ritmo
    const x0 = x + 4;
    const x1 = x + w - 5;
    for (let y = suelo - 14; y < suelo; y += 1) {
      pon(x0, y, cuerda);
      pon(x1, y, cuerda);
    }
    for (let k = x0; k <= x1; k += 1) pon(k, suelo - 13 + Math.round(Math.sin(((k - x0) / (x1 - x0)) * Math.PI) * 2), cuerda);
    const COLORES = [[232, 228, 216], [190, 72, 64], [86, 128, 168], [228, 196, 92], [120, 150, 104]];
    for (let k = x0 + 3, i = 0; k < x1 - 4; k += 7, i += 1) {
      const c = tinte(COLORES[(i + n) % COLORES.length], hora);
      const meneo = (fase + i) % VISTA_FASES < 2 ? 0 : 1;
      const top = suelo - 12 + Math.round(Math.sin(((k - x0) / (x1 - x0)) * Math.PI) * 2);
      for (let a = 0; a < 6; a += 1) for (let b = 0; b < 5; b += 1) pon(k + b + (a > 2 ? meneo : 0), top + a, c);
    }
  }
  if (que === 1 || que === 3) {
    // Macetas de barro con geranios
    const barro = tinte([176, 98, 66], hora);
    const hoja = tinte(LEAF, hora);
    const flor = tinte([214, 64, 76], hora);
    for (let k = x + 3; k < x + w - 6; k += 8) {
      for (let a = 0; a < 4; a += 1) for (let b = 0; b < 5; b += 1) pon(k + b, suelo - 4 + a, barro);
      for (let a = 0; a < 4; a += 1) for (let b = -1; b < 6; b += 1) if (hash(k + b, a) > 0.25) pon(k + b, suelo - 8 + a, hash(k * 3 + b, a) > 0.78 ? flor : hoja);
    }
  }
  if (que === 2) {
    // El depósito del agua sobre sus patas, con sus aros
    const chapa = tinte([150, 150, 156], hora);
    const aro = tinte([110, 110, 118], hora);
    const cx = x + Math.floor(w * 0.6);
    for (let a = 0; a < 5; a += 1) {
      pon(cx - 6, suelo - 1 - a, aro);
      pon(cx + 6, suelo - 1 - a, aro);
    }
    for (let a = 0; a < 14; a += 1) for (let b = -8; b <= 8; b += 1) pon(cx + b, suelo - 6 - a, a % 5 === 2 ? aro : chapa);
  }
  if (que === 3 || hash(n, semilla * 41) > 0.85) {
    // Un gato dormido, hecho una bola, con la cola por delante
    const gato = tinte(hash(n, 43) > 0.5 ? [214, 132, 62] : [58, 54, 60], hora);
    const gx = x + w - 12;
    for (let a = 0; a < 4; a += 1) for (let b = 0; b < 7; b += 1) if (!(a === 0 && (b === 0 || b === 6))) pon(gx + b, suelo - 4 + a, gato);
    pon(gx + 1, suelo - 5, gato);
    pon(gx + 3, suelo - 5, gato);
    for (let b = -3; b < 0; b += 1) pon(gx + b, suelo - 1, gato);
  }
}

/** Las gaviotas: planean en círculos pequeños, con las alas arriba o abajo según la fase. */
function gaviotas(pon, { W, hz, hora, fase }) {
  const blanca = tinte([244, 244, 240], hora);
  const gris = tinte([120, 124, 132], hora);
  for (const [u, alto, r, k] of [[0.38, 46, 7, 0], [0.47, 62, 5, 1], [0.63, 38, 8, 2], [0.71, 56, 6, 3]]) {
    const ang = ((fase + k) / VISTA_FASES) * Math.PI * 2;
    const gx = Math.floor(u * W + Math.cos(ang) * r);
    const gy = Math.floor(hz - alto + Math.sin(ang) * r * 0.4);
    const arribaAlas = (fase + k) % 2 === 0;
    pon(gx, gy, blanca);
    pon(gx + 1, gy, blanca);
    for (let b = 1; b <= 3; b += 1) {
      const dy = arribaAlas ? -Math.min(b, 2) : b === 3 ? 1 : 0;
      pon(gx - b, gy + dy, b === 3 ? gris : blanca);
      pon(gx + 1 + b, gy + dy, b === 3 ? gris : blanca);
    }
  }
}

/** El campanario del barrio, que asoma por encima de los tejados de media distancia, con su reloj y su campana. */
function campanario(pon, { W, base, hora }) {
  const cx = Math.floor(0.72 * W);
  const piedra = tinte([222, 204, 170], hora);
  const sombra = tinte([176, 156, 124], hora);
  const teja = tinte(TILE, hora);
  const alto = 92;
  const top = base - alto;
  for (let y = top; y < base + 60; y += 1) for (let b = -8; b <= 8; b += 1) pon(cx + b, y, b > 5 ? sombra : piedra);
  // Las cornisas
  for (const y of [top, top + 34, top + 64]) for (let b = -10; b <= 10; b += 1) pon(cx + b, y, sombra);
  // El chapitel, escalonado
  for (let y = 0; y < 24; y += 1) {
    const m = Math.floor(((24 - y) / 24) * 10);
    for (let b = -m; b <= m; b += 1) pon(cx + b, top - 24 + y, y % 3 === 2 ? tinte(TILE.map((v) => v * 0.72), hora) : teja);
  }
  for (let y = top - 32; y < top - 24; y += 1) pon(cx, y, tinte([70, 66, 72], hora));
  // El hueco de la campana (encendido de noche) y la campana
  const hueco = hora === 'noche' ? LIT.map((v) => v * 0.8) : tinte([70, 56, 52], hora);
  for (let y = top + 6; y < top + 28; y += 1) for (let b = -5; b <= 5; b += 1) if (y > top + 9 || Math.abs(b) < 4) pon(cx + b, y, hueco);
  const bronce = tinte([176, 132, 60], hora);
  for (let y = 0; y < 8; y += 1) for (let b = -Math.min(4, 1 + y); b <= Math.min(4, 1 + y); b += 1) pon(cx + b, top + 12 + y, bronce);
  // El reloj
  const esfera = tinte([246, 240, 222], hora);
  for (let a = -4; a <= 4; a += 1) for (let b = -4; b <= 4; b += 1) if (a * a + b * b <= 17) pon(cx + b, top + 46 + a, esfera);
  for (let a = 0; a < 4; a += 1) pon(cx, top + 46 - a, tinte([40, 36, 40], hora));
  for (let b = 0; b < 3; b += 1) pon(cx + b, top + 46, tinte([40, 36, 40], hora));
}

/** Lo del puerto, a lo lejos: el espigón con su faro (que gira de noche), el muelle con farolas y barcos de vela que se mecen, unas islas y el ferri en el horizonte. */
function puerto(pon, { W, hz, mar, hora, fase, monte }) {
  const lejos = (c) => tinte(c, hora);
  // Unas islas bajas en el horizonte, veladas
  for (const [u, ancho, alto] of [[0.47, 26, 5], [0.555, 16, 3]]) {
    const cx = Math.floor(u * W);
    for (let b = -ancho; b <= ancho; b += 1) {
      const h = Math.floor(alto * Math.sqrt(Math.max(0, 1 - (b / ancho) ** 2)));
      for (let y = hz - h; y < hz; y += 1) pon(cx + b, y, monte);
    }
  }
  // El ferri, con sus ojos de buey encendidos al caer la tarde
  {
    const fx = Math.floor(0.36 * W);
    const fy = hz + 2;
    for (let b = -12; b <= 12; b += 1) pon(fx + b, fy, lejos([60, 62, 78]));
    for (let b = -11; b <= 11; b += 1) pon(fx + b, fy + 1, lejos([60, 62, 78]));
    for (let y = 1; y <= 3; y += 1) for (let b = -8; b <= 7; b += 1) pon(fx + b, fy - y, lejos([236, 232, 222]));
    for (let y = 4; y <= 6; y += 1) for (let b = -1; b <= 1; b += 1) pon(fx + b, fy - y, lejos([190, 64, 56]));
    if (hora !== 'dia') for (let b = -7; b <= 6; b += 3) pon(fx + b, fy - 2, LIT);
  }
  // El espigón con el faro, a la izquierda
  const ex = Math.floor(0.25 * W);
  const piedra = lejos([150, 140, 128]);
  for (let b = -16; b <= 26; b += 1) for (let y = 0; y < 3; y += 1) pon(ex + b, hz + 10 + y, y === 0 ? lejos([176, 166, 150]) : piedra);
  const blanco = lejos([240, 236, 226]);
  const rojo = lejos([186, 58, 52]);
  for (let y = 1; y <= 22; y += 1) for (let b = -2; b <= 2; b += 1) pon(ex + b, hz + 10 - y, Math.floor(y / 5) % 2 ? rojo : blanco);
  for (let b = -3; b <= 3; b += 1) pon(ex + b, hz - 13, lejos([60, 60, 66]));
  const encendido = hora !== 'dia';
  for (let y = 14; y <= 16; y += 1) for (let b = -2; b <= 2; b += 1) pon(ex + b, hz + 10 - y - 1, encendido ? LIT : lejos([210, 210, 190]));
  for (let b = -1; b <= 1; b += 1) pon(ex + b, hz - 18, rojo);
  // De noche, el haz del faro: un lado u otro según la fase
  if (hora === 'noche') {
    const lado = fase % 2 ? 1 : -1;
    const haz = mix(LIT, [40, 44, 80], 0.45);
    for (let b = 3; b < 46; b += 1) for (let y = -Math.floor(b / 12); y <= Math.floor(b / 12); y += 1) if (hash(b, y) > 0.35) pon(ex + lado * b, hz - 15 + y, haz);
  }
  // El muelle, a la orilla, con sus farolas y los barcos de vela amarrados
  const x0 = Math.floor(0.39 * W);
  const x1 = Math.floor(0.65 * W);
  const muelle = hz + mar - 8;
  for (let x = x0; x < x1; x += 1) for (let y = 0; y < 4; y += 1) pon(x, muelle + y, y === 0 ? lejos([196, 184, 164]) : piedra);
  for (let x = x0 + 6, i = 0; x < x1 - 6; x += 11, i += 1) {
    const meneo = (fase + i) % VISTA_FASES < 2 ? 0 : 1;
    const casco = lejos([[236, 232, 222], [70, 96, 132], [176, 72, 60]][i % 3]);
    for (let b = -3; b <= 3; b += 1) pon(x + b, muelle - 2 + meneo, casco);
    for (let b = -2; b <= 2; b += 1) pon(x + b, muelle - 1 + meneo, casco);
    for (let y = 3; y <= 16; y += 1) pon(x, muelle - y + meneo, lejos([92, 84, 80]));
  }
  for (let x = x0 + 2; x < x1; x += 18) {
    for (let y = 1; y <= 7; y += 1) pon(x, muelle - y, lejos([60, 60, 66]));
    pon(x, muelle - 8, encendido ? LIT : lejos([220, 214, 190]));
    pon(x - 1, muelle - 8, encendido ? LIT : lejos([220, 214, 190]));
  }
}

/**
 * El lienzo de la vista para `hora` ('dia' | 'tarde' | 'noche') en la fase `fase` (0..VISTA_FASES-1) y la capa `capa`: 'lejos'
 * (el cielo, los montes, el mar con el puerto y las dos primeras filas del barrio; opaco), 'medio' o 'cerca' (CAPAS_VISTA;
 * transparentes salvo lo que se pinta). Ancho: lo que mide el arco del cilindro. Las nubes no van aquí: son de `pintarNubes`.
 */
export function pintarVistaTerraza(hora, fase = 0, capa = 'lejos') {
  const { W, H: alto, hz } = medidas();
  const H = alto + (CAPAS_VISTA.find((c) => c.capa === capa)?.extra ?? 0);
  const pix = new Uint32Array(W * H);
  const pon = (x, y, c) => {
    if (x >= 0 && x < W && y >= 0 && y < H) pix[y * W + x] = rgb(...c);
  };
  const cielo = SKY[hora];
  const fondoCielo = cielo[cielo.length - 1];
  const mar = 34;
  const filas = filasDelBarrio(hz, mar);
  const comun = { W, H, hora, fase, fondoCielo };

  // Media distancia: las gaviotas, el campanario y la tercera fila de tejados
  if (capa === 'medio') {
    gaviotas(pon, { W, hz, hora, fase });
    campanario(pon, { W, base: filas[2].arriba, hora });
    filaDeCasas(pon, filas[2], comun);
    return toCanvas(W, H, pix);
  }
  // Lo de al lado: la fila de casas más cercana, con sus azoteas
  if (capa === 'cerca') {
    filaDeCasas(pon, filas[3], { ...comun, azoteas: true });
    return toCanvas(W, H, pix);
  }

  // El cielo, en franjas de color (como las ventanas), con nubes de día y de tarde y estrellas de noche
  for (let y = 0; y < hz; y += 1) {
    const t = (y / hz) * (cielo.length - 1);
    const k = Math.min(cielo.length - 2, Math.floor(t));
    // Escalonado en bandas de 4 px, que no se vea un degradado liso
    const c = mix(cielo[k], cielo[k + 1], Math.floor(((t - k) * 16) / 4) / 4);
    for (let x = 0; x < W; x += 1) pon(x, y, c);
  }
  if (hora === 'noche') {
    // Las estrellas; en cada fase, alguna se apaga un momento (titilan)
    for (let y = 0; y < hz - 20; y += 1)
      for (let x = 0; x < W; x += 1) {
        if (hash(x * 0.37, y * 1.3) <= 0.9965) continue;
        const apagada = hash(x + fase * 31, y + fase * 17) > 0.78;
        const c = hash(x, y) > 0.5 ? [236, 232, 214] : [176, 176, 214];
        pon(x, y, apagada ? mix(c, fondoCielo, 0.7) : c);
      }
  }

  // Los montes, a lo lejos, a izquierda y derecha (en medio se abre el mar)
  const monte = mix(tinte(MOUNT[hora], hora), fondoCielo, 0.25);
  const cresta = mix(tinte(RIDGE[hora], hora), fondoCielo, 0.1);
  for (let x = 0; x < W; x += 1) {
    const u = x / W;
    const lado = Math.max(0, 1 - Math.min(u, 1 - u) / 0.34);
    const altoMonte = Math.floor(lado * (26 + 30 * noise(x / 46, 2)) + lado * 8 * noise(x / 11, 5));
    for (let y = hz - altoMonte; y < hz; y += 1) pon(x, y, y < hz - altoMonte + 2 ? cresta : monte);
  }

  // El mar: del horizonte hacia abajo, con brillos quietos y dos barcas
  const [aguaLejos, aguaCerca] = WATER[hora];
  for (let y = hz; y < hz + mar; y += 1) {
    const c = mix(aguaLejos, aguaCerca, (y - hz) / mar);
    const brillo = mix(c, GLINT[hora], 0.55);
    // Pocos reflejos, cortos y tumbados, más largos cuanto más cerca; con cada fase corren un poco (más deprisa los de cerca)
    const largo = 2 + Math.floor(((y - hz) / mar) * 4);
    const corre = fase * (1 + ((y - hz) % 3));
    for (let x = 0; x < W; x += 1) pon(x, y, y % 2 === 1 && hash(Math.floor((x + corre) / largo), y) > 0.94 ? brillo : c);
  }
  for (const [u, k] of [[0.42, 1], [0.6, 2]]) {
    const bx = Math.floor(u * W);
    // Se mecen: un píxel arriba y abajo, cada barca a su ritmo
    const by = hz + 8 + k * 6 + ((fase + k) % VISTA_FASES < 2 ? 0 : 1);
    const casco = tinte([92, 64, 52], hora);
    for (let x = -6; x <= 6; x += 1) pon(bx + x, by, casco);
    for (let x = -5; x <= 5; x += 1) pon(bx + x, by + 1, casco);
    for (let y = 1; y <= 9; y += 1) pon(bx, by - y, tinte([70, 56, 52], hora));
    for (let y = 2; y <= 8; y += 1) for (let x = 1; x <= Math.floor((9 - y) * 0.6) + 1; x += 1) pon(bx + x, by - y, tinte([236, 228, 212], hora));
    if (hora !== 'dia') pon(bx - 3, by - 1, LIT);
  }
  // 1.206 · El puerto: islas, el ferri, el faro en su espigón y el muelle con sus barcos de vela
  puerto(pon, { W, hz, mar, hora, fase, monte });

  // El barrio que baja hacia el puerto: las dos filas más lejanas (las otras dos, en sus capas)
  for (const fila of filas.slice(0, 2)) filaDeCasas(pon, fila, comun);

  // Bruma suave hacia el horizonte en lo más lejano (que se separe del barrio de delante)
  for (let y = hz; y < hz + mar + 30; y += 1) {
    const t = 0.22 * (1 - (y - hz) / (mar + 30));
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x;
      const p = pix[i];
      const c = [p & 255, (p >> 8) & 255, (p >> 16) & 255];
      if (hora === 'noche' && c[0] === LIT[0] && c[1] === LIT[1]) continue;
      pix[i] = rgb(...mix(c, fondoCielo, t));
    }
  }
  return toCanvas(W, H, pix);
}
