// La casa de baños de los farolillos, en miniatura. Francisco, 3-12-2026: «una miniatura mucho más grande que las demás,
// inspirada en El viaje de Chihiro». Como siempre con referencias, solo el género y el ambiente (una casa de baños de madera, de
// varias plantas, sobre el agua, de noche y con farolillos): nunca personajes, nombres, letreros, símbolos ni el decorado de la
// película. Ocupa cuatro casillas (2 × 2). Al verla en dibujo: «me gustaría que el dragón estuviese cayendo desde el cielo y se
// viese muy grande, sumado a lo que has hecho», y después: «Me gustaría que fuese más alta y espectacular, tanto que tuviese su
// propio expositor con luces» (pabellonBanos.js). Así que: una roca en medio del agua, con su cascada y una escalera que sube
// desde el puente lacado; encima, la casa de cinco plantas con galerías y tejados de alero curvo y un torreón; al lado, la sala
// de calderas, cuyo vapor sube hasta una nube; y de la nube baja en espiral alrededor de la torre un dragón largo, de los de
// Oriente, que cae hasta el puente. Diseño propio (escamas añil, vientre crema, crin ámbar y una perla encendida en la garra),
// nunca el dragón de la película. En la última pieza, su cabeza, los farolillos, la barca y las luces que flotan en el agua.
// Las mismas reglas que furniture.js, en una celda de 2 × 2. `T`: el color de las tejas.
import { hash } from '../minigames/libreria-puerto/raster';

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const P = { grain: 0 };
const G = { glow: true, grain: 0 };

const NOGAL = [104, 64, 42];
const MADERA_CLARA = [182, 132, 86];
const LATON = [214, 170, 72];
const PIEDRA = [150, 146, 136];
const PIEDRA_OSCURA = [112, 108, 104];
const LOSA = [184, 178, 164];
const AGUA_HONDA = [40, 92, 112];
const AGUA = [58, 128, 140];
const AGUA_CLARA = [116, 184, 182];
const MADERA = [128, 80, 52];
const MADERA_OSCURA = [70, 44, 34];
const LACA = [178, 48, 40];
const YESO = [236, 226, 204];
const CRISTAL = [255, 214, 140];
const FAROL = [255, 150, 82];
const FAROL_ROJO = [226, 70, 52];
const PAPEL = [250, 232, 180];
const ORO = [236, 190, 84];
const NEGRO = [40, 34, 38];
const LADRILLO = [150, 84, 62];
const HIERRO = [70, 72, 78];
const VAPOR = [236, 236, 230];
const TELA = [52, 72, 112];
const NENUFAR = [86, 132, 76];
const FLOR = [236, 170, 190];
const PINO = [56, 98, 70];
const ESCAMA = [60, 78, 136];
const VIENTRE = [238, 216, 170];
const CRIN = [236, 156, 58];
const MARFIL = [236, 224, 196];
const OJO = [255, 222, 120];
const PERLA = [255, 240, 200];
const NUBE = [244, 240, 232];
const NUBE_BAJA = [208, 206, 220];
const ARCE = [
  [196, 72, 44],
  [218, 112, 52],
  [172, 50, 40],
  [232, 150, 64],
];
const HORTENSIA = [
  [132, 140, 206],
  [168, 128, 196],
  [110, 156, 204],
];

/** Alturas: el agua, el muelle, la orilla de la roca y la terraza de arriba, donde está la casa. */
const AGUA_Z = 0.055;
const MUELLE_Z = 0.09;
const ISLA_Z = 0.13;
const TERRAZA_Z = 0.42;
const ZOCALO_Z = 0.46;
/** La orilla de la roca y el risco que sube a la terraza: [x0, y0, x1, y1]. */
const ISLA = [0.22, 0.1, 1.78, 1.12];
const RISCO = [0.3, 0.14, 1.72, 0.96];
/** Las cinco plantas, [x0, y0, x1, y1] y alturas, cada vez más recogidas; y el torreón, encima del tejado grande. */
const PB = [0.48, 0.24, 1.58, 0.9];
const PLANTAS = [
  { fp: [0.54, 0.3, 1.52, 0.84], z0: 0.789, z1: 1.02, muro: YESO, n: [7, 4] },
  { fp: [0.6, 0.34, 1.46, 0.8], z0: 1.079, z1: 1.3, muro: MADERA_OSCURA, n: [8, 4] },
  { fp: [0.68, 0.4, 1.38, 0.74], z0: 1.354, z1: 1.56, muro: YESO, n: [6, 3] },
];
const TORREON = [0.88, 0.48, 1.18, 0.66];
/** La sala de calderas, en la terraza a la derecha; su chimenea queda por debajo del dragón y el vapor sigue hasta la nube. */
const CALDERAS = [1.6, 0.18, 1.76, 0.5];
const CHIMENEA = [1.68, 0.3, 1.42];

/** Las fases: 1 el agua, la roca con su cascada, la escalera y el puente; 2 el jardín y la planta baja; 3 las dos plantas de en
 * medio; 4 la planta alta, el tejado grande y el torreón; 5 las calderas, el vapor, la nube y el dragón; 6 acabada (la cabeza del
 * dragón, los farolillos, la barca y las luces del agua). */
export const FASES_BANOS = 6;
function conCaja(out) {
  const CARTON = [196, 160, 112];
  out.push(B(1.7, 1.8, MUELLE_Z, 1.88, 1.94, MUELLE_Z + 0.1, CARTON), B(1.7, 1.86, MUELLE_Z + 0.1, 1.88, 1.87, MUELLE_Z + 0.102, shade(CARTON, 0.8), P));
  out.push(B(1.7, 1.94, MUELLE_Z + 0.08, 1.88, 1.97, MUELLE_Z + 0.1, shade(CARTON, 1.08), P), B(1.7, 1.77, MUELLE_Z + 0.08, 1.88, 1.8, MUELLE_Z + 0.1, shade(CARTON, 0.92), P));
  out.push(B(1.73, 1.83, MUELLE_Z + 0.1, 1.85, 1.84, MUELLE_Z + 0.14, LACA, P), B(1.76, 1.88, MUELLE_Z + 0.1, 1.83, 1.892, MUELLE_Z + 0.12, AGUA, P));
  return out;
}

const ensancha = ([x0, y0, x1, y1], e) => [x0 - e, y0 - e, x1 + e, y1 + e];

/** Una caja pegada a una cara de `fp` (S, al frente; E, a la derecha; N y W, detrás): `u` a lo largo de la cara, `d` hacia fuera. */
function enCara(fp, cara, uA, uB, zA, zB, d0, d1, c, extra = P) {
  const [x0, y0, x1, y1] = fp;
  if (cara === 'S') return B(uA, y1 + d0, zA, uB, y1 + d1, zB, c, extra);
  if (cara === 'N') return B(uA, y0 - d1, zA, uB, y0 - d0, zB, c, extra);
  if (cara === 'E') return B(x1 + d0, uA, zA, x1 + d1, uB, zB, c, extra);
  return B(x0 - d1, uA, zA, x0 - d0, uB, zB, c, extra);
}
const rango = (fp, cara) => (cara === 'S' || cara === 'N' ? [fp[0], fp[2]] : [fp[1], fp[3]]);

/**
 * Una planta: el muro, las vigas de arriba y abajo, los pilares lacados entre ventana y ventana y las ventanas encendidas con su
 * celosía. `n`: ventanas por cara [frente y detrás, lados]. `puerta`: en el frente, los dos huecos del medio son la entrada.
 */
