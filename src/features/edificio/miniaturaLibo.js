// «Libo en la bruma», estatua de coleccionista. Francisco, 4-12-2026 (con la foto de una estatua grande sobre una peana de
// cristal que brilla, solo como género): «Podrías hacer otra que sea más tipo como la foto pero de libo con una capa de bruma y
// ambientada en Mistborn»; y, al ver la primera lámina, «libo quiero que se vea más espectacular».
// Libo (nuestra mascota, con su ropa de siempre: chaqueta verde, camisa crema, bufanda a rayas, pantalón corto con hebilla
// dorada, zapatillas y su libro verde del corazón, abierto en la pata), grande, en pleno salto: sale disparado hacia arriba desde un remolino de
// bruma que nace en la peana y le sostiene, con una pierna recogida y la otra estirada, la capa de jirones de bruma cayendo
// detrás hasta abajo y la pata abierta empujando un abanico de monedas. Desde su pecho sale un estallido de líneas azules hacia
// las monedas que flotan alrededor; piedras arrancadas giran en el remolino. Abajo, la peana redonda de piedra negra con dos
// anillos de luz, el cráter de escombros con grietas que brillan y la ceniza cayendo. Del libro, solo el ambiente (ceniza,
// bruma, monedas y líneas azules): nunca sus personajes, símbolos ni escenas; de la foto, solo la idea de estatua grande que
// vuela sobre su efecto, encima de una peana con luz.
// Las mismas reglas que furniture.js: cajas en coordenadas locales, el frente en y = d y z hacia arriba. Celda de 2 × 2.
import { hash } from '../minigames/libreria-puerto/raster';
import { capsula, elipsoide, esculpir } from './esculpir';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

// Libo, con los colores de su dibujo (poses/de-pie)
const PELO = [216, 130, 60];
const RAYA = [158, 82, 38];
const CREMA = [242, 224, 192];
const ROSA = [234, 150, 152];
const BIGOTE = [104, 66, 46];
const OJO = [58, 36, 30];
const BRILLO = [255, 252, 240];
const CHAQUETA = [72, 124, 68];
const CHAQUETA_OSC = [50, 94, 50];
const BOTON = [206, 168, 84];
const RUBOR = [240, 168, 160];
const CAMISA = [238, 228, 204];
const BUFANDA_A = [240, 228, 198];
const BUFANDA_B = [80, 134, 74];
const PANTALON = [116, 76, 46];
const CINTO = [72, 48, 32];
const HEBILLA = [228, 184, 82];
const ZAPA = [238, 230, 212];
const SUELA = [124, 84, 54];
const LIBRO = [64, 124, 72];
const LIBRO_LOMO = [44, 92, 54];
const PAGINAS = [242, 234, 212];
const CORAZON = [222, 82, 92];
const TINTA = [150, 136, 118];
// La bruma, la ceniza, la piedra y el metal (los del duelo en la bruma)
const CAPA = [146, 154, 174];
const CAPA_CLARA = [204, 210, 224];
const BRUMA = [150, 158, 184];
const BRUMA_CLARA = [190, 198, 220];
const BRUMA_LUZ = [196, 222, 255];
const AZUL = [120, 196, 255];
const PIEDRA = [66, 62, 70];
const PIEDRA_CLARA = [96, 92, 100];
const PEANA = [40, 38, 48];
const PEANA_CLARA = [62, 58, 74];
const LATON = [214, 170, 72];
const CENIZA = [176, 172, 168];
const CENIZA_OSCURA = [116, 112, 112];
const MONEDA = [222, 178, 86];
const MONEDA_OSCURA = [160, 120, 60];
const CHISPA = [255, 236, 180];
const BRASA = [255, 150, 80];
const VENTANA = [255, 176, 90];
const MURO = [60, 56, 64];
const TEJADO = [42, 38, 48];
const HIERRO = [52, 50, 56];
const CINTA = [176, 52, 60];

