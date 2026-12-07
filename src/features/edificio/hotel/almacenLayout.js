// El Almacén del Puerto (encargo de Francisco del 9-11-2026: la Lonja pasa a ser un gran almacén de muebles en 3D).
// Aquí está el plano, sin dibujo: las medidas de la nave, los pasillos por los que se anda, dónde está cada expositor y qué
// mueble enseña, y las rutas de un sitio a otro. Lo usan la escena (`almacen3d.js`) y los mandos (`AlmacenVista.jsx`).
// Mundo de la app, como en la recepción: x a lo ancho, y a lo hondo (de la pared del fondo, y = 0, a la entrada), z arriba.
import { catalogItem, zonaOf } from '../catalog';
import { TIENDA, precioDe } from '../economy';
import { shapeOf } from '../furniture';

/** Ancho, hondo y alto de la nave. */
export const AW = 18;
export const AD = 26;
export const AH = 6;
/** Ojos de quien recorre el almacén. */
export const EYE = 2.0;

// ── Por dónde se anda: una red de pasillos (tramos rectos entre nudos) ──
// Pasillo izquierdo (x = 4,2), central (x = 11) y derecho (x = 15,5); el cruce de delante (y = 20,6) y el del fondo (y = 4,2).
// Desde la 1.101, el cruce del fondo sigue por el paso de la pared derecha hasta las habitaciones, y el pasillo 4 las recorre.
export const NODOS = {
  entrada: [15.5, 23.6],
  fr: [15.5, 20.6],
  fc: [11, 20.6],
  fl: [4.2, 20.6],
  caja: [4.2, 21.6],
  br: [15.5, 4.2],
  bc: [11, 4.2],
  bl: [4.2, 4.2],
  hab: [23.5, 4.2],
  // 2.ª ampliación · El pasillo 4 sigue hasta el fondo de la sala, entre las habitaciones cerradas
  // 1.222 · y, con las dos habitaciones del fondo, un poco más
  hf: [23.5, 27.1],
  // 1.176 · El Gabinete de las Miniaturas: desde el centro de la placita (`pz`, en el pasillo 4) se cruza su puerta hasta
  // `gp`, y dentro se da la vuelta a la vitrina grande del centro (`g1` a `g4`)
  pz: [23.5, 17.1],
  gp: [30.8, 17.1],
  g1: [30.8, 14.9],
  g2: [35.8, 14.9],
  g3: [35.8, 19.3],
  g4: [30.8, 19.3],
  // 2.ª ampliación (10-11-2026) · Las escaleras mecánicas, junto a la pared derecha nada más entrar (la tercera cifra es
  // la altura del suelo: 0 en la nave, BAJO.z en la planta de abajo). La de bajada va hacia el fondo; la de subida, al lado,
  // hacia la entrada. Cada una con los dos tramos planos del peine y la rampa entre ellos.
  eb: [16.52, 20.35, 0],
  eb1: [16.52, 19.15, 0],
  eb2: [16.52, 11.25, -4.6],
  ebp: [16.52, 10.05, -4.6],
  esp: [17.48, 10.05, -4.6],
  es2: [17.48, 11.25, -4.6],
  es1: [17.48, 19.15, 0],
  es: [17.48, 20.35, 0],
  // La planta de abajo: el pie de las escaleras, el cruce de delante de ellas (y = 9), el pasillo central (x = 11,5), el
  // izquierdo (x = 5) y los cruces del fondo (y = 3,6) y de delante (y = 22,6)
  pie: [17.0, 9.0, -4.6],
  m2: [11.5, 9.0, -4.6],
  m1: [5.0, 9.0, -4.6],
  n2: [11.5, 3.6, -4.6],
  n1: [5.0, 3.6, -4.6],
  n3: [16.2, 3.6, -4.6],
  s2: [11.5, 22.6, -4.6],
  s1: [5.0, 22.6, -4.6],
  s3: [15.6, 22.6, -4.6],
};
export const TRAMOS = [
  ['entrada', 'fr'],
  ['fr', 'fc'],
  ['fc', 'fl'],
  ['fl', 'caja'],
  ['fl', 'bl'],
  ['fc', 'bc'],
  ['fr', 'br'],
  ['bl', 'bc'],
  ['bc', 'br'],
  ['br', 'hab'],
  ['hab', 'pz'],
  ['pz', 'hf'],
  // 1.176 · El Gabinete de las Miniaturas
  ['pz', 'gp'],
  ['gp', 'g1'],
  ['g1', 'g2'],
  ['g2', 'g3'],
  ['g3', 'g4'],
  ['g4', 'gp'],
  // Las escaleras mecánicas: solo en su sentido (la tercera cosa del tramo), y en ellas no se para nadie
  ['fr', 'eb'],
  ['eb', 'eb1', 'mec'],
  ['eb1', 'eb2', 'mec'],
  ['eb2', 'ebp', 'mec'],
  ['ebp', 'pie'],
  ['pie', 'esp'],
  ['esp', 'es2', 'mec'],
  ['es2', 'es1', 'mec'],
  ['es1', 'es', 'mec'],
  ['es', 'fr'],
  // La planta de abajo
  ['pie', 'm2'],
  ['m2', 'm1'],
  ['m2', 'n2'],
  ['m2', 's2'],
  ['m1', 'n1'],
  ['m1', 's1'],
  ['n1', 'n2'],
  ['n2', 'n3'],
  ['s1', 's2'],
  ['s2', 's3'],
];