function planta(out, fp, z0, z1, { muro, n, puerta = false }) {
  const [x0, y0, x1, y1] = fp;
  out.push(B(x0, y0, z0, x1, y1, z1, muro));
  const h = z1 - z0;
  for (const cara of ['S', 'E', 'N', 'W']) {
    const [uA, uB] = rango(fp, cara);
    const k = cara === 'S' || cara === 'N' ? n[0] : n[1];
    const paso = (uB - uA) / k;
    out.push(enCara(fp, cara, uA, uB, z1 - 0.022, z1, 0, 0.008, MADERA_OSCURA), enCara(fp, cara, uA, uB, z0, z0 + 0.016, 0, 0.008, MADERA_OSCURA));
    for (let i = 1; i < k; i += 1) {
      const u = uA + i * paso;
      out.push(enCara(fp, cara, u - 0.009, u + 0.009, z0, z1, 0, 0.012, LACA, {}));
    }
    for (let i = 0; i < k; i += 1) {
      const medio = puerta && cara === 'S' && (i === Math.floor(k / 2) - 1 || i === Math.floor(k / 2));
      if (medio) continue;
      const a = uA + i * paso + paso * 0.2;
      const b = uA + (i + 1) * paso - paso * 0.2;
      const za = z0 + h * 0.26;
      const zb = z1 - h * 0.2;
      out.push(enCara(fp, cara, a - 0.006, b + 0.006, za - 0.006, zb + 0.006, 0, 0.004, MADERA_OSCURA));
      out.push(enCara(fp, cara, a, b, za, zb, 0.004, 0.006, CRISTAL, G));
      out.push(enCara(fp, cara, (a + b) / 2 - 0.003, (a + b) / 2 + 0.003, za, zb, 0.006, 0.009, MADERA_OSCURA));
      out.push(enCara(fp, cara, a, b, (za + zb) / 2 - 0.003, (za + zb) / 2 + 0.003, 0.006, 0.009, MADERA_OSCURA));
    }
  }
  for (const [x, y] of [
    [x0, y0],
    [x1, y0],
    [x0, y1],
    [x1, y1],
  ])
    out.push(B(x - 0.013, y - 0.013, z0, x + 0.013, y + 0.013, z1, LACA));
}

/** Un alero de faldón alrededor de una planta: de `fp` ensanchado `vuelo` hasta `fp`, más plano abajo y empinado junto al muro. */
function faldon(out, fp, z, alto, vuelo, T, capas = 4) {
  out.push(B(...ensancha(fp, vuelo).slice(0, 2), z - 0.01, ...ensancha(fp, vuelo).slice(2), z, MADERA_OSCURA));
  for (let k = 0; k < capas; k += 1) {
    const t = k / capas;
    const e = vuelo * (1 - (1 - t) ** 2);
    const [a, b, c, d] = ensancha(fp, vuelo - e);
    out.push(B(a, b, z + (alto * k) / capas, c, d, z + (alto * (k + 1)) / capas, k % 2 ? shade(T, 1.12) : T));
  }
  esquinas(out, ensancha(fp, vuelo), z + alto / capas, T);
}

/** Las puntas del alero, un poco levantadas. */
function esquinas(out, [x0, y0, x1, y1], z, T) {
  for (const [x, y, sx, sy] of [
    [x0, y0, -1, -1],
    [x1, y0, 1, -1],
    [x0, y1, -1, 1],
    [x1, y1, 1, 1],
  ]) {
    out.push(B(Math.min(x, x + sx * 0.026), Math.min(y, y + sy * 0.026), z - 0.004, Math.max(x, x + sx * 0.026), Math.max(y, y + sy * 0.026), z + 0.018, shade(T, 0.9)));
    out.push(B(Math.min(x + sx * 0.018, x + sx * 0.034), Math.min(y + sy * 0.018, y + sy * 0.034), z + 0.012, Math.max(x + sx * 0.018, x + sx * 0.034), Math.max(y + sy * 0.018, y + sy * 0.034), z + 0.03, shade(T, 0.9), P));
  }
}

/** Un tejado a cuatro aguas con el alero curvo: sube por capas hasta la cumbrera (a lo largo de x) con sus remates dorados. */
function tejado(out, fp, z, alto, vuelo, T, capas = 10) {
  const [x0, y0, x1, y1] = ensancha(fp, vuelo);
  const R = (y1 - y0) / 2 - 0.022;
  out.push(B(x0, y0, z - 0.012, x1, y1, z, MADERA_OSCURA));
  for (let k = 0; k < capas; k += 1) {
    const t = k / capas;
    const e = R * (1 - (1 - t) ** 1.7);
    out.push(B(x0 + e, y0 + e, z + (alto * k) / capas, x1 - e, y1 - e, z + (alto * (k + 1)) / capas, k % 2 ? shade(T, 1.12) : T));
  }
  const cima = z + alto;
  out.push(B(x0 + R, (y0 + y1) / 2 - 0.022, cima, x1 - R, (y0 + y1) / 2 + 0.022, cima + 0.022, shade(T, 0.7)));
  for (const x of [x0 + R, x1 - R]) out.push(B(x - 0.016, (y0 + y1) / 2 - 0.016, cima, x + 0.016, (y0 + y1) / 2 + 0.016, cima + 0.05, ORO, P));
  esquinas(out, [x0, y0, x1, y1], z + alto / capas, T);
  return cima;
}

/** La barandilla lacada alrededor de `fp`, a la altura `z`: postes, el pasamanos y el travesaño. */
function barandilla(out, fp, z, alto = 0.045, paso = 0.07) {
  const [x0, y0, x1, y1] = fp;
  const postes = (a, b) => Math.max(2, Math.round((b - a) / paso));
  for (const [ax, ay, bx, by] of [
    [x0, y1, x1, y1],
    [x0, y0, x1, y0],
    [x0, y0, x0, y1],
    [x1, y0, x1, y1],
  ]) {
    const n = postes(ax === bx ? ay : ax, ax === bx ? by : bx);
    for (let i = 0; i <= n; i += 1) {
      const x = ax + ((bx - ax) * i) / n;
      const y = ay + ((by - ay) * i) / n;
      out.push(B(x - 0.005, y - 0.005, z, x + 0.005, y + 0.005, z + alto, LACA, P));
    }
    out.push(B(Math.min(ax, bx) - 0.006, Math.min(ay, by) - 0.006, z + alto - 0.008, Math.max(ax, bx) + 0.006, Math.max(ay, by) + 0.006, z + alto, LACA, P));
    out.push(B(Math.min(ax, bx) - 0.003, Math.min(ay, by) - 0.003, z + alto * 0.45, Math.max(ax, bx) + 0.003, Math.max(ay, by) + 0.003, z + alto * 0.45 + 0.005, LACA, P));
  }
}

/** La galería de una planta: el suelo de tablas que sale del muro y su barandilla. */
function galeria(out, fp, z, vuelo) {
  const g = ensancha(fp, vuelo);
  out.push(B(...g.slice(0, 2), z, ...g.slice(2), z + 0.014, MADERA));
  barandilla(out, ensancha(g, -0.006), z + 0.014);
}

/** Una línea de cubitos de `a` a `b`, tan juntos que se lee seguida. */
function linea(a, b, lado, c, extra = P) {
  const out = [];
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / lado));
  for (let k = 0; k <= n; k += 1) {
    const t = k / n;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    const z = a[2] + (b[2] - a[2]) * t;
    out.push(B(x - lado, y - lado, z - lado, x + lado, y + lado, z + lado, c, extra));
  }
  return out;
}