const mas = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a) => por(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const mezcla = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
const dentro = (v) => Math.max(0.07, Math.min(1.93, v));

// La peana: su alto y el del suelo de escombros encima
const PEANA_Z = 0.42;
// Libo se esculpe a escala 1 (mide 1 con las orejas) desde la punta del pie estirado `PIES`, en el aire, y se agranda `ESC`
// alrededor de ella. Mira hacia `F` (medio vuelto a la cámara) y su derecha `R` da a la cámara
const ZP = 1.3;
const PIES = [1.0, 1.0, ZP];
const ESC = 1.95;
const F = unit([0.3, 1, 0]);
const R = [F[1], -F[0], 0];
const en = (f, r, z) => [PIES[0] + F[0] * f + R[0] * r, PIES[1] + F[1] * f + R[1] * r, PIES[2] + z];
const enGrande = (p) => mas(PIES, por(mas(p, por(PIES, -1)), ESC));
const PATA = en(0.33, 0.35, 0.86);
const PATA_W = enGrande(PATA);
const PECHO_W = enGrande(en(0.1, 0.02, 0.5));
const LIBRO_CENTRO = en(0.29, -0.06, 0.5);
const LIBRO_W = enGrande(en(0.34, -0.06, 0.56));
const CORAZON_PX = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
// Dónde acaban los jirones de la capa (para deshacerlos en bruma)
const PUNTAS_CAPA = [];

let liboCache = null;
function liboEsculpido() {
  if (liboCache) return liboCache;
  const S = [];
  const rel = (q, c) => {
    const d = mas(q, por(c, -1));
    return { f: d[0] * F[0] + d[1] * F[1], r: d[0] * R[0] + d[1] * R[1], z: d[2] };
  };
  // Lo que se sale de la celda o baja de la peana se queda en su borde
  const lim = (p) => {
    const w = enGrande(p);
    const x = dentro(w[0]);
    const y = dentro(w[1]);
    return [PIES[0] + (x - PIES[0]) / ESC, PIES[1] + (y - PIES[1]) / ESC, Math.max(PIES[2] + (PEANA_Z + 0.08 - ZP) / ESC, p[2])];
  };
  // ── La capa de bruma: el cuello sobre los hombros y treinta y cuatro jirones que caen juntos detrás de él (sube, y la capa se
  // queda atrás), se abren en abanico, se hinchan hacia atrás y bajan ondeando hasta la peana, cada vez más claros ──
  S.push(capsula(en(-0.02, -0.15, 0.575), en(-0.02, 0.15, 0.575), 0.052, 0.052, CAPA));
  for (let j = 0; j < 44; j += 1) {
    const u = j / 43;
    const largo = 0.95 + hash(j, 61) * 0.35;
    const pts = [];
    for (let k = 0; k <= 9; k += 1) {
      const t = k / 9;
      const f = -0.04 - 0.22 * t - 0.16 * Math.sin(t * Math.PI) + Math.sin(t * 7 + j * 0.8) * 0.025 * t;
      const r = -0.15 + 0.3 * u + (u - 0.5) * 0.62 * t + Math.sin(t * 5 + j * 0.9) * 0.035 * t;
      const z = 0.57 - largo * t + Math.sin(t * 6 + j * 0.5) * 0.03 * t;
      pts.push(lim(en(f, r, z)));
    }
    PUNTAS_CAPA.push(enGrande(pts[9]));
    for (let k = 0; k < 9; k += 1) {
      const t0 = k / 9;
      const t1 = (k + 1) / 9;
      const col = (p, t) => mezcla(CAPA, CAPA_CLARA, Math.min(1, Math.round((t0 + (t1 - t0) * t) * 4) / 3));
      S.push(capsula(pts[k], pts[k + 1], 0.03 * (1 - t0 * 0.6), 0.03 * (1 - t1 * 0.6), col));
    }
  }
  // ── Las piernas, en pleno salto, como quien sube corriendo por el aire (1.202: Francisco, «las piernas se ven raras»; antes la
  // rodilla recogida miraba de frente a la cámara y se leía como un disco): la de la cámara, con la rodilla adelantada y hacia
  // abajo y la espinilla de vuelta, el pie colgando; la otra, casi recta hacia abajo y de puntillas. Pantalón corto hasta la
  // rodilla, la pierna atigrada y la zapatilla alargada en la dirección del pie, con su suela y sus cordones ──
  const pierna = (cad, rod, tob, talon, puntera) => {
    S.push(capsula(tob, rod, 0.038, 0.045, (p, t) => ((t > 0.28 && t < 0.4) || (t > 0.6 && t < 0.72) ? RAYA : PELO)));
    S.push(capsula(rod, cad, 0.058, 0.07, (p, t) => (t < 0.16 ? shade(PANTALON, 1.18) : PANTALON)));
    const s = unit(mas(puntera, por(talon, -1)));
    const arriba = unit(mas([0, 0, 1], por(s, -s[2])));
    S.push(capsula(talon, puntera, 0.036, 0.033, ZAPA));
    S.push(capsula(mas(talon, por(arriba, -0.02)), mas(puntera, por(arriba, -0.018)), 0.03, 0.028, SUELA));
    for (let k = 0; k < 2; k += 1) {
      const o = mas(mas(talon, por(s, 0.03 + k * 0.022)), por(arriba, 0.032));
      S.push(capsula(mas(o, por(R, -0.016)), mas(o, por(R, 0.016)), 0.0045, 0.0045, OJO));
    }
  };
  {
    const tob = en(0.08, 0.19, 0.13);
    pierna(en(0.03, 0.08, 0.31), en(0.15, 0.15, 0.26), tob, mas(tob, mas(por(F, -0.025), [0, 0, -0.012])), mas(tob, mas(por(F, 0.07), [0, 0, -0.055])));
  }
  {
    const tob = en(-0.05, -0.11, 0.05);
    pierna(en(-0.01, -0.08, 0.31), en(-0.03, -0.1, 0.18), tob, mas(tob, mas(por(F, -0.02), [0, 0, 0.008])), mas(tob, mas(por(F, 0.035), [0, 0, -0.065])));
  }
  // ── El cuerpo, un poco echado hacia delante: el pantalón, el cinturón con la hebilla, la chaqueta abierta con la camisa ──
  S.push(elipsoide(en(0.01, 0, 0.35), [0.13, 0.13, 0.08], PANTALON));
  S.push(elipsoide(en(0.015, 0, 0.405), [0.132, 0.132, 0.026], CINTO));
  S.push(elipsoide(en(0.135, 0, 0.405), [0.024, 0.024, 0.02], HEBILLA));
  const pecho = en(0.04, 0, 0.49);
  const chaqueta = (p) => {
    const q = rel(p, pecho);
    return q.f > 0.05 && Math.abs(q.r) < 0.03 + Math.max(0, q.z) * 0.18 ? CAMISA : CHAQUETA;
  };
  S.push(capsula(en(0.015, 0, 0.39), en(0.05, 0, 0.57), 0.124, 0.112, chaqueta));
  S.push(capsula(en(0.05, -0.12, 0.56), en(0.05, 0.12, 0.56), 0.06, 0.06, CHAQUETA));
  // ── La bufanda a rayas: una vuelta al cuello y la punta volando hacia atrás y abajo ──
  const cuello = en(0.05, 0, 0.61);
  for (let k = 0; k < 14; k += 1) {
    const a0 = (k / 14) * Math.PI * 2;
    const a1 = ((k + 1) / 14) * Math.PI * 2;
    const p0 = mas(cuello, mas(por(F, Math.cos(a0) * 0.1), por(R, Math.sin(a0) * 0.1)));
    const p1 = mas(cuello, mas(por(F, Math.cos(a1) * 0.1), por(R, Math.sin(a1) * 0.1)));
    S.push(capsula(p0, p1, 0.036, 0.036, k % 2 ? BUFANDA_B : BUFANDA_A));
  }
  const punta = [en(0.1, 0.08, 0.6), en(0.02, 0.17, 0.58), en(-0.1, 0.22, 0.52), en(-0.2, 0.24, 0.42), en(-0.26, 0.21, 0.3), en(-0.3, 0.16, 0.2)];
  for (let k = 0; k < punta.length - 1; k += 1) S.push(capsula(punta[k], punta[k + 1], 0.03 - k * 0.002, 0.028 - k * 0.002, k % 2 ? BUFANDA_A : BUFANDA_B));
  // ── La cabeza: grande y ancha, un poco alzada, con rayas en la frente y la nuca, el hocico y los mofletes crema, la nariz rosa,
  // los ojos abiertos con su brillo, los bigotes y las orejas con lo rosa por dentro ──
  const CF = 0.07;
  const cab = en(CF, 0, 0.81);
  const cabeza = (q) => {
    const c = rel(q, cab);
    if (c.z > 0.07 && Math.abs(c.r) < 0.11 && Math.sin(c.r * 58) > 0.35) return RAYA;
    if (c.f < -0.05 && c.z > -0.04 && Math.sin(c.z * 40) > 0.5) return RAYA;
    return PELO;
  };
  S.push(elipsoide(cab, [0.2, 0.2, 0.172], cabeza));
  // Lo de la cara va pegado a la superficie de la cabeza (`sup`: cuánto sale hacia delante en ese punto)
  const sup = (r, z) => CF + 0.2 * Math.sqrt(Math.max(0, 1 - (r / 0.2) ** 2 - ((z - 0.81) / 0.172) ** 2));
  S.push(elipsoide(en(CF + 0.165, 0, 0.745), [0.088, 0.07, 0.06], CREMA));
  for (const s of [1, -1]) S.push(elipsoide(en(CF + 0.13, s * 0.1, 0.74), [0.06, 0.05, 0.045], CREMA));
  S.push(elipsoide(en(CF + 0.22, 0, 0.788), [0.022, 0.016, 0.014], ROSA));
  for (const s of [1, -1]) S.push(capsula(en(CF + 0.232, 0, 0.768), en(CF + 0.226, s * 0.026, 0.758), 0.0065, 0.0065, OJO));
  for (const s of [1, -1]) {
    // 1.202 · Los ojos, abiertos (Francisco: «quiero que tenga los ojos abiertos»): un óvalo oscuro pegado a la cara, mirando
    // hacia donde mira la cara, con dos brillos arriba a un lado y abajo al otro
    const r0 = s * 0.086;
    const z0 = 0.852;
    const centro = en(sup(r0, z0), r0, z0);
    const normal = unit(mas(centro, por(cab, -1)));
    const lado = unit(mas(R, por(normal, -(R[0] * normal[0] + R[1] * normal[1]))));
    const alto = unit([normal[1] * lado[2] - normal[2] * lado[1], normal[2] * lado[0] - normal[0] * lado[2], normal[0] * lado[1] - normal[1] * lado[0]]);
    const eje = alto[2] < 0 ? por(alto, -1) : alto;
    const ojo = (dn, dl, da, radios, col) => ovalo(mas(centro, mas(por(normal, dn), mas(por(lado, dl), por(eje, da)))), [normal, lado, eje], radios, col);
    S.push(ojo(-0.004, 0, 0, [0.012, 0.026, 0.035], OJO));
    S.push(ojo(0.007, 0.009, 0.013, [0.004, 0.009, 0.01], BRILLO));
    S.push(ojo(0.006, -0.009, -0.015, [0.003, 0.005, 0.005], BRILLO));
    for (let k = 0; k < 2; k += 1) S.push(capsula(en(CF + 0.205, s * 0.07, 0.752 + k * 0.02), en(CF + 0.18, s * 0.18, 0.744 + k * 0.04), 0.005, 0.004, BIGOTE));
    S.push(capsula(en(CF - 0.01, s * 0.12, 0.94), en(CF - 0.03, s * 0.18, 1.07), 0.066, 0.012, PELO));
    S.push(capsula(en(CF + 0.026, s * 0.12, 0.94), en(CF + 0.006, s * 0.17, 1.045), 0.042, 0.008, ROSA));
  }
  // ── Los brazos: el de la cámara lanzado hacia delante y arriba, con la pata abierta de cara a las monedas; el otro aprieta el
  // libro contra el pecho ──
  const hombroD = en(0.05, 0.14, 0.56);
  const codoD = en(0.16, 0.25, 0.68);
  const munD = en(0.28, 0.32, 0.82);
  S.push(capsula(hombroD, codoD, 0.046, 0.04, CHAQUETA));
  S.push(capsula(codoD, munD, 0.04, 0.036, (p, t) => (t > 0.8 ? CAMISA : CHAQUETA)));
  S.push(elipsoide(PATA, [0.05, 0.05, 0.052], PELO));
  S.push(elipsoide(en(0.373, 0.365, 0.868), [0.025, 0.025, 0.028], ROSA));
  for (const [r, z] of [
    [-0.036, 0.04],
    [0, 0.058],
    [0.036, 0.04],
    [0.05, -0.006],
  ])
    S.push(elipsoide(en(0.352, 0.35 + r, 0.86 + z), [0.018, 0.018, 0.02], PELO));
  // ── El libro verde del corazón, abierto y vuelto hacia quien mira, como si lo enseñara: las tapas y el bloque de páginas
  // en V, el lomo y la cinta colgando; en la página izquierda, renglones; en la derecha, su corazón de píxel. La otra pata
  // lo sostiene por debajo, con el pulgar sobre la página ──
  const LIB = LIBRO_CENTRO;
  const inclina = 0.7;
  const lomo = mas(por(F, -Math.sin(inclina)), [0, 0, Math.cos(inclina)]);
  const cara = mas(por(F, Math.cos(inclina)), [0, 0, Math.sin(inclina)]);
  const abre = 0.5;
  const hoja = (sg) => {
    const a = mas(por(R, sg * Math.cos(abre)), por(cara, Math.sin(abre)));
    const n = mas(por(R, -sg * Math.sin(abre)), por(cara, Math.cos(abre)));
    return { a, n };
  };
  for (const sg of [1, -1]) {
    const { a, n } = hoja(sg);
    S.push(losa(mas(LIB, por(a, 0.098)), lomo, a, n, [0.078, 0.098, 0.006], LIBRO));
    S.push(
      losa(mas(mas(LIB, por(a, 0.094)), por(n, 0.02)), lomo, a, n, [0.071, 0.09, 0.014], (q, l) => {
        if (l[2] < 0.01) return Math.floor((l[2] + 0.014) / 0.0056) % 2 ? PAGINAS : shade(PAGINAS, 0.84);
        if (Math.abs(l[0]) > 0.06 || Math.abs(l[1]) > 0.075) return PAGINAS;
        if (sg > 0) {
          const col = Math.floor((l[1] + 0.056) / 0.016);
          const fila = Math.floor((0.054 - l[0]) / 0.016);
          if (fila >= 0 && fila < 6 && col >= 0 && col < 7) return CORAZON_PX[fila][col] === 'X' ? CORAZON : PAGINAS;
          if (l[0] > -0.052) return PAGINAS;
        }
        const renglon = Math.floor((l[0] + 0.06) / 0.0112);
        const corto = renglon % 4 === 2 && l[1] > 0.02;
        return renglon % 2 === 0 && !corto ? TINTA : PAGINAS;
      }),
    );
  }
  S.push(capsula(mas(LIB, por(lomo, -0.078)), mas(LIB, por(lomo, 0.078)), 0.013, 0.013, LIBRO_LOMO));
  {
    const c0 = mas(LIB, mas(por(lomo, -0.07), por(cara, 0.03)));
    const c1 = mas(c0, [0, 0, -0.06]);
    S.push(capsula(c0, c1, 0.007, 0.007, CINTA), capsula(c1, mas(c1, mas(por(R, 0.012), [0, 0, -0.05])), 0.007, 0.005, CINTA));
  }
  const izq = hoja(-1);
  const sostiene = mas(mas(LIB, por(izq.a, 0.1)), mas(por(izq.n, -0.035), por(lomo, -0.045)));
  const pulgar = mas(mas(LIB, por(izq.a, 0.165)), mas(por(izq.n, 0.04), por(lomo, -0.02)));
  const hombroI = en(0.05, -0.14, 0.56);
  const codoI = en(0.08, -0.25, 0.43);
  const munI = mas(sostiene, mas(por(F, -0.05), [0, 0, -0.02]));
  S.push(capsula(hombroI, codoI, 0.046, 0.04, CHAQUETA));
  S.push(capsula(codoI, munI, 0.04, 0.036, (p, t) => (t > 0.8 ? CAMISA : CHAQUETA)));
  S.push(elipsoide(sostiene, [0.044, 0.044, 0.036], PELO));
  S.push(capsula(mas(sostiene, por(izq.a, 0.04)), pulgar, 0.02, 0.017, PELO));
  // ── La cola atigrada, ondeando hacia atrás y abajo ──
  const cola = [en(-0.1, 0.02, 0.32), en(-0.2, 0.08, 0.24), en(-0.25, 0.15, 0.12), en(-0.23, 0.23, 0.02), en(-0.16, 0.28, -0.04)];
  for (let k = 0; k < cola.length - 1; k += 1) S.push(capsula(cola[k], cola[k + 1], 0.042 - k * 0.004, 0.038 - k * 0.004, (p, t) => (Math.floor((k + t) * 2.5) % 2 ? RAYA : PELO)));
  // ── El acabado: solapas, botones y bolsillos de la chaqueta, el cuello de la camisa, el pasador de la hebilla, los broches
  // de la capa, el fleco de la bufanda, punteras y cordones, los mechones de los mofletes y de la cabeza, el pelo de dentro de
  // las orejas, el rubor, las almohadillas de la pata y la punta de la cola ──
  const torso = (r, z) => {
    const t = Math.max(0, Math.min(1, (z - 0.39) / 0.18));
    const rad = 0.124 - 0.012 * t;
    return 0.015 + 0.035 * t + Math.sqrt(Math.max(0, rad * rad - r * r));
  };
  for (const s of [1, -1]) {
    for (let k = 0; k < 5; k += 1) {
      const z0 = 0.4 + k * 0.034;
      const z1 = z0 + 0.034;
      const r0 = s * (0.034 + (z0 - 0.4) * 0.3);
      const r1 = s * (0.034 + (z1 - 0.4) * 0.3);
      S.push(capsula(en(torso(r0, z0) + 0.004, r0, z0), en(torso(r1, z1) + 0.004, r1, z1), 0.012, 0.012, CHAQUETA_OSC));
    }
    S.push(elipsoide(en(torso(s * 0.08, 0.425) + 0.002, s * 0.08, 0.425), [0.034, 0.034, 0.011], CHAQUETA_OSC));
    S.push(capsula(en(torso(s * 0.018, 0.58) + 0.02, s * 0.016, 0.585), en(torso(s * 0.05, 0.555) + 0.014, s * 0.052, 0.552), 0.01, 0.006, CAMISA));
    S.push(elipsoide(en(0.07, s * 0.152, 0.588), [0.022, 0.022, 0.022], BOTON));
    S.push(elipsoide(en(0.088, s * 0.152, 0.592), [0.01, 0.01, 0.01], shade(BOTON, 1.2)));
  }
  for (const z of [0.44, 0.48, 0.52]) S.push(elipsoide(en(torso(-0.05, z) + 0.004, -0.05, z), [0.011, 0.011, 0.011], BOTON));
  S.push(elipsoide(en(0.158, 0, 0.405), [0.01, 0.01, 0.008], CINTO));
  {
    const fin = punta[punta.length - 1];
    const dir = unit(mas(fin, por(punta[punta.length - 2], -1)));
    for (let k = 0; k < 5; k += 1) {
      const o = mas(fin, mas(por(R, (k - 2) * 0.01), [0, 0, (k - 2) * 0.004]));
      S.push(capsula(o, mas(o, mas(por(dir, 0.045), [0, 0, -0.01])), 0.0065, 0.004, k % 2 ? BUFANDA_B : BUFANDA_A));
    }
  }
  for (const s of [1, -1]) {
    for (let k = 0; k < 3; k += 1) S.push(capsula(en(CF + 0.09, s * 0.16, 0.74 + k * 0.022), en(CF + 0.06, s * (0.225 - k * 0.012), 0.735 + k * 0.03), 0.012, 0.004, CREMA));
    S.push(capsula(en(CF + 0.036, s * 0.13, 0.95), en(CF + 0.03, s * 0.15, 1.005), 0.007, 0.004, CREMA));
    S.push(capsula(en(CF + 0.034, s * 0.14, 0.95), en(CF + 0.026, s * 0.165, 0.99), 0.006, 0.003, CREMA));
    S.push(elipsoide(en(sup(s * 0.125, 0.79) + 0.002, s * 0.125, 0.79), [0.022, 0.022, 0.012], RUBOR));
  }
  for (const [r, f0] of [
    [-0.02, 0.01],
    [0.02, -0.01],
    [0, 0.03],
  ])
    S.push(capsula(en(CF + f0, r, 0.975), en(CF + f0 - 0.04, r * 1.6, 1.015), 0.012, 0.004, PELO));
  for (const [r, z] of [
    [-0.036, 0.04],
    [0, 0.058],
    [0.036, 0.04],
  ])
    S.push(elipsoide(en(0.371, 0.35 + r, 0.86 + z), [0.009, 0.009, 0.01], ROSA));
  S.push(elipsoide(cola[cola.length - 1], [0.03, 0.03, 0.03], RAYA));
  liboCache = esculpir(S, {
    v: 0.0056,
    luz: [0.45, 0.8, 0.6],
    ambiente: 0.4,
    pasos: 6,
    centro: PIES,
    escala: ESC,
    contra: [
      { dir: [-0.6, -0.75, 0.25], color: [120, 172, 255], fuerza: 0.34 },
      { dir: [0.1, 0.2, -0.95], color: [110, 170, 255], fuerza: 0.45 },
    ],
    puntos: [
      { p: PATA_W, color: [130, 196, 255], fuerza: 0.55, alcance: 0.5 },
      { p: PECHO_W, color: [140, 200, 255], fuerza: 0.35, alcance: 0.45 },
      { p: LIBRO_W, color: [255, 224, 150], fuerza: 0.5, alcance: 0.42 },
      { p: [1.0, 1.0, ZP - 0.3], color: [120, 180, 255], fuerza: 0.5, alcance: 1.2 },
    ],
  });
  return liboCache;
}

/** Una losa girada: centro `c`, ejes `u`, `v`, `w` (unitarios) y medios lados `h`; `col(punto, [u, v, w])` da el color. */
function losa(c, u, v, w, h, col) {
  const ejes = [u, v, w];
  const loc = (p) => {
    const d = mas(p, por(c, -1));
    return ejes.map((e) => d[0] * e[0] + d[1] * e[1] + d[2] * e[2]);
  };
  const ext = [0, 1, 2].map((k) => Math.abs(u[k]) * h[0] + Math.abs(v[k]) * h[1] + Math.abs(w[k]) * h[2]);
  return {
    caja: [c[0] - ext[0], c[1] - ext[1], c[2] - ext[2], c[0] + ext[0], c[1] + ext[1], c[2] + ext[2]],
    d(p) {
      const l = loc(p);
      const q = l.map((x, k) => Math.abs(x) - h[k]);
      return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0);
    },
    color: typeof col === 'function' ? (p) => col(p, loc(p)) : () => col,
  };
}

