// La botica del palacio, en miniatura. Francisco, 6-12-2026: «una miniatura inspirada en lo más icónico del anime de Los diarios
// de la boticaria»; eligió «La botica del palacio», especial con su expositor y con Libo de aprendiz. Como siempre con
// referencias, solo el género y el ambiente (la botica de un palacio imperial de inspiración china antigua: hierbas, morteros,
// venenos que se prueban con una aguja de plata): nunca sus personajes, nombres, letreros, símbolos ni decorados.
// En un patio de losas, sobre una terraza de mármol con su escalinata, el pabellón de la botica: columnas lacadas en rojo, vigas
// pintadas de verde y azul con oro, un tejado doble de tejas verdes con las esquinas levantadas y, colgada del alero, una tablilla
// sin letras con un mortero de oro. Dentro, al fondo, la pared de cajoncitos de hierbas con sus tiradores y papelitos y, encima,
// los tarros de porcelana azul y blanca; a la izquierda, la celosía; delante, el mostrador lacado con la balanza, el mortero, los
// paquetitos de papel, una receta abierta y la taza de té con su aguja de plata. Detrás del mostrador, Libo (nuestro, con su
// chaqueta verde, la bufanda a rayas y un delantal de lino) muele hierbas. En el patio, el ciruelo en flor, el secadero de bambú
// con sus cestos de hierbas, la tinaja y el farol de piedra; del alero cuelgan ramilletes secándose y dos farolillos rojos.
// Las mismas reglas que furniture.js: cajas en coordenadas locales, el frente en y = d y z hacia arriba. Celda de 2 × 2.
import { hash } from "../minigames/libreria-puerto/raster";
import { capsula, elipsoide, esculpir } from "./esculpir";

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({
  b: [x0, y0, z0, x1, y1, z1],
  c,
  ...extra,
});
const shade = (c, k) =>
  c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const LOSA = [168, 162, 150];
const JUNTA = [118, 112, 104];
const MARMOL = [228, 222, 208];
const MARMOL_SOMBRA = [196, 188, 172];
const LACA = [176, 40, 36];
const LACA_OSCURA = [120, 28, 30];
const ORO = [230, 184, 76];
const VERDE_VIGA = [52, 120, 104];
const AZUL_VIGA = [52, 84, 140];
const TEJA = [58, 124, 92];
const TEJA_OSCURA = [40, 92, 70];
const CABALLETE = [204, 160, 62];
const MADERA = [120, 74, 46];
const MADERA_CLARA = [164, 110, 66];
const MADERA_OSCURA = [76, 46, 32];
const LATON = [214, 170, 72];
const PAPEL = [240, 228, 196];
const PAPEL_LUZ = [255, 226, 160];
const PORCELANA = [236, 236, 230];
const AZUL_PORCELANA = [58, 88, 160];
const PIEDRA = [140, 138, 132];
const PIEDRA_OSCURA = [96, 94, 92];
const PLATA = [214, 220, 228];
const TE = [150, 112, 56];
const BAMBU = [176, 158, 92];
const BAMBU_OSCURO = [130, 116, 64];
const CESTO = [178, 142, 86];
const TRONCO = [84, 58, 48];
const FLOR = [242, 170, 190];
const FLOR_CLARA = [252, 220, 228];
const FLOR_OSCURA = [214, 112, 146];
const TINAJA = [62, 90, 74];
const AGUA = [70, 124, 132];
const FAROL = [214, 48, 40];
const FAROL_LUZ = [255, 120, 70];
const BORLA = [236, 184, 70];
const HIERBAS = [
  [92, 132, 70],
  [136, 150, 76],
  [176, 128, 60],
  [120, 96, 140],
];
const SECOS = [
  [196, 60, 50],
  [214, 176, 70],
  [110, 140, 74],
  [150, 98, 62],
];

/** Alturas: el patio, la terraza de mármol (el suelo del pabellón), lo alto de las columnas y del mostrador. */
const PATIO_Z = 0.05;
const SUELO_Z = 0.16;
const COLUMNA_Z = 0.92;
const MOSTRADOR_Z = 0.4;
/** La terraza y el pabellón: [x0, y0, x1, y1]. */
const TERRAZA = [0.18, 0.12, 1.78, 1.26];
const PABELLON = [0.28, 0.2, 1.68, 1.14];
/** Libo, en el patio delante de la escalinata, tras la mesa de trabajo: dónde pisa, hacia dónde mira (`F`, al frente) y su
 * derecha (`R`). Dentro del pabellón, el tejado lo taparía visto desde arriba. */
const PISA = [1.06, 1.52, PATIO_Z];
/** La mesa de trabajo del patio: [x0, y0, x1, y1] y lo alto de su tablero (a la altura de las patas de Libo). */
const MESA = [0.8, 1.62, 1.34, 1.84];
const MESA_Z = PATIO_Z + 0.245;
const K = 0.55;
const F = [0, 1, 0];
const R = [1, 0, 0];
const en = (f, r, z) => [
  PISA[0] + (F[0] * f + R[0] * r) * K,
  PISA[1] + (F[1] * f + R[1] * r) * K,
  PISA[2] + z * K,
];

// Libo, con los colores de su dibujo (poses/de-pie), y el lino del delantal
const PELO = [216, 130, 60];
const RAYA = [158, 82, 38];
const CREMA = [242, 224, 192];
const ROSA = [234, 150, 152];
const OJO = [58, 36, 30];
const BRILLO = [255, 252, 240];
const CHAQUETA = [72, 124, 68];
const CAMISA = [238, 228, 204];
const BUFANDA_A = [240, 228, 198];
const BUFANDA_B = [80, 134, 74];
const PANTALON = [116, 76, 46];
const LINO = [232, 222, 196];
const LINO_CINTA = [150, 112, 74];
const RUBOR = [240, 168, 160];
const MANO_MORTERO = [150, 108, 70];

let liboCache = null;