/** La planta de abajo (la de ropa, 2.ª ampliación): su suelo está en z = `z` y su techo, `alto` más arriba, bajo la losa. */
export const BAJO = { z: -4.6, alto: 4.2 };
/**
 * Las escaleras mecánicas: el hueco de la losa (de x0 a x1 y de y0 a y1), el ancho de cada una (`baja`, `sube`) y dónde
 * empieza y acaba la rampa (`ya` arriba, `yb` abajo; entre el borde del hueco y la rampa, el tramo plano del peine).
 */
export const ESCALERA = { x0: 16.0, x1: AW, y0: 10.45, y1: 19.75, baja: [16.08, 16.96], sube: [17.04, 17.92], ya: 19.15, yb: 11.25 };
/** La altura del suelo en un punto de la escalera (o del suelo de su planta, fuera de ella). */
export function zEscalera(y) {
  if (y >= ESCALERA.ya) return 0;
  if (y <= ESCALERA.yb) return BAJO.z;
  return (BAJO.z * (ESCALERA.ya - y)) / (ESCALERA.ya - ESCALERA.yb);
}
/** La planta de un punto por su altura: 0 (la nave y las habitaciones) o BAJO.z (la de abajo). */
export const plantaDe = (z = 0) => (z < BAJO.z / 2 ? BAJO.z : 0);
const zDe = (id) => NODOS[id][2] ?? 0;

/**
 * 1.176 · De qué lado de las paredes cae un punto: 0, la nave; 1, la sala de las habitaciones (pasada la pared derecha); 2, el
 * Gabinete de las Miniaturas (pasada la pared del fondo de la sala).
 */
export const ladoDeX = (x) => (x < AW ? 0 : x < HAB.x1 ? 1 : 2);

/**
 * El punto de la red más cercano a (x, y) en la planta de la altura `z`: { x, y, z, tramo } (tramo = índice en TRAMOS). Solo
 * cuentan los tramos que tocan el lado del punto (`ladoDeX`): en la nave, sus pasillos y el paso; en las habitaciones, el
 * paso, el pasillo 4 y la puerta del Gabinete; y en el Gabinete, su puerta y su vuelta. Así no se cruza una pared. En las
 * escaleras mecánicas no se para: nunca son el punto más cercano.
 */
export function onNet(x, y, z = 0) {
  let best = null;
  const lado = ladoDeX(x);
  const planta = plantaDe(z);
  TRAMOS.forEach(([a, b, mec], k) => {
    if (mec || plantaDe(zDe(a)) !== planta || plantaDe(zDe(b)) !== planta) return;
    if (ladoDeX(NODOS[a][0]) !== lado && ladoDeX(NODOS[b][0]) !== lado) return;
    const [ax, ay] = NODOS[a];
    const [bx, by] = NODOS[b];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const px = ax + dx * t;
    const py = ay + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (!best || d < best.d) best = { x: px, y: py, tramo: k, d };
  });
  return { x: best.x, y: best.y, z: planta, tramo: best.tramo };
}

/**
 * La ruta por los pasillos de `from` a `to` (puntos ya sobre la red, con su tramo): la lista de puntos [x, y, z, mec] por
 * los que se pasa, sin el de salida (`mec`: se llega a ese punto en escalera mecánica). Dijkstra sobre los nudos, con los
 * dos puntos colgados de los extremos de su tramo; las escaleras mecánicas, solo en su sentido.
 */
export function route(from, to) {
  if (from.tramo === to.tramo) return [[to.x, to.y, to.z ?? 0, false]];
  const dist = new Map();
  const prev = new Map();
  const edges = new Map();
  const mecs = new Set();
  const link = (a, b, w, mec = false) => {
    if (!edges.has(a)) edges.set(a, []);
    if (!edges.has(b)) edges.set(b, []);
    edges.get(a).push([b, w]);
    if (mec) mecs.add(`${a}>${b}`);
    else edges.get(b).push([a, w]);
  };
  const at = (id) => (id === '@from' ? [from.x, from.y, from.z ?? 0] : id === '@to' ? [to.x, to.y, to.z ?? 0] : [NODOS[id][0], NODOS[id][1], zDe(id)]);
  const len = (a, b) => Math.hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1], at(a)[2] - at(b)[2]);
  TRAMOS.forEach(([a, b, mec], k) => {
    if (mec) {
      link(a, b, len(a, b), true);
      return;
    }
    if (k === from.tramo || k === to.tramo) {
      if (k === from.tramo) {
        link('@from', a, len('@from', a));
        link('@from', b, len('@from', b));
      }
      if (k === to.tramo) {
        link('@to', a, len('@to', a));
        link('@to', b, len('@to', b));
      }
    } else link(a, b, len(a, b));
  });
  const queue = new Set(edges.keys());
  for (const id of queue) dist.set(id, Infinity);
  dist.set('@from', 0);
  while (queue.size) {
    let u = null;
    for (const id of queue) if (u === null || dist.get(id) < dist.get(u)) u = id;
    queue.delete(u);
    if (u === '@to') break;
    for (const [v, w] of edges.get(u) ?? []) {
      const nd = dist.get(u) + w;
      if (nd < dist.get(v)) {
        dist.set(v, nd);
        prev.set(v, u);
      }
    }
  }
  const path = [];
  for (let id = '@to'; id && id !== '@from'; id = prev.get(id)) path.unshift([...at(id), mecs.has(`${prev.get(id)}>${id}`)]);
  return path;
}