/** Un elipsoide girado: centro `c`, ejes unitarios `ejes` y semiejes `r` a lo largo de cada uno. */
function ovalo(c, ejes, r, col) {
  const ext = [0, 1, 2].map((k) => Math.abs(ejes[0][k]) * r[0] + Math.abs(ejes[1][k]) * r[1] + Math.abs(ejes[2][k]) * r[2]);
  const m = Math.min(r[0], r[1], r[2]);
  return {
    caja: [c[0] - ext[0], c[1] - ext[1], c[2] - ext[2], c[0] + ext[0], c[1] + ext[1], c[2] + ext[2]],
    d(p) {
      const d = mas(p, por(c, -1));
      return (Math.hypot(...ejes.map((e, k) => (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / r[k])) - 1) * m;
    },
    color: () => col,
  };
}

const monedaCache = new Map();
/**
 * 1.202 · Una moneda redonda de verdad, esculpida (Francisco: «los efectos de las monedas con el hilo azul quedan algo raros»;
 * antes eran cuadrados planos pinchados en hilos azules): un disco de radio `r` en `c` que mira hacia `n`, con el canto más
 * oscuro, un aro en relieve y el centro claro, que la luz redondea.
 */
function monedaEsculpida(c, n, r = 0.03) {
  const clave = [...c, ...n, r].map((v) => v.toFixed(4)).join(',');
  if (monedaCache.has(clave)) return monedaCache.get(clave);
  const N = unit(n);
  const h = r * 0.16;
  const disco = {
    caja: [c[0] - r - h, c[1] - r - h, c[2] - r - h, c[0] + r + h, c[1] + r + h, c[2] + r + h],
    d(p) {
      const d = mas(p, por(c, -1));
      const a = d[0] * N[0] + d[1] * N[1] + d[2] * N[2];
      const radial = Math.hypot(d[0] - N[0] * a, d[1] - N[1] * a, d[2] - N[2] * a);
      // El aro en relieve hace la cara un poco más gruesa entre 0.62 y 0.8 del radio
      const aro = radial > r * 0.62 && radial < r * 0.8 ? h * 0.5 : 0;
      const dx = radial - r;
      const dy = Math.abs(a) - h - aro;
      return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
    },
    color(p) {
      const d = mas(p, por(c, -1));
      const a = d[0] * N[0] + d[1] * N[1] + d[2] * N[2];
      const radial = Math.hypot(d[0] - N[0] * a, d[1] - N[1] * a, d[2] - N[2] * a);
      if (radial > r * 0.9) return MONEDA_OSCURA;
      if (radial < r * 0.4) return shade(MONEDA, 1.14);
      return MONEDA;
    },
  };
  const cajas = esculpir([disco], {
    v: r / 6,
    suave: 0.001,
    luz: [0.45, 0.8, 0.6],
    ambiente: 0.5,
    pasos: 4,
    contra: [{ dir: [-0.6, -0.75, 0.25], color: [120, 172, 255], fuerza: 0.3 }],
  });
  monedaCache.set(clave, cajas);
  return cajas;
}

/** Hacia dónde mira una moneda que vuela: hacia la cámara, girada un poco a su aire (nunca de canto). */
const caraDeMoneda = (k, sal) => unit([1 + (hash(k, sal) - 0.5) * 1.1, 1 + (hash(k, sal + 1) - 0.5) * 1.1, 0.5 + (hash(k, sal + 2) - 0.5) * 1.2]);

/** La estela de una moneda que vuela: unas chispas cada vez más pequeñas y más azules detrás de ella, sin hilo. */
function estela(out, q, atras, n = 4) {
  for (let k = 1; k <= n; k += 1) {
    const p = mas(q, por(atras, 0.022 + k * 0.026));
    const w = 0.0085 - k * 0.0013;
    out.push(B(dentro(p[0]) - w, dentro(p[1]) - w, p[2] - w, dentro(p[0]) + w, dentro(p[1]) + w, p[2] + w, k < 2 ? CHISPA : BRUMA_LUZ, G));
  }
}

/** Una línea de cubitos de `a` a `b`, tan juntos que se lee seguida. */
function linea(out, a, b, lado, c, extra = P) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (lado * 1.6)));
  for (let k = 0; k <= n; k += 1) {
    const t = k / n;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const z = a[2] + (b[2] - a[2]) * t;
    out.push(B(x - lado, y - lado, z - lado, x + lado, y + lado, z + lado, c, extra));
  }
}