/** Libo de aprendiz, de pie tras la mesa del patio, moliendo con la mano del mortero (esculpido, cubitos de 0,0055). */
function liboAprendiz() {
  if (liboCache) return liboCache;
  const S = [];
  // Las piernas y el pantalón (tras el mostrador apenas se ven, pero la figura queda cerrada)
  for (const s of [1, -1]) {
    S.push(
      capsula(
        en(0, s * 0.07, 0.04),
        en(0, s * 0.07, 0.3),
        0.045,
        0.05,
        (p, t) => (t < 0.35 ? PELO : PANTALON),
      ),
    );
    S.push(elipsoide(en(0.03, s * 0.07, 0.03), [0.06, 0.04, 0.03], CREMA));
  }
  S.push(elipsoide(en(0, 0, 0.34), [0.13, 0.12, 0.08], PANTALON));
  // El cuerpo: la chaqueta verde abierta con la camisa y, encima, el delantal de lino con su cinta al cuello
  const chaqueta = (p) => {
    const dx = (p[0] - PISA[0]) / K;
    return Math.abs(dx) < 0.04 && p[1] > PISA[1] + 0.05 * K ? CAMISA : CHAQUETA;
  };
  S.push(capsula(en(0, 0, 0.36), en(0.01, 0, 0.56), 0.124, 0.112, chaqueta));
  S.push(
    capsula(
      en(0.01, -0.12, 0.55),
      en(0.01, 0.12, 0.55),
      0.058,
      0.058,
      CHAQUETA,
    ),
  );
  S.push(elipsoide(en(0.07, 0, 0.42), [0.07, 0.115, 0.15], LINO));
  for (const s of [1, -1])
    S.push(
      capsula(
        en(0.1, s * 0.06, 0.53),
        en(0.06, s * 0.04, 0.6),
        0.008,
        0.008,
        LINO_CINTA,
      ),
    );
  S.push(
    capsula(en(0.12, -0.1, 0.4), en(0.12, 0.1, 0.4), 0.008, 0.008, LINO_CINTA),
  );
  // El bolsillo del delantal con una ramita asomando
  S.push(
    elipsoide(en(0.135, 0.05, 0.36), [0.008, 0.04, 0.035], shade(LINO, 0.9)),
  );
  S.push(
    capsula(
      en(0.14, 0.06, 0.38),
      en(0.15, 0.08, 0.46),
      0.006,
      0.004,
      HIERBAS[0],
    ),
  );
  S.push(elipsoide(en(0.152, 0.085, 0.465), [0.014, 0.01, 0.016], HIERBAS[0]));
  // La bufanda a rayas, una vuelta al cuello y la punta cayendo por delante
  const cuello = en(0.02, 0, 0.6);
  for (let k = 0; k < 14; k += 1) {
    const a0 = (k / 14) * Math.PI * 2;
    const a1 = ((k + 1) / 14) * Math.PI * 2;
    const p0 = [
      cuello[0] + Math.sin(a0) * 0.1 * K,
      cuello[1] + Math.cos(a0) * 0.1 * K,
      cuello[2],
    ];
    const p1 = [
      cuello[0] + Math.sin(a1) * 0.1 * K,
      cuello[1] + Math.cos(a1) * 0.1 * K,
      cuello[2],
    ];
    S.push(
      capsula(p0, p1, 0.034 * K, 0.034 * K, k % 2 ? BUFANDA_B : BUFANDA_A),
    );
  }
  const punta = [
    en(0.1, -0.06, 0.58),
    en(0.13, -0.08, 0.5),
    en(0.135, -0.085, 0.42),
  ];
  for (let k = 0; k < punta.length - 1; k += 1)
    S.push(
      capsula(
        punta[k],
        punta[k + 1],
        0.026 * K,
        0.024 * K,
        k % 2 ? BUFANDA_A : BUFANDA_B,
      ),
    );
  // Los brazos, hacia delante y abajo, las dos patas en la mano del mortero
  for (const s of [1, -1]) {
    const hombro = en(0.02, s * 0.13, 0.55);
    const codo = en(0.16, s * 0.15, 0.44);
    const pata = en(0.33, s * 0.035, 0.49);
    S.push(capsula(hombro, codo, 0.046, 0.04, CHAQUETA));
    S.push(
      capsula(codo, pata, 0.04, 0.034, (p, t) =>
        t > 0.78 ? CAMISA : CHAQUETA,
      ),
    );
    S.push(elipsoide(pata, [0.04, 0.036, 0.04], PELO));
  }
  // La mano del mortero, de madera, que baja hasta el cuenco
  S.push(
    capsula(en(0.36, 0, 0.58), en(0.4, 0, 0.33), 0.018, 0.024, MANO_MORTERO),
  );
  // La cabeza, un poco inclinada hacia el mortero: rayas en la frente, hocico y mofletes crema, nariz rosa, ojos atentos
  const cab = en(0.05, 0, 0.8);
  const cabeza = (q) => {
    const dz = (q[2] - cab[2]) / K;
    const dx = (q[0] - cab[0]) / K;
    if (dz > 0.07 && Math.abs(dx) < 0.11 && Math.sin(dx * 58) > 0.35)
      return RAYA;
    if (q[1] < cab[1] - 0.05 * K && dz > -0.04 && Math.sin(dz * 40) > 0.5)
      return RAYA;
    return PELO;
  };
  S.push(elipsoide(cab, [0.2 * K, 0.19 * K, 0.17 * K], cabeza));
  S.push(elipsoide(en(0.21, 0, 0.73), [0.088, 0.06, 0.055], CREMA));
  for (const s of [1, -1])
    S.push(elipsoide(en(0.18, s * 0.1, 0.735), [0.06, 0.045, 0.042], CREMA));
  S.push(elipsoide(en(0.255, 0, 0.775), [0.022, 0.014, 0.014], ROSA));
  for (const s of [1, -1]) {
    S.push(elipsoide(en(0.225, s * 0.085, 0.82), [0.026, 0.012, 0.03], OJO));
    S.push(
      elipsoide(en(0.236, s * 0.078, 0.832), [0.009, 0.006, 0.01], BRILLO),
    );
    S.push(elipsoide(en(0.21, s * 0.13, 0.77), [0.022, 0.012, 0.012], RUBOR));
    // Las orejas, con lo rosa por dentro
    S.push(
      capsula(
        en(0.0, s * 0.12, 0.93),
        en(-0.02, s * 0.17, 1.05),
        0.062,
        0.012,
        PELO,
      ),
    );
    S.push(
      capsula(
        en(0.035, s * 0.12, 0.93),
        en(0.012, s * 0.165, 1.03),
        0.038,
        0.008,
        ROSA,
      ),
    );
    for (let k = 0; k < 2; k += 1)
      S.push(
        capsula(
          en(0.24, s * 0.06, 0.745 + k * 0.02),
          en(0.22, s * 0.17, 0.74 + k * 0.035),
          0.005,
          0.004,
          shade(CREMA, 0.78),
        ),
      );
  }
  // La cola, detrás, que sube en curva
  const cola = [
    en(-0.1, 0.02, 0.3),
    en(-0.2, 0.08, 0.32),
    en(-0.25, 0.12, 0.42),
    en(-0.24, 0.12, 0.55),
  ];
  for (let k = 0; k < cola.length - 1; k += 1)
    S.push(
      capsula(cola[k], cola[k + 1], 0.034 * K, 0.03 * K, k % 2 ? RAYA : PELO),
    );
  liboCache = esculpir(S, {
    v: 0.0055,
    luz: [0.4, 0.75, 0.6],
    ambiente: 0.42,
    pasos: 6,
    contra: [{ dir: [-0.6, -0.7, 0.3], color: [255, 190, 120], fuerza: 0.3 }],
    puntos: [
      {
        p: [PISA[0] + 0.5, PISA[1] + 0.7, 0.9],
        color: [255, 170, 110],
        fuerza: 0.35,
        alcance: 0.9,
      },
    ],
  });
  return liboCache;
}

/** Un cilindro de píxel en pisos: `r(t)` da el radio a la altura t (0 abajo, 1 arriba). */
function torno(out, cx, cy, z0, z1, pisos, r, c, extra = {}) {
  for (let k = 0; k < pisos; k += 1) {
    const t = (k + 0.5) / pisos;
    const rr = r(t);
    const za = z0 + ((z1 - z0) * k) / pisos;
    const zb = z0 + ((z1 - z0) * (k + 1)) / pisos;
    out.push(
      B(
        cx - rr,
        cy - rr * 0.55,
        za,
        cx + rr,
        cy + rr * 0.55,
        zb,
        typeof c === "function" ? c(t, k) : c,
        extra,
      ),
    );
    out.push(
      B(
        cx - rr * 0.55,
        cy - rr,
        za,
        cx + rr * 0.55,
        cy + rr,
        zb,
        typeof c === "function" ? c(t, k) : c,
        extra,
      ),
    );
  }
}

/** Un farolillo rojo colgado: el cordón, la tapa y el fondo de oro, el cuerpo redondo y la borla. */
function farolillo(out, x, y, zTop, encendido) {
  const cuerpo = encendido ? FAROL_LUZ : FAROL;
  const luz = encendido ? G : {};
  out.push(
    B(
      x - 0.004,
      y - 0.004,
      zTop - 0.05,
      x + 0.004,
      y + 0.004,
      zTop,
      MADERA_OSCURA,
      P,
    ),
  );
  out.push(
    B(
      x - 0.03,
      y - 0.03,
      zTop - 0.065,
      x + 0.03,
      y + 0.03,
      zTop - 0.05,
      ORO,
      P,
    ),
  );
  torno(
    out,
    x,
    y,
    zTop - 0.175,
    zTop - 0.065,
    5,
    (t) => 0.034 + Math.sin(t * Math.PI) * 0.022,
    cuerpo,
    luz,
  );
  out.push(
    B(
      x - 0.03,
      y - 0.03,
      zTop - 0.19,
      x + 0.03,
      y + 0.03,
      zTop - 0.175,
      ORO,
      P,
    ),
  );
  out.push(
    B(
      x - 0.008,
      y - 0.008,
      zTop - 0.25,
      x + 0.008,
      y + 0.008,
      zTop - 0.19,
      BORLA,
      P,
    ),
  );
}

/** Un ramillete secándose, boca abajo, atado con su cordel. */
function ramillete(out, x, y, zTop, c) {
  out.push(
    B(
      x - 0.003,
      y - 0.003,
      zTop - 0.04,
      x + 0.003,
      y + 0.003,
      zTop,
      MADERA_OSCURA,
      P,
    ),
  );
  out.push(
    B(
      x - 0.012,
      y - 0.012,
      zTop - 0.05,
      x + 0.012,
      y + 0.012,
      zTop - 0.04,
      LINO_CINTA,
      P,
    ),
  );
  out.push(
    B(
      x - 0.008,
      y - 0.008,
      zTop - 0.08,
      x + 0.008,
      y + 0.008,
      zTop - 0.05,
      shade(c, 0.75),
    ),
  );
  out.push(
    B(x - 0.022, y - 0.022, zTop - 0.13, x + 0.022, y + 0.022, zTop - 0.08, c),
  );
  out.push(
    B(
      x - 0.014,
      y - 0.014,
      zTop - 0.15,
      x + 0.014,
      y + 0.014,
      zTop - 0.13,
      shade(c, 1.15),
    ),
  );
}