// ── Lo que hay en la nave ──
/** La isla entre el pasillo izquierdo y el central: espina baja en x = 7,5 y expositores a cada lado. */
export const ISLA = { x0: 5.3, x1: 9.9, y0: 5.8, y1: 19.4, espina: [7.45, 7.75], alto: 1.5 };
/** El muro de exposición, entre el pasillo central y el derecho: lo de pared, colgado en su cara oeste. */
export const MURO = { x0: 13.0, x1: 13.3, y0: 6.0, y1: 19.2, alto: 4.1 };
/** Los ambientes montados, contra la pared izquierda. */
export const AMBIENTES = [
  { id: 'amb-lectura', nombre: 'Rincón de lectura montado', y0: 6.0, y1: 12.2, alfombra: [86, 112, 142] },
  { id: 'amb-salon', nombre: 'Salón montado', y0: 13.0, y1: 19.4, alfombra: [184, 98, 70] },
];
/** Las estanterías de autoservicio del fondo, con los paquetes planos, y el muelle de carga (lleva al mercadillo). */
export const RACKS = { x0: 1.6, x1: 14.6, y0: 0.35, y1: 1.95, niveles: [0.15, 1.45, 2.75, 4.05] };
export const MUELLE = { x0: 15.4, x1: 17.6, alto: 3.5 };
/** La caja: el mostrador con su cajero, contra la pared de delante, a la izquierda. */
export const CAJA = { x0: 1.4, x1: 7.0, y0: 23.5, y1: 24.3, cajero: [4.2, 25.1] };
/** El directorio, junto a la entrada. */
export const DIRECTORIO = { x: 13.2, y: 22.0 };
/** 1.218 · El muestrario de paredes: un atril con el libro de muestras, contra la cara este del muro de exposición (mira al pasillo). */
export const MUESTRARIO = { x: 13.75, y: 12.6 };
/** La puerta de cristal de la entrada, en la pared de delante. */
export const PUERTA = { x0: 14.1, x1: 16.9, alto: 3.1 };
/**
 * Las habitaciones (1.101, encargo de Francisco del 9-11-2026): una sala contigua a la nave, a la derecha del cruce del fondo,
 * con habitaciones pequeñas montadas como en una tienda de muebles, abiertas al pasillo 4. La primera es la temática de
 * superhéroes, «Capa y Antifaz», con su rincón especial (el escenario del foco y el mural de la ciudad); a su alrededor,
 * dos normales con muebles de la casa, para que no quede vacía. Se entra por un paso en la pared derecha.
 * 2.ª ampliación (10-11-2026): la sala llega hasta la pared de delante. Primero, las habitaciones con muebles; después, una
 * placita con bancos y macetas; y pasado su arco, el ala nueva: cuatro habitaciones cerradas con una cortina de terciopelo
 * hasta que lleguen muebles (`cerrada`). No enseñan nada ni se entra en ellas.
 * 1.149 (encargo de Francisco del 26-11-2026): llegan los muebles y se abren las cuatro, cada una montada con su colección
 * (`tema`: su suelo, su papel, su friso y su luz): Lumbre y Lana, Cristal y Helecho, Buhardilla de Octubre y, al fondo a la
 * derecha, Medianoche, la colección premium (con la cortina recogida a los lados, como un estreno).
 * 1.222 (Francisco, 7-12-2026: «Alargar el ala») · La sala crece hacia la entrada y al fondo del pasillo 4 se abren dos más, una a cada
 * lado: El rincón de la abuela (junto a la pared de la nave) y el Estudio del escritor (junto a la del fondo de la sala).
 */
