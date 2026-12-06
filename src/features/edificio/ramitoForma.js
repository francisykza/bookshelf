// 1.214 · El ramito del huerto, de adorno (Francisco, 6-12-2026: «Al cosechar entera»; se regala uno al día a un amigo o a un
// vecino, «llega envuelto y queda como adorno»). Un jarrito de loza con su cordel y, dentro, el ramito de la planta cosechada,
// con los mismos colores que en la jardinera de la terracita (huertoForma.js). Va encima de un mueble, como la tetera: la casilla
// va de 0 a 1, el frente mira hacia y = 1 y la altura sube en z.

const LOZA = [238, 228, 206];
const LOZA_OSC = [214, 200, 172];
const FRANJA = [96, 132, 176];
const CORDEL = [200, 160, 80];
const HOJA = [86, 140, 70];
const HOJA_C = [132, 180, 94];
const HOJA_OSC = [58, 104, 62];
const BLANCO = [246, 242, 230];

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({
  b: [x0, y0, z0, x1, y1, z1],
  c,
  ...extra,
});

/** Un tallo fino de (x, y) desde la boca del jarrito hasta `alto`. */
const tallo = (x, y, alto, c = HOJA) =>
  B(x - 0.012, y - 0.012, BOCA - 0.04, x + 0.012, y + 0.012, alto, c);
/** Una bolita (flor, fruto o cogollo) de lado `l` centrada en (x, y, z). */
const bola = (x, y, z, l, c) =>
  B(x - l / 2, y - l / 2, z - l / 2, x + l / 2, y + l / 2, z + l / 2, c);
/** Una hoja plana a un lado del tallo. */
const hoja = (x, y, z, lado, c = HOJA) =>
  B(
    lado > 0 ? x : x - 0.09,
    y - 0.025,
    z,
    lado > 0 ? x + 0.09 : x,
    y + 0.025,
    z + 0.025,
    c,
  );

/** Donde acaba el jarrito (los tallos salen de aquí). */
const BOCA = 0.3;

/** El jarrito de loza con su franja azul y el cordel con lazo. */
function jarrito() {
  return [
    B(0.36, 0.36, 0, 0.64, 0.64, 0.04, LOZA_OSC),
    B(0.33, 0.33, 0.04, 0.67, 0.67, 0.2, LOZA),
    B(0.335, 0.335, 0.11, 0.665, 0.665, 0.14, FRANJA),
    B(0.37, 0.37, 0.2, 0.63, 0.63, 0.26, LOZA),
    B(0.35, 0.35, 0.26, 0.65, 0.65, BOCA, LOZA_OSC),
    // El cordel atado al cuello y su lazo delante
    B(0.365, 0.365, 0.215, 0.635, 0.635, 0.235, CORDEL),
    B(0.44, 0.63, 0.205, 0.49, 0.66, 0.245, CORDEL),
    B(0.51, 0.63, 0.205, 0.56, 0.66, 0.245, CORDEL),
    B(0.48, 0.64, 0.17, 0.5, 0.66, 0.215, CORDEL),
    B(0.5, 0.64, 0.17, 0.52, 0.66, 0.205, CORDEL),
  ];
}

// Por dónde salen los tallos (un ramito apretado en la boca)
const TALLOS = [
  [0.5, 0.5, 0.6],
  [0.4, 0.45, 0.53],
  [0.6, 0.46, 0.55],
  [0.42, 0.58, 0.5],
  [0.58, 0.57, 0.51],
];

const RAMOS = {
  albahaca: () =>
    TALLOS.flatMap(([x, y, a], k) => [
      tallo(x, y, a),
      hoja(x, y, a - 0.16, k % 2 ? 1 : -1, HOJA_C),
      hoja(x, y, a - 0.08, k % 2 ? -1 : 1),
      bola(x, y, a, 0.07, k % 2 ? HOJA : HOJA_C),
      bola(x, y, a + 0.05, 0.03, BLANCO),
    ]),
  fresas: () =>
    TALLOS.flatMap(([x, y, a], k) => [
      tallo(x, y, a - 0.04),
      hoja(x, y, a - 0.12, k % 2 ? 1 : -1, HOJA_C),
      bola(x, y, a - 0.04, 0.07, HOJA),
      k % 2
        ? bola(x, y, a + 0.01, 0.045, BLANCO)
        : bola(x + 0.02, y + 0.04, a - 0.1, 0.06, [222, 44, 52]),
    ]),
  girasol: () => [
    ...TALLOS.slice(0, 3).flatMap(([x, y, a], k) => [
      tallo(x, y, a),
      hoja(x, y, a - 0.18, k % 2 ? 1 : -1),
      B(
        x - 0.07,
        y + 0.01,
        a - 0.07,
        x + 0.07,
        y + 0.04,
        a + 0.07,
        [244, 178, 40],
      ),
      B(
        x - 0.035,
        y + 0.04,
        a - 0.035,
        x + 0.035,
        y + 0.055,
        a + 0.035,
        [104, 66, 36],
      ),
    ]),
    ...TALLOS.slice(3).flatMap(([x, y, a]) => [
      tallo(x, y, a - 0.1),
      hoja(x, y, a - 0.1, 1, HOJA_C),
    ]),
  ],
  menta: () =>
    TALLOS.flatMap(([x, y, a], k) => [
      tallo(x, y, a),
      hoja(x, y, a - 0.15, k % 2 ? 1 : -1, [104, 192, 120]),
      hoja(x, y, a - 0.08, k % 2 ? -1 : 1, [150, 216, 150]),
      bola(x, y, a, 0.06, [62, 140, 92]),
      B(
        x - 0.015,
        y - 0.015,
        a + 0.03,
        x + 0.015,
        y + 0.015,
        a + 0.08,
        [176, 150, 214],
      ),
    ]),
  tomatitos: () =>
    TALLOS.flatMap(([x, y, a], k) => [
      tallo(x, y, a),
      hoja(x, y, a - 0.14, k % 2 ? 1 : -1),
      bola(x, y, a, 0.05, HOJA_C),
      bola(
        x + 0.03,
        y + 0.03,
        a - 0.06,
        0.055,
        k % 2 ? [236, 104, 44] : [226, 58, 38],
      ),
      bola(x - 0.03, y + 0.02, a - 0.09, 0.05, [226, 58, 38]),
    ]),
  lavanda: () =>
    [...TALLOS, [0.47, 0.52, 0.62], [0.54, 0.52, 0.64]].flatMap(
      ([x, y, a], k) => [
        tallo(x, y, a - 0.1, HOJA_C),
        B(
          x - 0.022,
          y - 0.022,
          a - 0.12,
          x + 0.022,
          y + 0.022,
          a + 0.02,
          k % 2 ? [146, 104, 196] : [126, 90, 180],
        ),
      ],
    ),
};

/** El jarrito con el ramito de `planta` (una de las seis del huerto). */
export function ramitoDe(planta) {
  const ramo = RAMOS[planta];
  return ramo ? [...jarrito(), ...ramo()] : jarrito();
}