/** Un farol de piedra: la base, el pie, la caja del fuego (con su ventanita) y el sombrero. */
function farolPiedra(out, x, y, z) {
  out.push(B(x - 0.03, y - 0.03, z, x + 0.03, y + 0.03, z + 0.02, PIEDRA_OSCURA), B(x - 0.012, y - 0.012, z + 0.02, x + 0.012, y + 0.012, z + 0.08, PIEDRA));
  out.push(B(x - 0.026, y - 0.026, z + 0.08, x + 0.026, y + 0.026, z + 0.09, PIEDRA_OSCURA), B(x - 0.02, y - 0.02, z + 0.09, x + 0.02, y + 0.02, z + 0.13, PIEDRA));
  out.push(B(x - 0.04, y - 0.04, z + 0.13, x + 0.04, y + 0.04, z + 0.142, PIEDRA_OSCURA), B(x - 0.026, y - 0.026, z + 0.142, x + 0.026, y + 0.026, z + 0.154, PIEDRA_OSCURA), B(x - 0.008, y - 0.008, z + 0.154, x + 0.008, y + 0.008, z + 0.168, PIEDRA));
}
/** La luz del farol de piedra, en la última pieza: asoma por las cuatro caras de la caja del fuego. */
const luzFarol = (x, y, z) => B(x - 0.022, y - 0.022, z + 0.097, x + 0.022, y + 0.022, z + 0.123, FAROL, G);

/** Un farolillo de papel colgado: el papel encendido con su tapa y su fondo oscuros. */
function farolillo(out, x, y, ztop, lado = 0.013, alto = 0.032, c = FAROL) {
  out.push(B(x - 0.002, y - 0.002, ztop - 0.012, x + 0.002, y + 0.002, ztop, NEGRO, P));
  out.push(B(x - lado * 0.7, y - lado * 0.7, ztop - 0.017, x + lado * 0.7, y + lado * 0.7, ztop - 0.012, NEGRO, P));
  out.push(B(x - lado, y - lado, ztop - 0.012 - alto, x + lado, y + lado, ztop - 0.017, c, G));
  out.push(B(x - lado * 0.7, y - lado * 0.7, ztop - 0.017 - alto, x + lado * 0.7, y + lado * 0.7, ztop - 0.012 - alto, NEGRO, P));
}

/** Una voluta de vapor: bocanadas planas y sueltas que suben, se abren y se van a un lado, cada vez más claras. */
function vapor(out, x, y, z, n, semilla, ancho = 0.04, subida = 0.3) {
  for (let k = 0; k < n; k += 1) {
    const t = n > 1 ? k / (n - 1) : 0;
    const s = ancho * (0.45 + t * 0.7) * (0.8 + hash(k, semilla) * 0.4);
    const cx = x + t * 0.14 + Math.sin(t * 5 + semilla) * 0.018;
    const cy = y + (hash(k, semilla + 2) - 0.5) * ancho * 0.8;
    const cz = z + t * subida;
    const c = shade(VAPOR, 0.95 + t * 0.06);
    out.push(B(cx - s, cy - s * 0.8, cz, cx + s, cy + s * 0.8, cz + s * 0.45, c, P));
    if (k % 2) out.push(B(cx - s * 0.5 + 0.012, cy - s * 0.5, cz + s * 0.45, cx + s * 0.5 + 0.012, cy + s * 0.5, cz + s * 0.7, c, P));
  }
}

/** Una curva suave (Catmull-Rom) por los puntos `pts`, en `t` de 0 a 1. */
function curva(pts, t) {
  const n = pts.length - 1;
  const s = Math.min(n - 1e-9, Math.max(0, t * n));
  const i = Math.floor(s);
  const u = s - i;
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u));
}

/** La nube, arriba a la derecha, adonde sube el vapor de la chimenea. */
const NUBE_C = [1.6, 0.36, 3.08];
/** El centro de la espiral del dragón (el eje de la torre) y sus radios. */
const EJE = [1.03, 0.6];
const vuelta = (grados, z, rx = 0.85, ry = 0.56) => [EJE[0] + rx * Math.cos((grados * Math.PI) / 180), EJE[1] + ry * Math.sin((grados * Math.PI) / 180), z];
/**
 * El dragón, de la punta de la cola (t = 0, dentro de la nube) al cuello (t = 1): sale de la nube, da vuelta y media alrededor
 * de la torre bajando (por detrás, por la izquierda, por delante de las plantas altas, por la derecha) y se lanza en picado por la
 * izquierda hasta el puente, con la cabeza mirando hacia él.
 */
const DRAGON = [
  [1.7, 0.3, 3.12],
  vuelta(-45, 2.94),
  vuelta(-90, 2.82),
  vuelta(-135, 2.7),
  vuelta(180, 2.58),
  vuelta(135, 2.47),
  vuelta(90, 2.38),
  vuelta(45, 2.22),
  vuelta(0, 2.02),
  vuelta(-45, 1.84),
  vuelta(-90, 1.68),
  vuelta(-135, 1.52),
  vuelta(180, 1.32),
  [0.18, 1.06, 1.02],
  [0.34, 1.42, 0.72],
  [0.62, 1.56, 0.54],
];
const grosorDragon = (t) => (0.022 + 0.074 * Math.min(1, t / 0.55)) * (1 - 0.2 * Math.max(0, (t - 0.88) / 0.12));

/** El puente lacado, del muelle (`t` = 0) a la orilla de la roca (`t` = 1): la altura de su tablero. */
const PUENTE = { x0: 0.9, x1: 1.14, y0: 1.78, y1: 1.12, n: 26 };
const alturaPuente = (t) => MUELLE_Z + (ISLA_Z - MUELLE_Z) * t + 0.11 * Math.sin(Math.PI * t);
/** La escalera que sube por delante del risco, de la orilla (junto al puente) a la terraza, hacia la izquierda. */
const ESCALERA = { x: 0.92, paso: 0.038, n: 15, y0: 1.0, y1: 1.1 };

/** Los sillares de una cara del risco o de la orilla, en hiladas, de distinto tono. */
function sillares(out, fp, cara, z0, z1, semilla) {
  const [uA, uB] = rango(fp, cara);
  for (let fila = 0; z0 + fila * 0.03 < z1 - 0.01; fila += 1) {
    const z = z0 + 0.006 + fila * 0.03;
    for (let u = uA + 0.01 + (fila % 2) * 0.05; u + 0.09 < uB; u += 0.1 + hash(fila, semilla + u * 10) * 0.02) {
      out.push(enCara(fp, cara, u, u + 0.09, z, Math.min(z1, z + 0.024), 0, 0.004, shade(PIEDRA, 0.84 + hash(Math.round(u * 100), semilla + fila) * 0.24)));
    }
  }
}