export const HAB = { x0: AW, x1: 29.5, y0: 0.85, y1: 28.5 };
export const PASO = { y0: 3.0, y1: 5.4, alto: 3.4 };
export const HABITACIONES = [
  { id: 'hab-estudio', nombre: 'Estudio con vistas', x0: AW, x1: 22.2, y0: 5.4, y1: 10.2, alto: 2.8, suelo: [150, 98, 60], papel: [222, 206, 170], raya: [196, 172, 128] },
  { id: 'hab-salita', nombre: 'Dormitorio azul', x0: AW, x1: 22.2, y0: 10.2, y1: 15.6, alto: 2.8, suelo: [86, 112, 142], papel: [200, 214, 196], raya: [140, 162, 128] },
  { id: 'hab-heroes', nombre: 'Capa y Antifaz', x0: 24.8, x1: 29.5, y0: 5.4, y1: 15.6, alto: 3.6, suelo: [44, 50, 92], papel: [40, 46, 86], raya: [62, 70, 120], heroes: true },
  // El ala nueva, pasada la placita (1.149): las cuatro colecciones, cada una con su suelo, su papel y su friso. Medianoche
  // conserva su cortina de terciopelo, recogida a los lados (`tela`)
  { id: 'hab-lumbre', nombre: 'Lumbre y Lana', tema: 'lumbre', x0: AW, x1: 22.2, y0: 18.6, y1: 21.9, alto: 3.4, suelo: [118, 74, 48], papel: [116, 44, 42], raya: [168, 112, 84], friso: [86, 50, 38], trim: [96, 60, 40] },
  { id: 'hab-invernadero', nombre: 'Cristal y Helecho', tema: 'invernadero', x0: AW, x1: 22.2, y0: 21.9, y1: 25.2, alto: 3.4, suelo: [184, 98, 70], papel: [190, 210, 184], raya: [236, 234, 222], friso: [228, 224, 212], trim: [228, 224, 212] },
  { id: 'hab-octubre', nombre: 'Buhardilla de Octubre', tema: 'octubre', x0: 24.8, x1: 29.5, y0: 18.6, y1: 21.9, alto: 3.4, suelo: [196, 150, 102], papel: [212, 168, 90], raya: [176, 84, 52], friso: [168, 120, 78], trim: [176, 128, 84] },
  { id: 'hab-medianoche', nombre: 'Medianoche', tema: 'medianoche', premium: true, x0: 24.8, x1: 29.5, y0: 21.9, y1: 25.2, alto: 3.4, suelo: [74, 46, 34], papel: [68, 38, 70], raya: [222, 180, 86], friso: [50, 32, 30], trim: [60, 38, 32], tela: [92, 40, 104] },
  // 1.222 · Las dos del fondo: papel rosa palo con ramitos y friso blanco en la de la abuela; verde inglés con filete dorado y
  // friso de nogal en la del escritor
  { id: 'hab-abuela', nombre: 'El rincón de la abuela', tema: 'abuela', x0: AW, x1: 22.2, y0: 25.2, y1: 28.5, alto: 3.4, suelo: [168, 120, 80], papel: [226, 196, 188], raya: [156, 112, 130], friso: [222, 212, 190], trim: [176, 140, 104] },
  { id: 'hab-escritor', nombre: 'Estudio del escritor', tema: 'escritor', x0: 24.8, x1: 29.5, y0: 25.2, y1: 28.5, alto: 3.4, suelo: [112, 76, 50], papel: [52, 86, 68], raya: [200, 164, 96], friso: [96, 62, 42], trim: [88, 58, 40] },
];
/** La placita entre las habitaciones con muebles y el ala nueva: suelo de baldosa, bancos, macetas y una lámpara de araña. */
export const PLAZA = { y0: 15.6, y1: 18.6, cx: 23.5, cy: 17.1 };
/**
 * 1.176 · El Gabinete de las Miniaturas (Francisco, 29-11-2026: «una zona muy señorial que sea donde se ven los expositores y se
 * puedan comprar en el almacen y puedas ver todas las miniaturas puestas»; aprobó el plan con «Sí, así»). Una sala de
 * coleccionista pasada la pared del fondo de la sala, con su puerta de dos hojas en arco desde la placita (`puerta`: de y0 a y1,
 * recta hasta `alto` y con medio punto encima). En el centro, la vitrina grande (`urna`) con todas las miniaturas acabadas (desde la 1.177, cinco: más larga, sin tocar el paseo de alrededor).
 */
export const GABINETE = {
  x0: HAB.x1,
  x1: 37.5,
  y0: 13.2,
  y1: 21.0,
  alto: 4.6,
  puerta: { y0: 16.35, y1: 17.85, alto: 2.5 },
  urna: { x0: 32.55, x1: 34.05, y0: 15.3, y1: 18.9 },
};
/** ¿Cae (a lo largo de la pared, a la altura `b`) en el hueco de la puerta del Gabinete? */
export function enPuertaGabinete(y, b = 0) {
  const { y0, y1, alto } = GABINETE.puerta;
  const r = (y1 - y0) / 2;
  const cy = (y0 + y1) / 2;
  if (Math.abs(y - cy) >= r) return false;
  return b < alto || Math.hypot(y - cy, b - alto) < r;
}

/** Las habitaciones que ya se pueden ver (las cerradas esperan muebles). */
export const ABIERTAS = HABITACIONES.filter((h) => !h.cerrada);
/** El frente de una habitación (la cara que da al pasillo 4): donde va la cortina de las cerradas. */
export const frenteDe = (h) => (h.x0 === AW ? h.x1 : h.x0);
/** El rincón especial de la habitación de superhéroes: un escenario redondo con el foco, el maniquí y el mural de la ciudad. */
export const RINCON = { x: 28.0, y: 14.0, r: 1.25 };
/**
 * El probador (1.102; desde la 2.ª ampliación, abajo, en la planta de ropa, contra la pared del fondo): un espejo grande con
 * marco de latón (`espejo`: de x0 a x1 y de z0 a z1, contada desde el suelo) y tres cabinas con cortina (`cabinas`: de x0
 * a x1, hondas hasta `fondo`), con la pared en y = `y0` y el suelo en z = `z`. `mira`: dónde se para quien va al espejo,
 * en el pasillo del fondo de la planta.
 */
export const PROBADOR = { y0: 0, z: BAJO.z, espejo: { x0: 13.1, x1: 15.5, z0: 0.12, z1: 2.62 }, cabinas: [[6.2, 8.1], [8.3, 10.2], [10.4, 12.3]], fondo: 1.75, mira: [14.3, 3.6] };
/**
 * ¿Se puede andar (o tocar el suelo) en este punto de la planta de la altura `z`? En la nave, en las habitaciones o en el
 * Gabinete (1.176: menos en su pared con la sala, salvo por la puerta, y bajo la vitrina del centro); abajo, en toda la planta
 * menos bajo las escaleras mecánicas.
 */