/** Un disco de radio `r` en (`cx`, `cy`), de `z0` a `z1`, por tiras. */
function disco(out, cx, cy, r, z0, z1, c, extra = {}) {
  const s = 0.024;
  for (let f = -r; f < r; f += s) {
    const m = f + s / 2;
    const w = Math.sqrt(Math.max(0, r * r - m * m));
    out.push(B(cx - w, cy + f, z0, cx + w, cy + f + s, z1, c, extra));
  }
}

/** Una bocanada de bruma, plana y suelta. */
function bocanada(out, [x, y, z], s, c) {
  out.push(B(dentro(x - s), dentro(y - s * 0.7), z - s * 0.22, dentro(x + s), dentro(y + s * 0.7), z + s * 0.3, c, c === BRUMA_LUZ ? G : P));
}

let remolinoCache = null;
/** El remolino de bruma y las piedras arrancadas, esculpidos. */
function remolinoEsculpido() {
  if (remolinoCache) return remolinoCache;
  const S = [];
  const C = [1, 1];
  const arriba = ZP + 0.05;
  const tono = (t0) => (p, t) => mezcla(BRUMA, BRUMA_CLARA, Math.min(1, Math.round((t0 + t * 0.05) * 5) / 4));
  // Tres cintas que suben retorciéndose, cada vez más anchas y más claras
  for (let h = 0; h < 3; h += 1) {
    let p = null;
    for (let k = 0; k <= 40; k += 1) {
      const t = k / 40;
      const a = (h * Math.PI * 2) / 3 + t * Math.PI * 3.2;
      const rr = 0.1 + 0.27 * t;
      const q = [C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr, PEANA_Z + 0.03 + t * (arriba - PEANA_Z)];
      if (p) S.push(capsula(p, q, 0.03 + t * 0.035, 0.03 + (t + 0.025) * 0.035, tono(t)));
      p = q;
    }
  }
  // Las piedras arrancadas que giran con él
  for (let k = 0; k < 8; k += 1) {
    const a = hash(k, 91) * Math.PI * 2;
    const rr = 0.45 + hash(k, 92) * 0.28;
    const z = PEANA_Z + 0.2 + hash(k, 93) * 0.7;
    const w = 0.026 + hash(k, 94) * 0.024;
    S.push(elipsoide([C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr, z], [w * 1.3, w, w * 0.8], hash(k, 95) > 0.5 ? PIEDRA_CLARA : shade(PIEDRA, 1.2)));
  }
  remolinoCache = esculpir(S, {
    v: 0.011,
    luz: [0.45, 0.8, 0.6],
    ambiente: 0.5,
    pasos: 5,
    suave: 0.03,
    contra: [{ dir: [-0.6, -0.75, 0.25], color: [120, 172, 255], fuerza: 0.4 }],
    puntos: [{ p: [1, 1, PEANA_Z + 0.4], color: [140, 200, 255], fuerza: 0.6, alcance: 0.6 }],
  });
  return remolinoCache;
}