/** `T`: el color de las tejas; `fase`: cuántas piezas lleva montadas (1 a 6). */
export function casaBanosMiniatura(T, fase = FASES_BANOS) {
  const out = [];
  // ── La peana de nogal con su canto claro y la placa de latón; encima, el agua, el muelle y la roca ──
  out.push(B(0.02, 0.02, 0, 1.98, 1.98, 0.03, NOGAL), B(0.02, 1.98, 0, 1.98, 1.992, 0.026, MADERA_CLARA, P), B(1.98, 0.02, 0, 1.992, 1.98, 0.026, MADERA_CLARA, P));
  out.push(B(0.85, 1.97, 0.008, 1.15, 1.995, 0.024, LATON, P), B(0.88, 1.995, 0.013, 1.12, 1.997, 0.016, shade(LATON, 0.7), P), B(0.9, 1.995, 0.018, 1.1, 1.997, 0.02, shade(LATON, 0.7), P));
  out.push(B(0.04, 0.04, 0.03, 1.96, 1.96, AGUA_Z - 0.004, AGUA_HONDA), B(0.04, 0.04, AGUA_Z - 0.004, 1.96, 1.96, AGUA_Z, AGUA, P));
  for (let k = 0; k < 50; k += 1) {
    const x = 0.06 + hash(k, 1) * 1.84;
    const y = 0.06 + hash(k, 2) * 1.68;
    if (x > ISLA[0] - 0.02 && x < ISLA[2] && y > ISLA[1] - 0.02 && y < ISLA[3]) continue;
    const l = 0.05 + hash(k, 3) * 0.09;
    out.push(B(x, y, AGUA_Z, Math.min(1.95, x + l), Math.min(1.77, y + 0.008 + hash(k, 4) * 0.006), AGUA_Z + 0.002, hash(k, 5) > 0.5 ? AGUA_CLARA : shade(AGUA, 1.18), P));
  }
  for (let k = 0; k < 14; k += 1) {
    const x = 0.08 + hash(k, 6) * 0.7;
    const y = 1.22 + hash(k, 7) * 0.48;
    if (x > 0.84) continue;
    const s = 0.016 + hash(k, 8) * 0.014;
    out.push(B(x - s, y - s, AGUA_Z, x + s, y + s, AGUA_Z + 0.004, shade(NENUFAR, 0.9 + hash(k, 9) * 0.25), P));
    if (k % 4 === 0) out.push(B(x - 0.006, y - 0.006, AGUA_Z + 0.004, x + 0.006, y + 0.006, AGUA_Z + 0.014, FLOR, P));
  }
  // El muelle de delante, de losas, de donde sale el puente
  out.push(B(0.04, 1.78, 0.03, 1.96, 1.96, MUELLE_Z, PIEDRA));
  for (let k = 0; k < 16; k += 1) {
    const x = 0.05 + k * 0.119;
    out.push(B(x, 1.79, MUELLE_Z, x + 0.112, 1.95, MUELLE_Z + 0.004, shade(LOSA, 0.92 + hash(k, 10) * 0.14), P));
  }
  for (let k = 0; k < 22; k += 1) {
    const x = 0.05 + hash(k, 11) * 1.86;
    out.push(B(x, 1.96, 0.035 + hash(k, 12) * 0.03, Math.min(1.96, x + 0.04 + hash(k, 13) * 0.05), 1.963, 0.05 + hash(k, 12) * 0.03, shade(PIEDRA, 0.86 + hash(k, 14) * 0.2), P));
  }
  // La orilla de la roca, que sale del agua
  out.push(B(ISLA[0], ISLA[1], 0.03, ISLA[2], ISLA[3], ISLA_Z, PIEDRA));
  for (const cara of ['S', 'E', 'W']) sillares(out, ISLA, cara, 0.03, ISLA_Z, 20);
  out.push(B(ISLA[0] - 0.01, ISLA[1] - 0.01, ISLA_Z, ISLA[2] + 0.01, ISLA[3] + 0.01, ISLA_Z + 0.006, shade(PIEDRA, 0.84)));
  // El risco: tres cuerpos de piedra, cada uno un poco más recogido, hasta la terraza; con musgo en las repisas
  for (const [z0, z1, e] of [
    [ISLA_Z + 0.006, 0.23, 0.03],
    [0.23, 0.33, 0.015],
    [0.33, TERRAZA_Z, 0],
  ]) {
    const fp = ensancha(RISCO, e);
    out.push(B(fp[0], fp[1], z0, fp[2], fp[3], z1, k3(z0)));
    for (const cara of ['S', 'E', 'W', 'N']) sillares(out, fp, cara, z0, z1, Math.round(z0 * 100));
    for (let k = 0; k < 10; k += 1) {
      const x = fp[0] + 0.02 + hash(k, z0 * 100) * (fp[2] - fp[0] - 0.08);
      if (z0 > ISLA_Z + 0.01) out.push(B(x, fp[3] - 0.004, z0, x + 0.05, fp[3] + 0.018, z0 + 0.008, k % 2 ? NENUFAR : PINO, P));
    }
  }
  out.push(B(RISCO[0] - 0.012, RISCO[1] - 0.012, TERRAZA_Z, RISCO[2] + 0.012, RISCO[3] + 0.012, TERRAZA_Z + 0.008, shade(PIEDRA, 0.84)));
  out.push(B(RISCO[0], RISCO[1], TERRAZA_Z + 0.008, RISCO[2], RISCO[3], TERRAZA_Z + 0.01, shade(LOSA, 0.96), P));
  // La cascada, por la cara de la derecha: el canal de arriba, la lámina de agua, la repisa de la orilla y la espuma abajo
  {
    const [y0, y1] = [0.64, 0.8];
    out.push(B(RISCO[2] - 0.1, y0 - 0.02, TERRAZA_Z + 0.01, RISCO[2] + 0.012, y1 + 0.02, TERRAZA_Z + 0.03, PIEDRA_OSCURA), B(RISCO[2] - 0.09, y0, TERRAZA_Z + 0.02, RISCO[2] + 0.014, y1, TERRAZA_Z + 0.032, AGUA_CLARA, P));
    out.push(B(RISCO[2] + 0.03, y0, ISLA_Z + 0.006, RISCO[2] + 0.046, y1, TERRAZA_Z + 0.026, AGUA_CLARA, P));
    for (let k = 0; k < 7; k += 1) {
      const y = y0 + 0.01 + k * 0.021;
      out.push(B(RISCO[2] + 0.046, y, ISLA_Z + 0.02 + hash(k, 140) * 0.06, RISCO[2] + 0.05, y + 0.006, TERRAZA_Z + 0.02 - hash(k, 141) * 0.05, VAPOR, P));
    }
    out.push(B(RISCO[2] + 0.03, y0, ISLA_Z + 0.006, ISLA[2] + 0.004, y1, ISLA_Z + 0.014, AGUA_CLARA, P), B(ISLA[2] + 0.004, y0, AGUA_Z, ISLA[2] + 0.02, y1, ISLA_Z + 0.012, AGUA_CLARA, P));
    for (let k = 0; k < 10; k += 1) {
      const x = ISLA[2] + 0.02 + hash(k, 142) * 0.14;
      const y = y0 - 0.03 + hash(k, 143) * 0.22;
      const s = 0.012 + hash(k, 144) * 0.016;
      out.push(B(x - s, y - s, AGUA_Z, x + s, y + s, AGUA_Z + s * 0.8, VAPOR, P));
    }
  }
  // La escalera que sube por delante del risco, con su barandilla lacada
  {
    const { x, paso, n, y0, y1 } = ESCALERA;
    for (let k = 0; k < n; k += 1) {
      const xa = x - (k + 1) * paso;
      const z = ISLA_Z + ((k + 1) * (TERRAZA_Z - ISLA_Z)) / n;
      out.push(B(xa, y0, ISLA_Z, xa + paso, y1, z, k % 2 ? PIEDRA : shade(PIEDRA, 1.06)), B(xa, y0, z, xa + paso, y1, z + 0.004, LOSA, P));
      if (k % 3 === 0) out.push(B(xa + paso / 2 - 0.005, y1 - 0.012, z, xa + paso / 2 + 0.005, y1 - 0.002, z + 0.06, LACA, P));
    }
    out.push(...linea([x, y1 - 0.007, ISLA_Z + 0.06], [x - n * paso, y1 - 0.007, TERRAZA_Z + 0.06], 0.005, LACA));
  }
  // Piedras en el agua
  for (let k = 0; k < 8; k += 1) {
    const x = 0.08 + hash(k, 17) * 1.8;
    const y = 1.16 + hash(k, 18) * 0.56;
    if (x > 0.84 && x < 1.2) continue;
    const s = 0.018 + hash(k, 19) * 0.02;
    out.push(B(x - s, y - s, AGUA_Z - 0.01, x + s, y + s, AGUA_Z + 0.012 + hash(k, 21) * 0.01, shade(PIEDRA_OSCURA, 0.9 + hash(k, 22) * 0.2)));
  }
  // ── El puente lacado: el tablero en arco, las vigas, la barandilla con sus remates dorados y los pilares en el agua ──
  {
    const { x0, x1, y0, y1, n } = PUENTE;
    const dy = (y0 - y1) / n;
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n;
      const z = alturaPuente(t);
      const a = y0 - (i + 1) * dy;
      const b = y0 - i * dy;
      out.push(B(x0 + 0.012, a, z - 0.018, x1 - 0.012, b, z, i % 2 ? MADERA : shade(MADERA, 1.1)));
      out.push(B(x0, a, z - 0.04, x0 + 0.014, b, z + 0.004, LACA), B(x1 - 0.014, a, z - 0.04, x1, b, z + 0.004, LACA));
      out.push(B(x0 + 0.002, a, z + 0.046, x0 + 0.012, b, z + 0.056, LACA, P), B(x1 - 0.012, a, z + 0.046, x1 - 0.002, b, z + 0.056, LACA, P));
      if (i % 4 === 0 || i === n - 1) {
        const ym = i === n - 1 ? a + 0.006 : b - 0.006;
        for (const x of [x0 + 0.007, x1 - 0.007]) {
          out.push(B(x - 0.007, ym - 0.007, z, x + 0.007, ym + 0.007, z + 0.062, LACA));
          if (i % 8 === 0 || i === n - 1) out.push(B(x - 0.01, ym - 0.01, z + 0.062, x + 0.01, ym + 0.01, z + 0.074, ORO, P), B(x - 0.004, ym - 0.004, z + 0.074, x + 0.004, ym + 0.004, z + 0.084, ORO, P));
        }
      }
    }
    for (const t of [0.3, 0.7]) {
      const y = y0 - (y0 - y1) * t;
      const z = alturaPuente(t) - 0.04;
      out.push(B(x0 + 0.02, y - 0.016, 0.03, x0 + 0.046, y + 0.016, z, MADERA_OSCURA), B(x1 - 0.046, y - 0.016, 0.03, x1 - 0.02, y + 0.016, z, MADERA_OSCURA));
      out.push(B(x0 + 0.02, y - 0.012, z - 0.03, x1 - 0.02, y + 0.012, z - 0.016, MADERA_OSCURA));
    }
  }
  // Los faroles de piedra del muelle (aún apagados)
  farolPiedra(out, 0.78, 1.87, MUELLE_Z);
  farolPiedra(out, 1.26, 1.87, MUELLE_Z);
  if (fase < 2) return conCaja(out);
  // ── El jardín de la terraza y del muelle: el arce rojo, el pino, las hortensias y dos faroles junto a la entrada ──
  out.push(...linea([0.16, 1.86, MUELLE_Z], [0.17, 1.85, 0.3], 0.013, MADERA_OSCURA));
  out.push(...linea([0.17, 1.85, 0.24], [0.1, 1.82, 0.32], 0.008, MADERA_OSCURA), ...linea([0.17, 1.85, 0.26], [0.25, 1.88, 0.34], 0.008, MADERA_OSCURA));
  for (let k = 0; k < 40; k += 1) {
    const a = hash(k, 50) * Math.PI * 2;
    const r = Math.sqrt(hash(k, 51)) * 0.13;
    const x = 0.17 + Math.cos(a) * r;
    const y = 1.86 + Math.sin(a) * r * 0.6;
    const z = 0.32 + hash(k, 52) * 0.1 - r * 0.25;
    const s = 0.022 + hash(k, 53) * 0.015;
    out.push(B(x - s, y - s, z - s * 0.8, x + s, y + s, z + s * 0.8, ARCE[k % ARCE.length]));
  }
  for (let k = 0; k < 7; k += 1) {
    const x = 0.08 + hash(k, 54) * 0.24;
    out.push(B(x, 1.8 + hash(k, 55) * 0.12, MUELLE_Z + 0.004, x + 0.012, 1.812 + hash(k, 55) * 0.12, MUELLE_Z + 0.007, ARCE[(k + 1) % ARCE.length], P));
  }
  out.push(...linea([0.36, 0.24, TERRAZA_Z], [0.38, 0.22, TERRAZA_Z + 0.36], 0.013, MADERA_OSCURA));
  for (const [z, r, dx] of [
    [0.1, 0.1, -0.03],
    [0.19, 0.085, 0.03],
    [0.28, 0.07, -0.01],
    [0.36, 0.05, 0.01],
  ]) {
    const zz = TERRAZA_Z + z;
    out.push(B(0.37 + dx - r, 0.23 - r * 0.8, zz, 0.37 + dx + r, 0.23 + r * 0.8, zz + 0.035, PINO), B(0.37 + dx - r * 0.7, 0.23 - r * 0.55, zz + 0.035, 0.37 + dx + r * 0.7, 0.23 + r * 0.55, zz + 0.05, shade(PINO, 1.15)));
  }
  for (let k = 0; k < 8; k += 1) {
    const x = k < 4 ? 0.48 + k * 0.08 : 1.26 + (k - 4) * 0.1;
    const y = RISCO[3] - 0.02;
    const z = TERRAZA_Z + 0.01;
    out.push(B(x - 0.026, y - 0.022, z, x + 0.026, y + 0.022, z + 0.022, PINO), B(x - 0.02, y - 0.018, z + 0.022, x + 0.02, y + 0.018, z + 0.042, HORTENSIA[k % HORTENSIA.length]));
  }
  farolPiedra(out, 0.84, PB[3] + 0.03, TERRAZA_Z + 0.01);
  farolPiedra(out, 1.22, PB[3] + 0.03, TERRAZA_Z + 0.01);
  // ── La planta baja: el zócalo, madera oscura y ventanas encendidas; la entrada con su cortina, el tejadillo en arco y el faldón ──
  out.push(B(PB[0] - 0.04, PB[1] - 0.04, TERRAZA_Z, PB[2] + 0.04, PB[3] + 0.03, ZOCALO_Z, PIEDRA_OSCURA));
  out.push(B(0.92, PB[3] + 0.03, TERRAZA_Z, 1.12, PB[3] + 0.055, ZOCALO_Z - 0.02, PIEDRA));
  planta(out, PB, ZOCALO_Z, 0.72, { muro: MADERA_OSCURA, n: [8, 5], puerta: true });
  {
    const cx = (PB[0] + PB[2]) / 2;
    const y = PB[3];
    const ancho = (PB[2] - PB[0]) / 8;
    const zt = ZOCALO_Z + 0.19;
    out.push(B(cx - ancho + 0.01, y, ZOCALO_Z, cx + ancho - 0.01, y + 0.004, zt, NEGRO, P), B(cx - ancho, y, ZOCALO_Z, cx + ancho, y + 0.02, ZOCALO_Z + 0.008, MADERA));
    for (let k = 0; k < 3; k += 1) {
      const a = cx - ancho + 0.016 + k * ((2 * ancho - 0.032) / 3);
      out.push(B(a + 0.002, y + 0.004, zt - 0.09, a + (2 * ancho - 0.032) / 3 - 0.002, y + 0.008, zt - 0.01, k === 1 ? shade(TELA, 1.15) : TELA, P));
    }
    out.push(B(cx - ancho, y + 0.004, zt - 0.01, cx + ancho, y + 0.012, zt + 0.002, MADERA_OSCURA, P));
    for (const x of [cx - ancho - 0.01, cx + ancho + 0.01]) out.push(B(x - 0.011, y + 0.07, ZOCALO_Z, x + 0.011, y + 0.09, 0.7, LACA));
    const pasos = 14;
    for (let k = 0; k < pasos; k += 1) {
      const u = k / (pasos - 1);
      const x = cx - ancho - 0.05 + u * (2 * ancho + 0.1);
      const z = 0.705 + 0.05 * Math.sin(Math.PI * u) ** 0.6;
      const w = (2 * ancho + 0.1) / pasos;
      out.push(B(x - w / 2, y - 0.01, z - 0.018, x + w / 2 + 0.001, y + 0.12, z, T), B(x - w / 2, y + 0.105, z - 0.03, x + w / 2 + 0.001, y + 0.12, z - 0.016, MADERA_OSCURA, P));
    }
    out.push(B(cx - 0.016, y + 0.1, 0.75, cx + 0.016, y + 0.125, 0.775, ORO, P));
  }
  faldon(out, PB, 0.72, 0.06, 0.1, T);
  galeria(out, PLANTAS[0].fp, 0.775, 0.05);
  if (fase < 3) return conCaja(out);
  // ── Las dos plantas de en medio, cada una con su faldón y la galería de la de encima ──
  for (const [k, p] of PLANTAS.slice(0, 2).entries()) {
    planta(out, p.fp, p.z0, p.z1, p);
    faldon(out, p.fp, p.z1 - 0.005, 0.05, 0.09 - k * 0.01, T);
    galeria(out, PLANTAS[k + 1].fp, p.z1 + 0.045, 0.045 - k * 0.005);
  }
  if (fase < 4) return conCaja(out);
  // ── La planta alta, el tejado grande y el torreón con su remate ──
  const alta = PLANTAS[2];
  planta(out, alta.fp, alta.z0, alta.z1, alta);
  const cimaGrande = tejado(out, alta.fp, alta.z1, 0.2, 0.11, T);
  out.push(B(TORREON[0] - 0.03, TORREON[1] - 0.03, cimaGrande - 0.06, TORREON[2] + 0.03, TORREON[3] + 0.03, cimaGrande + 0.016, shade(T, 0.86)));
  out.push(B(TORREON[0] - 0.036, TORREON[1] - 0.036, cimaGrande + 0.016, TORREON[2] + 0.036, TORREON[3] + 0.036, cimaGrande + 0.03, MADERA));
  galeria(out, TORREON, cimaGrande + 0.03, 0.03);
  planta(out, TORREON, cimaGrande + 0.044, cimaGrande + 0.2, { muro: YESO, n: [3, 2] });
  const cimaTorreon = tejado(out, TORREON, cimaGrande + 0.2, 0.13, 0.07, T, 7);
  const mx = (TORREON[0] + TORREON[2]) / 2;
  const my = (TORREON[1] + TORREON[3]) / 2;
  out.push(B(mx - 0.01, my - 0.01, cimaTorreon, mx + 0.01, my + 0.01, cimaTorreon + 0.14, ORO, P), B(mx - 0.02, my - 0.02, cimaTorreon + 0.03, mx + 0.02, my + 0.02, cimaTorreon + 0.045, ORO, P), B(mx - 0.015, my - 0.015, cimaTorreon + 0.07, mx + 0.015, my + 0.015, cimaTorreon + 0.08, ORO, P));
  if (fase < 5) return conCaja(out);
  // ── La sala de calderas en la terraza: el muro de tablas, la boca del horno, el carbón, la chimenea y el vapor hasta la nube ──
  {
    const [x0, y0, x1, y1] = CALDERAS;
    const z0 = TERRAZA_Z + 0.01;
    out.push(B(x0, y0, z0, x1, y1, z0 + 0.17, MADERA));
    for (let k = 0; k < 7; k += 1) out.push(B(x0 - 0.003, y0, z0 + 0.02 + k * 0.022, x1 + 0.003, y1 + 0.003, z0 + 0.024 + k * 0.022, MADERA_OSCURA, P));
    out.push(B(x0 + 0.04, y1, z0, x1 - 0.04, y1 + 0.012, z0 + 0.12, LADRILLO), B(x0 + 0.055, y1 + 0.012, z0 + 0.01, x1 - 0.055, y1 + 0.016, z0 + 0.09, FAROL, G));
    for (let k = 0; k < 6; k += 1) {
      const x = x0 + 0.01 + hash(k, 60) * 0.08;
      const y = y1 + 0.02 + hash(k, 61) * 0.05;
      out.push(B(x, y, z0, x + 0.028, y + 0.028, z0 + 0.012 + hash(k, 62) * 0.022, NEGRO));
    }
    for (let k = 0; k < 5; k += 1) out.push(B(x0 - 0.03, y0 - 0.03 + k * 0.035, z0 + 0.17 + k * 0.012, x1 + 0.03, y1 + 0.03, z0 + 0.182 + k * 0.012, k % 2 ? shade(T, 1.12) : T));
    const [cx, cy, alto] = CHIMENEA;
    out.push(B(cx - 0.05, cy - 0.05, z0 + 0.2, cx + 0.05, cy + 0.05, z0 + 0.27, LADRILLO), B(cx - 0.038, cy - 0.038, z0 + 0.27, cx + 0.038, cy + 0.038, alto, LADRILLO));
    for (let z = z0 + 0.3; z < alto - 0.02; z += 0.035) out.push(B(cx - 0.039, cy - 0.039, z, cx + 0.039, cy + 0.039, z + 0.004, shade(LADRILLO, 1.22), P));
    for (const z of [0.85, 1.1, 1.3]) out.push(B(cx - 0.043, cy - 0.043, z, cx + 0.043, cy + 0.043, z + 0.014, HIERRO, P));
    out.push(B(cx - 0.046, cy - 0.046, alto, cx + 0.046, cy + 0.046, alto + 0.03, shade(LADRILLO, 0.78)), B(cx - 0.026, cy - 0.026, alto + 0.028, cx + 0.026, cy + 0.026, alto + 0.032, NEGRO, P));
    vapor(out, cx, cy, alto + 0.06, 26, 70, 0.04, NUBE_C[2] - alto - 0.16);
  }
  // La nube, blanca arriba y malva por debajo
  for (let k = 0; k < 80; k += 1) {
    const a = hash(k, 110) * Math.PI * 2;
    const r = Math.sqrt(hash(k, 111));
    const x = NUBE_C[0] + Math.cos(a) * r * 0.38;
    const y = NUBE_C[1] + Math.sin(a) * r * 0.28;
    const z = NUBE_C[2] + (hash(k, 112) - 0.5) * 0.18 * (1 - r * 0.6);
    const lado = 0.045 + hash(k, 113) * 0.05;
    out.push(B(x - lado, y - lado, z - lado * 0.6, x + lado, y + lado, z + lado * 0.6, z < NUBE_C[2] - 0.02 ? NUBE_BAJA : shade(NUBE, 0.96 + hash(k, 114) * 0.05), P));
  }
  // El dragón: el cuerpo en espiral, las bandas, el vientre que asoma por los costados, las escamas claras, la cresta y las patas
  const N = 320;
  for (let k = 0; k <= N; k += 1) {
    const t = k / N;
    const [x, y, z] = curva(DRAGON, t);
    const r = grosorDragon(t);
    out.push(B(x - r, y - r, z - r, x + r, y + r, z + r, k % 6 < 3 ? ESCAMA : shade(ESCAMA, 0.76)));
    out.push(B(x - r - 0.005, y - r - 0.005, z - r - 0.004, x + r + 0.005, y + r + 0.005, z - r * 0.42, k % 4 < 2 ? VIENTRE : shade(VIENTRE, 0.9), P));
    if (k % 3 === 0) out.push(B(x - r * 0.6, y - r * 0.6, z + r, x + r * 0.6, y + r * 0.6, z + r + 0.004, shade(ESCAMA, 1.25), P));
    if (k % 4 === 0 && t > 0.06) out.push(B(x - r * 0.3, y - r * 0.3, z + r, x + r * 0.3, y + r * 0.3, z + r + 0.016 + r * 0.6, k % 8 ? CRIN : shade(CRIN, 0.86), P));
  }
  for (const [t, adelante] of [
    [0.6, 0],
    [0.9, 1],
  ]) {
    const [x, y, z] = curva(DRAGON, t);
    const r = grosorDragon(t);
    for (const lado of [-1, 1]) {
      const hombro = [x, y + lado * r * 0.8, z - r * 0.5];
      const codo = [x + 0.06 + adelante * 0.04, y + lado * (r + 0.05), z - r - 0.08];
      const pie = [x + 0.12 + adelante * 0.08, y + lado * (r + 0.035), z - r - 0.14];
      out.push(...linea(hombro, codo, 0.019, ESCAMA), ...linea(codo, pie, 0.015, ESCAMA));
      for (const dy of [-0.018, 0, 0.018]) out.push(B(pie[0], pie[1] + dy - 0.005, pie[2] - 0.014, pie[0] + 0.035, pie[1] + dy + 0.005, pie[2] - 0.002, MARFIL, P));
    }
  }
  if (fase < 6) return conCaja(out);
  // ── La cabeza del dragón, mirando al puente: el cráneo, el hocico, la boca, los ojos encendidos, los cuernos, la crin, la barba
  // y los bigotes; y la perla que lleva en la garra de delante ──
  {
    const [hx, hy, hz] = curva(DRAGON, 1);
    const S = 1.8;
    const X = hx + 0.02;
    /** Una caja de la cabeza, en medidas pequeñas (S la agranda); `l` refleja el lado en y. */
    const h = (a0, b0, c0, a1, b1, c1, c, e = {}, l = 1) => B(X + a0 * S, hy + Math.min(b0 * l, b1 * l) * S, hz + c0 * S, X + a1 * S, hy + Math.max(b0 * l, b1 * l) * S, hz + c1 * S, c, e);
    const at = (a, b, c) => [X + a * S, hy + b * S, hz + c * S];
    const CLARA = shade(ESCAMA, 1.22);
    // El cráneo y la frente
    out.push(h(-0.06, -0.058, -0.04, 0.05, 0.058, 0.05, ESCAMA), h(-0.04, -0.05, 0.05, 0.06, 0.05, 0.064, CLARA, P));
    // El hocico, en dos tramos que se estrechan, con su lomo claro, la nariz y los orificios
    out.push(h(0.05, -0.046, -0.024, 0.12, 0.046, 0.04, ESCAMA), h(0.12, -0.038, -0.02, 0.19, 0.038, 0.028, ESCAMA));
    out.push(h(0.05, -0.02, 0.04, 0.17, 0.02, 0.05, CLARA, P), h(0.185, -0.042, -0.004, 0.21, 0.042, 0.032, shade(ESCAMA, 1.12)));
    out.push(h(0.208, -0.03, 0.01, 0.214, -0.014, 0.022, NEGRO, P), h(0.208, 0.014, 0.01, 0.214, 0.03, 0.022, NEGRO, P));
    // La boca abierta: el paladar, los dientes y la mandíbula de abajo, que baja
    out.push(h(0.06, -0.034, -0.05, 0.185, 0.034, -0.02, [140, 44, 52], P));
    out.push(h(0.03, -0.04, -0.09, 0.12, 0.04, -0.05, VIENTRE), h(0.12, -0.034, -0.1, 0.18, 0.034, -0.068, VIENTRE));
    for (let k = 0; k < 4; k += 1) {
      const x = 0.09 + k * 0.024;
      for (const l of [-1, 1]) out.push(h(x, 0.022, -0.034, x + 0.01, 0.032, -0.018, MARFIL, P, l), h(x + 0.01, 0.02, -0.07, x + 0.018, 0.03, -0.054, MARFIL, P, l));
    }
    for (const l of [-1, 1]) {
      // Los ojos encendidos, con su ceja dorada
      out.push(h(0.012, 0.058, 0.0, 0.046, 0.064, 0.03, OJO, G, l), h(0.026, 0.064, 0.006, 0.036, 0.066, 0.026, NEGRO, P, l));
      out.push(h(-0.004, 0.05, 0.03, 0.064, 0.07, 0.046, CRIN, P, l), h(0.04, 0.052, 0.046, 0.07, 0.066, 0.056, CRIN, P, l));
      // La gorguera de la mejilla, en abanico hacia atrás
      for (let k = 0; k < 4; k += 1) out.push(...linea(at(-0.01, l * 0.056, -0.02 + k * 0.016), at(-0.13 - k * 0.012, l * (0.1 + k * 0.012), -0.07 + k * 0.04), 0.008, k % 2 ? CRIN : shade(CRIN, 0.86)));
      // Los cuernos, largos y con una rama
      out.push(...linea(at(-0.03, l * 0.035, 0.055), at(-0.18, l * 0.07, 0.19), 0.012, MARFIL));
      out.push(...linea(at(-0.1, l * 0.052, 0.12), at(-0.08, l * 0.085, 0.2), 0.009, MARFIL));
      // Los bigotes, largos y en curva
      for (let k = 0; k <= 40; k += 1) {
        const p = curva([at(0.2, l * 0.04, 0.0), at(0.14, l * 0.16, -0.06), at(0.0, l * 0.24, -0.02), at(-0.16, l * 0.26, -0.12)], k / 40);
        out.push(B(p[0] - 0.006, p[1] - 0.006, p[2] - 0.006, p[0] + 0.006, p[1] + 0.006, p[2] + 0.006, CRIN, P));
      }
    }
    // La barba, bajo la mandíbula
    for (let k = 0; k < 8; k += 1) out.push(h(0.04 + k * 0.012, -0.03 + hash(k, 130) * 0.04, -0.13 + hash(k, 131) * 0.03, 0.05 + k * 0.012, -0.01 + hash(k, 130) * 0.04, -0.09, CRIN, P));
    // La crin, que ondea hacia atrás por la nuca y el cuello
    for (let k = 0; k < 60; k += 1) {
      const t = 1 - hash(k, 120) * 0.12;
      const [x, y, z] = curva(DRAGON, t);
      const r = grosorDragon(t);
      const s = 0.018 + hash(k, 121) * 0.02;
      const dy = (hash(k, 122) - 0.5) * r * 2.4;
      out.push(B(x - s - 0.04, y + dy - s, z + r * 0.4, x + s - 0.04, y + dy + s, z + r + 0.03 + hash(k, 123) * 0.08, shade(CRIN, 0.9 + hash(k, 124) * 0.2)));
    }
    // La perla encendida, en la garra de delante
    const [px, py, pz] = curva(DRAGON, 0.9);
    const pr = grosorDragon(0.9);
    out.push(B(px + 0.2, py + pr, pz - pr - 0.18, px + 0.26, py + pr + 0.06, pz - pr - 0.12, PERLA, G));
  }
  // ── Los farolillos: en cada galería, en la entrada, en el puente y en la escalera; los faroles de piedra, encendidos ──
  for (const [k, p] of PLANTAS.entries()) {
    const [x0, y0, x1, y1] = ensancha(p.fp, 0.044 - k * 0.004);
    const z = p.z0 + 0.04;
    const nx = 12 - k * 2;
    const ny = 7 - k;
    for (let i = 0; i <= nx; i += 1) {
      const x = x0 + ((x1 - x0) * i) / nx;
      farolillo(out, x, y1, z, 0.014, 0.032, i % 3 === 1 ? FAROL_ROJO : FAROL);
      farolillo(out, x, y0, z, 0.014, 0.032, i % 3 === 1 ? FAROL_ROJO : FAROL);
    }
    for (let i = 1; i < ny; i += 1) {
      const y = y0 + ((y1 - y0) * i) / ny;
      farolillo(out, x1, y, z, 0.014, 0.032, i % 3 === 1 ? FAROL_ROJO : FAROL);
      farolillo(out, x0, y, z, 0.014, 0.032, i % 3 === 1 ? FAROL_ROJO : FAROL);
    }
  }
  {
    const cx = (PB[0] + PB[2]) / 2;
    for (const x of [cx - 0.12, cx + 0.12]) farolillo(out, x, PB[3] + 0.06, 0.7, 0.026, 0.07, FAROL_ROJO);
  }
  for (const t of [0.04, 0.5, 0.96]) {
    const y = PUENTE.y0 - (PUENTE.y0 - PUENTE.y1) * t;
    for (const x of [PUENTE.x0 - 0.02, PUENTE.x1 + 0.02]) {
      out.push(B(x - 0.003, y - 0.003, alturaPuente(t), x + 0.003, y + 0.003, alturaPuente(t) + 0.11, MADERA_OSCURA, P));
      farolillo(out, x, y, alturaPuente(t) + 0.11, 0.014, 0.034, PAPEL);
    }
  }
  for (let k = 0; k < ESCALERA.n; k += 3) {
    const x = ESCALERA.x - (k + 0.5) * ESCALERA.paso;
    const z = ISLA_Z + ((k + 1) * (TERRAZA_Z - ISLA_Z)) / ESCALERA.n + 0.12;
    out.push(B(x - 0.003, ESCALERA.y1 - 0.01, z - 0.06, x + 0.003, ESCALERA.y1 - 0.004, z, MADERA_OSCURA, P));
    farolillo(out, x, ESCALERA.y1 - 0.007, z, 0.012, 0.028, k % 2 ? FAROL : PAPEL);
  }
  for (const [x, y, z] of [
    [0.78, 1.87, MUELLE_Z],
    [1.26, 1.87, MUELLE_Z],
    [0.84, PB[3] + 0.03, TERRAZA_Z + 0.01],
    [1.22, PB[3] + 0.03, TERRAZA_Z + 0.01],
  ])
    out.push(luzFarol(x, y, z));
  // Las guirnaldas del torreón, que bajan a las cuatro esquinas del tejado grande
  for (const [ax, ay, bx, by] of [
    [TORREON[0], TORREON[3], alta.fp[0] - 0.09, alta.fp[3] + 0.09],
    [TORREON[2], TORREON[3], alta.fp[2] + 0.09, alta.fp[3] + 0.09],
    [TORREON[0], TORREON[1], alta.fp[0] - 0.09, alta.fp[1] - 0.09],
    [TORREON[2], TORREON[1], alta.fp[2] + 0.09, alta.fp[1] - 0.09],
  ]) {
    for (let k = 1; k < 9; k += 1) {
      const t = k / 9;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      const z = cimaGrande + 0.2 - t * (cimaGrande + 0.2 - alta.z1 - 0.02) - Math.sin(Math.PI * t) * 0.05;
      out.push(B(x - 0.009, y - 0.009, z - 0.018, x + 0.009, y + 0.009, z, k % 2 ? FAROL : PAPEL, G));
    }
  }
  // La barca, en el agua de la izquierda: el casco, los bancos, la pértiga y su farol
  {
    const x0 = 0.3;
    const y0 = 1.5;
    out.push(B(x0, y0, AGUA_Z - 0.01, x0 + 0.34, y0 + 0.11, AGUA_Z + 0.03, MADERA_OSCURA));
    out.push(B(x0 + 0.02, y0 + 0.015, AGUA_Z + 0.006, x0 + 0.32, y0 + 0.095, AGUA_Z + 0.03, MADERA));
    out.push(B(x0 - 0.03, y0 + 0.02, AGUA_Z + 0.01, x0, y0 + 0.09, AGUA_Z + 0.05, MADERA_OSCURA), B(x0 + 0.34, y0 + 0.02, AGUA_Z + 0.01, x0 + 0.37, y0 + 0.09, AGUA_Z + 0.05, MADERA_OSCURA));
    for (const x of [x0 + 0.08, x0 + 0.22]) out.push(B(x, y0 + 0.012, AGUA_Z + 0.03, x + 0.03, y0 + 0.098, AGUA_Z + 0.04, MADERA_CLARA, P));
    out.push(B(x0 + 0.3, y0 + 0.05, AGUA_Z + 0.03, x0 + 0.308, y0 + 0.058, AGUA_Z + 0.2, MADERA_OSCURA, P), B(x0 + 0.3, y0 + 0.054, AGUA_Z + 0.192, x0 + 0.36, y0 + 0.058, AGUA_Z + 0.2, MADERA_OSCURA, P));
    farolillo(out, x0 + 0.354, y0 + 0.056, AGUA_Z + 0.192, 0.016, 0.036, FAROL);
  }
  // Las luces que flotan en el agua, cada una en su barquito de papel
  for (let k = 0; k < 14; k += 1) {
    const x = 0.1 + hash(k, 90) * 1.8;
    const y = 1.18 + hash(k, 91) * 0.54;
    if (x > 0.84 && x < 1.2) continue;
    out.push(B(x - 0.016, y - 0.012, AGUA_Z, x + 0.016, y + 0.012, AGUA_Z + 0.006, PAPEL, P), B(x - 0.008, y - 0.008, AGUA_Z + 0.006, x + 0.008, y + 0.008, AGUA_Z + 0.022, k % 3 ? FAROL : PAPEL, G));
  }
  return out;
}

/** Los tres cuerpos del risco, un poco más claros al subir. */
function k3(z) {
  return shade(PIEDRA, z < 0.2 ? 0.9 : z < 0.3 ? 0.96 : 1);
}