const enGabinete = (x, y) => {
  const G = GABINETE;
  if (x < G.x0 - 0.15 || x >= G.x1 || y <= G.y0 || y >= G.y1) return false;
  if (x < G.x0 + 0.15) return enPuertaGabinete(y);
  const u = G.urna;
  return !(x > u.x0 - 0.1 && x < u.x1 + 0.1 && y > u.y0 - 0.1 && y < u.y1 + 0.1);
};
const enSala = (x, y) => x >= AW && x < HAB.x1 && y > HAB.y0 && y < HAB.y1 && (x < HAB.x1 - 0.15 || y <= GABINETE.y0 || y >= GABINETE.y1 || enPuertaGabinete(y));
export const dentro = (x, y, z = 0) =>
  plantaDe(z) === BAJO.z
    ? x > 0 && x < AW && y > 0 && y < AD && !(x > ESCALERA.x0 - 0.1 && y > ESCALERA.y0 && y < ESCALERA.y1)
    : (x > 0 && x < AW && y > 0 && y < AD) || enSala(x, y) || enGabinete(x, y);

/** Dónde se empieza: recién entrado, mirando hacia el fondo (desde la 2.ª ampliación, con las escaleras mecánicas a la vista, a la derecha). */
export const INICIO = { x: 15.5, y: 23.6, yaw: Math.PI - 0.15 };

/** Las secciones del directorio. Cada expositor dice en cuál está. */
export const SECCIONES = [
  { id: 'lectura', nombre: 'Rincón de lectura', donde: 'Pasillo 1' },
  { id: 'salon', nombre: 'Salón y estudio', donde: 'Pasillo 2' },
  { id: 'paredes', nombre: 'Paredes', donde: 'Pasillo 2, en el muro' },
  { id: 'ambientes', nombre: 'Ambientes montados', donde: 'Pasillo 1, contra la pared' },
  { id: 'heroes', nombre: 'Capa y Antifaz · superhéroes', donde: 'Pasillo 4, las habitaciones' },
  { id: 'habitaciones', nombre: 'Habitaciones montadas', donde: 'Pasillo 4, las habitaciones' },
  // 1.200 · La cama, rehecha, en la que era la salita
  { id: 'dormitorio', nombre: 'Dormitorio', donde: 'Pasillo 4, las habitaciones' },
  // 1.149 · Las colecciones del ala nueva
  { id: 'lumbre', nombre: 'Lumbre y Lana · junto al fuego', donde: 'Pasillo 4, el ala nueva' },
  { id: 'invernadero', nombre: 'Cristal y Helecho · el invernadero', donde: 'Pasillo 4, el ala nueva' },
  { id: 'octubre', nombre: 'Buhardilla de Octubre · el otoño', donde: 'Pasillo 4, el ala nueva' },
  { id: 'medianoche', nombre: 'Medianoche · colección premium', donde: 'Pasillo 4, el ala nueva' },
  // 1.222 · Las dos del fondo
  { id: 'abuela', nombre: 'El rincón de la abuela', donde: 'Pasillo 4, al fondo' },
  { id: 'escritor', nombre: 'Estudio del escritor', donde: 'Pasillo 4, al fondo' },
  // 1.219 · Las que pueden ser tu estantería o tu mesita
  { id: 'autor', nombre: 'Estanterías y mesitas de autor', donde: 'Pasillos 1 a 3' },
  // 1.176 · Los expositores de las miniaturas, en su sala
  { id: 'gabinete', nombre: 'Gabinete de las Miniaturas', donde: 'Pasillo 4, la placita' },
];
/** Las secciones que repiten muebles de otras, montados como en casa: no salen en el directorio ni son su expositor principal. */
export const DE_PASO = new Set(['ambientes', 'habitaciones']);