/**
 * «Libo en la bruma» sobre su peana, en la fase `fase` (1 a 6; la sexta, acabada). Cada pieza trae lo suyo encima de lo de
 * antes: 1, la peana con sus anillos de luz; 2, la ciudad de ceniza y el cráter; 3, el remolino de bruma; 4, Libo con su capa y
 * su libro; 5, la luz del libro y el abanico de monedas de la pata; 6, el estallido del pecho, la bruma y la ceniza que cae.
 */
export function estatuaLibo(fase = 6) {
  const out = [];
  const C = [1, 1];
  // ── La peana: el pie negro con su filo de latón, el cuerpo de piedra con dos anillos de luz, el borde y la placa sin letras ──
  disco(out, C[0], C[1], 0.95, 0, 0.07, shade(PEANA, 0.8));
  disco(out, C[0], C[1], 0.955, 0.07, 0.095, LATON, P);
  disco(out, C[0], C[1], 0.885, 0.095, PEANA_Z - 0.03, PEANA);
  disco(out, C[0], C[1], 0.905, 0.15, 0.2, AZUL, G);
  disco(out, C[0], C[1], 0.905, 0.27, 0.285, BRUMA_LUZ, G);
  disco(out, C[0], C[1], 0.91, PEANA_Z - 0.03, PEANA_Z - 0.01, PEANA_CLARA);
  disco(out, C[0], C[1], 0.86, PEANA_Z - 0.01, PEANA_Z, CENIZA_OSCURA, P);
  for (let k = 0; k < 48; k += 1) {
    const a = (k / 48) * Math.PI * 2;
    const x = C[0] + Math.cos(a) * 0.893;
    const y = C[1] + Math.sin(a) * 0.893;
    out.push(B(x - 0.016, y - 0.016, 0.205, x + 0.016, y + 0.016, 0.265, PEANA_CLARA), B(x - 0.012, y - 0.012, 0.1, x + 0.012, y + 0.012, 0.145, PEANA_CLARA));
  }
  out.push(B(0.78, 1.85, 0.11, 1.22, 1.9, 0.31, shade(LATON, 1.15), P), B(0.8, 1.852, 0.12, 1.2, 1.902, 0.3, LATON, P), B(0.83, 1.902, 0.14, 1.17, 1.906, 0.28, shade(LATON, 0.72), P));
  out.push(B(0.9, 1.906, 0.205, 1.1, 1.91, 0.215, shade(LATON, 1.25), P));
  for (const x of [0.815, 1.185]) out.push(B(x - 0.008, 1.896, 0.2, x + 0.008, 1.902, 0.216, shade(LATON, 1.2), P));
  // La ceniza y las monedas que el salto ha esparcido por la peana
  for (let k = 0; k < 40; k += 1) {
    const a = hash(k, 3) * Math.PI * 2;
    const rr = 0.32 + hash(k, 4) * 0.5;
    const x = C[0] + Math.cos(a) * rr;
    const y = C[1] + Math.sin(a) * rr;
    const l = 0.04 + hash(k, 5) * 0.1;
    out.push(B(x - l / 2, y - l / 3, PEANA_Z, x + l / 2, y + l / 3, PEANA_Z + 0.004 + hash(k, 6) * 0.016, hash(k, 7) > 0.45 ? CENIZA : CENIZA_OSCURA, P));
  }
  for (let k = 0; k < 18; k += 1) {
    const a = hash(k, 41) * Math.PI * 2;
    const rr = 0.4 + hash(k, 42) * 0.42;
    out.push(...monedaEsculpida([C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr, PEANA_Z + 0.006], [(hash(k, 43) - 0.5) * 0.5, (hash(k, 44) - 0.5) * 0.5, 1], 0.022));
  }
  if (fase < 2) return out;
  // ── Alrededor, la ciudad de ceniza en miniatura: casas en ruinas con tejados rotos y alguna ventana encendida, un arco
  // caído, faroles de hierro y púas clavadas, todo con ceniza encima ──
  const casita = (x, y, w, d, h, roto, luz) => {
    out.push(B(x - w, y - d, PEANA_Z, x + w, y + d, PEANA_Z + h, shade(MURO, 0.9 + hash(Math.round(x * 100), 3) * 0.25)));
    for (let k = 0; k < 4; k += 1) {
      const e = (w * k) / 4.5;
      if (roto && k >= 2) break;
      out.push(B(x - w + e, y - d - 0.006, PEANA_Z + h + k * 0.022, x + w - e - (roto ? w * 0.6 : 0), y + d + 0.006, PEANA_Z + h + (k + 1) * 0.022, TEJADO));
    }
    out.push(B(x - w + 0.01, y - d + 0.004, PEANA_Z + h + 0.012, x + w * 0.4, y + d - 0.004, PEANA_Z + h + 0.018, CENIZA, P));
    if (luz) out.push(B(x - 0.012, y + d, PEANA_Z + h * 0.45, x + 0.012, y + d + 0.004, PEANA_Z + h * 0.45 + 0.03, VENTANA, G), B(x + w, y - 0.012, PEANA_Z + h * 0.45, x + w + 0.004, y + 0.012, PEANA_Z + h * 0.45 + 0.03, VENTANA, G));
    else out.push(B(x - 0.012, y + d, PEANA_Z + h * 0.45, x + 0.012, y + d + 0.004, PEANA_Z + h * 0.45 + 0.03, [24, 22, 28], P));
  };
  for (const [a, rr, w, d, h, roto, luz] of [
    [0.3, 0.66, 0.07, 0.06, 0.16, false, true],
    [0.9, 0.7, 0.06, 0.07, 0.12, true, false],
    [2.0, 0.66, 0.08, 0.06, 0.2, false, true],
    [2.55, 0.7, 0.06, 0.05, 0.1, true, false],
    [3.3, 0.64, 0.07, 0.07, 0.22, true, true],
    [3.95, 0.7, 0.06, 0.06, 0.14, false, false],
    [4.6, 0.66, 0.08, 0.06, 0.18, false, true],
    [5.6, 0.68, 0.06, 0.07, 0.13, true, true],
  ])
    casita(C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr, w, d, h, roto, luz);
  {
    const [x, y] = [C[0] + Math.cos(1.45) * 0.72, C[1] + Math.sin(1.45) * 0.72];
    out.push(B(x - 0.1, y - 0.025, PEANA_Z, x - 0.06, y + 0.025, PEANA_Z + 0.2, MURO), B(x + 0.06, y - 0.025, PEANA_Z, x + 0.1, y + 0.025, PEANA_Z + 0.12, MURO));
    out.push(B(x - 0.1, y - 0.025, PEANA_Z + 0.2, x + 0.01, y + 0.025, PEANA_Z + 0.235, shade(MURO, 1.15)), B(x + 0.02, y - 0.06, PEANA_Z, x + 0.13, y - 0.02, PEANA_Z + 0.035, shade(MURO, 1.15)));
  }
  for (const a of [1.2, 2.8, 5.1]) {
    const [x, y] = [C[0] + Math.cos(a) * 0.52, C[1] + Math.sin(a) * 0.52];
    out.push(B(x - 0.008, y - 0.008, PEANA_Z, x + 0.008, y + 0.008, PEANA_Z + 0.26, HIERRO), B(x - 0.022, y - 0.022, PEANA_Z + 0.26, x + 0.022, y + 0.022, PEANA_Z + 0.3, VENTANA, G), B(x - 0.026, y - 0.026, PEANA_Z + 0.3, x + 0.026, y + 0.026, PEANA_Z + 0.31, HIERRO));
  }
  for (const [a, rr, h] of [
    [0.6, 0.48, 0.18],
    [2.3, 0.5, 0.14],
    [4.1, 0.47, 0.2],
    [5.9, 0.52, 0.12],
  ])
    linea(out, [C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr, PEANA_Z], [C[0] + Math.cos(a) * (rr + 0.04), C[1] + Math.sin(a) * (rr + 0.04), PEANA_Z + h], 0.007, HIERRO, {});
  // ── El cráter de donde ha salido: un anillo de piedras levantadas y, del centro, grietas que brillan hacia el borde ──
  for (let k = 0; k < 14; k += 1) {
    const a = (k / 14) * Math.PI * 2 + hash(k, 21) * 0.3;
    const rr = 0.27 + hash(k, 22) * 0.06;
    const x = C[0] + Math.cos(a) * rr;
    const y = C[1] + Math.sin(a) * rr;
    const w = 0.05 + hash(k, 23) * 0.05;
    const h = 0.05 + hash(k, 24) * 0.09;
    out.push(B(x - w, y - w * 0.8, PEANA_Z, x + w, y + w * 0.8, PEANA_Z + h, shade(hash(k, 25) > 0.5 ? PIEDRA : PIEDRA_CLARA, 0.88 + hash(k, 26) * 0.24)));
  }
  disco(out, C[0], C[1], 0.22, PEANA_Z, PEANA_Z + 0.012, BRUMA_LUZ, G);
  for (let k = 0; k < 10; k += 1) {
    const a0 = (k / 10) * Math.PI * 2 + hash(k, 11) * 0.4;
    let p = [C[0] + Math.cos(a0) * 0.3, C[1] + Math.sin(a0) * 0.3, PEANA_Z + 0.004];
    for (let s = 0; s < 5; s += 1) {
      const a = a0 + (hash(k * 7 + s, 12) - 0.5) * 0.9;
      const l = 0.08 + hash(k * 7 + s, 13) * 0.06;
      const q = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l, PEANA_Z + 0.004];
      if (Math.hypot(q[0] - C[0], q[1] - C[1]) > 0.84) break;
      linea(out, p, q, 0.006, AZUL, G);
      p = q;
    }
  }
  if (fase < 3) return out;
  // ── El remolino de bruma que le sostiene (esculpido: cintas redondas que se retuercen), con su corazón de luz y dos líneas
  // azules enroscadas ──
  out.push(...remolinoEsculpido());
  const arriba = ZP + 0.05;
  for (let k = 0; k < 26; k += 1) {
    const t = k / 25;
    const z = PEANA_Z + 0.03 + t * (arriba - PEANA_Z - 0.3);
    const w = 0.035 + t * 0.03;
    out.push(B(C[0] - w, C[1] - w, z, C[0] + w, C[1] + w, z + 0.025, BRUMA_LUZ, G));
  }
  // 1.202: las dos espirales, de motas de luz que suben y no de hilo
  for (let h = 0; h < 2; h += 1) {
    for (let k = 0; k <= 60; k += 3) {
      const t = k / 60;
      const a = h * Math.PI + 0.6 + t * Math.PI * 4;
      const rr = 0.2 + 0.26 * t;
      const q = [C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr, PEANA_Z + 0.03 + t * (arriba - PEANA_Z)];
      const w = 0.006 + 0.004 * (0.5 + 0.5 * Math.sin(k * 1.7 + h));
      out.push(B(q[0] - w, q[1] - w, q[2] - w, q[0] + w, q[1] + w, q[2] + w, k % 2 ? AZUL : BRUMA_LUZ, G));
    }
  }
  if (fase < 4) return out;
  // ── Libo, esculpido ──
  out.push(...liboEsculpido());
  if (fase < 5) return out;
  // Del libro abierto sube luz: chispas que se enroscan hacia arriba y hojas sueltas que se lleva la bruma hacia atrás
  for (let k = 0; k < 16; k += 1) {
    const t = k / 15;
    const a = t * Math.PI * 2.4 + hash(k, 91) * 0.5;
    const rr = 0.03 + t * 0.12;
    const p = mas(LIBRO_W, [Math.cos(a) * rr, Math.sin(a) * rr, 0.02 + t * 0.3]);
    const w = 0.011 - t * 0.005;
    out.push(B(p[0] - w, p[1] - w, p[2] - w, p[0] + w, p[1] + w, p[2] + w, k % 3 ? CHISPA : BRUMA_LUZ, G));
  }
  {
    for (let k = 0; k < 5; k += 1) {
      const p0 = mas(LIBRO_W, mas(por(R, -0.12 - k * 0.09), mas(por(F, -0.05 - k * 0.05), [0, 0, 0.1 + k * 0.1 + hash(k, 92) * 0.04])));
      const p = [dentro(p0[0]), dentro(p0[1]), p0[2]];
      const [a, b] = k % 2 ? [0.026, 0.004] : [0.004, 0.026];
      out.push(B(p[0] - a, p[1] - b, p[2] - 0.022, p[0] + a, p[1] + b, p[2] + 0.022, PAGINAS));
      out.push(B(p[0] - a * 0.6, p[1] - b * 0.6, p[2] - 0.004, p[0] + a * 0.6, p[1] + b * 0.6, p[2] + 0.002, TINTA, P));
    }
  }
  // ── Las monedas: un abanico que sale de su pata hacia delante y otras que el salto ha levantado y giran a su alrededor. Cada
  // una, redonda y de cara (nunca de canto), con una estela corta de chispas detrás; sin hilos (1.202) ──
  for (let k = 0; k < 12; k += 1) {
    const a = -0.25 + (k / 11) * 1.5;
    const dist = 0.3 + hash(k, 31) * 0.34;
    const dir = unit(mas(por(F, Math.cos(a)), mas(por(R, Math.sin(a)), [0, 0, 0.15 + (hash(k, 32) - 0.35) * 0.9])));
    const q0 = mas(PATA_W, por(dir, dist));
    const q = [dentro(q0[0]), dentro(q0[1]), q0[2]];
    out.push(...monedaEsculpida(q, caraDeMoneda(k, 33), 0.032));
    estela(out, q, por(dir, -1), 3);
  }
  if (fase < 6) return out;
  for (let k = 0; k < 11; k += 1) {
    const th = 0.8 + (k / 10) * 1.5 + (hash(k, 36) - 0.5) * 0.2;
    const e = 0.15 + hash(k, 37) * 1.0;
    const dir = unit(mas(por(mas(por(F, Math.cos(th)), por(R, Math.sin(th))), Math.cos(e)), [0, 0, Math.sin(e)]));
    const q0 = mas(PECHO_W, por(dir, 0.7 + hash(k, 38) * 0.35));
    const q = [dentro(q0[0]), dentro(q0[1]), Math.max(PEANA_Z + 0.1, q0[2])];
    out.push(...monedaEsculpida(q, caraDeMoneda(k, 39), 0.03));
    // Giran alrededor de él: la estela va por detrás en el giro, un poco hacia abajo
    const radio = [q[0] - PECHO_W[0], q[1] - PECHO_W[1], 0];
    estela(out, q, unit(mas([radio[1], -radio[0], 0], [0, 0, -0.35 * Math.hypot(radio[0], radio[1])])), 3);
  }
  // Los brillos: en la pata y en el pecho, de donde salen las líneas
  for (const [o, n, rr0] of [
    [PATA_W, 14, 0.06],
    [mas(PECHO_W, por(F, 0.2)), 8, 0.04],
  ]) {
    for (let k = 0; k < n; k += 1) {
      const a = hash(k + n, 46) * Math.PI * 2;
      const rr = rr0 * (0.5 + hash(k + n, 47));
      const p = mas(o, [Math.cos(a) * rr * 0.7, Math.sin(a) * rr * 0.7, Math.sin(a * 2) * rr]);
      out.push(B(p[0] - 0.008, p[1] - 0.008, p[2] - 0.008, p[0] + 0.008, p[1] + 0.008, p[2] + 0.008, BRUMA_LUZ, G));
    }
  }
  // ── La bruma: los jirones de la capa se deshacen en bocanadas y una cinta sube en espiral por detrás, sin taparle ──
  for (const [j, p] of PUNTAS_CAPA.entries()) {
    for (let k = 0; k < 3; k += 1) {
      const q = [p[0] + (hash(j * 3 + k, 81) - 0.5) * 0.16, p[1] + (hash(j * 3 + k, 82) - 0.6) * 0.14, p[2] + (hash(j * 3 + k, 83) - 0.3) * 0.12];
      bocanada(out, q, 0.016 + hash(j * 3 + k, 84) * 0.024, k === 2 ? BRUMA_LUZ : BRUMA_CLARA);
    }
  }
  // ── La ceniza que cae ──
  for (let k = 0; k < 90; k += 1) {
    const a = hash(k, 71) * Math.PI * 2;
    const rr = hash(k, 72) * 0.92;
    const x = C[0] + Math.cos(a) * rr;
    const y = C[1] + Math.sin(a) * rr;
    const z = PEANA_Z + 0.1 + hash(k, 73) * 3.1;
    const s = hash(k, 74) > 0.75 ? 0.011 : 0.007;
    out.push(B(x - s, y - s, z - s * 0.5, x + s, y + s, z + s * 0.5, hash(k, 75) > 0.5 ? CENIZA : CENIZA_OSCURA, P));
  }
  for (let k = 0; k < 24; k += 1) {
    const a = hash(k, 76) * Math.PI * 2;
    const rr = 0.2 + hash(k, 77) * 0.7;
    const z = PEANA_Z + 0.1 + hash(k, 78) * 2.6;
    const x = C[0] + Math.cos(a) * rr;
    const y = C[1] + Math.sin(a) * rr;
    out.push(B(x - 0.006, y - 0.006, z - 0.006, x + 0.006, y + 0.006, z + 0.006, BRASA, G));
  }
  return out;
}
