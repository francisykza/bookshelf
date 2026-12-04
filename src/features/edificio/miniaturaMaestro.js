// «El maestro y el alumno», la primera miniatura única (en dibujo). Francisco, 4-12-2026: «otra estatua esta vez con Celestino
// como el maestro mutenroshi musculoso y libo como Goku también muy musculoso, que sea una estatua única que solo se pueda
// conseguir al llegar al nivel intermedio de las reformas».
// De la referencia, solo el género (el anciano maestro de artes marciales y su alumno del anime de lucha, los dos muy
// musculosos, presumiendo de músculo en el entrenamiento): nunca sus personajes, su ropa, su pelo, sus símbolos, sus técnicas ni sus
// decorados. Son nuestros personajes con lo suyo de siempre: don Celestino con su visera verde, sus gafas redondas, su barba
// blanca, su chaleco verde (abierto, que ya no le cierra), su pajarita roja y el mandil anudado como fajín; Libo con su pelo
// atigrado, su camiseta crema (de tirantes), su chaqueta verde atada a la cintura, su pantalón corto con hebilla, sus zapatillas
// y su bufanda a rayas anudada a la frente. Los dos de cara, lado a lado, sacando bíceps con los dos brazos (la pose C de las
// cuatro que se le enseñaron; Francisco, 4-12-2026: «La C»). Sobre una peana de piedra de entrenamiento, con un bonsái y el té de después.
// Las mismas reglas que furniture.js: cajas en coordenadas locales, el frente en y = d y z hacia arriba. Celda de 2 × 2.
import { hash } from '../minigames/libreria-puerto/raster';
import { capsula, esculpir } from './esculpir';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };

const mas = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => por(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const menos = (a, b) => mas(a, por(b, -1));

// Don Celestino
const PIEL = [236, 194, 158];
const BARBA = [246, 244, 238];
const VISERA = [70, 150, 110];
const GAFAS = [70, 56, 46];
const CRISTAL = [200, 228, 240];
const CHALECO = [74, 120, 72];
const PAJARITA = [196, 52, 52];
const PANTALON_C = [112, 92, 72];
const MANDIL = [140, 92, 56];
const SANDALIA = [120, 78, 48];
// Libo
const PELO = [216, 130, 60];
const RAYA = [158, 82, 38];
const CREMA = [242, 224, 192];
const ROSA = [234, 150, 152];
const OJO = [58, 36, 30];
const BIGOTE = [104, 66, 46];
const CAMISA = [238, 228, 204];
const CHAQUETA = [72, 124, 68];
const BUFANDA_A = [240, 228, 198];
const BUFANDA_B = [80, 134, 74];
const PANTALON = [116, 76, 46];
const HEBILLA = [228, 184, 82];
const ZAPA = [238, 230, 212];
const SUELA = [124, 84, 54];
// La peana y lo de alrededor
const PIEDRA = [128, 124, 118];
const PIEDRA_OSC = [92, 88, 86];
const LOSA = [160, 154, 144];
const MUSGO = [96, 130, 72];
const NOGAL = [86, 56, 40];
const LATON = [214, 170, 72];

const PEANA_Z = 0.34;
const CAM = unit([1, 1, 0]);
/** A lo ancho de la vista, de izquierda a derecha. */
const LADO = unit([1, -1, 0]);
const sobrePeana = (dl, dc) => [1 + LADO[0] * dl + CAM[0] * dc, 1 + LADO[1] * dl + CAM[1] * dc, PEANA_Z];
const girado = (a, kl, kc) => unit(mas(por(a, kl), por(CAM, kc)));

/**
 * La pose: dónde está cada uno, hacia dónde mira (la cámara mira desde +x +y; los dos de cara, un poco vueltos el uno hacia el
 * otro), sus piernas ([lado, paso adelante]) y adónde lleva cada puño, con hacia dónde se dobla el codo: arriba, junto a la
 * cabeza, con el codo hacia fuera.
 */
const POSE = {
  posC: sobrePeana(-0.43, 0.05),
  posL: sobrePeana(0.44, 0.05),
  fC: girado(LADO, 0.3, 1),
  fL: girado(LADO, -0.3, 1),
  piernasC: () => [[1, 0.03], [-1, -0.03]],
  piernasL: () => [[1, 0.03], [-1, -0.03]],
  brazosC: ({ en, R }) => [1, -1].map((s) => [s, en(0.04, s * 0.36, 1.2), mas(por(R, s), [0, 0, -0.7])]),
  brazosL: ({ en, R }) => [1, -1].map((s) => [s, en(0.03, s * 0.4, 0.86), mas(por(R, s), [0, 0, -0.7])]),
};

/** Un marco del cuerpo: `en(f, r, z)` adelante, a la derecha y arriba desde `base`, escalado `k`. */
function marco(base, F, k = 1) {
  const R = [F[1], -F[0], 0];
  const en = (f, r, z) => [base[0] + (F[0] * f + R[0] * r) * k, base[1] + (F[1] * f + R[1] * r) * k, base[2] + z * k];
  // El lado de la cámara: +1 si la derecha da a la cámara
  const cam = dot(R, CAM) > 0 ? 1 : -1;
  return { en, F, R, k, cam };
}

/** Elipsoide orientado con el cuerpo: semiejes [adelante, derecha, arriba]. */
function bulto(p, m, r, c) {
  const [rf, rr, rz] = r.map((v) => v * m.k);
  const g = Math.max(rf, rr, rz);
  const mn = Math.min(rf, rr, rz);
  return {
    caja: [p[0] - g, p[1] - g, p[2] - g, p[0] + g, p[1] + g, p[2] + g],
    d(q) {
      const d = menos(q, p);
      return (Math.hypot(dot(d, m.F) / rf, dot(d, m.R) / rr, d[2] / rz) - 1) * mn;
    },
    color: typeof c === 'function' ? (q) => c(q) : () => c,
  };
}

/** El codo (o la rodilla) entre `a` y `b` con huesos `l1` y `l2`, doblado hacia `pista`. */
function articula(a, b, l1, l2, pista) {
  let d = menos(b, a);
  let L = Math.hypot(...d);
  const dir = unit(d);
  if (L > l1 + l2 - 0.005) {
    L = l1 + l2 - 0.005;
    b = mas(a, por(dir, L));
    d = menos(b, a);
  }
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const perp = unit(menos(pista, por(dir, dot(pista, dir))));
  return { codo: mas(mas(a, por(dir, x)), por(perp, h)), fin: b };
}

// ── Don Celestino: alto, ancho de hombros y de pecho, con el puño de la cámara lanzado al de Libo ──
function celestino(S, P) {
  const m = marco(P.posC, P.fC, 1);
  const { en, F, R, cam } = m;
  const rel = (q) => {
    const d = menos(q, P.posC);
    return { f: dot(d, F), r: dot(d, R), z: d[2] };
  };
  // Piernas abiertas y flexionadas: el pantalón ancho hasta el tobillo y las sandalias
  for (const [s, pf] of P.piernasC(cam)) {
    const cad = en(0, s * 0.1, 0.58);
    const pie = en(pf, s * 0.16, 0.05);
    const { codo: rod } = articula(cad, pie, 0.31, 0.31, mas(F, [0, 0, 0.2]));
    S.push(capsula(cad, rod, 0.1, 0.078, PANTALON_C), capsula(rod, pie, 0.074, 0.058, PANTALON_C));
    S.push(bulto(mas(pie, por(F, 0.04)), m, [0.085, 0.045, 0.035], PIEL));
    S.push(bulto(mas(pie, [F[0] * 0.04, F[1] * 0.04, -0.035]), m, [0.095, 0.052, 0.014], SANDALIA));
    S.push(capsula(mas(pie, mas(por(F, 0.02), por(R, -0.045))), mas(pie, mas(por(F, 0.02), por(R, 0.045))), 0.012, 0.012, SANDALIA));
  }
  // La cadera, el mandil anudado como fajín (con las puntas colgando) y la cintura estrecha
  S.push(bulto(en(0, 0, 0.6), m, [0.12, 0.16, 0.09], PANTALON_C));
  S.push(bulto(en(0, 0, 0.67), m, [0.125, 0.165, 0.035], MANDIL));
  S.push(capsula(en(0.12, cam * 0.05, 0.66), en(0.16, cam * 0.07, 0.5), 0.028, 0.018, MANDIL), capsula(en(0.12, cam * 0.02, 0.66), en(0.15, -cam * 0.02, 0.52), 0.026, 0.016, MANDIL));
  S.push(bulto(en(0.12, cam * 0.035, 0.67), m, [0.03, 0.035, 0.03], shade(MANDIL, 0.85)));
  // El torso en V: lo de delante es piel (el chaleco ya no le cierra); por detrás y a los lados, el chaleco verde
  const chaleco = (q) => {
    const c = rel(q);
    return c.f < 0.05 - Math.abs(c.r) * 0.25 || Math.abs(c.r) > 0.19 ? CHALECO : PIEL;
  };
  S.push(bulto(en(0, 0, 0.75), m, [0.1, 0.125, 0.09], chaleco));
  S.push(bulto(en(-0.02, 0, 0.9), m, [0.14, 0.26, 0.15], chaleco));
  for (const s of [1, -1]) {
    // Los pectorales, dos losas separadas por el esternón
    S.push(bulto(en(0.085, s * 0.1, 0.935), m, [0.07, 0.092, 0.066], PIEL));
    // Los abdominales, tres pares a los lados de la línea del centro
    for (const z of [0.715, 0.77, 0.825]) S.push(bulto(en(0.092, s * 0.04, z), m, [0.034, 0.034, 0.025], PIEL));
    // Los oblicuos y el serrato, bajo el brazo
    S.push(bulto(en(0.055, s * 0.105, 0.74), m, [0.045, 0.04, 0.065], PIEL));
    for (let j = 0; j < 3; j += 1) S.push(bulto(en(0.075 - j * 0.006, s * (0.155 + j * 0.01), 0.865 - j * 0.042), m, [0.03, 0.022, 0.017], PIEL));
    // Los hombros enormes (con el chaleco por encima) y el trapecio hasta el cuello
    S.push(bulto(en(-0.005, s * 0.275, 1.0), m, [0.1, 0.1, 0.1], (q) => (rel(q).f < 0.0 ? CHALECO : PIEL)));
    S.push(capsula(en(-0.03, s * 0.05, 1.08), en(-0.01, s * 0.2, 1.01), 0.066, 0.05, CHALECO));
  }
  // El cuello y la pajarita roja
  S.push(capsula(en(0, 0, 1.0), en(0.01, 0, 1.1), 0.07, 0.062, PIEL));
  for (const s of [1, -1]) S.push(bulto(en(0.065, s * 0.035, 1.04), m, [0.014, 0.032, 0.022], PAJARITA));
  S.push(bulto(en(0.07, 0, 1.04), m, [0.016, 0.015, 0.016], shade(PAJARITA, 0.8)));
  // La cabeza: calva arriba, el pelo blanco a los lados, la nariz, las orejas, las gafas redondas y la visera verde
  const cab = en(0.01, 0, 1.18);
  S.push(bulto(cab, m, [0.1, 0.095, 0.112], PIEL));
  for (const s of [1, -1]) {
    S.push(bulto(en(-0.02, s * 0.085, 1.16), m, [0.05, 0.03, 0.05], BARBA));
    S.push(bulto(en(-0.07, s * 0.05, 1.15), m, [0.04, 0.04, 0.05], BARBA));
    S.push(bulto(en(0.0, s * 0.1, 1.17), m, [0.02, 0.014, 0.028], PIEL));
  }
  S.push(bulto(en(0.105, 0, 1.165), m, [0.03, 0.022, 0.03], shade(PIEL, 1.04)));
  for (const s of [1, -1]) {
    const c = en(0.104, s * 0.045, 1.185);
    for (let k = 0; k < 10; k += 1) {
      const a0 = (k / 10) * Math.PI * 2;
      const a1 = ((k + 1) / 10) * Math.PI * 2;
      const p0 = mas(c, mas(por(R, Math.cos(a0) * 0.034), [0, 0, Math.sin(a0) * 0.034]));
      const p1 = mas(c, mas(por(R, Math.cos(a1) * 0.034), [0, 0, Math.sin(a1) * 0.034]));
      S.push(capsula(p0, p1, 0.0095, 0.0095, GAFAS));
    }
    S.push(bulto(mas(c, por(F, -0.004)), m, [0.006, 0.03, 0.03], CRISTAL));
    S.push(capsula(en(0.1, s * 0.012, 1.19), en(0.1, s * 0.072, 1.19), 0.007, 0.007, GAFAS));
    // Las cejas blancas y pobladas, fruncidas
    S.push(capsula(en(0.1, s * 0.015, 1.225), en(0.09, s * 0.075, 1.24), 0.012, 0.009, BARBA));
  }
  // La visera verde: la cinta alrededor de la frente y el ala hacia delante
  for (let k = 0; k < 14; k += 1) {
    const a0 = (k / 14) * Math.PI * 2;
    const a1 = ((k + 1) / 14) * Math.PI * 2;
    const p0 = mas(cab, mas(por(F, Math.cos(a0) * 0.102), mas(por(R, Math.sin(a0) * 0.098), [0, 0, 0.065])));
    const p1 = mas(cab, mas(por(F, Math.cos(a1) * 0.102), mas(por(R, Math.sin(a1) * 0.098), [0, 0, 0.065])));
    S.push(capsula(p0, p1, 0.02, 0.02, VISERA));
  }
  S.push(bulto(en(0.14, 0, 1.252), m, [0.058, 0.105, 0.013], VISERA));
  S.push(bulto(en(0.19, 0, 1.248), m, [0.016, 0.085, 0.01], shade(VISERA, 0.78)));
  // La barba blanca, grande y larga, sobre el pecho; el bigote caído
  S.push(bulto(en(0.08, 0, 1.08), m, [0.06, 0.095, 0.08], BARBA));
  for (const [k, r] of [-0.05, -0.02, 0.02, 0.05].entries()) S.push(capsula(en(0.09, r, 1.06), en(0.13 + (k % 2) * 0.01, r * 0.6, 0.9 + (k % 2) * 0.02), 0.03, 0.012, BARBA));
  for (const s of [1, -1]) S.push(capsula(en(0.115, s * 0.01, 1.14), en(0.11, s * 0.075, 1.09), 0.018, 0.01, BARBA));
  // Los brazos, sacando bíceps
  const brazo = (s, puno, pista) => {
    const hombro = en(0.0, s * 0.28, 0.99);
    const { codo, fin } = articula(hombro, puno, 0.28, 0.27, pista);
    const u = unit(menos(codo, hombro));
    const fuera = unit(menos(pista, por(u, dot(pista, u))));
    const sobre = (t, o) => mas(mas(hombro, por(menos(codo, hombro), t)), por(fuera, o));
    S.push(capsula(hombro, codo, 0.07, 0.052, PIEL));
    // El bíceps, por dentro del codo; el tríceps, por fuera
    S.push(capsula(sobre(0.3, -0.032), sobre(0.72, -0.03), 0.07, 0.05, PIEL));
    S.push(capsula(sobre(0.12, 0.026), sobre(0.62, 0.032), 0.062, 0.046, PIEL));
    // El antebrazo, grueso junto al codo, y el puño cerrado
    const v2 = menos(fin, codo);
    S.push(capsula(mas(codo, por(v2, 0.12)), mas(codo, por(v2, 0.45)), 0.066, 0.05, PIEL));
    S.push(capsula(codo, fin, 0.05, 0.042, PIEL));
    S.push(bulto(fin, m, [0.064, 0.058, 0.058], PIEL));
    return fin;
  };
  for (const [s, puno, pista] of P.brazosC({ en, F, R, cam })) brazo(s, puno, pista);
}

// ── Libo: su cabeza de siempre sobre un cuerpo de luchador; el puño de la cámara contra el del maestro y el otro en guardia ──
function libo(S, P) {
  const k = 1.12;
  const m = marco(P.posL, P.fL, k);
  const { en, F, R, cam } = m;
  const rel = (q) => {
    const d = menos(q, P.posL);
    return { f: dot(d, F) / k, r: dot(d, R) / k, z: d[2] / k };
  };
  const raya = (p, t) => ((t > 0.3 && t < 0.42) || (t > 0.62 && t < 0.74) ? RAYA : PELO);
  // Las piernas, abiertas: el pantalón corto hasta la rodilla, la pantorrilla atigrada y las zapatillas
  for (const [s, pf] of P.piernasL(cam)) {
    const cad = en(0, s * 0.075, 0.37);
    const pie = en(pf, s * 0.12, 0.035);
    const { codo: rod } = articula(cad, pie, 0.19 * k, 0.19 * k, mas(F, [0, 0, 0.2]));
    S.push(capsula(cad, rod, 0.08 * k, 0.062 * k, PANTALON), capsula(rod, pie, 0.048 * k, 0.038 * k, raya));
    // El gemelo, abultado por detrás
    const pierna = menos(pie, rod);
    S.push(capsula(mas(mas(rod, por(pierna, 0.12)), por(F, -0.02)), mas(mas(rod, por(pierna, 0.5)), por(F, -0.012)), 0.06 * k, 0.044 * k, raya));
    S.push(bulto(mas(pie, por(F, 0.02)), m, [0.06, 0.045, 0.036], ZAPA));
    S.push(bulto(mas(pie, [F[0] * 0.02, F[1] * 0.02, -0.028]), m, [0.064, 0.048, 0.014], SUELA));
  }
  // La cadera, el cinturón con la hebilla y la chaqueta verde atada a la cintura, con las mangas anudadas delante
  S.push(bulto(en(0, 0, 0.38), m, [0.12, 0.14, 0.08], PANTALON));
  S.push(bulto(en(0, 0, 0.44), m, [0.125, 0.145, 0.028], CHAQUETA));
  S.push(bulto(en(-0.04, 0, 0.36), m, [0.1, 0.15, 0.09], (q) => (rel(q).f < -0.04 ? CHAQUETA : PANTALON)));
  S.push(bulto(en(0.12, 0, 0.44), m, [0.03, 0.04, 0.03], shade(CHAQUETA, 0.85)));
  for (const s of [1, -1]) S.push(capsula(en(0.12, s * 0.02, 0.43), en(0.15, s * 0.05, 0.3), 0.028 * k, 0.024 * k, CHAQUETA));
  S.push(bulto(en(0.115, 0.05 * cam, 0.405), m, [0.012, 0.024, 0.02], HEBILLA));
  // El torso de luchador con su camiseta crema de tirantes: los pectorales, los hombros de pelo atigrado y los tirantes
  const camiseta = (q) => {
    const c = rel(q);
    return Math.abs(c.r) < 0.12 ? CAMISA : PELO;
  };
  S.push(bulto(en(0, 0, 0.5), m, [0.11, 0.135, 0.1], camiseta));
  S.push(bulto(en(-0.01, 0, 0.6), m, [0.13, 0.215, 0.1], camiseta));
  for (const s of [1, -1]) {
    // Los pectorales y los abdominales, que se marcan en la camiseta
    S.push(bulto(en(0.075, s * 0.075, 0.61), m, [0.058, 0.07, 0.052], CAMISA));
    for (const z of [0.465, 0.515]) S.push(bulto(en(0.098, s * 0.036, z), m, [0.03, 0.032, 0.022], CAMISA));
    // Los hombros de pelo atigrado, el trapecio y los tirantes
    S.push(bulto(en(-0.005, s * 0.218, 0.665), m, [0.078, 0.075, 0.075], (q) => (rel(q).z > 0.69 ? RAYA : PELO)));
    S.push(capsula(en(-0.03, s * 0.04, 0.73), en(-0.01, s * 0.16, 0.69), 0.05 * k, 0.04 * k, PELO));
    S.push(capsula(en(0.06, s * 0.1, 0.66), en(-0.06, s * 0.1, 0.66), 0.016 * k, 0.016 * k, CAMISA));
  }
  // La cabeza de siempre: grande y ancha, con rayas, el hocico y los mofletes crema, la nariz rosa, las orejas; con la mirada
  // decidida (las cejas bajas) y la bufanda a rayas anudada a la frente, con las puntas volando hacia atrás
  const CF = 0.06;
  const cab = en(CF, 0, 0.9);
  S.push(
    bulto(cab, m, [0.2, 0.2, 0.172], (q) => {
      const c = rel(q);
      const z = c.z - 0.9;
      if (z > 0.07 && Math.abs(c.r) < 0.11 && Math.sin(c.r * 58) > 0.35) return RAYA;
      if (c.f < CF - 0.05 && z > -0.04 && Math.sin(z * 40) > 0.5) return RAYA;
      return PELO;
    }),
  );
  S.push(bulto(en(CF + 0.165, 0, 0.835), m, [0.088, 0.07, 0.06], CREMA));
  for (const s of [1, -1]) S.push(bulto(en(CF + 0.13, s * 0.1, 0.83), m, [0.06, 0.05, 0.045], CREMA));
  S.push(bulto(en(CF + 0.22, 0, 0.878), m, [0.022, 0.016, 0.014], ROSA));
  for (const s of [1, -1]) {
    // Los ojos, dos rayitas firmes; las cejas, bajas hacia el centro
    S.push(capsula(en(CF + 0.188, s * 0.06, 0.925), en(CF + 0.182, s * 0.11, 0.93), 0.015, 0.015, OJO));
    S.push(capsula(en(CF + 0.19, s * 0.045, 0.955), en(CF + 0.175, s * 0.115, 0.975), 0.012, 0.01, RAYA));
    for (let j = 0; j < 2; j += 1) S.push(capsula(en(CF + 0.205, s * 0.07, 0.842 + j * 0.02), en(CF + 0.18, s * 0.18, 0.834 + j * 0.04), 0.0075, 0.006, BIGOTE));
    S.push(capsula(en(CF - 0.01, s * 0.12, 1.03), en(CF - 0.03, s * 0.18, 1.16), 0.066, 0.012, PELO));
    S.push(capsula(en(CF + 0.026, s * 0.12, 1.03), en(CF + 0.006, s * 0.17, 1.135), 0.042, 0.008, ROSA));
  }
  for (let j = 0; j < 18; j += 1) {
    const a0 = (j / 18) * Math.PI * 2;
    const a1 = ((j + 1) / 18) * Math.PI * 2;
    const p0 = mas(cab, mas(por(F, Math.cos(a0) * 0.196 * k), mas(por(R, Math.sin(a0) * 0.196 * k), [0, 0, 0.095 * k])));
    const p1 = mas(cab, mas(por(F, Math.cos(a1) * 0.196 * k), mas(por(R, Math.sin(a1) * 0.196 * k), [0, 0, 0.095 * k])));
    S.push(capsula(p0, p1, 0.024 * k, 0.024 * k, Math.floor(j / 2) % 2 ? BUFANDA_B : BUFANDA_A));
  }
  for (const s of [1, -1]) {
    const pts = [en(CF - 0.19, s * 0.03, 0.995), en(CF - 0.28, s * 0.07, 0.975), en(CF - 0.36, s * 0.1, 1.005), en(CF - 0.44, s * 0.14, 0.965)];
    for (let j = 0; j < pts.length - 1; j += 1) S.push(capsula(pts[j], pts[j + 1], 0.024 * k, 0.02 * k, j % 2 ? BUFANDA_A : BUFANDA_B));
  }
  // Los brazos de pelo atigrado, gruesos, sacando bíceps como el maestro
  const brazo = (s, puno, pista) => {
    const hombro = en(0, s * 0.215, 0.66);
    const { codo, fin } = articula(hombro, puno, 0.22 * k, 0.21 * k, pista);
    const u = unit(menos(codo, hombro));
    const fuera = unit(menos(pista, por(u, dot(pista, u))));
    const sobre = (t, o) => mas(mas(hombro, por(menos(codo, hombro), t)), por(fuera, o * k));
    S.push(capsula(hombro, codo, 0.056 * k, 0.044 * k, raya));
    S.push(capsula(sobre(0.3, -0.026), sobre(0.72, -0.024), 0.06 * k, 0.042 * k, PELO));
    S.push(capsula(sobre(0.12, 0.022), sobre(0.62, 0.026), 0.052 * k, 0.038 * k, raya));
    const v2 = menos(fin, codo);
    S.push(capsula(mas(codo, por(v2, 0.12)), mas(codo, por(v2, 0.45)), 0.056 * k, 0.042 * k, raya));
    S.push(capsula(codo, fin, 0.044 * k, 0.036 * k, raya));
    S.push(bulto(fin, m, [0.058, 0.054, 0.052], PELO));
    S.push(bulto(mas(fin, por(F, 0.03)), m, [0.02, 0.04, 0.012], ROSA));
    return fin;
  };
  for (const [s, puno, pista] of P.brazosL({ en, F, R, cam })) brazo(s, puno, pista);
  // La cola atigrada, enroscada hacia arriba detrás
  const cola = [en(-0.12, 0, 0.4), en(-0.24, 0.02, 0.36), en(-0.32, 0.03, 0.44), en(-0.34, 0.02, 0.58), en(-0.28, 0, 0.66)];
  for (let j = 0; j < cola.length - 1; j += 1) S.push(capsula(cola[j], cola[j + 1], 0.045 - j * 0.004, 0.041 - j * 0.004, (p, t) => (Math.floor((j + t) * 2.5) % 2 ? RAYA : PELO)));
}

let cache = null;
function figuras() {
  if (cache) return cache;
  const S = [];
  celestino(S, POSE);
  libo(S, POSE);
  cache = esculpir(S, {
    v: 0.014,
    suave: 0.007,
    pliegues: 0.4,
    luz: [0.45, 0.8, 0.6],
    ambiente: 0.4,
    pasos: 5,
    contra: [{ dir: [-0.6, -0.75, 0.25], color: [255, 220, 170], fuerza: 0.3 }],
  });
  return cache;
}

function disco(out, cx, cy, r, z0, z1, c, extra = {}) {
  const n = Math.max(9, Math.round(r * 30));
  for (let k = 0; k < n; k += 1) {
    const x0 = cx - r + (k * 2 * r) / n;
    const x1 = x0 + (2 * r) / n;
    const mm = (x0 + x1) / 2 - cx;
    const h = Math.sqrt(Math.max(0, r * r - mm * mm));
    out.push(B(x0, cy - h, z0, x1, cy + h, z1, c, extra));
  }
}

/** La estatua entera, sobre su peana de piedra de entrenamiento. */
export function estatuaMaestro() {
  const out = [];
  const C = [1, 1];
  // La peana: el pie de nogal con su filo de latón, la piedra con una franja más clara y, arriba, las losas con su musgo
  disco(out, C[0], C[1], 0.95, 0, 0.08, NOGAL);
  disco(out, C[0], C[1], 0.955, 0.08, 0.1, LATON, P);
  disco(out, C[0], C[1], 0.9, 0.1, PEANA_Z - 0.04, PIEDRA);
  disco(out, C[0], C[1], 0.905, 0.17, 0.2, PIEDRA_OSC, P);
  disco(out, C[0], C[1], 0.92, PEANA_Z - 0.04, PEANA_Z, LOSA);
  for (let k = 0; k < 9; k += 1) {
    const t = 0.12 + k * 0.2;
    const h = Math.sqrt(Math.max(0, 0.9 * 0.9 - (t - 1) ** 2));
    out.push(B(t, 1 - h, PEANA_Z, t + 0.005, 1 + h, PEANA_Z + 0.002, PIEDRA_OSC, P), B(1 - h, t, PEANA_Z, 1 + h, t + 0.005, PEANA_Z + 0.002, PIEDRA_OSC, P));
  }
  for (let k = 0; k < 40; k += 1) {
    const a = (k / 40) * Math.PI * 2;
    const x = C[0] + Math.cos(a) * 0.88;
    const y = C[1] + Math.sin(a) * 0.88;
    if (hash(k, 2) > 0.55) out.push(B(x - 0.04, y - 0.04, PEANA_Z, x + 0.04, y + 0.04, PEANA_Z + 0.02 + hash(k, 3) * 0.02, MUSGO));
  }
  // La placa de latón, sin letras
  out.push(B(0.78, 1.84, 0.12, 1.22, 1.9, 0.28, shade(LATON, 1.1), P), B(0.82, 1.9, 0.15, 1.18, 1.905, 0.25, shade(LATON, 0.75), P));
  // Las grietas de la fuerza, bajo sus pies
  for (const [px, py] of [POSE.posC, POSE.posL]) {
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2 + hash(k, Math.round(px * 10)) * 0.6;
      for (let j = 1; j < 6; j += 1) {
        const x = px + Math.cos(a) * j * 0.045;
        const y = py + Math.sin(a) * j * 0.045;
        out.push(B(x - 0.011, y - 0.011, PEANA_Z, x + 0.011, y + 0.011, PEANA_Z + 0.004, [70, 66, 64], P));
      }
    }
    for (let k = 0; k < 10; k += 1) {
      const a = hash(k, 21) * Math.PI * 2;
      const r = 0.2 + hash(k, 22) * 0.16;
      const x = px + Math.cos(a) * r;
      const y = py + Math.sin(a) * r;
      const s = 0.015 + hash(k, 23) * 0.02;
      out.push(B(x - s, y - s, PEANA_Z + hash(k, 24) * 0.1, x + s, y + s, PEANA_Z + hash(k, 24) * 0.1 + s * 1.6, LOSA));
    }
  }
  // Al fondo, el bonsái en su maceta baja
  const bx = 0.42;
  const by = 0.46;
  out.push(B(bx - 0.2, by - 0.13, PEANA_Z, bx + 0.2, by + 0.13, PEANA_Z + 0.08, [70, 96, 120]), B(bx - 0.18, by - 0.11, PEANA_Z + 0.08, bx + 0.18, by + 0.11, PEANA_Z + 0.085, [92, 66, 46], P));
  const tronco = [
    [bx, by, PEANA_Z + 0.08],
    [bx + 0.05, by, PEANA_Z + 0.2],
    [bx - 0.03, by + 0.02, PEANA_Z + 0.32],
    [bx + 0.04, by, PEANA_Z + 0.44],
  ];
  for (let k = 0; k < tronco.length - 1; k += 1) {
    const [a, b] = [tronco[k], tronco[k + 1]];
    for (let j = 0; j < 4; j += 1) {
      const t = j / 4;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      const g = 0.035 - k * 0.007;
      out.push(B(x - g, y - g, z, x + g, y + g, z + 0.035, [104, 74, 54]));
    }
  }
  for (const [cx, cy, cz, r] of [
    [bx - 0.12, by + 0.02, PEANA_Z + 0.3, 0.13],
    [bx + 0.14, by - 0.02, PEANA_Z + 0.38, 0.12],
    [bx + 0.02, by + 0.02, PEANA_Z + 0.5, 0.14],
  ]) {
    disco(out, cx, cy, r, cz, cz + 0.05, [74, 112, 70]);
    disco(out, cx + 0.01, cy, r * 0.75, cz + 0.05, cz + 0.08, [96, 138, 84]);
  }
  // Delante, el té de después del entrenamiento: la estera, la tetera de hierro y dos tazas
  const tx = 1.5;
  const ty = 1.48;
  out.push(B(tx - 0.2, ty - 0.16, PEANA_Z, tx + 0.2, ty + 0.16, PEANA_Z + 0.01, [196, 176, 120]));
  for (let k = 0; k < 6; k += 1) out.push(B(tx - 0.2, ty - 0.16 + k * 0.055, PEANA_Z + 0.01, tx + 0.2, ty - 0.155 + k * 0.055, PEANA_Z + 0.012, [170, 150, 98], P));
  disco(out, tx - 0.06, ty, 0.07, PEANA_Z + 0.01, PEANA_Z + 0.1, [60, 58, 62]);
  disco(out, tx - 0.06, ty, 0.03, PEANA_Z + 0.1, PEANA_Z + 0.12, [80, 78, 82]);
  out.push(B(tx - 0.16, ty - 0.012, PEANA_Z + 0.05, tx - 0.12, ty + 0.012, PEANA_Z + 0.09, [60, 58, 62]));
  for (const [dx, dy] of [
    [0.1, -0.06],
    [0.12, 0.07],
  ]) {
    disco(out, tx + dx, ty + dy, 0.03, PEANA_Z + 0.01, PEANA_Z + 0.06, [226, 220, 200]);
    disco(out, tx + dx, ty + dy, 0.022, PEANA_Z + 0.055, PEANA_Z + 0.06, [126, 150, 80], P);
  }
  out.push(...figuras());
  return out;
}