/** `fase`: cuántas piezas lleva montadas (1 a 6). */
export function boticaPalacio(fase = 6) {
  const out = [];
  const [tx0, ty0, tx1, ty1] = TERRAZA;
  const [px0, py0, px1, py1] = PABELLON;
  // ── 1 · El patio de losas, la terraza de mármol con su escalinata y su barandilla, y el farol de piedra ──
  out.push(B(0.02, 0.02, 0, 1.98, 1.98, PATIO_Z - 0.008, JUNTA));
  for (let fila = 0; fila < 12; fila += 1) {
    for (let col = 0; col < 12; col += 1) {
      const x = 0.03 + col * 0.162;
      const y = 0.03 + fila * 0.162;
      out.push(
        B(
          x,
          y,
          PATIO_Z - 0.012,
          x + 0.154,
          y + 0.154,
          PATIO_Z,
          shade(LOSA, 0.88 + hash(fila * 13 + col, 7) * 0.22),
        ),
      );
    }
  }
  out.push(
    B(tx0, ty0, PATIO_Z, tx1, ty1, SUELO_Z - 0.02, MARMOL_SOMBRA),
    B(
      tx0 - 0.01,
      ty0 - 0.01,
      SUELO_Z - 0.02,
      tx1 + 0.01,
      ty1 + 0.01,
      SUELO_Z,
      MARMOL,
    ),
  );
  for (let k = 0; k < 3; k += 1) {
    const z = PATIO_Z + ((SUELO_Z - PATIO_Z) * k) / 3;
    out.push(
      B(
        0.72,
        ty1,
        z,
        1.24,
        ty1 + 0.18 - k * 0.06,
        z + (SUELO_Z - PATIO_Z) / 3,
        k % 2 ? MARMOL_SOMBRA : MARMOL,
      ),
    );
  }
  // La barandilla de mármol a los lados de la escalinata (pilares con su bola y travesaño)
  for (const [x0, x1] of [
    [tx0 + 0.02, 0.7],
    [1.26, tx1 - 0.02],
  ]) {
    out.push(
      B(
        x0,
        ty1 - 0.04,
        SUELO_Z + 0.07,
        x1,
        ty1 - 0.015,
        SUELO_Z + 0.09,
        MARMOL,
      ),
    );
    for (let x = x0; x <= x1 + 0.001; x += (x1 - x0) / 3) {
      out.push(
        B(
          x - 0.016,
          ty1 - 0.045,
          SUELO_Z,
          x + 0.016,
          ty1 - 0.01,
          SUELO_Z + 0.11,
          MARMOL_SOMBRA,
        ),
        B(
          x - 0.012,
          ty1 - 0.04,
          SUELO_Z + 0.11,
          x + 0.012,
          ty1 - 0.016,
          SUELO_Z + 0.13,
          MARMOL,
        ),
      );
    }
  }
  // El farol de piedra, en la esquina de atrás del patio, a la izquierda
  {
    const [x, y] = [0.1, 1.42];
    out.push(
      B(
        x - 0.05,
        y - 0.05,
        PATIO_Z,
        x + 0.05,
        y + 0.05,
        PATIO_Z + 0.04,
        PIEDRA_OSCURA,
      ),
      B(
        x - 0.022,
        y - 0.022,
        PATIO_Z + 0.04,
        x + 0.022,
        y + 0.022,
        PATIO_Z + 0.2,
        PIEDRA,
      ),
    );
    out.push(
      B(
        x - 0.045,
        y - 0.045,
        PATIO_Z + 0.2,
        x + 0.045,
        y + 0.045,
        PATIO_Z + 0.22,
        PIEDRA_OSCURA,
      ),
    );
    out.push(
      B(
        x - 0.034,
        y - 0.034,
        PATIO_Z + 0.22,
        x + 0.034,
        y + 0.034,
        PATIO_Z + 0.3,
        PIEDRA,
      ),
      B(
        x - 0.02,
        y + 0.034,
        PATIO_Z + 0.24,
        x + 0.02,
        y + 0.036,
        PATIO_Z + 0.28,
        fase >= 6 ? PAPEL_LUZ : shade(PAPEL, 0.6),
        fase >= 6 ? G : P,
      ),
    );
    out.push(
      B(
        x - 0.06,
        y - 0.06,
        PATIO_Z + 0.3,
        x + 0.06,
        y + 0.06,
        PATIO_Z + 0.33,
        PIEDRA_OSCURA,
      ),
      B(
        x - 0.03,
        y - 0.03,
        PATIO_Z + 0.33,
        x + 0.03,
        y + 0.03,
        PATIO_Z + 0.36,
        PIEDRA,
      ),
      B(
        x - 0.012,
        y - 0.012,
        PATIO_Z + 0.36,
        x + 0.012,
        y + 0.012,
        PATIO_Z + 0.39,
        PIEDRA_OSCURA,
      ),
    );
  }
  if (fase < 2) return out;

  // ── 2 · El pabellón: el suelo de tablas, las columnas lacadas, la pared de cajoncitos y la celosía ──
  for (let k = 0; k < 14; k += 1) {
    const y = py0 + k * ((py1 - py0) / 14);
    out.push(
      B(
        px0,
        y,
        SUELO_Z,
        px1,
        y + (py1 - py0) / 14 - 0.004,
        SUELO_Z + 0.008,
        shade(MADERA_CLARA, 0.9 + hash(k, 21) * 0.18),
        P,
      ),
    );
  }
  const columnas = [
    [px0, py1 - 0.06],
    [0.78, py1 - 0.06],
    [1.18, py1 - 0.06],
    [px1 - 0.06, py1 - 0.06],
    [px0, py0],
    [px1 - 0.06, py0],
  ];
  for (const [x, y] of columnas) {
    out.push(
      B(
        x - 0.012,
        y - 0.012,
        SUELO_Z,
        x + 0.072,
        y + 0.072,
        SUELO_Z + 0.03,
        MARMOL_SOMBRA,
      ),
    );
    out.push(B(x, y, SUELO_Z + 0.03, x + 0.06, y + 0.06, COLUMNA_Z, LACA));
    out.push(
      B(
        x - 0.004,
        y - 0.004,
        COLUMNA_Z - 0.05,
        x + 0.064,
        y + 0.064,
        COLUMNA_Z - 0.035,
        ORO,
        P,
      ),
    );
  }
  // La pared de cajoncitos: el mueble de madera, nueve por seis cajones con su tirador y su papelito, y la cornisa
  const [cx0, cx1, cz0, cz1] = [0.36, 1.6, SUELO_Z + 0.01, 0.78];
  out.push(
    B(
      cx0 - 0.02,
      py0 + 0.02,
      SUELO_Z,
      cx1 + 0.02,
      py0 + 0.1,
      cz1 + 0.03,
      MADERA_OSCURA,
    ),
  );
  const [nc, nf] = [9, 6];
  const cw = (cx1 - cx0) / nc;
  const ch = (cz1 - cz0) / nf;
  for (let f = 0; f < nf; f += 1) {
    for (let c = 0; c < nc; c += 1) {
      const x = cx0 + c * cw;
      const z = cz0 + f * ch;
      out.push(
        B(
          x + 0.006,
          py0 + 0.1,
          z + 0.006,
          x + cw - 0.006,
          py0 + 0.112,
          z + ch - 0.006,
          shade(MADERA, 0.9 + hash(f * 9 + c, 31) * 0.24),
        ),
      );
      out.push(
        B(
          x + cw / 2 - 0.01,
          py0 + 0.112,
          z + ch * 0.3,
          x + cw / 2 + 0.01,
          py0 + 0.122,
          z + ch * 0.42,
          LATON,
          P,
        ),
      );
      if (hash(f * 9 + c, 32) > 0.25)
        out.push(
          B(
            x + cw / 2 - 0.03,
            py0 + 0.112,
            z + ch * 0.55,
            x + cw / 2 + 0.03,
            py0 + 0.116,
            z + ch * 0.82,
            PAPEL,
            P,
          ),
        );
    }
  }
  out.push(
    B(
      cx0 - 0.03,
      py0 + 0.02,
      cz1 + 0.03,
      cx1 + 0.03,
      py0 + 0.13,
      cz1 + 0.05,
      MADERA,
    ),
  );
  // La pared de atrás, arriba, y la de la izquierda con su celosía de papel
  out.push(
    B(px0, py0 - 0.01, SUELO_Z, px1, py0 + 0.02, COLUMNA_Z, LACA_OSCURA),
  );
  out.push(
    B(px0 - 0.01, py0, SUELO_Z, px0 + 0.02, py1 - 0.06, COLUMNA_Z, LACA_OSCURA),
  );
  {
    const [y0, y1, z0, z1] = [
      py0 + 0.18,
      py1 - 0.16,
      SUELO_Z + 0.24,
      COLUMNA_Z - 0.1,
    ];
    out.push(
      B(
        px0 + 0.02,
        y0,
        z0,
        px0 + 0.026,
        y1,
        z1,
        fase >= 6 ? PAPEL_LUZ : PAPEL,
        fase >= 6 ? G : P,
      ),
    );
    for (let k = 0; k <= 8; k += 1) {
      const y = y0 + (k * (y1 - y0)) / 8;
      out.push(
        B(
          px0 + 0.026,
          y - 0.006,
          z0,
          px0 + 0.036,
          y + 0.006,
          z1,
          MADERA_OSCURA,
          P,
        ),
      );
    }
    for (let k = 0; k <= 6; k += 1) {
      const z = z0 + (k * (z1 - z0)) / 6;
      out.push(
        B(
          px0 + 0.026,
          y0,
          z - 0.006,
          px0 + 0.036,
          y1,
          z + 0.006,
          MADERA_OSCURA,
          P,
        ),
      );
    }
    out.push(
      B(px0 + 0.02, y0 - 0.02, z0 - 0.02, px0 + 0.04, y1 + 0.02, z0, LACA),
      B(px0 + 0.02, y0 - 0.02, z1, px0 + 0.04, y1 + 0.02, z1 + 0.02, LACA),
    );
  }
  if (fase < 3) return out;

  // ── 3 · Las vigas pintadas y el tejado doble de tejas verdes con las esquinas levantadas ──
  const vz = COLUMNA_Z;
  out.push(
    B(
      px0 - 0.02,
      py1 - 0.08,
      vz,
      px1 + 0.02,
      py1 + 0.01,
      vz + 0.06,
      VERDE_VIGA,
    ),
    B(
      px0 - 0.02,
      py1 - 0.075,
      vz + 0.06,
      px1 + 0.02,
      py1 + 0.01,
      vz + 0.1,
      AZUL_VIGA,
    ),
  );
  out.push(
    B(px1 - 0.08, py0 - 0.02, vz, px1 + 0.01, py1, vz + 0.06, VERDE_VIGA),
    B(px1 - 0.075, py0 - 0.02, vz + 0.06, px1 + 0.01, py1, vz + 0.1, AZUL_VIGA),
  );
  for (let x = px0 + 0.04; x < px1; x += 0.1)
    out.push(
      B(x, py1 + 0.01, vz + 0.02, x + 0.03, py1 + 0.016, vz + 0.04, ORO, P),
      B(
        x + 0.05,
        py1 + 0.01,
        vz + 0.065,
        x + 0.07,
        py1 + 0.016,
        vz + 0.085,
        ORO,
        P,
      ),
    );
  for (let y = py0 + 0.04; y < py1; y += 0.1)
    out.push(
      B(px1 + 0.01, y, vz + 0.02, px1 + 0.016, y + 0.03, vz + 0.04, ORO, P),
    );
  // Las ménsulas: tacos rojos y verdes bajo el alero
  for (let x = px0 + 0.02; x < px1; x += 0.14)
    out.push(
      B(x, py1 - 0.02, vz + 0.1, x + 0.06, py1 + 0.06, vz + 0.14, LACA),
      B(
        x + 0.01,
        py1 + 0.02,
        vz + 0.14,
        x + 0.05,
        py1 + 0.1,
        vz + 0.17,
        VERDE_VIGA,
      ),
    );
  for (let y = py0 + 0.02; y < py1; y += 0.14)
    out.push(
      B(px1 - 0.02, y, vz + 0.1, px1 + 0.06, y + 0.06, vz + 0.14, LACA),
      B(
        px1 + 0.02,
        y + 0.01,
        vz + 0.14,
        px1 + 0.1,
        y + 0.05,
        vz + 0.17,
        VERDE_VIGA,
      ),
    );
  /** Un tejado a cuatro aguas en pisos, de `caja` (con el alero) hasta `cima` estrechándose `paso` por piso, con filas de tejas. */
  const tejado = (caja, z0, pisos, alto, paso, levanta) => {
    const [x0, y0, x1, y1] = caja;
    for (let k = 0; k < pisos; k += 1) {
      const e = paso * k;
      const za = z0 + (alto * k) / pisos;
      const zb = z0 + (alto * (k + 1)) / pisos;
      out.push(
        B(x0 + e, y0 + e, za, x1 - e, y1 - e, zb, k % 2 ? TEJA_OSCURA : TEJA),
      );
      // Las filas de tejas: canalones más claros por delante y a la derecha
      for (let u = x0 + e + 0.02; u < x1 - e - 0.01; u += 0.045)
        out.push(
          B(u, y1 - e, za, u + 0.018, y1 - e + 0.008, zb, shade(TEJA, 1.2), P),
        );
      for (let u = y0 + e + 0.02; u < y1 - e - 0.01; u += 0.045)
        out.push(
          B(x1 - e, u, za, x1 - e + 0.008, u + 0.018, zb, shade(TEJA, 1.2), P),
        );
    }
    // El borde del alero en oro y las cuatro esquinas que se levantan, con una campanita
    out.push(
      B(x0, y1 - 0.012, z0 - 0.012, x1, y1, z0, ORO, P),
      B(x1 - 0.012, y0, z0 - 0.012, x1, y1, z0, ORO, P),
    );
    for (const [x, y, sx, sy] of [
      [x0, y0, -1, -1],
      [x1, y0, 1, -1],
      [x0, y1, -1, 1],
      [x1, y1, 1, 1],
    ]) {
      for (let k = 0; k < 4; k += 1) {
        const d = 0.02 + k * 0.022;
        out.push(
          B(
            x + sx * d - 0.028,
            y + sy * d - 0.028,
            z0 + k * levanta,
            x + sx * d + 0.028,
            y + sy * d + 0.028,
            z0 + (k + 1) * levanta,
            k === 3 ? CABALLETE : TEJA_OSCURA,
          ),
        );
      }
      out.push(
        B(
          x + sx * 0.02 - 0.006,
          y + sy * 0.02 - 0.006,
          z0 - 0.06,
          x + sx * 0.02 + 0.006,
          y + sy * 0.02 + 0.006,
          z0 - 0.01,
          ORO,
          P,
        ),
        B(
          x + sx * 0.02 - 0.014,
          y + sy * 0.02 - 0.014,
          z0 - 0.085,
          x + sx * 0.02 + 0.014,
          y + sy * 0.02 + 0.014,
          z0 - 0.06,
          ORO,
          P,
        ),
      );
    }
  };
  const alero = [px0 - 0.16, py0 - 0.12, px1 + 0.16, py1 + 0.16];
  tejado(alero, vz + 0.17, 4, 0.14, 0.055, 0.03);
  // El cuerpo de arriba, con su friso rojo y su celosía, y el segundo tejado
  const [ax0, ay0, ax1, ay1] = [px0 + 0.22, py0 + 0.16, px1 - 0.22, py1 - 0.14];
  const az = vz + 0.31;
  out.push(B(ax0, ay0, az, ax1, ay1, az + 0.16, LACA_OSCURA));
  for (let x = ax0 + 0.05; x < ax1 - 0.04; x += 0.07)
    out.push(
      B(
        x,
        ay1,
        az + 0.04,
        x + 0.04,
        ay1 + 0.008,
        az + 0.12,
        fase >= 6 ? PAPEL_LUZ : PAPEL,
        fase >= 6 ? G : P,
      ),
    );
  out.push(
    B(
      ax0 - 0.01,
      ay1,
      az + 0.14,
      ax1 + 0.01,
      ay1 + 0.012,
      az + 0.16,
      VERDE_VIGA,
      P,
    ),
  );
  tejado(
    [ax0 - 0.14, ay0 - 0.12, ax1 + 0.14, ay1 + 0.14],
    az + 0.16,
    5,
    0.22,
    0.05,
    0.034,
  );
  // El caballete de oro con sus remates enroscados
  const cz = az + 0.38;
  const [rx0, rx1, ry] = [ax0 + 0.12, ax1 - 0.12, (ay0 + ay1) / 2];
  out.push(B(rx0, ry - 0.025, cz, rx1, ry + 0.025, cz + 0.04, CABALLETE));
  for (const [x, s] of [
    [rx0, -1],
    [rx1, 1],
  ]) {
    out.push(
      B(x - 0.03, ry - 0.025, cz, x + 0.03, ry + 0.025, cz + 0.1, CABALLETE),
      B(
        x + s * 0.03 - 0.02,
        ry - 0.02,
        cz + 0.08,
        x + s * 0.03 + 0.02,
        ry + 0.02,
        cz + 0.12,
        CABALLETE,
      ),
      B(
        x + s * 0.05 - 0.012,
        ry - 0.016,
        cz + 0.05,
        x + s * 0.05 + 0.012,
        ry + 0.016,
        cz + 0.09,
        shade(CABALLETE, 0.85),
      ),
    );
  }
  out.push(
    B(
      (rx0 + rx1) / 2 - 0.025,
      ry - 0.025,
      cz + 0.04,
      (rx0 + rx1) / 2 + 0.025,
      ry + 0.025,
      cz + 0.1,
      ORO,
    ),
    B(
      (rx0 + rx1) / 2 - 0.012,
      ry - 0.012,
      cz + 0.1,
      (rx0 + rx1) / 2 + 0.012,
      ry + 0.012,
      cz + 0.14,
      ORO,
    ),
  );
  // La tablilla colgada del alero: azul con marco de oro y, sin letras, un mortero y dos hojas de oro
  {
    const [x0, x1, z0, z1, y] = [0.8, 1.16, vz + 0.02, vz + 0.16, py1 + 0.1];
    out.push(
      B(x0 - 0.015, y, z0 - 0.015, x1 + 0.015, y + 0.02, z1 + 0.015, ORO),
      B(x0, y + 0.02, z0, x1, y + 0.026, z1, AZUL_VIGA, P),
    );
    const m = (x0 + x1) / 2;
    out.push(
      B(m - 0.04, y + 0.026, z0 + 0.03, m + 0.04, y + 0.03, z0 + 0.045, ORO, P),
      B(
        m - 0.03,
        y + 0.026,
        z0 + 0.045,
        m + 0.03,
        y + 0.03,
        z0 + 0.075,
        ORO,
        P,
      ),
      B(
        m + 0.015,
        y + 0.026,
        z0 + 0.075,
        m + 0.025,
        y + 0.03,
        z0 + 0.11,
        ORO,
        P,
      ),
    );
    for (const s of [-1, 1])
      out.push(
        B(
          m + s * 0.1 - 0.025,
          y + 0.026,
          z0 + 0.06,
          m + s * 0.1 + 0.025,
          y + 0.03,
          z0 + 0.08,
          ORO,
          P,
        ),
        B(
          m + s * 0.1 - 0.012,
          y + 0.026,
          z0 + 0.08,
          m + s * 0.1 + 0.012,
          y + 0.03,
          z0 + 0.1,
          ORO,
          P,
        ),
      );
  }
  if (fase < 4) return out;

  // ── 4 · Dentro: los tarros de porcelana, el mostrador lacado, la balanza, el mortero, la receta y los paquetitos ──
  for (let k = 0; k < 10; k += 1) {
    const x = cx0 + 0.06 + k * 0.124;
    const alto = 0.05 + hash(k, 41) * 0.04;
    torno(
      out,
      x,
      py0 + 0.075,
      cz1 + 0.05,
      cz1 + 0.05 + alto,
      4,
      (t) => 0.02 + Math.sin(t * Math.PI) * 0.014,
      (t, j) => (j === 1 || j === 2 ? AZUL_PORCELANA : PORCELANA),
    );
    out.push(
      B(
        x - 0.012,
        py0 + 0.063,
        cz1 + 0.05 + alto,
        x + 0.012,
        py0 + 0.087,
        cz1 + 0.06 + alto,
        AZUL_PORCELANA,
        P,
      ),
    );
  }
  const [mx0, mx1, my0, my1] = [0.5, 1.46, 0.8, 0.96];
  out.push(B(mx0, my0, SUELO_Z, mx1, my1, MOSTRADOR_Z - 0.03, MADERA_OSCURA));
  out.push(
    B(
      mx0 + 0.03,
      my1,
      SUELO_Z + 0.03,
      mx1 - 0.03,
      my1 + 0.006,
      MOSTRADOR_Z - 0.06,
      LACA,
    ),
  );
  for (let x = mx0 + 0.08; x < mx1 - 0.06; x += 0.16)
    out.push(
      B(
        x,
        my1 + 0.006,
        SUELO_Z + 0.08,
        x + 0.08,
        my1 + 0.01,
        SUELO_Z + 0.16,
        ORO,
        P,
      ),
    );
  out.push(
    B(
      mx0 - 0.02,
      my0 - 0.02,
      MOSTRADOR_Z - 0.03,
      mx1 + 0.02,
      my1 + 0.02,
      MOSTRADOR_Z,
      MADERA,
    ),
    B(
      mx0 - 0.02,
      my1 + 0.016,
      MOSTRADOR_Z - 0.006,
      mx1 + 0.02,
      my1 + 0.022,
      MOSTRADOR_Z,
      ORO,
      P,
    ),
  );
  const top = MOSTRADOR_Z;
  // Los tarros pequeños del mostrador
  for (const [x, k] of [
    [0.58, 0],
    [0.66, 1],
    [1.38, 2],
  ]) {
    torno(
      out,
      x,
      0.87,
      top,
      top + 0.06 + k * 0.01,
      3,
      (t) => 0.018 + Math.sin(t * Math.PI) * 0.01,
      (t, j) => (j === 1 ? AZUL_PORCELANA : PORCELANA),
    );
    out.push(
      B(
        x - 0.01,
        0.86,
        top + 0.06 + k * 0.01,
        x + 0.01,
        0.88,
        top + 0.07 + k * 0.01,
        AZUL_PORCELANA,
        P,
      ),
    );
  }
  // La receta abierta (un rollo de papel con renglones) y los paquetitos de papel atados
  out.push(
    B(1.1, 0.82, top, 1.26, 0.92, top + 0.006, PAPEL),
    B(1.09, 0.82, top, 1.1, 0.92, top + 0.016, MADERA_CLARA),
    B(1.26, 0.82, top, 1.27, 0.92, top + 0.016, MADERA_CLARA),
  );
  for (let k = 0; k < 5; k += 1)
    out.push(
      B(
        1.12,
        0.835 + k * 0.016,
        top + 0.006,
        1.12 + 0.05 + hash(k, 51) * 0.07,
        0.841 + k * 0.016,
        top + 0.008,
        MADERA_OSCURA,
        P,
      ),
    );
  for (const [x, y, k] of [
    [0.86, 0.84, 0],
    [0.9, 0.9, 1],
    [0.84, 0.92, 2],
  ]) {
    out.push(
      B(
        x - 0.022,
        y - 0.018,
        top,
        x + 0.022,
        y + 0.018,
        top + 0.02,
        shade(PAPEL, 0.95 - k * 0.04),
      ),
      B(x - 0.003, y - 0.019, top, x + 0.003, y + 0.019, top + 0.022, FAROL, P),
    );
  }
  if (fase < 5) return out;

  // ── 5 · El patio con vida: la mesa de trabajo con la balanza y un cesto, el ciruelo en flor, el secadero, la tinaja, los
  // ramilletes y los pétalos ──
  const [wx0, wy0, wx1, wy1] = MESA;
  for (const [x, y] of [
    [wx0 + 0.02, wy0 + 0.02],
    [wx1 - 0.05, wy0 + 0.02],
    [wx0 + 0.02, wy1 - 0.05],
    [wx1 - 0.05, wy1 - 0.05],
  ])
    out.push(
      B(x, y, PATIO_Z, x + 0.03, y + 0.03, MESA_Z - 0.03, MADERA_OSCURA),
    );
  out.push(
    B(wx0, wy0, MESA_Z - 0.03, wx1, wy1, MESA_Z, MADERA),
    B(wx0, wy1, MESA_Z - 0.028, wx1, wy1 + 0.006, MESA_Z - 0.006, LACA, P),
    B(wx1, wy0, MESA_Z - 0.028, wx1 + 0.006, wy1, MESA_Z - 0.006, LACA, P),
  );
  out.push(
    B(
      wx0 + 0.02,
      wy0 + 0.02,
      PATIO_Z + 0.06,
      wx1 - 0.02,
      wy1 - 0.02,
      PATIO_Z + 0.075,
      MADERA_OSCURA,
    ),
  );
  // La balanza de latón: el pie, la columna, el astil y los dos platillos
  {
    const [x, y] = [0.9, 1.72];
    const top = MESA_Z;
    out.push(
      B(
        x - 0.03,
        y - 0.025,
        top,
        x + 0.03,
        y + 0.025,
        top + 0.012,
        MADERA_OSCURA,
      ),
      B(
        x - 0.006,
        y - 0.006,
        top + 0.012,
        x + 0.006,
        y + 0.006,
        top + 0.13,
        LATON,
      ),
    );
    out.push(
      B(
        x - 0.08,
        y - 0.004,
        top + 0.12,
        x + 0.08,
        y + 0.004,
        top + 0.13,
        LATON,
      ),
    );
    for (const s of [-1, 1]) {
      out.push(
        B(
          x + s * 0.075 - 0.002,
          y - 0.002,
          top + 0.06,
          x + s * 0.075 + 0.002,
          y + 0.002,
          top + 0.12,
          LATON,
          P,
        ),
      );
      out.push(
        B(
          x + s * 0.075 - 0.03,
          y - 0.03,
          top + 0.05,
          x + s * 0.075 + 0.03,
          y + 0.03,
          top + 0.06,
          LATON,
        ),
      );
    }
    out.push(
      B(
        x - 0.1,
        y - 0.015,
        top + 0.06,
        x - 0.06,
        y + 0.015,
        top + 0.072,
        SECOS[1],
        P,
      ),
    );
  }
  // Un cesto pequeño de hierbas y una ramita suelta sobre la mesa
  torno(out, 1.18, 1.79, MESA_Z, MESA_Z + 0.02, 1, () => 0.04, CESTO);
  for (let k = 0; k < 8; k += 1)
    out.push(
      B(
        1.15 + hash(k, 55) * 0.06,
        1.77 + hash(k, 56) * 0.04,
        MESA_Z + 0.02,
        1.162 + hash(k, 55) * 0.06,
        1.782 + hash(k, 56) * 0.04,
        MESA_Z + 0.03,
        HIERBAS[k % 3],
        P,
      ),
    );
  out.push(B(1.22, 1.66, MESA_Z, 1.28, 1.67, MESA_Z + 0.006, HIERBAS[0], P));
  {
    const [x, y] = [1.74, 1.66];
    out.push(
      B(
        x - 0.07,
        y - 0.07,
        PATIO_Z,
        x + 0.07,
        y + 0.07,
        PATIO_Z + 0.03,
        PIEDRA_OSCURA,
      ),
    );
    const tronco = [
      [x, y, PATIO_Z],
      [x - 0.03, y + 0.02, 0.3],
      [x + 0.02, y - 0.01, 0.55],
      [x - 0.02, y - 0.04, 0.75],
    ];
    for (let k = 0; k < tronco.length - 1; k += 1) {
      const [a, b] = [tronco[k], tronco[k + 1]];
      const pasos = 6;
      for (let j = 0; j < pasos; j += 1) {
        const t = j / pasos;
        const px = a[0] + (b[0] - a[0]) * t;
        const py = a[1] + (b[1] - a[1]) * t;
        const pz = a[2] + (b[2] - a[2]) * t;
        const r = 0.032 - k * 0.007;
        out.push(
          B(
            px - r,
            py - r,
            pz,
            px + r,
            py + r,
            pz + (b[2] - a[2]) / pasos + 0.01,
            shade(TRONCO, 0.9 + (j % 2) * 0.15),
          ),
        );
      }
    }
    const ramas = [
      [x - 0.03, y + 0.02, 0.3, x - 0.24, y + 0.08, 0.46],
      [x + 0.02, y - 0.01, 0.55, x + 0.18, y + 0.12, 0.7],
      [x - 0.02, y - 0.04, 0.75, x - 0.2, y - 0.2, 0.86],
      [x + 0.01, y - 0.02, 0.62, x + 0.1, y - 0.24, 0.78],
    ];
    for (const [a0, a1, a2, b0, b1, b2] of ramas) {
      for (let j = 0; j <= 8; j += 1) {
        const t = j / 8;
        const px = a0 + (b0 - a0) * t;
        const py = a1 + (b1 - a1) * t;
        const pz = a2 + (b2 - a2) * t + Math.sin(t * Math.PI) * 0.03;
        out.push(
          B(
            px - 0.012,
            py - 0.012,
            pz - 0.012,
            px + 0.012,
            py + 0.012,
            pz + 0.012,
            TRONCO,
          ),
        );
      }
    }
    // Las flores, en nubecitas alrededor de las ramas y la copa
    let n = 0;
    for (const [cxf, cyf, czf, r] of [
      [x - 0.22, y + 0.08, 0.48, 0.1],
      [x + 0.17, y + 0.12, 0.71, 0.1],
      [x - 0.19, y - 0.2, 0.87, 0.11],
      [x + 0.1, y - 0.23, 0.79, 0.09],
      [x - 0.02, y - 0.05, 0.84, 0.12],
      [x, y, 0.58, 0.08],
    ]) {
      for (let k = 0; k < 34; k += 1) {
        n += 1;
        const a = hash(n, 61) * Math.PI * 2;
        const e = hash(n, 62) * Math.PI - Math.PI / 2;
        const d = r * Math.sqrt(hash(n, 63));
        const fx = cxf + Math.cos(a) * Math.cos(e) * d;
        const fy = cyf + Math.sin(a) * Math.cos(e) * d;
        const fz = czf + Math.sin(e) * d * 0.7;
        const s = hash(n, 64) > 0.7 ? 0.016 : 0.011;
        const c =
          hash(n, 65) > 0.66
            ? FLOR_CLARA
            : hash(n, 65) > 0.22
              ? FLOR
              : FLOR_OSCURA;
        out.push(
          B(
            Math.min(1.97, fx) - s,
            fy - s,
            fz - s,
            Math.min(1.97, fx) + s,
            fy + s,
            fz + s,
            c,
            P,
          ),
        );
      }
    }
  }
  // Los pétalos caídos en el patio
  for (let k = 0; k < 40; k += 1) {
    const px = 1.3 + hash(k, 71) * 0.66;
    const py = 1.3 + hash(k, 72) * 0.66;
    out.push(
      B(
        px - 0.008,
        py - 0.006,
        PATIO_Z,
        px + 0.008,
        py + 0.006,
        PATIO_Z + 0.003,
        hash(k, 73) > 0.5 ? FLOR : FLOR_CLARA,
        P,
      ),
    );
  }
  // El secadero de bambú con tres cestos redondos de hierbas
  {
    const [x0, x1, y0, y1] = [0.12, 0.62, 1.48, 1.86];
    for (const [x, y] of [
      [x0, y0],
      [x1, y0],
      [x0, y1],
      [x1, y1],
    ])
      out.push(
        B(
          x - 0.012,
          y - 0.012,
          PATIO_Z,
          x + 0.012,
          y + 0.012,
          PATIO_Z + 0.46,
          BAMBU,
        ),
        B(
          x - 0.014,
          y - 0.014,
          PATIO_Z + 0.15,
          x + 0.014,
          y + 0.014,
          PATIO_Z + 0.16,
          BAMBU_OSCURO,
        ),
        B(
          x - 0.014,
          y - 0.014,
          PATIO_Z + 0.31,
          x + 0.014,
          y + 0.014,
          PATIO_Z + 0.32,
          BAMBU_OSCURO,
        ),
      );
    for (const [k, z] of [
      [0, PATIO_Z + 0.12],
      [1, PATIO_Z + 0.26],
      [2, PATIO_Z + 0.4],
    ]) {
      out.push(
        B(x0, y0 - 0.01, z - 0.01, x1, y0 + 0.01, z, BAMBU_OSCURO),
        B(x0, y1 - 0.01, z - 0.01, x1, y1 + 0.01, z, BAMBU_OSCURO),
      );
      const [cx, cy, r] = [(x0 + x1) / 2, (y0 + y1) / 2, 0.19];
      torno(out, cx, cy, z, z + 0.025, 1, () => r, CESTO);
      out.push(
        B(
          cx - r * 0.98,
          cy - r * 0.5,
          z + 0.025,
          cx + r * 0.98,
          cy + r * 0.5,
          z + 0.03,
          shade(CESTO, 0.8),
          P,
        ),
        B(
          cx - r * 0.5,
          cy - r * 0.98,
          z + 0.025,
          cx + r * 0.5,
          cy + r * 0.98,
          z + 0.03,
          shade(CESTO, 0.8),
          P,
        ),
      );
      for (let j = 0; j < 46; j += 1) {
        const a = hash(k * 50 + j, 81) * Math.PI * 2;
        const d = Math.sqrt(hash(k * 50 + j, 82)) * r * 0.85;
        const hx = cx + Math.cos(a) * d;
        const hy = cy + Math.sin(a) * d;
        out.push(
          B(
            hx - 0.012,
            hy - 0.012,
            z + 0.028,
            hx + 0.012,
            hy + 0.012,
            z + 0.04,
            SECOS[(k + (j % 3 === 0 ? 1 : 0)) % SECOS.length],
            P,
          ),
        );
      }
    }
  }
  // La tinaja verde vidriada con agua, a la derecha del pabellón, al fondo
  torno(
    out,
    1.86,
    0.36,
    PATIO_Z,
    PATIO_Z + 0.2,
    6,
    (t) => 0.06 + Math.sin(t * Math.PI) * 0.035,
    (t, j) => shade(TINAJA, 0.85 + j * 0.05),
  );
  out.push(
    B(1.81, 0.33, PATIO_Z + 0.2, 1.91, 0.39, PATIO_Z + 0.205, AGUA, P),
    B(1.85, 0.34, PATIO_Z + 0.205, 1.88, 0.37, PATIO_Z + 0.208, HIERBAS[0], P),
  );
  // Los ramilletes colgados del alero, entre las columnas de delante
  for (let k = 0; k < 7; k += 1)
    ramillete(
      out,
      px0 + 0.17 + k * 0.2,
      py1 + 0.04,
      COLUMNA_Z - 0.02,
      HIERBAS[k % HIERBAS.length],
    );
  if (fase < 6) {
    farolillo(out, px0 - 0.04, py1 + 0.08, vz + 0.17, false);
    farolillo(out, px1 + 0.04, py1 + 0.08, vz + 0.17, false);
    return out;
  }

  // ── 6 · Libo de aprendiz moliendo en el mortero, los farolillos encendidos y la taza de té con su aguja de plata ──
  for (const box of liboAprendiz()) out.push(box);
  const mesa = MESA_Z;
  const yMortero = PISA[1] + 0.4 * K;
  torno(
    out,
    PISA[0],
    yMortero,
    mesa,
    mesa + 0.06,
    4,
    (t) => 0.034 + t * 0.012,
    PIEDRA,
  );
  out.push(
    B(
      PISA[0] - 0.03,
      yMortero - 0.02,
      mesa + 0.06,
      PISA[0] + 0.03,
      yMortero + 0.02,
      mesa + 0.064,
      HIERBAS[0],
      P,
    ),
  );
  farolillo(out, px0 - 0.04, py1 + 0.08, vz + 0.17, true);
  farolillo(out, px1 + 0.04, py1 + 0.08, vz + 0.17, true);
  {
    const [x, y] = [1.26, 1.72];
    out.push(
      B(
        x - 0.05,
        y - 0.04,
        mesa,
        x + 0.05,
        y + 0.04,
        mesa + 0.008,
        LACA_OSCURA,
      ),
    );
    torno(
      out,
      x - 0.012,
      y,
      mesa + 0.008,
      mesa + 0.045,
      3,
      (t) => 0.018 + t * 0.008,
      (t, j) => (j === 1 ? AZUL_PORCELANA : PORCELANA),
    );
    out.push(
      B(
        x - 0.03,
        y - 0.014,
        mesa + 0.044,
        x + 0.006,
        y + 0.014,
        mesa + 0.046,
        TE,
        P,
      ),
    );
    // La aguja de plata, metida en la taza e inclinada, con su brillo
    for (let k = 0; k < 7; k += 1) {
      const t = k / 6;
      const ax = x - 0.01 + t * 0.06;
      const az = mesa + 0.03 + t * 0.07;
      out.push(
        B(
          ax - 0.003,
          y - 0.003,
          az,
          ax + 0.003,
          y + 0.003,
          az + 0.012,
          k === 6 ? [255, 255, 255] : PLATA,
          k >= 5 ? G : P,
        ),
      );
    }
  }
  return out;
}