// Cada expositor: el mueble y su tono, el centro de su planta (x, y), hacia dónde mira su frente (n) y su zona de carga.
// Lo de suelo va en una tarima baja; lo de pared, colgado (pared: true, el centro es el punto del muro).
const E = (id, tono, x, y, n, zona, extra = {}) => ({ id, tono, x, y, n, zona, ...extra });
const OESTE = [-1, 0];
const ESTE = [1, 0];
const SUR = [0, 1];
const BASE = [
  // Pasillo 1 (cara oeste de la isla): el rincón de lectura y el muestrario de sillones
  E('sillon', 0, 6.35, 7.2, OESTE, 'isla', { seccion: 'lectura' }),
  E('lampara-pie', 0, 6.85, 9.6, OESTE, 'isla', { seccion: 'lectura' }),
  E('estanteria', 0, 6.85, 11.6, OESTE, 'isla', { seccion: 'lectura' }),
  // 1.219 · Donde había otros dos tonos del sillón, dos de las estanterías de autor; enfrente (pasillo 2), sus mesitas
  E('libreria-nogal', 0, 6.85, 14.4, OESTE, 'isla', { seccion: 'autor' }),
  E('estanteria-arco', 0, 6.85, 17.2, OESTE, 'isla', { seccion: 'autor' }),
  // Pasillo 2 (cara este de la isla): salón y estudio
  E('mesa', 0, 8.85, 7.2, ESTE, 'isla', { seccion: 'salon' }),
  E('mesa-baja', 0, 8.35, 9.9, ESTE, 'isla', { seccion: 'salon' }),
  E('escritorio', 0, 8.35, 12.3, ESTE, 'isla', { seccion: 'salon' }),
  E('velador-marmol', 0, 8.35, 14.9, ESTE, 'isla', { seccion: 'autor' }),
  E('mesita-costura', 0, 8.35, 17.4, ESTE, 'isla', { seccion: 'autor' }),
  // 1.219 · La cara este del muro (pasillo 3), a los lados del muestrario: las dos parejas de otros mundos, la de anime y la de
  // fantasía, cada estantería con su mesita al lado
  E('estanteria-santuario', 0, MURO.x1 + 0.7, 7.5, ESTE, 'mundos', { seccion: 'autor' }),
  E('kotatsu', 0, MURO.x1 + 0.7, 10.0, ESTE, 'mundos', { seccion: 'autor' }),
  E('mesa-raices', 0, MURO.x1 + 0.7, 15.3, ESTE, 'mundos', { seccion: 'autor' }),
  E('libreria-bosque', 0, MURO.x1 + 0.7, 17.8, ESTE, 'mundos', { seccion: 'autor' }),
  // El muro de exposición, cara oeste (se ve desde el pasillo 2): lo de pared
  E('cuadro', 0, MURO.x0, 7.4, OESTE, 'muro', { seccion: 'paredes', pared: true }),
  E('mapa', 0, MURO.x0, 9.8, OESTE, 'muro', { seccion: 'paredes', pared: true }),
  E('reloj', 0, MURO.x0, 11.6, OESTE, 'muro', { seccion: 'paredes', pared: true }),
  E('tapiz', 0, MURO.x0, 13.5, OESTE, 'muro', { seccion: 'paredes', pared: true }),
  E('espejo', 0, MURO.x0, 15.3, OESTE, 'muro', { seccion: 'paredes', pared: true }),
  E('estante-pared', 0, MURO.x0, 17.4, OESTE, 'muro', { seccion: 'paredes', pared: true }),
  // La pared de la derecha (se ve desde el pasillo 3): la ventana y la guirnalda, que piden pared grande
  E('ventana', 0, AW, 9.0, OESTE, 'derecha', { seccion: 'paredes', pared: true }),
  E('guirnalda', 0, AW, 13.6, OESTE, 'derecha', { seccion: 'paredes', pared: true }),
  E('ventana', 1, AW, 17.6, OESTE, 'derecha', { seccion: 'paredes', pared: true, muestra: true }),
  // Los ambientes montados, contra la pared izquierda: los mismos muebles en otros tonos, puestos como en casa
  E('estanteria', 2, 0.55, 7.6, ESTE, 'ambientes', { seccion: 'ambientes' }),
  E('sillon', 3, 1.75, 9.6, ESTE, 'ambientes', { seccion: 'ambientes' }),
  E('lampara-pie', 1, 0.75, 11.3, ESTE, 'ambientes', { seccion: 'ambientes' }),
  E('cuadro', 1, 0, 9.6, ESTE, 'ambientes', { seccion: 'ambientes', pared: true }),
  E('mesa-baja', 2, 2.0, 16.2, ESTE, 'ambientes', { seccion: 'ambientes' }),
  E('sillon', 4, 1.15, 14.3, SUR, 'ambientes', { seccion: 'ambientes' }),
  E('escritorio', 1, 0.55, 18.3, ESTE, 'ambientes', { seccion: 'ambientes' }),
  E('ventana', 2, 0, 16.2, ESTE, 'ambientes', { seccion: 'ambientes', pared: true }),
  E('reloj', 1, 0, 13.4, ESTE, 'ambientes', { seccion: 'ambientes', pared: true }),
  // Las habitaciones (1.101). Capa y Antifaz, contra la pared del fondo de la sala: lo que se vende de la colección
  E('estanteria-comics', 0, 28.8, 7.0, OESTE, 'habitaciones', { seccion: 'heroes' }),
  E('sillon-capa', 0, 27.7, 10.2, OESTE, 'habitaciones', { seccion: 'heroes' }),
  E('cartel-vinetas', 0, HAB.x1, 10.2, OESTE, 'habitaciones', { seccion: 'heroes', pared: true }),
  E('neon-rayo', 0, 26.6, 5.5, SUR, 'habitaciones', { seccion: 'heroes', pared: true }),
  // Su rincón especial: en el escenario, el maniquí y el foco que apunta al mural
  E('maniqui-capa', 0, 28.3, 13.1, OESTE, 'habitaciones', { seccion: 'heroes', sobre: 0.16 }),
  E('foco-heroe', 0, 27.3, 14.6, ESTE, 'habitaciones', { seccion: 'heroes', sobre: 0.16 }),
  // El estudio con vistas y la salita de tarde: muebles de la casa en otros tonos, puestos como en casa
  E('estanteria', 1, 18.6, 6.6, ESTE, 'habitaciones', { seccion: 'habitaciones' }),
  E('escritorio', 0, 18.7, 8.9, ESTE, 'habitaciones', { seccion: 'habitaciones' }),
  E('lampara-pie', 2, 20.4, 9.5, ESTE, 'habitaciones', { seccion: 'habitaciones' }),
  E('mapa', 1, AW, 8.9, ESTE, 'habitaciones', { seccion: 'habitaciones', pared: true }),
  E('reloj', 2, 20.6, 5.5, SUR, 'habitaciones', { seccion: 'habitaciones', pared: true }),
  // 1.200 · La salita pasa a ser el dormitorio azul: la cama rehecha, con el cabecero contra la pared y los pies hacia el pasillo
  E('cama', 3, 20.05, 12.9, ESTE, 'habitaciones', { seccion: 'dormitorio' }),
  E('lampara-pie', 0, 18.5, 10.85, ESTE, 'habitaciones', { seccion: 'habitaciones' }),
  E('cuadro', 2, AW, 12.9, ESTE, 'habitaciones', { seccion: 'habitaciones', pared: true }),
  E('ventana', 1, 20.2, 15.6, [0, -1], 'habitaciones', { seccion: 'habitaciones', pared: true }),
  // 1.149 · El ala nueva, montada como en casa (sin tarimas: `sobre` es la altura del suelo o de la alfombra)
  // Lumbre y Lana: la chimenea contra el fondo, la alfombra delante, el butacón junto al fuego y la lámina en el tabique
  E('alfombra-escocesa', 0, 20.3, 20.4, ESTE, 'alanueva', { seccion: 'lumbre', sobre: 0.005 }),
  E('hogar-ladrillo', 0, 18.56, 20.25, ESTE, 'alanueva', { seccion: 'lumbre', sobre: 0 }),
  E('orejero', 0, 19.8, 19.35, [0.6, 0.8], 'alanueva', { seccion: 'lumbre', sobre: 0.05 }),
  E('lenero', 0, 21.55, 21.3, [-0.6, -0.8], 'alanueva', { seccion: 'lumbre', sobre: 0 }),
  E('lamina-nevada', 0, 19.9, 21.8, [0, -1], 'alanueva', { seccion: 'lumbre', pared: true }),
  // Cristal y Helecho: el ventanal con el banco debajo, el limonero en la esquina, la escalera de macetas y el farol
  E('ventanal-invernadero', 0, AW, 23.75, ESTE, 'alanueva', { seccion: 'invernadero', pared: true }),
  E('banco-forja', 0, 18.68, 23.75, ESTE, 'alanueva', { seccion: 'invernadero', sobre: 0 }),
  E('limonero', 0, 18.62, 22.42, ESTE, 'alanueva', { seccion: 'invernadero', sobre: 0 }),
  E('escalera-macetas', 0, 20.55, 22.45, SUR, 'alanueva', { seccion: 'invernadero', sobre: 0 }),
  E('lampara-jaula', 0, 21.0, 24.62, ESTE, 'alanueva', { seccion: 'invernadero', sobre: 0 }),
  // Buhardilla de Octubre: el nido de lectura contra el fondo con la guirnalda encima, la seta, las mantas y las calabazas
  E('nido-lectura', 0, 28.45, 20.3, OESTE, 'alanueva', { seccion: 'octubre', sobre: 0 }),
  E('guirnalda-hojas', 0, HAB.x1, 20.3, OESTE, 'alanueva', { seccion: 'octubre', pared: true }),
  E('lampara-seta', 0, 28.95, 18.98, OESTE, 'alanueva', { seccion: 'octubre', sobre: 0 }),
  E('escalera-mantas', 0, 27.1, 19.12, SUR, 'alanueva', { seccion: 'octubre', sobre: 0 }),
  E('calabazas', 0, 27.0, 21.36, OESTE, 'alanueva', { seccion: 'octubre', sobre: 0 }),
  // Medianoche: el chéster bajo la vidriera, la biblioteca contra el tabique, el candelabro y el globo celeste
  E('vidriera-luna', 0, HAB.x1, 23.6, OESTE, 'alanueva', { seccion: 'medianoche', pared: true }),
  E('chester-terciopelo', 0, 28.45, 23.6, OESTE, 'alanueva', { seccion: 'medianoche', sobre: 0.02 }),
  E('biblioteca-escalera', 0, 25.95, 22.5, SUR, 'alanueva', { seccion: 'medianoche', sobre: 0 }),
  E('candelabro-pie', 0, 27.05, 22.46, OESTE, 'alanueva', { seccion: 'medianoche', sobre: 0.02 }),
  E('globo-celeste', 0, 25.65, 24.6, OESTE, 'alanueva', { seccion: 'medianoche', sobre: 0.02 }),
  // 1.222 · El rincón de la abuela: el aparador contra el fondo con la radio encima, la mecedora en la esquina con el reloj de
  // cuco en la pared de al lado, y el costurero abierto junto al tabique
  E('aparador-puntillas', 0, 18.56, 26.35, ESTE, 'alanueva', { seccion: 'abuela', sobre: 0 }),
  E('radio', 0, 18.56, 25.85, ESTE, 'alanueva', { seccion: 'abuela', sobre: 1.4, encima: true }),
  E('reloj-cuco', 0, 21.25, HAB.y1, [0, -1], 'alanueva', { seccion: 'abuela', pared: true }),
  E('mecedora', 0, 19.75, 27.62, [0.7, -0.7], 'alanueva', { seccion: 'abuela', sobre: 0.02 }),
  E('costurero', 0, 19.75, 25.8, [0.8, 0.6], 'alanueva', { seccion: 'abuela', sobre: 0 }),
  // El estudio del escritor: el secreter contra el fondo con la máquina y la lámpara encima, la papelera al lado y el corcho
  // de ideas en la pared de la entrada
  E('secreter-persiana', 0, 28.94, 26.35, OESTE, 'alanueva', { seccion: 'escritor', sobre: 0 }),
  E('maquina-escribir', 0, 28.94, 26.85, OESTE, 'alanueva', { seccion: 'escritor', sobre: 1.22, encima: true }),
  E('lampara-banquero', 0, 28.94, 25.85, OESTE, 'alanueva', { seccion: 'escritor', sobre: 1.22, encima: true }),
  E('papelera-mimbre', 0, 28.9, 27.9, OESTE, 'alanueva', { seccion: 'escritor', sobre: 0 }),
  E('corcho-ideas', 0, 27.3, HAB.y1, [0, -1], 'alanueva', { seccion: 'escritor', pared: true }),
  // 1.176 · El Gabinete de las Miniaturas: cada expositor en su peana de nogal (`sobre`), con todas las miniaturas acabadas. La
  // vitrina de cristal no se vende (llega gratis con tu primera miniatura): se enseña y su ficha lo dice (`regalo`)
  // La vitrina contra la pared de la izquierda, el aparador al fondo (entre las dos ventanas) y la torre a la derecha
  E('vitrina-miniaturas', 0, 33.3, 13.82, SUR, 'gabinete', { seccion: 'gabinete', sobre: 0.12, regalo: true }),
  E('aparador-miniaturas', 0, 36.88, 17.1, OESTE, 'gabinete', { seccion: 'gabinete', sobre: 0.12 }),
  E('torre-miniaturas', 0, 33.3, 20.38, [0, -1], 'gabinete', { seccion: 'gabinete', sobre: 0.12 }),
];

