// 1.204 · Las vistas de la terracita: un panorama de píxel que la rodea por delante y por los lados, más allá de la barandilla.
// Cielo con nubes (o estrellas de noche), montes al fondo, el mar con sus brillos y un par de barcas, y los tejados del barrio
// bajando hacia el puerto, con sus ventanas encendidas al caer la tarde. Los mismos colores y la misma luz de la hora que lo que
// se ve por las ventanas (exterior.js). Se pinta en un lienzo; quien lo usa lo pone en un cilindro abierto alrededor de la
// terracita (interior3d.js) y lo repinta al cambiar la hora.
// 1.205 · Con vida (Francisco: «el fondo de la terraza se ve demasiado estático»): cuatro fases que se van turnando (los brillos
// del mar corren, las barcas se mecen, sale humo de las chimeneas y de noche titilan las estrellas) y las nubes en su propia
// capa (`pintarNubes`), que pasa despacio por delante del cielo.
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
  const nube = { dia: [246, 244, 236], tarde: [250, 206, 170], noche: [58, 62, 92] }[hora];
  const sombra = { dia: [214, 222, 228], tarde: [214, 150, 150], noche: [44, 46, 74] }[hora];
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
 * El lienzo de la vista para `hora` ('dia' | 'tarde' | 'noche') en la fase `fase` (0..VISTA_FASES-1). Ancho: lo que mide el
 * arco del cilindro. Las nubes no van aquí: son de `pintarNubes`.
 */
export function pintarVistaTerraza(hora, fase = 0) {
  const { W, H, hz } = medidas();
  const pix = new Uint32Array(W * H);
  const pon = (x, y, c) => {
    if (x >= 0 && x < W && y >= 0 && y < H) pix[y * W + x] = rgb(...c);
  };
  const cielo = SKY[hora];
  const fondoCielo = cielo[cielo.length - 1];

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
    const alto = Math.floor(lado * (26 + 30 * noise(x / 46, 2)) + lado * 8 * noise(x / 11, 5));
    for (let y = hz - alto; y < hz; y += 1) pon(x, y, y < hz - alto + 2 ? cresta : monte);
  }

  // El mar: del horizonte hacia abajo, con brillos quietos y dos barcas
  const [aguaLejos, aguaCerca] = WATER[hora];
  const mar = 34;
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

  // El barrio: filas de casas que bajan hacia el puerto, cada fila más cerca (más grande) y algo más abajo
  const filas = [
    { arriba: hz + mar - 4, alto: 22, ancho: [18, 30], semilla: 1 },
    { arriba: hz + mar + 12, alto: 34, ancho: [26, 42], semilla: 2 },
    { arriba: hz + mar + 34, alto: 50, ancho: [36, 58], semilla: 3 },
    { arriba: hz + mar + 66, alto: 80, ancho: [50, 80], semilla: 4 },
  ];
  for (const { arriba, alto, ancho, semilla } of filas) {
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
      const caida = Math.max(4, Math.floor(w * 0.22));
      // El tejado a dos aguas, con hiladas de tejas
      for (let y = 0; y < caida; y += 1) {
        const m = Math.floor(((caida - y) / caida) * (w / 2)) - 1;
        for (let k = Math.max(0, m - 1); k < w - m + 1; k += 1) pon(x + k, techo + y, y % 3 === 2 ? tejaOscura : teja);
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
        }
      }
      if (hash(n, semilla * 5) > 0.6) {
        const cx = x + Math.floor(w * (0.25 + hash(n, 9) * 0.5));
        for (let y = techo - 5; y < techo + 2; y += 1) for (let b = 0; b < 3; b += 1) pon(cx + b, y, tejaOscura);
        // Algunas echan humo: tres bocanadas que suben y se deshacen, una fase cada vez
        if (hash(n, semilla * 23) > 0.45) {
          const humo = mix(hora === 'noche' ? [96, 98, 120] : [208, 204, 200], fondoCielo, 0.35);
          for (let b = 0; b < 3; b += 1) {
            const sube = ((fase + b) % VISTA_FASES) * 4 + 7;
            const ancho = 1 + ((fase + b) % VISTA_FASES > 1 ? 1 : 0);
            const deriva = Math.floor(sube / 6);
            for (let a = 0; a < 2; a += 1) for (let e = -ancho; e <= ancho; e += 1) pon(cx + 1 + e + deriva, techo - sube - a, humo);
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