/** El expositor: dónde está el suelo de dentro, el techo y a qué escala va la botica (que mide 1,6 de alto en su celda). */
export const VITRINA_BOTICA = { suelo: 0.4, techo: 2.36, s: 0.9 };
const MONTANA = [120, 146, 160];
const MONTANA_CLARA = [168, 186, 192];
const SEDA = [238, 226, 198];
const SEDA_ALTA = [214, 222, 214];
const LUZ = [255, 226, 160];
const NEGRO = [34, 28, 30];
const BRILLO_VIDRIO = [246, 252, 250];

/** Una caja de la botica llevada al centro de la vitrina, a su escala. */
const aLaVitrina = (box) => {
  const { suelo, s } = VITRINA_BOTICA;
  const [x0, y0, z0, x1, y1, z1] = box.b;
  return {
    ...box,
    b: [
      1 + (x0 - 1) * s,
      1 + (y0 - 1) * s,
      suelo + z0 * s,
      1 + (x1 - 1) * s,
      1 + (y1 - 1) * s,
      suelo + z1 * s,
    ],
  };
};

/**
 * La vitrina de palacio de la botica: el zócalo lacado con su fila de lucecitas y la placa; al fondo, un biombo de seda pintado
 * (montañas en la niebla, una luna pálida y una rama de ciruelo); columnas lacadas con anillas de oro, sin cristal delante ni a la
 * derecha (las cajas no son transparentes: lo dicen los cantos y unos brillos); y arriba, un tejadillo de tejas verdes abierto
 * en anillo con las esquinas levantadas y sus campanitas, y en medio un farol de palacio colgado. `T`: la laca.
 */