/** Lo que la tienda vende (los de la tienda del bajo, sin retirados): solo eso se expone (y lo que se enseña de regalo). */
const VENDE = new Set(TIENDA.map((c) => c.id));
export const EXPOSITORES = BASE.filter((e) => (VENDE.has(e.id) || e.regalo) && catalogItem(e.id)?.tonos?.[e.tono]).map((e, i) => ({ ...e, i }));

/** Los muebles a la venta, en el orden del directorio: una ficha por mueble (los tonos se eligen en ella). */
export const ARTICULOS = TIENDA.map((c) => ({
  id: c.id,
  nombre: c.nombre,
  precio: precioDe(c.id),
  zona: zonaOf(c),
  tonos: c.tonos.length,
  expositor: EXPOSITORES.find((e) => e.id === c.id && !e.muestra && !DE_PASO.has(e.seccion))?.i ?? EXPOSITORES.find((e) => e.id === c.id)?.i ?? null,
}));

/** Alto de un mueble (en casillas), sacado de su forma. Lo de pared: lo que mide de alto el dibujo. */
export function altoDe(id) {
  const cat = catalogItem(id);
  let boxes = [];
  try {
    boxes = shapeOf(id, cat.tonos[0]);
  } catch {
    boxes = [];
  }
  if (!boxes.length) return null;
  const z0 = Math.min(...boxes.map((b) => b.b[2]));
  const z1 = Math.max(...boxes.map((b) => b.b[5]));
  return cat.capa === 'pared' ? z1 - z0 : z1;
}

/** Las medidas que enseña la ficha: «2 × 2 casillas, 1,8 de alto» o «2 casillas de pared, 1,6 de alto». */
export function medidasDe(id) {
  const cat = catalogItem(id);
  const h = altoDe(id);
  const alto = h == null ? '' : `, ${h.toFixed(1).replace('.', ',')} de alto`;
  if (cat.capa === 'pared') return `${cat.w} ${cat.w === 1 ? 'casilla' : 'casillas'} de pared${alto}`;
  return `${cat.w} × ${cat.d} casillas de suelo${alto}`;
}

/** Nombres de los tonos del catálogo, para las muestras de la ficha. */
const TONOS = {
  '128,150,112': 'Salvia',
  '184,98,70': 'Terracota',
  '204,158,70': 'Mostaza',
  '86,112,142': 'Azul mar',
  '206,144,140': 'Rosa',
  '232,218,190': 'Crema',
  '150,98,60': 'Madera',
  '190,142,96': 'Madera clara',
  '110,70,46': 'Nogal',
  // 1.219 · Las estanterías y mesitas de autor
  '118,54,40': 'Caoba',
  '166,118,74': 'Roble',
  '232,228,220': 'Mármol blanco',
  '170,190,176': 'Mármol verde',
  '86,82,90': 'Mármol negro',
  '196,204,184': 'Verde agua',
  '222,208,182': 'Hueso',
  '142,160,132': 'Salvia clara',
  '128,82,54': 'Castaño',
  '172,62,60': 'Rojo cereza',
  '64,92,134': 'Añil',
  '98,124,92': 'Té verde',
  '190,58,42': 'Bermellón',
  '58,68,104': 'Azul noche',
  '86,112,92': 'Jade',
  '158,112,70': 'Roble viejo',
  '104,76,66': 'Corteza',
  '186,176,160': 'Abedul',
  '92,138,74': 'Verano',
  '206,116,52': 'Otoño',
  '118,108,178': 'Luz de luna',
  // 1.222 · Las dos colecciones del fondo
  '150,104,70': 'Baquelita',
  '150,170,150': 'Verde botica',
  '176,190,170': 'Verde menta',
  '80,60,46': 'Selva negra',
  '104,52,40': 'Cuero granate',
  '58,50,56': 'Negro',
  '104,150,136': 'Verde turquesa',
  '130,50,46': 'Granate',
  '40,110,70': 'Verde banquero',
  '196,140,52': 'Ámbar',
  '50,80,130': 'Azul cobalto',
  '206,170,110': 'Mimbre',
};
export const nombreTono = (c) => TONOS[c.join(',')] ?? 'Tono';

/** Dónde se pone uno para mirar un expositor de cerca, desde su pasillo: un punto de la red delante de él. */
export function puntoDeMirar(e) {
  const p = onNet(e.x + e.n[0] * 2.4, e.y + e.n[1] * 2.4);
  return p;
}