export function vitrinaBotica(T, miniatura = []) {
  const out = [];
  const { suelo, techo } = VITRINA_BOTICA;
  const oscura = shade(T, 0.7);
  // ── El zócalo ──
  out.push(
    B(0.08, 0.08, 0, 1.92, 1.92, 0.05, NEGRO),
    B(0.03, 0.03, 0.05, 1.97, 1.97, 0.32, T),
  );
  out.push(
    B(0.02, 0.02, 0.32, 1.98, 1.98, 0.35, ORO, P),
    B(0.03, 0.03, 0.08, 1.97, 1.97, 0.095, ORO, P),
  );
  out.push(B(0.035, 0.035, 0.35, 1.965, 1.965, suelo, oscura));
  for (let k = 0; k < 15; k += 1) {
    const u = 0.12 + k * 0.126;
    out.push(
      B(u - 0.014, 1.97, 0.18, u + 0.014, 1.978, 0.208, LUZ, G),
      B(1.97, u - 0.014, 0.18, 1.978, u + 0.014, 0.208, LUZ, G),
    );
    // Nubecitas de oro entre las luces
    if (k % 2 === 0)
      out.push(
        B(u + 0.03, 1.97, 0.24, u + 0.08, 1.976, 0.26, ORO, P),
        B(1.97, u + 0.03, 0.24, 1.976, u + 0.08, 0.26, ORO, P),
      );
  }
  out.push(
    B(0.78, 1.97, 0.11, 1.22, 1.98, 0.16, ORO, P),
    B(0.82, 1.98, 0.125, 1.18, 1.984, 0.145, shade(ORO, 0.7), P),
  );
  // ── Dentro: el suelo y el biombo de seda pintado, en las dos caras de atrás ──
  out.push(B(0.08, 0.08, suelo - 0.004, 1.92, 1.92, suelo, NEGRO, P));
  const bandas = 8;
  for (let k = 0; k < bandas; k += 1) {
    const t = k / (bandas - 1);
    const c = SEDA.map((v, i) => Math.round(v + (SEDA_ALTA[i] - v) * t));
    const za = suelo + ((techo - suelo) * k) / bandas;
    const zb = suelo + ((techo - suelo) * (k + 1)) / bandas;
    out.push(
      B(0.06, 0.06, za, 1.94, 0.08, zb, c),
      B(0.06, 0.06, za, 0.08, 1.94, zb, c),
    );
  }
  // Las montañas en la niebla: perfiles de picos en dos tonos en cada cara
  const sierra = (cara, base, alto, n, semilla, c) => {
    for (let u = 0.1; u < 1.9; u += 0.02) {
      let h = 0;
      for (let j = 0; j < n; j += 1) {
        const centro = 0.2 + hash(j, semilla) * 1.6;
        const ancho = 0.18 + hash(j, semilla + 1) * 0.2;
        h = Math.max(
          h,
          alto *
            (0.5 + hash(j, semilla + 2) * 0.5) *
            Math.max(0, 1 - Math.abs(u - centro) / ancho),
        );
      }
      if (h <= 0.01) continue;
      if (cara === "fondo")
        out.push(B(u, 0.08, base, u + 0.02, 0.084, base + h, c, P));
      else out.push(B(0.08, u, base, 0.084, u + 0.02, base + h, c, P));
    }
  };
  for (const cara of ["fondo", "izq"]) {
    sierra(
      cara,
      suelo + 0.5,
      0.7,
      5,
      cara === "fondo" ? 91 : 95,
      MONTANA_CLARA,
    );
    sierra(cara, suelo + 0.3, 0.5, 6, cara === "fondo" ? 101 : 105, MONTANA);
  }
  // La luna pálida y la rama de ciruelo pintada que asoma por arriba a la izquierda
  {
    const [sy, sz, sr] = [1.5, techo - 0.45, 0.16];
    for (let f = -sr; f <= sr; f += 0.02) {
      const w = Math.sqrt(Math.max(0, sr * sr - f * f));
      out.push(
        B(
          0.084,
          sy - w,
          sz + f,
          0.088,
          sy + w,
          sz + f + 0.02,
          [250, 244, 226],
          P,
        ),
      );
    }
    for (let k = 0; k < 30; k += 1) {
      const t = k / 29;
      const u = 0.12 + t * 0.9;
      const z = techo - 0.12 - Math.sin(t * 2.6) * 0.18 - t * 0.1;
      out.push(B(u, 0.084, z, u + 0.035, 0.088, z + 0.022, TRONCO, P));
      if (k % 3 === 0)
        out.push(
          B(
            u,
            0.088,
            z + 0.02,
            u + 0.03,
            0.09,
            z + 0.05,
            hash(k, 111) > 0.5 ? FLOR : FLOR_CLARA,
            P,
          ),
        );
    }
  }
  for (const box of miniatura) out.push(aLaVitrina(box));
  // ── Las columnas lacadas con anillas de oro, el marco de arriba y los brillos del cristal ──
  const m = 0.06;
  for (const [a, b] of [
    [0.03, 0.03],
    [1.97 - m, 0.03],
    [0.03, 1.97 - m],
    [1.97 - m, 1.97 - m],
  ]) {
    out.push(B(a, b, suelo, a + m, b + m, techo, T));
    for (const z of [suelo + 0.08, techo - 0.12])
      out.push(
        B(
          a - 0.006,
          b - 0.006,
          z,
          a + m + 0.006,
          b + m + 0.006,
          z + 0.035,
          ORO,
          P,
        ),
      );
  }
  out.push(
    B(0.03, 1.97 - m, techo - 0.02, 1.97, 1.97, techo + 0.07, T),
    B(1.97 - m, 0.03, techo - 0.02, 1.97, 1.97, techo + 0.07, T),
  );
  out.push(
    B(0.03, 0.03, techo - 0.02, 1.97, 0.03 + m, techo + 0.07, T),
    B(0.03, 0.03, techo - 0.02, 0.03 + m, 1.97, techo + 0.07, T),
  );
  out.push(
    B(0.03, 1.966, techo + 0.02, 1.97, 1.972, techo + 0.04, ORO, P),
    B(1.966, 0.03, techo + 0.02, 1.972, 1.97, techo + 0.04, ORO, P),
  );
  for (let k = 0; k < 6; k += 1) {
    const z = techo - 0.25 - k * 0.1;
    out.push(
      B(
        0.2 + k * 0.05,
        1.966,
        z,
        0.23 + k * 0.05,
        1.97,
        z + 0.09,
        BRILLO_VIDRIO,
        P,
      ),
      B(
        1.966,
        1.5 + k * 0.05,
        z - 0.4,
        1.97,
        1.53 + k * 0.05,
        z - 0.31,
        BRILLO_VIDRIO,
        P,
      ),
    );
  }
  for (const [x, y] of [
    [0.16, 0.16],
    [1.84, 0.16],
    [0.16, 1.84],
    [1.84, 1.84],
  ])
    out.push(
      B(
        x - 0.04,
        y - 0.04,
        techo - 0.1,
        x + 0.04,
        y + 0.04,
        techo - 0.02,
        oscura,
      ),
      B(
        x - 0.03,
        y - 0.03,
        techo - 0.11,
        x + 0.03,
        y + 0.03,
        techo - 0.1,
        LUZ,
        G,
      ),
    );
  const desdeTejado = out.length;
  // ── Arriba: el tejadillo de tejas verdes abierto en anillo, con las esquinas levantadas y sus campanitas ──
  const z0 = techo + 0.07;
  const hueco = 0.42;
  for (let k = 0; k < 3; k += 1) {
    const e = -0.1 + k * 0.06;
    const za = z0 + k * 0.05;
    const c = k % 2 ? TEJA_OSCURA : TEJA;
    out.push(
      B(e, e, za, 2 - e, hueco - k * 0.02, za + 0.05, c),
      B(e, 2 - hueco + k * 0.02, za, 2 - e, 2 - e, za + 0.05, c),
    );
    out.push(
      B(
        e,
        hueco - k * 0.02,
        za,
        hueco - k * 0.02,
        2 - hueco + k * 0.02,
        za + 0.05,
        c,
      ),
      B(
        2 - hueco + k * 0.02,
        hueco - k * 0.02,
        za,
        2 - e,
        2 - hueco + k * 0.02,
        za + 0.05,
        c,
      ),
    );
    for (let u = e + 0.03; u < 2 - e - 0.02; u += 0.05)
      out.push(
        B(
          u,
          2 - e,
          za,
          u + 0.02,
          2 - e + 0.008,
          za + 0.05,
          shade(TEJA, 1.2),
          P,
        ),
        B(
          2 - e,
          u,
          za,
          2 - e + 0.008,
          u + 0.02,
          za + 0.05,
          shade(TEJA, 1.2),
          P,
        ),
      );
  }
  out.push(
    B(-0.1, 2.092, z0 - 0.012, 2.1, 2.1, z0, ORO, P),
    B(2.092, -0.1, z0 - 0.012, 2.1, 2.1, z0, ORO, P),
  );
  for (const [x, y, sx, sy] of [
    [-0.1, -0.1, -1, -1],
    [2.1, -0.1, 1, -1],
    [-0.1, 2.1, -1, 1],
    [2.1, 2.1, 1, 1],
  ]) {
    for (let k = 0; k < 4; k += 1) {
      const d = 0.02 + k * 0.025;
      out.push(
        B(
          x + sx * d - 0.03,
          y + sy * d - 0.03,
          z0 + k * 0.04,
          x + sx * d + 0.03,
          y + sy * d + 0.03,
          z0 + (k + 1) * 0.04,
          k === 3 ? CABALLETE : TEJA_OSCURA,
        ),
      );
    }
    out.push(
      B(
        x - 0.006,
        y - 0.006,
        z0 - 0.08,
        x + 0.006,
        y + 0.006,
        z0 - 0.01,
        ORO,
        P,
      ),
      B(x - 0.02, y - 0.02, z0 - 0.12, x + 0.02, y + 0.02, z0 - 0.08, ORO, P),
    );
  }
  // El farol de palacio, colgado en medio del hueco de cuatro cordones de oro
  {
    const base = z0 + 0.15;
    const cima = base + 0.3;
    for (const [x, y] of [
      [hueco, hueco],
      [2 - hueco, hueco],
      [hueco, 2 - hueco],
      [2 - hueco, 2 - hueco],
    ]) {
      for (let k = 0; k <= 20; k += 1) {
        const t = k / 20;
        const px = x + (1 - x) * t;
        const py = y + (1 - y) * t;
        const pz = base + (cima - base) * Math.sin((t * Math.PI) / 2);
        out.push(
          B(
            px - 0.01,
            py - 0.01,
            pz - 0.01,
            px + 0.01,
            py + 0.01,
            pz + 0.01,
            ORO,
            P,
          ),
        );
      }
    }
    out.push(B(0.996, 0.996, cima - 0.12, 1.004, 1.004, cima, ORO, P));
    out.push(B(0.9, 0.9, cima - 0.15, 1.1, 1.1, cima - 0.12, T));
    torno(
      out,
      1,
      1,
      cima - 0.36,
      cima - 0.15,
      5,
      (t) => 0.06 + Math.sin(t * Math.PI) * 0.03,
      FAROL_LUZ,
      G,
    );
    out.push(
      B(0.9, 0.9, cima - 0.39, 1.1, 1.1, cima - 0.36, T),
      B(0.99, 0.99, cima - 0.5, 1.01, 1.01, cima - 0.39, BORLA, P),
    );
  }
  // El tejadillo y el farol, recogidos hacia el centro para que el vuelo de las tejas no salga de sus 2 × 2 (no pisa al vecino ni
  // se mete en la pared): de -0,225…2,225 a 0…2
  const s = 2 / 2.45;
  for (const caja of out.slice(desdeTejado))
    for (const i of [0, 1, 3, 4]) caja.b[i] = 1 + (caja.b[i] - 1) * s;
  return out;
}

/** La botica en la fase `fase` (1 a 6) dentro de su vitrina: lo que será cada fase en el catálogo. `T`: la laca. */
export const boticaEnVitrina = (T, fase) =>
  vitrinaBotica(T, boticaPalacio(fase));
