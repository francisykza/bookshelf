// El interior del piso en primera persona (piloto, solo en el laboratorio). Este módulo es el único que importa Three.js
// y se carga bajo demanda al cruzar la puerta. No tiene modelos propios: lee las mismas cajas de `furniture.js` y las
// mismas coordenadas, giros y colores del `layout` que dibuja `render.js`, así que lo que mueves en el editor es lo que
// ves aquí. La geometría de cada pieza del catálogo se comparte entre pisos; lo demás (materiales, texturas, luces y el
// lienzo) es de cada montaje y `destroy()` lo libera. Solo se dibuja cuando algo cambia.
import { AdditiveBlending, Sprite, SpriteMaterial, AmbientLight, BackSide, Box3, BoxGeometry, CylinderGeometry, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, HemisphereLight, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, PerspectiveCamera, Plane, PlaneGeometry, PointLight, Raycaster, RepeatWrapping, SRGBColorSpace, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { estamparTela, reflejoDeTela } from './telaDorada';
import { luzDelPiso } from './luzDelPiso';
import { crearLua } from './lua3d';
import { PAREDES, catalogItem } from '../edificio/catalog';
import { SILLON_CAPA_BASE, shapeOf } from '../edificio/furniture';
import { tintar } from '../edificio/acabados';
import { misticoOf, misticoSprite } from '../edificio/misticos';
import { MAPACHE, poseMapache } from '../edificio/mapache3d';
import { ROOM as ROOM_BASE, heightOf, medidas, rectOf } from '../edificio/room';
import { ESTANTERIAS_LECTURA, MESITAS_LECTURA } from '../edificio/variantesLectura';
import { essentialItems, mainShelf, readingTable } from './essentials';
import { bordarPosicion } from './marcaGuardada';
import { crearLector } from './liboLector3d';
import { asientoDe, sitioDelLibro, zonaLibro } from '../edificio/esenciales';
import { EFECTOS_APAGADOS, isRetirado, tieneVida } from '../edificio/retirados';
import { bookDims, wrapTitle } from './bookLayout';
import { paintExterior } from './exterior';
import { bordar, jardin } from './estaciones';
import { lienzo, precipitar } from './clima';
import { LAYERS, WATER_FRAMES, WATER_MS, PX_PER_CELL, layerMargins, layerPlane, rowOf } from './exteriorLayout';
import { rolloDePared } from './revestimientos';
import { BALDA, furnitureSkinTexture, baldaShadowTexture, bookTexture, contactShadowTexture, floorTexture, footShadowTexture, grainTexture, lampTexture, pixelBook, pixelLamp, pixelTable, pixelWindow, shelfTexture, sillShadowTexture, tableTexture, upholsteredArmchair, upholsteryTexture, wallPlates, wallTexture, windowTexture, woodShelf, computerTexture, doorTexture, drawerTexture, pixelComputer, pixelDoor } from './materials';
import { aBalda, claveExpositor, claveVitrina, colocacionEnVitrina, conExpositor, esVitrina, repartoDeExpositores } from '../edificio/vitrinaMiniaturas';
import { repartoResuelto } from '../edificio/expositores';
import { faseDe, serieDe } from '../edificio/miniatura';
import { escalaDeCaja } from './bultos';
import { CAJA, crearCaja } from './caja3d';
import { crearHucha } from './cerdoHucha';
import { crearCalendario } from './calendarioPuerta';
import { crearHuerto } from './huertoTerraza';
import { camino, crearPlano, taparRect } from '../edificio/andarLibre';
import { crearDecor } from './decorEscena';
import { CAPAS_VISTA, VISTA, VISTA_FASES, cilindroDeCapa, pintarNubes, pintarVistaTerraza } from './vistaTerraza';
import { FIJOS_GALERIA, SITIOS_GALERIA, enGaleria, limpiarGiros, sitiosDeGaleria } from '../edificio/galeriaMuseo';
import { ALTO_COLUMNA, ALTO_PEANA, PARED_SALA, marcasDePaso, pintarMuseo, pintarPasos, segmentosConPaso, pintarSalas, salaEn, sitioEnSala, suelosDeSalas, tramosSin, zonasDeAndar } from './salas3d';
import { SALAS, huecoEn, itemsDeSala, salaComoPiso, salasDe, todosLosMuebles } from '../edificio/salas';
import { origenSala } from '../edificio/room';

/** Ojos de una persona sentada: un poco por encima del respaldo del sillón (1,75 celdas, furniture.js). */
export const EYE = 1.85;
const FOV = 72;
/** En vertical, tope del campo de visión sentado: menos techo y suelo vacíos, sin acercar la vista de la balda. */
const SEATED_FOV_MAX = 72;
/** Mirada sentado: ligeramente por debajo del horizonte. */
const SEATED_PITCH = 0.12;
/** La mesa de lectura cuenta como «delante» dentro de este ángulo y distancia; `below`: cuánto por debajo del centro queda el libro. */
const TABLE_AHEAD = { heading: 0.45, distance: 4, below: 0.38, maxPitch: 0.3 };
const TABLE_TOP = 0.7;
/** Dónde te sientas, en coordenadas del sillón: pegado al respaldo y arrimado a un brazo, para verlo en primer plano. */
const SEAT = { lx: 0.5, ly: 0.5 };
/** Cabeza algo baja y girada hacia el centro de la habitación: menos techo y más mesa. */
/** Cuánto se espera a la cubierta para enseñar ya el piso con ella; si tarda más, llega después. */
const COVER_WAIT = 2200;
const TILT = 0.215;
const ART_W = 320;
const YAW_MAX = 0.6;
/** Hasta dónde se puede girar si hace falta para ver un esencial. Más allá, el respaldo del sillón: se llega por el menú. */
const YAW_REACH = 2.6;
/** Con la mirada en la balda, lo que se deja libre: los lados y la barra de arriba, en px. */
// Abajo, sitio para la tarjeta del libro elegido, que no tape los lomos
const ROW_MARGIN = { side: 12, top: 66, bottom: 84 };
/** Radio del dedo: un toque que cae justo al lado de un mueble lo sigue eligiendo. */
const FINGER = 14;
const MAX_LAMPS = 4;
const TABLES = new Set(['mesa-baja', 'mesilla', 'mesa']);
/** Las variantes de la mesita y de la estantería (variantesLectura.js), con la piel común de los muebles. */
const MESITAS = new Set(MESITAS_LECTURA);
const ESTANTERIAS = new Set(['estanteria', ...ESTANTERIAS_LECTURA]);
/** Las mesas de tablero y patas, dibujadas en píxel; la mesilla, que es un mueble cerrado, sigue con su veta. */
const PIXEL_TABLES = new Set(['mesa-baja', 'mesa', 'escritorio']);
/** Piezas con su propio dibujo, más abajo. */
const OWN_PIECES = new Set(['ventana', 'ordenador', 'puerta-piso', 'tablon']);
/** El libro se deja algo girado respecto a quien lo mira: se ven el pie, las hojas y el lomo, y la portada se sigue leyendo. */
const BOOK_TURN = 0.5;
/** Inclinarse sobre el libro: breve y sin perderlo de vista. */
const LEAN = 0.34;
const LEAN_MS = 280;
/** Lo que se espera a que el navegador devuelva el contexto de la GPU antes de renunciar. */
const RESTORE_MS = 3000;
const BOOK_SHADOW = 0.045;
/** El ancho de la vista no depende de lo alta que sea la pantalla: lo que sobra de alto, se ve de más arriba y abajo. */
const WIDE_ASPECT = 0.586;
/** 1.173 · Decorar en 3D: la habitación vista desde arriba, desde la esquina de las dos paredes que se quitan. */
const FOV_ARRIBA = 38;
// 1.174 (Francisco: «que se aprecien mejor los muebles»): más bajo y más cerca; de las paredes basta lo que llega a la altura de
// una estantería (`alto`), lo de más arriba puede quedar fuera
const ARRIBA = { giro: 0.62, pitch: 0.76, margen: 0.98, alto: 2.3 };
/** Lo que se ve alrededor de la habitación desde arriba: la madera oscura del edificio, no el cielo. */
const FONDO_ARRIBA = '#3a281d';
/** 1.175 · Las cuatro paredes, en este orden (el de las cornisas). */
const NOMBRES_PARED = ['fondo', 'izq', 'der', 'frente'];
const PANE = { x0: 0.2, x1: 1.8, z0: 1.5, z1: 3.2 };
/** Por encima de esto, una ventana no se ve nunca desde el sillón y no se pinta su exterior (grados a cada lado de la mirada). */
const REACH_MARGIN = 0.75;
/** Las cajas de `bookcase` que son armazón; el resto, sus libros de adorno. */
const SHELF_FRAME = 7;
/** Cada balda se mira desde la dirección del sillón: se acerca sin rodeos y se ve el lateral con su reflejo. De abajo arriba. */
// De cerca (1.88): la balda y sus libros en el centro, casi de frente; el recorrido empieza cerca y se aleja lo justo
const ROW_VIEW = { x: 1.08, y: 0.9, dist: 2.25, near: 0.9, side: 0.22, rows: [{ z: 0.56, up: 0.62 }, { z: 1.66, up: 0.2 }, { z: 2.76, up: 0.12 }] };
const ROW_FLOOR = [0.14, 1.24, BALDA.z1];
const TWEEN_MS = 680;
/** Un toque: el dedo apenas se mueve y se levanta pronto. Lo demás es girar o una pulsación que no pide nada. */
const TAP_SLOP = 8;
/** 1.178 · De pie: los ojos, algo más altos que sentado; la mirada, un poco hacia abajo; y el paso, sin prisa. */
const EYE_PIE = 2.1;
const PIE_PITCH = 0.2;
const PIE_VEL = 1.7;
// 1.230 · Con los atajos (la plaquita de las habitaciones), más deprisa (Francisco, 8-12-2026: «cuando presionas los atajos para ir a
// sitios de tu casa el personaje va demasiado lento»): el triple, y nunca más de ATAJO_MAX_S segundos de camino por largo que sea
const ATAJO_VEL = PIE_VEL * 3;
const ATAJO_MAX_S = 1.6;
const TAP_MS = 450;
const PULL = 0.15;
const COVER_TURN = -0.2;
const MOTION = '(prefers-reduced-motion: reduce)';
const reduced = () => typeof matchMedia === 'function' && matchMedia(MOTION).matches;

const linear = ([r, g, b]) => new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);

// Las seis caras de una caja: mundo de la app (x, y a lo hondo, z arriba) → Three (x, z, y)
function pushBox(out, [x0, y0, z0, x1, y1, z1], color, caras = 63) {
  const faces = [
    [[x0, z0, y1], [x1, z0, y1], [x1, z1, y1], [x0, z1, y1], [0, 0, 1]],
    [[x1, z0, y0], [x0, z0, y0], [x0, z1, y0], [x1, z1, y0], [0, 0, -1]],
    [[x1, z0, y1], [x1, z0, y0], [x1, z1, y0], [x1, z1, y1], [1, 0, 0]],
    [[x0, z0, y0], [x0, z0, y1], [x0, z1, y1], [x0, z1, y0], [-1, 0, 0]],
    [[x0, z1, y1], [x1, z1, y1], [x1, z1, y0], [x0, z1, y0], [0, 1, 0]],
    [[x0, z0, y0], [x1, z0, y0], [x1, z0, y1], [x0, z0, y1], [0, -1, 0]],
  ];
  faces.forEach(([a, b, c, d, n], f) => {
    if (!(caras & (1 << f))) return;
    for (const p of [a, b, c, a, c, d]) {
      out.pos.push(...p);
      out.nor.push(...n);
      out.col.push(color.r, color.g, color.b);
    }
  });
}

/**
 * 1.196 · Las caras que se ven de un cubito esculpido (`caras`, de esculpir.js: un bit por cara, +y, -y, +x, -x, +z, -z), giradas
 * como `turned` gira la caja: con el giro, lo que era +x pasa a ser otra cara.
 */
function girarCaras(caras, rot) {
  if (caras == null || !rot) return caras;
  const bit = (f) => (caras >> f) & 1;
  // A qué cara del mundo va cada cara de la pieza (+y, -y, +x, -x), por giro (ver `turned`)
  const a = [null, [3, 2, 0, 1], [1, 0, 3, 2], [2, 3, 1, 0]][rot];
  let m = caras & 48;
  for (let f = 0; f < 4; f += 1) if (bit(f)) m |= 1 << a[f];
  return m;
}

/** 1.89.3: cuánto se aclara u oscurece cada cara: la luz va pintada, como en las piezas con dibujo propio. */
const faceTone = ([nx, ny, nz]) => (ny > 0 ? 1.08 : ny < 0 ? 0.55 : nz > 0 ? 0.92 : nz < 0 ? 0.74 : nx > 0 ? 0.84 : 0.8);
const RIM = 0.03;

/**
 * Una caja con la piel común: cada cara con coordenadas en celdas para el mapa de tramado y un filete de color alrededor (claro
 * arriba, oscuro abajo), que es lo que da el canto a las piezas dibujadas a mano. Con `plano` (los cubitos esculpidos de
 * esculpir.js, que ya traen su luz) todas las caras van del mismo tono y sin filete.
 */
function pushSkin(out, box, c, plano = false, caras = 63) {
  const scratch = { pos: [], nor: [], col: [] };
  pushBox(scratch, box, new Color(), plano ? caras : 63);
  for (let k = 0; k < scratch.pos.length; k += 18) {
    const at = (n) => [scratch.pos[k + n * 3], scratch.pos[k + n * 3 + 1], scratch.pos[k + n * 3 + 2]];
    const [a, b, , d] = [at(0), at(1), at(2), at(5)];
    const n = [scratch.nor[k], scratch.nor[k + 1], scratch.nor[k + 2]];
    const lu = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const lv = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const P = (s, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * s + (d[i] - a[i]) * t);
    const offset = a[0] + a[1] * 0.7 + a[2] * 1.3;
    const tone = plano ? 1 : faceTone(n);
    const quad = (s0, t0, s1, t1, kk) => {
      const col = linear(c.map((v) => Math.min(255, v * kk)));
      for (const [s, t] of [[s0, t0], [s1, t0], [s1, t1], [s0, t0], [s1, t1], [s0, t1]]) {
        out.pos.push(...P(s, t));
        out.nor.push(...n);
        out.col.push(col.r, col.g, col.b);
        out.uv.push(s * lu + offset, t * lv + offset);
      }
    };
    if (plano || n[1] < 0 || Math.min(lu, lv) < 0.05) {
      quad(0, 0, 1, 1, tone);
      continue;
    }
    const ru = Math.min(RIM, lu * 0.2) / lu;
    const rv = Math.min(RIM, lv * 0.2) / lv;
    const flat = n[1] > 0;
    quad(ru, rv, 1 - ru, 1 - rv, tone);
    quad(0, 1 - rv, 1, 1, tone * (flat ? 1.1 : 1.16));
    quad(0, 0, 1, rv, tone * (flat ? 1.1 : 0.72));
    quad(0, rv, ru, 1 - rv, tone * (flat ? 1.1 : 0.86));
    quad(1 - ru, rv, 1, 1 - rv, tone * (flat ? 1.1 : 0.86));
  }
}

export function geometryOf(boxes) {
  const solid = { pos: [], nor: [], col: [], uv: [] };
  const glow = { pos: [], nor: [], col: [] };
  for (const box of boxes) {
    if (box.glow) pushBox(glow, box.b, linear(box.c));
    else pushSkin(solid, box.b, box.c, box.plano, box.caras ?? 63);
  }
  // 1.196 · Directo a Float32Array, sin copiar antes los arreglos en otro (las miniaturas especiales llegan a 100k triángulos)
  const junta = (a, b, n = b.length) => {
    const f = new Float32Array(a.length + n);
    f.set(a);
    if (b) f.set(b, a.length);
    return f;
  };
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(junta(solid.pos, glow.pos), 3));
  g.setAttribute('normal', new Float32BufferAttribute(junta(solid.nor, glow.nor), 3));
  g.setAttribute('color', new Float32BufferAttribute(junta(solid.col, glow.col), 3));
  g.setAttribute('uv', new Float32BufferAttribute(junta(solid.uv, null, (glow.pos.length / 3) * 2), 2));
  g.addGroup(0, solid.pos.length / 3, 0);
  g.addGroup(solid.pos.length / 3, glow.pos.length / 3, 1);
  return g;
}

/** Deshace `turned` para un punto: de relativas al mueble a sus coordenadas locales. */
function unturned(cat, rot, x, y) {
  const { w, d } = cat;
  if (rot === 1) return [y, d - x];
  if (rot === 2) return [w - x, d - y];
  if (rot === 3) return [w - y, x];
  return [x, y];
}

/** Locales → relativas al mueble, igual que `toWorld` de render.js (cuartos de vuelta, sin girar la malla). */
function turned(cat, rot, b) {
  const { w, d } = cat;
  const at = (lx, ly) => {
    if (rot === 1) return [d - ly, lx];
    if (rot === 2) return [w - lx, d - ly];
    if (rot === 3) return [ly, w - lx];
    return [lx, ly];
  };
  const p = at(b[0], b[1]);
  const q = at(b[3], b[4]);
  return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), b[2], Math.max(p[0], q[0]), Math.max(p[1], q[1]), b[5]];
}

// Geometría del catálogo, compartida: una por pieza, tono y giro. La memoria de la tarjeta se libera al salir; estos
// datos se quedan para la siguiente entrada y su número lo acota el catálogo, no las visitas.
const shared = new Map();

function catalogGeometry(item, cat, ownBooks = false, entera = false) {
  const placing = cat.capa === 'pared' ? item.pared : item.rot;
  // 1.172: una vitrina de miniaturas cambia con lo que enseña
  const key = `${item.id}|${item.tono}|${item.acabado ?? ''}|${placing}|${ownBooks}${entera ? '|entera' : ''}${esVitrina(item.id) ? `|${claveVitrina()}|${item.uid}|${claveExpositor(item.uid)}` : ''}`;
  if (!shared.has(key)) {
    // Con acabado, la misma pieza con su piel: cada color pasa por `tintar`, como en render.js (1.88.2)
    const tono = tintar(cat.tonos[item.tono], item.acabado);
    // Una alfombra con dibujo propio (1.112, la de rombos) va con su modelo; las demás, lisas
    const propia = cat.capa === 'alfombra' ? shapeOf(item.id, tono) : null;
    // 1.192 · Un expositor de miniaturas enseña solo las suyas (vitrinaMiniaturas.js, conExpositor)
    const forma = () => (esVitrina(item.id) ? conExpositor(item.uid, () => shapeOf(item.id, tono)) : shapeOf(item.id, tono));
    let boxes = cat.capa === 'alfombra' && !propia.length ? [{ b: [0, 0, 0, cat.w, cat.d, 0.05], c: tono }] : (propia ?? forma());
    if (item.acabado) boxes = boxes.map((box) => ({ ...box, c: tintar(box.c, item.acabado) }));
    // El armazón va aparte, con su madera; en la balda de la lámpara, tus libros en vez de los de adorno
    // 1.204: en las salas de la casa, la estantería va entera (su armazón no lleva la pieza aparte del cuarto)
    if (item.id === 'estanteria' && !entera) boxes = ownBooks ? [] : boxes.slice(SHELF_FRAME);
    // Las variantes llevan su armazón en el propio modelo: con tus libros solo se quitan los de relleno
    else if (ownBooks) boxes = boxes.filter((box) => !box.adorno);
    if (item.id === 'sillon' || item.id === 'sillon-capa') {
      shared.set(key, upholsteredArmchair(tono, (b) => turned(cat, item.rot, b), (x, y) => unturned(cat, item.rot, x, y)));
      return shared.get(key);
    }
    if (item.id === 'lampara-pie') {
      shared.set(key, pixelLamp((b) => turned(cat, item.rot, b)));
      return shared.get(key);
    }
    const placed = boxes.map((box) => {
      if (cat.capa !== 'pared') return { ...box, b: turned(cat, item.rot, box.b), caras: girarCaras(box.caras, item.rot) };
      const [x0, y0, z0, x1, y1, z1] = box.b;
      // En la pared, todas las caras (los cubitos esculpidos solo van en el suelo)
      box = { ...box, caras: undefined };
      // 1.175 · En las dos de delante, la pieza del fondo girada: a la derecha, un cuarto; enfrente, media vuelta (ver origenPared)
      if (item.pared === 'der') return { ...box, b: [-y1, x0, z0, -y0, x1, z1] };
      if (item.pared === 'frente') return { ...box, b: [-x1, -y1, z0, -x0, -y0, z1] };
      return { ...box, b: item.pared === 'fondo' ? box.b : [y0, x0, z0, y1, x1, z1] };
    });
    shared.set(key, geometryOf(placed));
  }
  return shared.get(key);
}

/** 1.175 · Dónde va el origen de la pieza de lo que se cuelga, según su pared (`a`, desde la esquina del fondo o la izquierda). */
function origenPared(item, ROOM = ROOM_BASE) {
  const w = catalogItem(item.id)?.w ?? 1;
  if (item.pared === 'izq') return new Vector3(0, 0, item.a);
  if (item.pared === 'der') return new Vector3(ROOM.w, 0, item.a);
  if (item.pared === 'frente') return new Vector3(item.a + w, 0, ROOM.d);
  return new Vector3(item.a, 0, 0);
}

/** 1.101 · Lo que el sillón de la capa lleva encima del sillón de la casa (capa, broche y cojín), girado como él. */
function capeGeometry(item, cat) {
  const key = `${item.id}|${item.tono}|${item.acabado ?? ''}|${item.rot}|capa`;
  if (!shared.has(key)) {
    const tono = tintar(cat.tonos[item.tono], item.acabado);
    let boxes = shapeOf(item.id, tono).slice(SILLON_CAPA_BASE);
    if (item.acabado) boxes = boxes.map((box) => ({ ...box, c: tintar(box.c, item.acabado) }));
    shared.set(key, geometryOf(boxes.map((box) => ({ ...box, b: turned(cat, item.rot, box.b) }))));
  }
  return shared.get(key);
}

/** 1.89.3: sin asiento, donde se está de pie: el punto de siempre o, si cae dentro de un mueble, el sitio libre más cercano. */
function freeStand(room, x, z) {
  const ROOM = medidas(room);
  const solids = room.items.filter((i) => catalogItem(i.id)?.capa === 'suelo').map(rectOf);
  const free = (a, b) => !solids.some((r) => a > r.x0 - 0.35 && a < r.x1 + 0.35 && b > r.y0 - 0.35 && b < r.y1 + 0.35);
  const spots = [];
  for (let a = 0.5; a < ROOM.w; a += 0.5) for (let b = 0.5; b < ROOM.d; b += 0.5) spots.push([a, b]);
  spots.sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z));
  const [a, b] = free(x, z) ? [x, z] : (spots.find(([p, q]) => free(p, q)) ?? [x, z]);
  return new Vector3(a, EYE, b);
}

/** La vista desde el sillón: mira hacia donde mira su frente (y = d en sus coordenadas), como en `toWorld` de render.js. */
function seatView(seat) {
  // En el centro del asiento y por delante del respaldo, en proporción a cada modelo: la cabeza de quien se sienta, no un punto junto al brazo
  const cat = catalogItem(seat.id);
  const lx = cat.w * SEAT.lx;
  const ly = cat.d * SEAT.ly;
  const [a, b] = turned(cat, seat.rot, [lx, ly, 0, lx, ly, 0]);
  const facing = [[0, 1], [-1, 0], [0, -1], [1, 0]][seat.rot];
  const dir = new Vector3(facing[0], -TILT, facing[1]);
  return { pos: new Vector3(seat.x + a, EYE, seat.y + b), dir, side: new Vector3(-facing[1], 0, facing[0]) };
}

function wallSegments(length, panes) {
  // Trozos de pared alrededor de los huecos de las ventanas: [s0, s1, z0, z1]
  const out = [];
  let s = 0;
  for (const p of [...panes].sort((a, b) => a.a - b.a)) {
    const s0 = p.a + PANE.x0;
    const s1 = p.a + PANE.x1;
    out.push([s, s0, 0, ROOM_BASE.wallH], [s0, s1, 0, PANE.z0], [s0, s1, PANE.z1, ROOM_BASE.wallH]);
    s = s1;
  }
  out.push([s, length, 0, ROOM_BASE.wallH]);
  return out;
}

/** Luz de cada hora. La inicial, 'tarde', es la de la fachada: se sale del portal y se entra a la misma hora. */
const LIGHT = {
  alba: { hemi: 0.95, hemiColor: '#f0d7f6', ambient: 0.23, sun: 0.53, sunColor: '#ffc0aa', lamp: 1.8, clear: '#c487b6', fabric: '#efdeed', brass: '#efd7cb', wood: '#e1c4cb' },
  tarde: { hemi: 1, hemiColor: '#f4e2dc', ambient: 0.16, sun: 0.62, sunColor: '#ffb578', lamp: 4, clear: '#d68078', fabric: '#e6dcda', brass: '#f2d8bc', wood: '#e0c4b4' },
  dia: { hemi: 1.55, hemiColor: '#fff1d6', ambient: 0, sun: 1.35, sunColor: '#ffe6bf', lamp: 0, clear: '#b8d5e2', fabric: '#ffffff', brass: '#ffffff', wood: '#ffffff' },
  noche: { hemi: 0.5, hemiColor: '#6f7099', ambient: 0.35, sun: 0.1, sunColor: '#ffe6bf', lamp: 6, clear: '#14142a', fabric: '#8a86a0', brass: '#a08878', wood: '#857c98' },
};

/** Una cubierta de tela con el título, como la de un libro sin portada en el resto de la app. Un título largo se reparte y, si hace falta, se corta. */
function clothCover({ title, color, ink }) {
  const c = document.createElement('canvas');
  c.width = 136;
  c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.shadowColor = ink === 'dark' ? '#fff1c4' : '#29150d';
  g.shadowOffsetY = 1;
  g.shadowBlur = 2;
  g.fillStyle = ink === 'dark' ? '#321e15' : '#fff1cf';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const room = c.width - 28;
  let size = 24;
  let fit = null;
  for (; size >= 13; size -= 2) {
    g.font = `bold ${size}px serif`;
    fit = wrapTitle(title, (text) => g.measureText(text).width <= room, Math.floor(95 / (size * 1.16)));
    if (!fit.cut) break;
  }
  size = Math.max(size, 13);
  g.font = `bold ${size}px serif`;
  const largo = fit.cut;
  if (largo) fit = wrapTitle(title, (text) => g.measureText(text).width <= room, 8);
  estamparTela(g, largo);
  const centro = largo ? 83 : 70;
  fit.lines.forEach((line, k) => g.fillText(line, c.width / 2, centro + (k - (fit.lines.length - 1) / 2) * size * 1.16));
  return c;
}

/**
 * 1.206 · La placa de latón de un sitio de la galería: el nombre grabado y, debajo, cómo va (las piezas, si aún no la tiene, dónde
 * está). Proporción del lienzo, la de la placa (`ancho` × `alto`, en celdas).
 */
function placaDeMuseo([nombre, segunda], ancho, alto) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.max(56, Math.round((512 * alto) / ancho));
  const g = c.getContext('2d');
  g.fillStyle = '#c9a04a';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#7a5a22';
  g.lineWidth = 8;
  g.strokeRect(6, 6, c.width - 12, c.height - 12);
  g.fillStyle = '#3a2410';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const lineas = segunda ? 2 : 1;
  const ajustar = (texto, size, peso) => {
    let t = size;
    for (; t > 12; t -= 2) {
      g.font = `${peso} ${t}px Lora, Georgia, serif`;
      if (g.measureText(texto).width <= c.width - 40) break;
    }
    return t;
  };
  const base = Math.floor((c.height - 20) / (lineas === 2 ? 2.3 : 1.4));
  const t1 = ajustar(nombre, base, 'bold');
  g.font = `bold ${t1}px Lora, Georgia, serif`;
  g.fillText(nombre, c.width / 2, lineas === 2 ? c.height * 0.36 : c.height / 2);
  if (segunda) {
    const t2 = ajustar(segunda, Math.round(base * 0.78), 'italic');
    g.font = `italic ${t2}px Lora, Georgia, serif`;
    g.fillText(segunda, c.width / 2, c.height * 0.72);
  }
  return c;
}

/** La cubierta reducida de antemano y con suavizado: se ve pequeña y, si no, sus letras se rompen. */
function coverCanvas(image, width, height) {
  const small = document.createElement('canvas');
  small.width = width;
  small.height = height;
  const g = small.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, 0, 0, width, height);
  return small;
}

/**
 * `room`, `piso`: el layout y sus datos. `ventanas`: de `ventanasDe`. `book`: { title, color, thickness, height } de tu
 * lectura actual (en un piso ajeno, null). `shelfBooks`: { cover, rows } con ejemplares reales, de `shelfRows` (la cubierta lleva
 * { id, title, color, thickness, height, coverLoad }; en un piso ajeno, null). Avisa con `onBook()`, `onShelf(balda)`, `onShelfTap()` (de cerca, fuera de un libro) y `onLost()` (se ha perdido la GPU).
 * Lanza un error si no se puede crear WebGL: quien monta ofrece entonces la salida en HTML.
 */
export async function mountInterior(container, { room, piso, ventanas, book = null, shelfBooks = null, hora: startHora = 'tarde', startYaw = 0, onPie = () => {}, onBook = () => {}, onShelf = () => {}, onShelfTap = () => {}, onLost = () => {}, onDesk = null, onDoor = null, onBoard = null, onVitrina = null, onHucha = null, onCalendario = null, onHuerto = null, onMiniatura = null, onPoint = null, arriba = false, onEtapa = () => {} }) {
  onEtapa('construyendo la habitación');
  // 1.197 · Las medidas de este piso, con sus obras (10 × 10 a 12 × 12): una obra vuelve a montar la escena
  const ROOM = medidas(room);
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
  const canvas = renderer.domElement;
  canvas.className = 'plab-canvas';
  // Desde arriba (Decorar) el foco y los gestos son del editor
  canvas.tabIndex = arriba ? -1 : 0;
  canvas.setAttribute('role', 'img');
  if (arriba) canvas.setAttribute('aria-hidden', 'true');
  else canvas.setAttribute('aria-label', `Interior del piso ${piso.puerta}. Arrastra o usa las flechas para mirar.`);
  renderer.setPixelRatio(1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 80);
  // La cámara sale del sillón real: si lo mueves o lo giras en el editor, te sientas donde esté
  const seat = asientoDe(room);
  const home = seat ? seatView(seat) : piso.mira === 'izq' ? { pos: freeStand(room, ROOM.w - 0.4, ROOM.d / 2 - 0.1), dir: new Vector3(-1, -TILT, 0), side: new Vector3(0, 0, -1) } : { pos: freeStand(room, 2.9, ROOM.d - 0.4), dir: new Vector3(0, -TILT, -1), side: new Vector3(1, 0, 0) };
  // Un esencial puede estar en cualquier sitio: el giro llega hasta él, sea cual sea el reparto de la habitación
  const headingTo = (point) => {
    const to = point.clone().sub(home.pos);
    const a = Math.atan2(home.dir.x, home.dir.z) - Math.atan2(to.x, to.z);
    return Math.atan2(Math.sin(a), Math.cos(a));
  };
  const placeOf = (item) => {
    if (item.pared === 'fondo') return new Vector3(item.a + 1, 1.5, 0.05);
    if (item.pared === 'izq') return new Vector3(0.05, 1.5, item.a + 1);
    if (item.pared === 'der') return new Vector3(ROOM.w - 0.05, 1.5, item.a + 1);
    if (item.pared === 'frente') return new Vector3(item.a + 1, 1.5, ROOM.d - 0.05);
    const r = rectOf(item);
    return new Vector3((r.x0 + r.x1) / 2, 1, (r.y0 + r.y1) / 2);
  };
  // El tope del campo de visión nunca corta la estantería: cuanto más cerca está, más se abre
  const nearShelf = mainShelf(room);
  const shelfFov = nearShelf && seat ? ((2 * (Math.atan(1.9 / Math.max(0.5, Math.hypot(placeOf(nearShelf).x - home.pos.x, placeOf(nearShelf).z - home.pos.z))) + 0.16)) * 180 * 1.08) / Math.PI : 0;
  const seatedFovMax = Math.max(SEATED_FOV_MAX, shelfFov);
  // Sentado se mira al frente del sillón, siempre. Solo cambia cuánto se baja la vista: si la mesa de lectura está delante y cerca,
  // lo justo para tener el libro en la parte baja del encuadre. Si no lo está, se gira a mano o se usa «Registrar lectura».
  let seatPitch = null;
  let tableAhead = false;
  if (seat) {
    seatPitch = SEATED_PITCH;
    const table = readingTable(room) ?? room.items.find((i) => TABLES.has(i.id));
    if (table) {
      const p = placeOf(table);
      const d = Math.hypot(p.x - home.pos.x, p.z - home.pos.z);
      tableAhead = Math.abs(headingTo(p)) <= TABLE_AHEAD.heading && d <= TABLE_AHEAD.distance;
      if (tableAhead) seatPitch = Math.max(SEATED_PITCH, Math.min(TABLE_AHEAD.maxPitch, Math.atan((EYE - TABLE_TOP) / d) - TABLE_AHEAD.below));
    }
    const flat = Math.hypot(home.dir.x, home.dir.z) || 1;
    home.dir.set(home.dir.x / flat, -Math.tan(seatPitch), home.dir.z / flat);
  }
  // 1.178 · Francisco, 30-11-2026: «que en tu habitación se pueda girar toda la camara y andar por la habitación libremente si
  // quieres ver otras zonas de la mimsa». La vuelta entera, sentado o de pie (antes, el giro llegaba solo hasta los esenciales)
  const yawRange = [-Math.PI, Math.PI];
  const clampYaw = (value) => Math.atan2(Math.sin(value), Math.cos(value));
  let yaw = clampYaw(startYaw);
  // 1.178 · De pie: dónde estás ({ x, z } y `k`, de 0 sentado a 1 de pie, para levantarse y sentarse sin saltos); null, sentado
  let pie = null;
  let fullFov = FOV;
  let zoomRow = null;
  let veiled = [];
  let zoom = null; // { pos, target }: mirando una balda de cerca
  // 1.226 · Mirando una miniatura de la galería de cerca: { serie, target, hacia, dist, az } (`miniatura`, abajo)
  let mira = null;
  let vistaDesdeArriba = {}; // 1.174 · Decorar: { giro, pitch, zoom, foco } (decorar3d.js)
  let pullRaf = 0;
  // Lo que hay en HTML pegado a la escena (la indicación del libro, la «!» del monitor…): uno por clave
  const frameHooks = new Map();
  let stale = false;
  let mustDraw = false;
  let lost = false;
  let lostTimer = 0;
  let restores = 0;
  let hora = startHora;
  let raf = 0;
  let tween = 0;
  const oroMesa = { value: -1 }, oroBalda = { value: -1 };
  let destroyed = false;

  const owned = { materials: [], textures: [], geometries: [] };
  const own = (kind, x) => (owned[kind].push(x), x);

  const solid = own('materials', new MeshLambertMaterial({ vertexColors: true }));
  const glow = own('materials', new MeshBasicMaterial({ vertexColors: true }));
  const pick = own('materials', new MeshBasicMaterial({ visible: false }));
  // Tapizado y lámpara ya llevan su luz dibujada: no los toca la luz de la escena, solo un tinte según la hora
  const fabrics = new Map();
  const fabricOf = (tono) => {
    const key = tono.join();
    if (!fabrics.has(key)) fabrics.set(key, own('materials', new MeshBasicMaterial({ vertexColors: true, map: own('textures', upholsteryTexture(tono)) })));
    return fabrics.get(key);
  };
  const lampKits = new Map();
  const lampKit = (tono) => {
    const key = tono.join();
    if (!lampKits.has(key)) {
      const lit = own('textures', lampTexture(tono, true));
      const off = own('textures', lampTexture(tono, false));
      lampKits.set(key, { lit, off, body: own('materials', new MeshBasicMaterial({ map: lit })), shade: own('materials', new MeshBasicMaterial({ map: lit })) });
    }
    return lampKits.get(key);
  };

  // La estancia: suelo, paredes con el hueco de sus ventanas, techo y rodapié
  // 1.204 · Decorar una sala de la casa (salaComoPiso): con sus paredes
  const wallColor = room.sala ? PARED_SALA[room.sala] : (PAREDES.find((p) => p.id === room.pared)?.color ?? PAREDES[0].color);
  // 1.218 · El revestimiento (papel, friso, ladrillo…), solo en tu cuarto: las salas tienen su pared
  let wallRevest = room.sala ? null : (room.revest ?? null);
  const shell = { pos: [], nor: [], col: [] };
  const wall = linear(wallColor);
  const skirt = linear([110, 78, 54]);
  const panesOf = (pared) => ventanas.filter((v) => v.pared === pared);
  // 1.173 · Desde arriba (Decorar) no hay techo. 1.175 (Francisco: «que se pueda decorar las paredes que no se ven»): cada pared
  // va aparte, con su rodapié y su cornisa, y se quita la que tapa la vista según desde dónde se mire (`cortar`); de ella queda un
  // murete con su canto. En el sillón, todo es la misma malla
  const partes = Object.fromEntries(NOMBRES_PARED.map((p) => [p, { pos: [], nor: [], col: [] }]));
  const muros = Object.fromEntries(NOMBRES_PARED.map((p) => [p, { pos: [], nor: [], col: [] }]));
  const de = (p) => (arriba ? partes[p] : shell);
  for (const [s0, s1, z0, z1] of wallSegments(ROOM.w, panesOf('fondo'))) pushBox(de('fondo'), [s0, -0.14, z0, s1, 0, z1], wall);
  for (const [s0, s1, z0, z1] of wallSegments(ROOM.d, panesOf('izq'))) pushBox(de('izq'), [-0.14, s0, z0, 0, s1, z1], wall);
  // 1.204 · Con la galería o la terracita, la pared de la derecha o la de delante tiene su paso (salas3d.js)
  const pasoDer = huecoEn(room, 'der');
  const pasoFrente = huecoEn(room, 'frente');
  for (const [s0, s1] of tramosSin(ROOM.d, pasoDer)) pushBox(de('der'), [ROOM.w, s0, 0, ROOM.w + 0.14, s1, ROOM.wallH], wall);
  for (const [s0, s1] of tramosSin(ROOM.w, pasoFrente)) pushBox(de('frente'), [s0, ROOM.d, 0, s1, ROOM.d + 0.14, ROOM.wallH], wall);
  if (arriba) {
    const canto = linear(wallColor.map((v) => v * 0.8));
    const remate = { fondo: [-0.14, -0.14, ROOM.w + 0.14, 0], izq: [-0.14, 0, 0, ROOM.d + 0.14], der: [ROOM.w, -0.14, ROOM.w + 0.14, ROOM.d + 0.14], frente: [-0.14, ROOM.d, ROOM.w + 0.14, ROOM.d + 0.14] };
    for (const p of NOMBRES_PARED) {
      const [x0, y0, x1, y1] = remate[p];
      pushBox(partes[p], [x0, y0, ROOM.wallH, x1, y1, ROOM.wallH + 0.06], canto);
      pushBox(muros[p], [x0, y0, 0, x1, y1, 0.34], canto);
    }
  } else {
    pushBox(shell, [0, 0, ROOM.wallH, ROOM.w, ROOM.d, ROOM.wallH + 0.1], linear(wallColor.map((v) => v * 0.86)));
    // Viguetas poco marcadas, del color del techo: lo parten sin añadir objetos. Todo es la misma malla: no cuesta llamadas de dibujo
    const joist = linear(wallColor.map((v) => v * 0.72));
    for (let k = 2; k < ROOM.d; k += 2) pushBox(shell, [0.1, k - 0.11, ROOM.wallH - 0.09, ROOM.w - 0.1, k + 0.11, ROOM.wallH], joist);
  }
  // Rodapié con su remate y cornisa discreta, en las cuatro paredes; se interrumpe en la puerta. Geometría fija: no cuesta fotogramas
  const skirtCap = linear([136, 100, 72]);
  const cornice = linear(wallColor.map((v) => v * 0.93));
  const corniceLip = linear(wallColor.map((v) => v * 1.02));
  const doorOf = (pared) => room.items.find((i) => i.id === 'puerta-piso' && i.pared === pared);
  const runs = (length, door) => (door ? [[0, door.a + 0.06], [door.a + 1.94, length]] : [[0, length]]);
  for (const [s0, s1] of runs(ROOM.w, doorOf('fondo'))) {
    pushBox(de('fondo'), [s0, 0, 0, s1, 0.05, 0.24], skirt);
    pushBox(de('fondo'), [s0, 0, 0.24, s1, 0.065, 0.28], skirtCap);
  }
  for (const [s0, s1] of runs(ROOM.d, doorOf('izq'))) {
    pushBox(de('izq'), [0, s0, 0, 0.05, s1, 0.24], skirt);
    pushBox(de('izq'), [0, s0, 0.24, 0.065, s1, 0.28], skirtCap);
  }
  for (const [s0, s1] of tramosSin(ROOM.d, pasoDer && { a0: pasoDer.a0 - 0.08, a1: pasoDer.a1 + 0.08 })) {
    pushBox(de('der'), [ROOM.w - 0.05, s0, 0, ROOM.w, s1, 0.24], skirt);
    pushBox(de('der'), [ROOM.w - 0.065, s0, 0.24, ROOM.w, s1, 0.28], skirtCap);
  }
  for (const [s0, s1] of tramosSin(ROOM.w, pasoFrente)) {
    pushBox(de('frente'), [s0, ROOM.d - 0.05, 0, s1, ROOM.d, 0.24], skirt);
    pushBox(de('frente'), [s0, ROOM.d - 0.065, 0.24, s1, ROOM.d, 0.28], skirtCap);
  }
  // Las salas, solo en tu casa vista desde dentro (en Decorar se decora cada una aparte)
  const conSalas = !arriba && salasDe(room).length > 0;
  const salasSolido = { pos: [], nor: [], col: [] };
  const salasLuz = { pos: [], nor: [], col: [] };
  pintarPasos({ room, M: ROOM, pushBox, linear, wallColor, paredDe: de, fuera: salasSolido });
  if (arriba) marcasDePaso({ room, M: ROOM, pushBox, linear, suelo: shell, paredDe: de });
  // Las luces de las salas (la lámpara de la galería, la guirnalda), con las de las lámparas: se encienden según la hora
  // 1.206 · La galería, un museo (galeriaMuseo.js): sus sitios fijos, con lo que enseña cada uno. En tu casa, con lo puesto en el
  // cuarto y en la terracita; al decorar la galería, con lo de fuera de ella (sin saber en qué parte)
  const conMuseo = (conSalas && salasDe(room).includes('galeria')) || room.sala === 'galeria';
  const colocadas = !conMuseo ? [] : room.sala ? (room.fuera ?? []).map((i) => ({ id: i.id, donde: 'casa' })) : [...room.items.map((i) => ({ id: i.id, donde: 'cuarto' })), ...itemsDeSala(room, 'terraza').map((i) => ({ id: i.id, donde: 'terraza' }))];
  const sitiosMuseo = conMuseo ? sitiosDeGaleria(enGaleria(), colocadas) : null;
  // 1.225 · El paño de cada sitio tapado, en su malla: se quita al montar ahí la primera pieza que llega en su caja
  const panosMuseo = {};
  const lucesSalas = conSalas ? pintarSalas({ room, M: ROOM, pushBox, linear, solido: salasSolido, luz: salasLuz, arriba, sitios: sitiosMuseo, panos: panosMuseo }) : [];
  // Al decorar la galería, sus sitios en su suelo (no se quitan con las paredes)
  const placasMuseo = room.sala === 'galeria' ? pintarMuseo({ sitios: sitiosMuseo, ox: 0, oz: 0, pushBox, linear, solido: shell, luz: shell }) : (lucesSalas.placas ?? []);
  // La cornisa, en cada pared (en el orden de NOMBRES_PARED)
  for (const [k, box] of [[0, 0, ROOM.w, 0.07], [0, 0, 0.07, ROOM.d], [ROOM.w - 0.07, 0, ROOM.w, ROOM.d], [0, ROOM.d - 0.07, ROOM.w, ROOM.d]].entries()) {
    pushBox(de(NOMBRES_PARED[k]), [box[0], box[1], ROOM.wallH - 0.12, box[2], box[3], ROOM.wallH], cornice);
  }
  // Segundo escalón de la cornisa, más fino, que la despega de la pared
  const corniceStep = linear(wallColor.map((v) => v * 0.86));
  for (const [k, box] of [[0, 0, ROOM.w, 0.03], [0, 0, 0.03, ROOM.d], [ROOM.w - 0.03, 0, ROOM.w, ROOM.d], [0, ROOM.d - 0.03, ROOM.w, ROOM.d]].entries()) {
    pushBox(de(NOMBRES_PARED[k]), [box[0], box[1], ROOM.wallH - 0.19, box[2], box[3], ROOM.wallH - 0.12], corniceStep);
  }
  for (const [k, box] of [[0, 0.07, ROOM.w, 0.1], [0.07, 0, 0.1, ROOM.d], [ROOM.w - 0.1, 0, ROOM.w - 0.07, ROOM.d], [0, ROOM.d - 0.1, ROOM.w, ROOM.d - 0.07]].entries()) {
    pushBox(de(NOMBRES_PARED[k]), [box[0], box[1], ROOM.wallH - 0.05, box[2], box[3], ROOM.wallH], corniceLip);
  }
  const mallaDe = (datos) => {
    const g = own('geometries', new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(datos.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(datos.nor, 3));
    g.setAttribute('color', new Float32BufferAttribute(datos.col, 3));
    return new Mesh(g, solid);
  };
  if (shell.pos.length) scene.add(mallaDe(shell));
  // Desde arriba: cada pared con lo suyo (se quita entera) y su murete (sale cuando se quita)
  const muretes = {};
  if (arriba) {
    for (const p of NOMBRES_PARED) {
      const cuerpo = mallaDe(partes[p]);
      cuerpo.userData = { pared: p };
      scene.add(cuerpo);
      muretes[p] = mallaDe(muros[p]);
      muretes[p].userData = { murete: p };
      muretes[p].visible = false;
      scene.add(muretes[p]);
    }
  }

  const floorTex = own('textures', floorTexture(room.suelo, ROOM, room.sueloTono));
  const floorMat = own('materials', new MeshLambertMaterial({ map: floorTex }));
  const floorGeo = own('geometries', new PlaneGeometry(ROOM.w, ROOM.d));
  const floor = new Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(ROOM.w / 2, 0, ROOM.d / 2);
  scene.add(floor);
  // 1.204 · Las salas de la casa: lo fijo, en una malla; las bombillas de la guirnalda, con su luz; cada suelo con el suyo
  if (conSalas && salasSolido.pos.length) scene.add(mallaDe(salasSolido));
  const telas = new Map();
  for (const [serie, datos] of Object.entries(panosMuseo)) {
    const tela = mallaDe(datos);
    tela.userData.pano = serie;
    telas.set(serie, tela);
    scene.add(tela);
  }
  if (conSalas && salasLuz.pos.length) {
    const bombillas = mallaDe(salasLuz);
    bombillas.material = glow;
    scene.add(bombillas);
  }
  if (conSalas) {
    for (const s of suelosDeSalas(room)) {
      const tex = own('textures', floorTexture(s.suelo, { w: s.w, d: s.d }));
      const plano = new Mesh(own('geometries', new PlaneGeometry(s.w, s.d)), own('materials', new MeshLambertMaterial({ map: tex })));
      plano.rotation.x = -Math.PI / 2;
      plano.position.set(s.x0 + s.w / 2, 0, s.z0 + s.d / 2);
      scene.add(plano);
    }
  }
  // 1.204 · Las vistas de la terracita: cielo, montes, mar y los tejados del barrio en un cilindro abierto que la rodea por delante
  // y por los lados (vistaTerraza.js); se repinta con la hora
  // 1.205: con vida; cada fase, su textura (se pintan al hacer falta y se tiran al cambiar la hora); las nubes, en otra capa
  let vistaMat = null;
  let nubesMat = null;
  let vistaMesh = null;
  let vistaFases = [];
  // 1.206 · Las capas de más cerca (medio, cerca), cada una en su cilindro, con sus fases: { capa, mat, fases }
  let capasVista = [];
  let vistaFase = 0;
  let vistaPasos = 0;
  const texturaVista = (lienzo = pintarVistaTerraza(hora, vistaFase)) => {
    const tex = new CanvasTexture(lienzo);
    tex.colorSpace = SRGBColorSpace;
    tex.magFilter = NearestFilter;
    tex.minFilter = NearestFilter;
    tex.generateMipmaps = false;
    // Por dentro del cilindro se vería del revés: se da la vuelta
    tex.wrapS = RepeatWrapping;
    tex.repeat.x = -1;
    tex.offset.x = 1;
    return tex;
  };
  const terrazaSuelo = conSalas ? suelosDeSalas(room).find((s) => s.id === 'terraza') : null;
  if (terrazaSuelo) {
    vistaFases = [texturaVista()];
    vistaMat = own('materials', new MeshBasicMaterial({ map: vistaFases[0], side: BackSide, fog: false }));
    const alto = VISTA.y1 - VISTA.y0;
    const geo = own('geometries', new CylinderGeometry(VISTA.radio, VISTA.radio, alto, 48, 1, true, -VISTA.abre / 2, VISTA.abre));
    const vista = new Mesh(geo, vistaMat);
    vista.position.set(terrazaSuelo.x0 + terrazaSuelo.w / 2, VISTA.y0 + alto / 2, terrazaSuelo.z0 + terrazaSuelo.d / 2);
    vista.userData = { vista: 'terraza' };
    scene.add(vista);
    vistaMesh = vista;
    // Las nubes, un poco por dentro del cielo, transparentes salvo la nube (sin mezclas: píxeles limpios)
    nubesMat = own('materials', new MeshBasicMaterial({ map: texturaVista(pintarNubes(hora)), side: BackSide, fog: false, transparent: true, alphaTest: 0.5, depthWrite: false }));
    const radioNubes = VISTA.radio - 0.05;
    const nubes = new Mesh(own('geometries', new CylinderGeometry(radioNubes, radioNubes, alto, 48, 1, true, -VISTA.abre / 2, VISTA.abre)), nubesMat);
    nubes.position.copy(vista.position);
    nubes.userData = { vista: 'nubes' };
    scene.add(nubes);
    // 1.206 · Con fondo: los tejados de media distancia y los de al lado, más cerca; al moverte se desplazan distinto que lo lejano
    capasVista = CAPAS_VISTA.map(({ capa, radio, extra }) => {
      const fases = [texturaVista(pintarVistaTerraza(hora, vistaFase, capa))];
      const mat = own('materials', new MeshBasicMaterial({ map: fases[0], side: BackSide, fog: false, alphaTest: 0.5 }));
      const { alto: altoCapa, centro } = cilindroDeCapa(radio, extra);
      const malla = new Mesh(own('geometries', new CylinderGeometry(radio, radio, altoCapa, 48, 1, true, -VISTA.abre / 2, VISTA.abre)), mat);
      malla.position.set(vista.position.x, centro, vista.position.z);
      malla.userData = { vista: capa };
      scene.add(malla);
      return { capa, mat, fases };
    });
  }
  /** La vista de la fase `k` de esta hora (se pinta la primera vez que hace falta). */
  const faseDeVista = (k) => (vistaFases[k] ??= texturaVista(pintarVistaTerraza(hora, k)));
  const faseDeCapa = (c, k) => (c.fases[k] ??= texturaVista(pintarVistaTerraza(hora, k, c.capa)));
  const tirarFasesDeVista = () => {
    for (const t of vistaFases) t?.dispose();
    vistaFases = [];
    for (const c of capasVista) {
      for (const t of c.fases) t?.dispose();
      c.fases = [];
    }
  };
  /** Pone la fase `k` en la vista y en sus capas. */
  const ponFaseDeVista = (k) => {
    vistaMat.map = faseDeVista(k);
    for (const c of capasVista) c.mat.map = faseDeCapa(c, k);
  };

  const woodMats = [];
  const tinted = (material) => {
    if (!material.map) material.userData.base = material.color.clone();
    woodMats.push(material);
    return own('materials', material);
  };
  // 1.89.3: los muebles sin dibujo propio llevan la misma piel y el mismo tinte de la hora que los dibujados, en tu piso y de visita
  const skinMap = own('textures', furnitureSkinTexture());
  const skinMat = tinted(new MeshBasicMaterial({ vertexColors: true, map: skinMap }));
  // Los muebles del layout: mismas celdas y giros que la vista isométrica
  const furniture = new Group();
  scene.add(furniture);
  const usedShared = new Set();
  const meshes = [];
  // 1.195 · La miniatura de prueba (`probar`): se dibuja en tu piso para ver cómo quedaría, sin tocarse ni guardarse
  let prueba = null;
  // 1.192 · Cada miniatura, en un solo expositor: el reparto de este piso, para dibujar sus expositores
  let reparto = repartoResuelto(room);
  repartoDeExpositores(reparto);
  const lamps = [];
  for (const item of room.items) {
    const cat = catalogItem(item.id);
    // La ventana y las mesas tienen su propia pieza, más abajo
    if (!cat || OWN_PIECES.has(item.id) || PIXEL_TABLES.has(item.id) || isRetirado(item.id)) continue;
    // Tus libros van en la estantería que hace de tal; si hay otra, entera, con sus libros de relleno
    const esLaMia = ESTANTERIAS.has(item.id) && item.uid === nearShelf?.uid;
    const geometry = catalogGeometry(item, cat, esLaMia && Boolean(shelfBooks), ESTANTERIAS.has(item.id) && !esLaMia);
    usedShared.add(geometry);
    const skin = tintar(cat.tonos[item.tono], item.acabado);
    const kit = item.id === 'lampara-pie' ? lampKit(skin) : null;
    const tapizado = item.id === 'sillon' || item.id === 'sillon-capa';
    const mesh = new Mesh(geometry, tapizado ? fabricOf(skin) : kit ? [kit.body, kit.shade] : [skinMat, glow]);
    // 1.101 · El sillón de la capa: el sillón tapizado de la casa y, encima, su capa y el cojín del antifaz con la piel de siempre
    if (item.id === 'sillon-capa') {
      const capa = capeGeometry(item, cat);
      usedShared.add(capa);
      mesh.add(new Mesh(capa, [skinMat, glow]));
    }
    if (cat.capa === 'pared') mesh.position.copy(origenPared(item, ROOM));
    else mesh.position.set(item.x, heightOf(room, item), item.y);
    // Tu estantería se toca igual sea cual sea el modelo
    mesh.userData = { uid: item.uid, id: esLaMia ? 'estanteria' : item.id, rot: item.rot ?? 0 };
    furniture.add(mesh);
    meshes.push(mesh);
    if (cat.luz && lamps.length < MAX_LAMPS) {
      const [lx, ly, lz] = cat.luz;
      const enPared = { fondo: [lx, 0.4], izq: [0.4, lx], der: [-0.4, lx], frente: [-lx, -0.4] }[item.pared] ?? [lx, 0.4];
      lamps.push({ item, mesh, at: cat.capa === 'pared' ? mesh.position.clone().add(new Vector3(enPared[0], lz, enPared[1])) : mesh.position.clone().add(new Vector3(lx, lz, ly)) });
    }
  }

  // 1.204 · Los muebles de las salas de la casa, cada uno en su sala (sus casillas cuentan desde la esquina de la sala). Todo con
  // la geometría del catálogo: las piezas propias del cuarto (mesas en píxeles, la estantería de tus libros) no van aquí
  const enSalas = [];
  if (conSalas) {
    for (const id of salasDe(room)) {
      const o = origenSala(room, id);
      const comoPiso = salaComoPiso(room, id);
      for (const item of itemsDeSala(room, id)) {
        const cat = catalogItem(item.id);
        if (!cat || OWN_PIECES.has(item.id) || isRetirado(item.id) || cat.capa === 'pared') continue;
        const geometry = catalogGeometry(item, cat, false, true);
        usedShared.add(geometry);
        const skin = tintar(cat.tonos[item.tono], item.acabado);
        const kit = item.id === 'lampara-pie' ? lampKit(skin) : null;
        const tapizado = item.id === 'sillon' || item.id === 'sillon-capa';
        const mesh = new Mesh(geometry, tapizado ? fabricOf(skin) : kit ? [kit.body, kit.shade] : [skinMat, glow]);
        if (item.id === 'sillon-capa') {
          const capa = capeGeometry(item, cat);
          usedShared.add(capa);
          mesh.add(new Mesh(capa, [skinMat, glow]));
        }
        mesh.position.set(o.x + item.x, heightOf(comoPiso, item), o.z + item.y);
        mesh.userData = { uid: item.uid, id: item.id, rot: item.rot ?? 0, sala: id };
        furniture.add(mesh);
        meshes.push(mesh);
        enSalas.push({ item, sala: comoPiso, o });
        if (cat.luz && lamps.length < MAX_LAMPS) {
          const [lx, ly, lz] = cat.luz;
          lamps.push({ item, mesh, at: mesh.position.clone().add(new Vector3(lx, lz, ly)) });
        }
      }
    }
  }

  // 1.206 · Las miniaturas de la galería, cada una sola en su sitio (a medio montar, como vaya), y la placa de cada sitio
  // 1.225: cada miniatura de la galería, en `minisMuseo` (serie → malla), y cada placa, en `placasPorSerie`: al montar ahí una pieza
  // que llega en su caja se cambian sin volver a montar la escena (`peana`, abajo)
  const minisMuseo = new Map();
  const placasPorSerie = new Map();
  const origenMuseo = room.sala === 'galeria' ? { x: 0, z: 0 } : conMuseo ? origenSala(room, 'galeria') : null;
  // 1.226 · Cómo va girada cada una en su peana (cuartos de vuelta sobre su sitio, galeriaMuseo.js); `miniatura.girar` lo cambia
  const girosMuseo = { ...(limpiarGiros(room.giros) ?? {}) };
  /**
   * La miniatura `id` sobre el sitio `s` de la galería: su malla, su escala y dónde va (sin añadirla a la escena). 1.226: dentro de
   * un grupo con el eje en el centro de su sitio, para girarla en su peana sin que se mueva de ella.
   */
  function mallaDePeana(s, id) {
    const cat = catalogItem(id);
    if (!cat) return null;
    const geometry = catalogGeometry({ id, tono: 0, rot: (s.rot + (girosMuseo[s.serie] ?? 0)) % 4, uid: 0 }, cat, false, true);
    usedShared.add(geometry);
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const alto = Math.max(0.1, geometry.boundingBox.max.y);
    const sc = s.grande ? 0.82 : Math.min(0.5, 0.64 / alto);
    const mesh = new Mesh(geometry, [skinMat, glow]);
    mesh.scale.setScalar(sc);
    const o = origenMuseo;
    const grupo = new Group();
    grupo.position.set(o.x + s.x + s.w / 2, s.grande ? ALTO_PEANA : ALTO_COLUMNA, o.z + s.y + s.d / 2);
    mesh.position.set((-s.w * sc) / 2, 0, (-s.d * sc) / 2);
    grupo.add(mesh);
    mesh.userData = { id, peana: s.serie };
    grupo.userData = { id, peana: s.serie, alto: alto * sc };
    return grupo;
  }
  const propioMuseo = Boolean(piso?.propio);
  /** La segunda línea de la placa de un sitio («3 de 6 piezas», «Aún no la tienes»…), o null. */
  function segundaDePlaca(s) {
    const lugar = { cuarto: propioMuseo ? 'Está en tu cuarto' : 'Está en su cuarto', terraza: 'Está en la terracita', casa: 'Está en otra parte de tu casa' };
    const fase = s.id ? faseDe(s.id) : 0;
    return s.estado === 'tapada' ? (propioMuseo ? 'Aún no la tienes' : 'Aún no la tiene') : s.estado === 'fuera' ? lugar[s.donde] ?? lugar.casa : fase && fase < 6 ? `${fase} de 6 piezas` : null;
  }
  const texturaDePlaca = (s, p) => {
    const tex = own('textures', new CanvasTexture(placaDeMuseo([s.nombre, segundaDePlaca(s)], p.ancho, p.alto)));
    tex.colorSpace = SRGBColorSpace;
    return tex;
  };
  if (sitiosMuseo) {
    for (const s of sitiosMuseo) {
      if (s.estado !== 'aqui') continue;
      const mesh = mallaDePeana(s, s.id);
      if (!mesh) continue;
      minisMuseo.set(s.serie, mesh);
      furniture.add(mesh);
    }
    for (const p of placasMuseo) {
      const s = p.sitio;
      const plano = new Mesh(own('geometries', new PlaneGeometry(p.ancho, p.alto)), tinted(new MeshBasicMaterial({ map: texturaDePlaca(s, p) })));
      const giro = { 0: 0, 2: Math.PI, 1: -Math.PI / 2, 3: Math.PI / 2 }[p.giro] ?? 0;
      plano.rotation.y = giro;
      plano.position.set(p.x + Math.sin(giro) * 0.008, p.y, p.z + Math.cos(giro) * 0.008);
      placasPorSerie.set(s.serie, { plano, p });
      scene.add(plano);
    }
  }

  // 1.89.3: sentado no ves tu propio asiento: al girar, su respaldo o sus brazos tapaban media pantalla. De cerca de una balda, sí
  const seatMesh = seat ? meshes.find((m) => m.userData.uid === seat.uid) : null;
  let bookOnSeat = false;
  // La estantería lleva su luz dibujada, como el sillón y la lámpara: así la luz del suelo no la quema y sigue igual
  const shelf = mainShelf(room);
  const shelfPoint = (lx, ly, lz) => {
    const cat = catalogItem(shelf.id);
    const [a, b] = turned(cat, shelf.rot, [lx, ly, 0, lx, ly, 0]);
    return new Vector3(shelf.x + a, lz, shelf.y + b);
  };
  const pieceMats = [];
  // 1.88.2: los seres del piso, como en el isométrico (`beingsNow` de piso.js): los místicos sobre su peana, la mascota
  // sobre su cojín, los muebles vivos y los destellos de un acabado. Cada uno es su mismo dibujo de pixelfx en un lienzo de
  // 72 px, de pie frente a la cámara, a la escala del piso isométrico (18 px por celda) y en el centro de su mueble, a la
  // altura de lo que lo sostiene (`heightOf`). Leen el piso guardado tal cual: no se guarda ni se cambia nada.
  const beings = [];
  const BEING_W = 72 / 18;
  const BEING_H = 72 / (18 * (Math.sqrt(3) / 2));
  for (const { item, sala: donde, o } of [...room.items.map((item) => ({ item, sala: room, o: { x: 0, z: 0 } })), ...enSalas]) {
    const cat = catalogItem(item.id);
    if (!cat) continue;
    const rc = rectOf(item);
    const cx = o.x + (rc.x0 + rc.x1) / 2;
    const cy = o.z + (rc.y0 + rc.y1) / 2;
    const wants = [];
    if (!EFECTOS_APAGADOS && item.acabado && cat.capa !== 'pared') wants.push({ id: 'chispas-acabado', z: heightOf(donde, item), opts: { acabado: item.acabado, ancho: Math.max(rc.x1 - rc.x0, rc.y1 - rc.y0) }, lit: false });
    if (tieneVida(item)) {
      const lift = cat.vivo ? 0 : cat.mascota ? 0.2 : 0.22;
      wants.push({ id: item.id, z: heightOf(donde, item) + lift, opts: { tono: item.tono, flip: cat.mascota || cat.vivo ? item.rot === 1 || item.rot === 2 : false }, lit: Boolean(cat.mascota || cat.vivo) });
    }
    for (const w of wants) {
      if (!misticoOf(w.id)) continue;
      const art = misticoSprite(w.id);
      art.paint(1.3, w.opts);
      const map = own('textures', new CanvasTexture(art.canvas));
      map.magFilter = NearestFilter;
      map.minFilter = NearestFilter;
      map.generateMipmaps = false;
      map.colorSpace = SRGBColorSpace;
      const material = own('materials', new SpriteMaterial({ map, transparent: true, depthWrite: false, alphaTest: 0.02 }));
      // La mascota y lo vivo reciben la luz de la hora, como los muebles; los místicos y los destellos dan la suya
      if (w.lit) tinted(material);
      const sprite = new Sprite(material);
      sprite.center.set(art.ax / 72, 1 - art.ay / 72);
      sprite.scale.set(BEING_W, BEING_H, 1);
      sprite.position.set(cx, w.z, cy);
      sprite.userData = { uid: item.uid, id: w.id, being: true };
      sprite.raycast = () => {};
      scene.add(sprite);
      beings.push({ uid: item.uid, id: w.id, art, map, opts: w.opts, sprite });
    }
  }
  // 1.109 · El mapache crupier, si es el compañero de quien vive aquí (`setCompanero`): el primer compañero con volúmenes de
  // verdad (mapache3d.js), con la misma piel y la misma luz de la hora que los muebles. Se queda contigo en el suelo, delante
  // del sillón y a la vista, mirándote; quieto hace malabares y guiña. Con movimiento reducido, quieto y con su ficha en la mano.
  const mapache = (() => {
    const mat = [skinMat, glow];
    const geo = (boxes, [ox, oy, oz] = [0, 0, 0]) => own('geometries', geometryOf(boxes.map((x) => ({ ...x, b: [x.b[0] - ox, x.b[1] - oy, x.b[2] - oz, x.b[3] - ox, x.b[4] - oy, x.b[5] - oz] }))));
    const raiz = new Group();
    const cuerpo = new Group();
    raiz.add(cuerpo);
    cuerpo.add(new Mesh(geo(MAPACHE.cuerpo), mat));
    const cola = new Group();
    const [cx, cy, cz] = MAPACHE.pivoteCola;
    cola.position.set(cx, cz, cy);
    cola.add(new Mesh(geo(MAPACHE.cola), mat));
    cuerpo.add(cola);
    const fichaGeo = geo(MAPACHE.ficha);
    const fichas = [0, 1, 2].map(() => cuerpo.add(new Mesh(fichaGeo, mat)).children.at(-1));
    const parpados = MAPACHE.parpados.map((p) => cuerpo.add(new Mesh(geo([p]), mat)).children.at(-1));
    raiz.visible = false;
    raiz.userData = { being: true, id: 'mapache-crupier' };
    scene.add(raiz);
    return { raiz, cuerpo, cola, fichas, parpados, on: false, steps: 0 };
  })();
  /** Dónde se pone: el primer hueco libre del suelo delante del sillón que se vea bien desde él (sin mirar a otro lado). */
  function sitioMapache() {
    const libre = (x, y) =>
      x > 0.45 && x < ROOM.w - 0.45 && y > 0.45 && y < ROOM.d - 0.45 &&
      !room.items.some((i) => {
        if (catalogItem(i.id)?.capa !== 'suelo' && !OWN_PIECES.has(i.id)) return false;
        if (catalogItem(i.id)?.capa === 'pared') return false;
        const r = rectOf(i);
        return x > r.x0 - 0.3 && x < r.x1 + 0.3 && y > r.y0 - 0.3 && y < r.y1 + 0.3;
      });
    // Con la cámara de verdad desde el sillón (su giro y su inclinación de ahora) y el campo de visión con que se dibuja
    aim();
    const cam = camera.clone();
    cam.fov = Math.min(fullFov, seatedFovMax);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const eye = cam.position.clone();
    const f = cam.getWorldDirection(new Vector3()).setY(0).normalize();
    const side = new Vector3(-f.z, 0, f.x);
    const ve = (x, y, z) => {
      const q = new Vector3(x, z, y).project(cam);
      return q.z < 1 && Math.abs(q.x) < 0.68 && q.y > -0.82 && q.y < 0.7;
    };
    // Y que ningún mueble se interponga (la mesa baja delante del sillón lo taparía)
    const rayo = new Raycaster();
    const libreDeVista = (x, y, z) => {
      const p = new Vector3(x, z, y);
      const d = p.clone().sub(eye);
      const lejos = d.length();
      rayo.set(eye, d.normalize());
      rayo.far = lejos;
      return !rayo.intersectObjects(scene.children.filter((o) => o !== mapache.raiz), true).some((h) => h.distance < lejos - 0.15 && h.object.visible);
    };
    const huecos = [];
    for (const d of [2.2, 2.6, 1.9, 3.1, 3.6, 4.2, 1.6]) {
      for (const k of [0.3, -0.3, 0.12, -0.12, 0.5, -0.5]) {
        const x = eye.x + f.x * d + side.x * d * k;
        const y = eye.z + f.z * d + side.z * d * k;
        if (libre(x, y) && ve(x, y, 0) && ve(x, y, MAPACHE.alto)) huecos.push([x, y]);
      }
    }
    // Entero a la vista (de los pies a las orejas); si no hay sitio así (la mesa baja tapa el suelo de delante), de medio
    // cuerpo arriba; y si tampoco, el primer hueco libre en el encuadre
    return huecos.find(([x, y]) => libreDeVista(x, y, 0.14) && libreDeVista(x, y, 0.65)) ?? huecos.find(([x, y]) => libreDeVista(x, y, 0.35) && libreDeVista(x, y, 0.65)) ?? huecos[0] ?? null;
  }
  function ponerMapache() {
    const at = mapache.on ? sitioMapache() : null;
    mapache.raiz.visible = Boolean(at);
    if (!at) return;
    mapache.raiz.position.set(at[0], 0, at[1]);
    // Mirándote, al asiento
    mapache.raiz.rotation.y = Math.atan2(home.pos.x - at[0], home.pos.z - at[1]);
    poseDelMapache(1.3);
  }
  function poseDelMapache(t) {
    const p = poseMapache(t, { quieto: Boolean(motion?.matches) });
    mapache.cuerpo.position.y = p.bote;
    mapache.cola.rotation.y = p.cola;
    mapache.fichas.forEach((m, i) => {
      const at = p.fichas[i];
      m.visible = Boolean(at);
      if (at) m.position.set(at[0], at[2], at[1]);
    });
    mapache.parpados.forEach((m, i) => (m.visible = p.parpados[i]));
  }

  let woodLit = null;
  let woodOff = null;
  let woodMat = null;
  if (shelf) {
    const cat = catalogItem(shelf.id);
    const tono = cat.tonos[shelf.tono];
    const lights = lamps.map((l) => {
      const [x, y] = unturned(cat, shelf.rot, l.at.x - shelf.x, l.at.z - shelf.y);
      return { x, y, z: l.at.y };
    });
    if (shelf.id === 'estanteria') {
      woodLit = own('textures', shelfTexture(tono, { lights, lit: true }));
      woodOff = own('textures', shelfTexture(tono, { lights, lit: false }));
      woodMat = tinted(new MeshBasicMaterial({ map: woodLit }));
      const key = `estanteria-armazon|${shelf.rot}`;
      if (!shared.has(key)) shared.set(key, woodShelf((b) => turned(cat, shelf.rot, b)));
      usedShared.add(shared.get(key));
      const frame = new Mesh(shared.get(key), woodMat);
      frame.position.set(shelf.x, heightOf(room, shelf), shelf.y);
      frame.userData = { uid: shelf.uid, id: 'estanteria', rot: shelf.rot ?? 0 };
      furniture.add(frame);
      meshes.push(frame);
    }
    // Su sombra en el suelo, junto a la base: una lámina encima que no cambia el dibujo del suelo
    const [fx0, fy0, , fx1, fy1] = turned(cat, shelf.rot, [0, 0, 0, cat.w, cat.d, 0]);
    const MARGIN = 0.14;
    const foot = new Mesh(own('geometries', new PlaneGeometry(fx1 - fx0 + MARGIN * 2, fy1 - fy0 + MARGIN * 2)), own('materials', new MeshBasicMaterial({ map: own('textures', footShadowTexture(fx1 - fx0, fy1 - fy0, MARGIN)), transparent: true, alphaTest: 0.1, depthWrite: false })));
    foot.rotation.x = -Math.PI / 2;
    foot.position.set(shelf.x + (fx0 + fx1) / 2, heightOf(room, shelf) + 0.004, shelf.y + (fy0 + fy1) / 2);
    foot.userData = { id: 'estanteria' };
    furniture.add(foot);
  }

  // 1.208 · La hucha de las obras (cerdoHucha.js, HuchaEscena.jsx): el cerdito de cerámica encima de tu estantería, a lo largo de
  // ella y con un ojo de buey hacia el cuarto, en la casilla de arriba más cerca del centro que no tenga nada encima. Llega cuando
  // el panel sabe lo que tiene dentro (`llenarHucha`) y todo lo suyo pasa aquí: la cámara se acerca, caen las monedas, se rompe
  // 1.209 · El calendario de visitas (calendarioPuerta.js, CalendarioEscena.jsx): colgado por dentro de la puerta de tu cuarto. Llega
  // cuando el panel sabe cómo va (`pintarCalendario`); de cerca, todo pasa aquí: la cámara se acerca, el sello estampa la casilla
  // y saltan las monedas. Solo en tu piso y con la migración.
  let calendario = null;
  function pintarCalendario(estado) {
    if (arriba || destroyed) return;
    const door = room.items.find((i) => i.id === 'puerta-piso');
    if (!door || (door.pared !== 'fondo' && door.pared !== 'izq')) return;
    if (estado == null) {
      if (calendario) for (const m of calendario.partes) m.visible = false;
      if (calendario) calendario.grupo.visible = false;
      invalidate();
      return;
    }
    if (!calendario) {
      calendario = crearCalendario({ scene, puerta: door, tinted, invalidate, reduced });
      meshes.push(...calendario.partes);
    }
    calendario.grupo.visible = true;
    for (const m of calendario.partes) m.visible = true;
    calendario.pintar(estado);
  }

  // 1.210 · Tu huertecito (huertoTerraza.js, HuertoEscena.jsx): la jardinera a caballo sobre la barandilla de la terracita, con sus
  // seis macetas. Llega cuando el panel sabe cómo va (`pintarHuerto`); de cerca, todo pasa aquí: la cámara se pone delante de la
  // maceta, la regadera riega, el sobre siembra y saltan los Libocoins al recoger. Solo en tu piso, con la terracita y la migración.
  let huerto = null;
  function pintarHuerto(h, crece = null) {
    if (arriba || destroyed || !terrazaSuelo) return;
    if (h == null || !h.terraza) {
      if (huerto) huerto.grupo.visible = false;
      invalidate();
      return;
    }
    if (!huerto) huerto = crearHuerto({ scene, terraza: terrazaSuelo, geometryOf, mats: [skinMat, glow], color: linear, tinted, invalidate, reduced });
    huerto.grupo.visible = true;
    huerto.pintar(h, crece);
  }

  // 1.212 · «Lectura con premio» (huerto.js): el día que traes tu planta perfecta a casa, brilla. Un halo dorado sobre cada planta
  // perfecta de tu piso que late despacio (quieto con «reducir movimiento»); al día siguiente, ya no
  let halos = [];
  let haloTimer = 0;
  let haloMat = null;
  function brilloPerfecta(on) {
    if (arriba || destroyed) return;
    clearInterval(haloTimer);
    haloTimer = 0;
    for (const h of halos) scene.remove(h);
    halos = [];
    // Las del cuarto y las de las salas (la terracita…): sus mallas, estén donde estén
    const plantas = on ? meshes.filter((m) => typeof m.userData?.id === 'string' && m.userData.id.startsWith('planta-perfecta-')) : [];
    if (plantas.length) {
      if (!haloMat) {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
        grad.addColorStop(0, 'rgba(255, 232, 160, 0.9)');
        grad.addColorStop(0.45, 'rgba(255, 206, 110, 0.38)');
        grad.addColorStop(1, 'rgba(255, 190, 90, 0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
        const tex = own('textures', new CanvasTexture(c));
        tex.colorSpace = SRGBColorSpace;
        haloMat = own('materials', new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.9 }));
      }
      for (const m of plantas) {
        const caja = new Box3().setFromObject(m);
        const s = new Sprite(haloMat);
        s.position.set((caja.min.x + caja.max.x) / 2, (caja.min.y + caja.max.y) / 2 + 0.15, (caja.min.z + caja.max.z) / 2);
        s.scale.set(2.4, 2.4, 1);
        s.userData = { id: 'halo-perfecta' };
        scene.add(s);
        halos.push(s);
      }
      if (!reduced()) {
        const t0 = performance.now();
        haloTimer = setInterval(() => {
          if (destroyed) return clearInterval(haloTimer);
          haloMat.opacity = 0.75 + 0.25 * Math.sin((performance.now() - t0) / 700);
          invalidate();
        }, 120);
      }
    }
    invalidate();
  }

  let hucha = null;
  function llenarHucha(f) {
    if (!shelf || arriba || destroyed) return;
    if (f == null) {
      if (hucha) hucha.mesh.visible = false;
      invalidate();
      return;
    }
    if (!hucha) {
      const rc = rectOf(shelf);
      const aLoLargo = rc.x1 - rc.x0 >= rc.y1 - rc.y0;
      const celdas = aLoLargo ? [[rc.x0 + 0.5, (rc.y0 + rc.y1) / 2], [rc.x1 - 0.5, (rc.y0 + rc.y1) / 2]] : [[(rc.x0 + rc.x1) / 2, rc.y0 + 0.5], [(rc.x0 + rc.x1) / 2, rc.y1 - 0.5]];
      const ocupada = ([cx, cy]) => room.items.some((o) => o.uid !== shelf.uid && catalogItem(o.id)?.capa === 'encima' && ((r) => cx > r.x0 && cx < r.x1 && cy > r.y0 && cy < r.y1)(rectOf(o)));
      // La más cerca del centro del cuarto primero, que se ve mejor desde el sillón
      const lejos = ([cx, cy]) => Math.hypot(cx - ROOM.w / 2, cy - ROOM.d / 2);
      const orden = [...celdas].sort((a, b) => lejos(a) - lejos(b));
      // En la hornacina de una variante, en medio si está libre (las celdas de los lados quedan tras el arco o la pilastra)
      if (catalogItem(shelf.id).hornacina && !celdas.some(ocupada)) {
        const c = shelfPoint(1, 0.5, 0);
        orden.unshift([c.x, c.z]);
      }
      const [cx, cy] = orden.find((c) => !ocupada(c)) ?? orden[0];
      const tope = heightOf(room, shelf) + (catalogItem(shelf.id).sup ?? 3.4);
      // Lo que salta al romperla rebota en la estantería y, si cae fuera, sigue hasta el suelo
      const suelo = (x, z) => (x > rc.x0 && x < rc.x1 && z > rc.y0 && z < rc.y1 ? tope : 0);
      hucha = crearHucha({ scene, sitio: { x: cx, y: tope, z: cy, rot: aLoLargo ? 0 : Math.PI / 2 }, suelo, geometryOf, mats: [skinMat, glow], color: linear, tinted, invalidate, reduced });
      meshes.push(hucha.mesh);
    }
    hucha.mesh.visible = true;
    hucha.llenar(f);
    invalidate();
  }

  // Tus libros (1.88): cada ejemplar es el mismo modelo que el libro de la mesa, de pie, con el lomo hacia ti y la portada
  // real de su edición en la tapa. Tu lectura, de frente en la balda de la lámpara; en las otras, el último se gira para
  // enseñar su portada. La luz es la de la hora, la misma que en la mesa
  const shelfSpots = [];
  // Lo que ocupan los libros de cada balda (en coordenadas de la estantería), para acercarse a ellos y no a la madera vacía
  const rowBoxes = [null, null, null];
  let shelfCoverReal = false;
  // Cuántos ejemplares llevan ya su portada real, y cuántos su lomo auténtico
  let shelfFaces = 0;
  let shelfSpines = 0;
  let shelfCoverReady = Promise.resolve();
  // Lo que se tira y se rehace al cambiar los libros: la memoria de cada tanda no se queda en la tarjeta
  const freshKit = () => ({ materials: [], textures: [], geometries: [], meshes: [] });
  const release = (kit) => {
    for (const m of kit.materials) m.dispose();
    for (const t of kit.textures) t.dispose();
    for (const g of kit.geometries) g.dispose();
  };
  // El libro de la mesa está tumbado (x: ancho, con el lomo en -x; y: grueso, con la tapa arriba; z: largo, el pie en +z).
  // De pie: el ancho va hacia dentro de la balda (el lomo, hacia ti), la tapa mira a +x y la cabeza queda arriba
  const UPRIGHT = new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(1, 0, 0), new Vector3(0, -1, 0));
  const standing = (dims) => {
    const g = pixelBook(dims);
    g.applyMatrix4(UPRIGHT);
    g.translate(-dims.thick / 2, 0, 0);
    return g;
  };
  const SHOW_MS = 420;
  const ease = (v) => {
    const t = Math.max(0, Math.min(1, v));
    return t * t * (3 - 2 * t);
  };
  /** Primero sale entero (lo bastante para girar sin rozar a sus vecinos) y después gira; al volver, al revés. */
  const poseSpot = (s) => {
    if (s.lead) {
      s.hit.position.z = PULL * ease(s.show);
      return;
    }
    // Entero por delante del canto de la estantería (sus laterales llegan a BALDA.front; los libros están en 0,6), con un
    // margen: así gira sin rozar a sus vecinos ni a los laterales
    const out = BALDA.front - 0.6 + 0.03 + s.width / 2 - s.depth;
    // Recto hacia fuera de la balda, aunque el libro esté un poco girado: así no se mete en el sitio de su vecino
    const along = out * ease(s.show / 0.45);
    const turning = ease((s.show - 0.45) / 0.55);
    // Al girar, la tapa quedaría corrida hacia un lado (gira sobre el lomo): ya fuera de la balda, se desliza para que
    // la portada quede delante de su sitio y, en los extremos, dentro de la fila que enseña la cámara
    const box = rowBoxes[s.row];
    const half = s.width / 2;
    const want = box && box.x1 - box.x0 > s.width ? Math.max(box.x0 + half, Math.min(box.x1 - half, s.x)) : s.x;
    s.hit.position.x = -along * Math.sin(s.turn) + (want - s.x + s.depth) * turning;
    s.hit.position.z = along * Math.cos(s.turn);
    s.hit.rotation.y = (-Math.PI / 2 - s.turn) * turning;
  };
  let shelfLayer = null;
  let shelfKit = null;
  const buildShelfBooks = (data) => {
    if (shelfLayer) {
      furniture.remove(shelfLayer);
      release(shelfKit);
      const gone = new Set(shelfKit.meshes);
      for (let k = meshes.length - 1; k >= 0; k -= 1) if (gone.has(meshes[k])) meshes.splice(k, 1);
      for (let k = woodMats.length - 1; k >= 0; k -= 1) if (shelfKit.materials.includes(woodMats[k])) woodMats.splice(k, 1);
    }
    shelfSpots.length = 0;
    rowBoxes.fill(null);
    shelfCoverReal = false;
    shelfFaces = 0;
    shelfSpines = 0;
    shelfCoverReady = Promise.resolve();
    shelfLayer = null;
    shelfKit = null;
    if (!shelf || !data) return;
    const kit = freshKit();
    shelfKit = kit;
    const layer = new Group();
    shelfLayer = layer;
    furniture.add(layer);
    const own = (kind, x) => (kit[kind].push(x), x);
    // Como en la mesa: la textura manda y la hora la tiñe
    const tinted = (material) => {
      woodMats.push(material);
      return own('materials', material);
    };
    const meshesAdd = (mesh) => {
      kit.meshes.push(mesh);
      meshes.push(mesh);
    };
    const canvasTex = (canvas) => {
      const tex = own('textures', new CanvasTexture(canvas));
      tex.colorSpace = SRGBColorSpace;
      tex.minFilter = LinearFilter;
      tex.generateMipmaps = false;
      return tex;
    };
    const base = [0, -Math.PI / 2, Math.PI, Math.PI / 2][shelf.rot ?? 0];
    const lift = heightOf(room, shelf);
    const DEPTH = 0.56;
    const FRONT_Y = 0.6;
    const shadowMap = own('textures', contactShadowTexture());
    const shadowMat = own('materials', new MeshBasicMaterial({ map: shadowMap, color: '#1a0d08', transparent: true, opacity: 0.7, depthWrite: false }));
    const plateOf = (x, z, width, depth, turn = 0) => {
      const plate = new Mesh(own('geometries', new PlaneGeometry(width, depth)), shadowMat);
      plate.rotation.x = -Math.PI / 2;
      plate.rotation.z = base + turn;
      plate.position.copy(shelfPoint(x, FRONT_Y, z + lift + 0.003));
      plate.userData = { id: 'estanteria' };
      layer.add(plate);
    };
    const place = (x, z, height, size, turn) => {
      const group = new Group();
      group.position.copy(shelfPoint(x, FRONT_Y, z + height / 2 + lift));
      group.rotation.y = base + turn;
      // Lo que se toca: [ancho, alto, hondo], con la cara de delante en z = hondo / 2
      group.userData = { size };
      return group;
    };
    /**
     * Un ejemplar de pie con el modelo de la mesa: tela con su título hasta que llega su portada; entonces, la portada en la
     * tapa, la forma de su portada y el lomo (el auténtico si lo hay; si no, reconstruido con sus colores).
     */
    // 1.89.3: de lejos, el lomo se promedia en vez de saltar de píxel en píxel (las letras hacían ruido); de cerca sigue siendo pixel
    const spineMap = (data) => {
      const map = own('textures', bookTexture(data));
      map.minFilter = LinearFilter;
      map.generateMipmaps = false;
      return map;
    };
    const standingBook = (item, length, thick, width, face) => {
      const dims = { width, length, thick, board: Math.max(0.012, thick * 0.11) };
      const cover = tinted(new MeshBasicMaterial({ map: canvasTex(clothCover(item)) }));
      reflejoDeTela(cover, oroBalda);
      const pages = tinted(new MeshBasicMaterial({ map: spineMap(item) }));
      const body = new Mesh(own('geometries', standing(dims)), [pages, cover]);
      body.userData = { id: 'estanteria' };
      const ready = Promise.resolve(face)
        .catch(() => null)
        .then((got) => {
          if (!got || destroyed || shelfKit !== kit) return null;
          if (got.look) {
            pages.map = spineMap({ ...item, look: got.look });
            pages.needsUpdate = true;
            if (got.look.authentic) shelfSpines += 1;
          }
          if (got.cover) {
            cover.map = canvasTex(got.cover);
            cover.needsUpdate = true;
            shelfFaces += 1;
          }
          invalidate();
          return got;
        });
      return { body, dims, ready };
    };

    // Tu lectura: el mismo ejemplar que en la mesa (medidas, lomo y portada), de pie y de frente
    // En una visita sin libros compartidos no hay cubierta: la estantería se queda vacía
    const c = data.cover;
    const COVER_X = 1.42;
    const coverWidth = c ? bookDims(c).width : 0;
    if (c) {
    const coverDims = bookDims(c);
    const coverThick = coverDims.thick;
    const coverHeight = coverDims.length;
    const coverGroup = place(COVER_X, BALDA.z1, coverHeight, [coverWidth, coverHeight, coverThick], COVER_TURN);
    // Tu lectura, de frente: el mismo libro girado para que su tapa mire hacia ti
    const coverHold = new Group();
    // La portada grande (la de la mesa) y el lomo de su cara: los dos, como en la mesa
    const coverFace = Promise.all([Promise.resolve(c.coverLoad).catch(() => null), Promise.resolve(c.face).catch(() => null)]).then(([image, face]) => (image ? { cover: coverCanvas(image, 180, Math.round(180 / (image.naturalWidth / image.naturalHeight))), aspect: image.naturalWidth / image.naturalHeight, look: face?.look ?? null } : face));
    const lead = standingBook(c, coverHeight, coverThick, coverWidth, coverFace);
    lead.body.rotation.y = -Math.PI / 2;
    coverHold.add(lead.body);
    coverGroup.add(coverHold);
    layer.add(coverGroup);
    plateOf(COVER_X, BALDA.z1, coverWidth + 0.16, coverThick + 0.2, COVER_TURN);
    shelfSpots.push({ id: c.id, row: 2, group: coverGroup, hit: coverHold, lead: true, show: 0, turn: 0, depth: 0, width: coverThick });
    meshesAdd(lead.body);
    rowBoxes[2] = { x0: COVER_X - coverWidth / 2, x1: COVER_X + coverWidth / 2, top: BALDA.z1 + coverHeight };
    shelfCoverReady = lead.ready.then((got) => {
      if (!got?.cover || shelfKit !== kit) return;
      const w = bookDims(c, got.aspect).width;
      lead.body.geometry = own('geometries', standing({ ...lead.dims, width: w }));
      coverGroup.userData.size[0] = w;
      shelfCoverReal = true;
    });
    }

    data.rows.forEach((items, row) => {
      if (!items.length) return;
      const floorZ = ROW_FLOOR[row];
      // Hasta donde llega lo que ocupa el último, girado
      const lastEnd = Math.max(...items.map((i) => i.x + i.w / 2 + (i.extent ?? i.w) / 2));
      // Arriba se arriman a la cubierta
      const shift = row === 2 ? Math.max(0, COVER_X - coverWidth / 2 - 0.05 - (BALDA.x0 + lastEnd)) : 0;
      items.forEach((item) => {
        // Las medidas del ejemplar, las de la mesa (`bookDims`), hasta que su portada le dé la proporción
        const length = Math.min((row === 2 ? BALDA.ceiling - BALDA.z1 : 0.96) - 0.06, item.dims.length);
        const width = item.dims.width;
        const x = BALDA.x0 + shift + item.x + item.w / 2;
        // El de cara se queda en medio de su hueco; los demás, con el lomo a ras del canto de la balda
        const depth = item.display ? 0 : DEPTH / 2 - width / 2;
        const group = place(x, floorZ, length, [item.w, length, item.display ? width : DEPTH], item.turn ?? 0);
        const hold = new Group();
        const made = standingBook(item, length, item.w, width, item.face);
        made.body.position.z = depth;
        hold.add(made.body);
        group.add(hold);
        layer.add(group);
        const spot = { id: item.id, row, group, hit: hold, lead: false, show: 0, turn: item.turn ?? 0, depth, width, x };
        shelfSpots.push(spot);
        meshesAdd(made.body);
        // El libro toma la forma de su portada, sin salirse de la balda
        made.ready.then((got) => {
          if (!got?.aspect || shelfKit !== kit) return;
          const w = Math.min(DEPTH, bookDims(item, got.aspect).width);
          spot.width = w;
          made.body.geometry = own('geometries', standing({ ...made.dims, width: w }));
          if (!item.display) {
            spot.depth = DEPTH / 2 - w / 2;
            made.body.position.z = spot.depth;
          } else group.userData.size[2] = w;
          invalidate();
        });
      });
      const from = BALDA.x0 + shift;
      plateOf(from + lastEnd / 2, floorZ, lastEnd + 0.14, DEPTH + 0.16);
      const first = Math.min(...items.map((i) => i.x + i.w / 2 - (i.extent ?? i.w) / 2));
      const tall = Math.max(...items.map((i) => i.dims.length));
      rowBoxes[row] = { x0: from + first, x1: row === 2 ? COVER_X + coverWidth / 2 : from + lastEnd, top: floorZ + Math.max(tall, row === 2 && c ? bookDims(c).length : 0) };
    });
  };
  buildShelfBooks(shelfBooks);
  // Lo que cada tablón deja en sombra debajo, también sobre los lomos de la balda de abajo
  if (shelf && shelfBooks) {
    const base = [0, -Math.PI / 2, Math.PI, Math.PI / 2][shelf.rot ?? 0];
    const lift = heightOf(room, shelf);
    const fallGeo = own('geometries', new PlaneGeometry(BALDA.x1 - BALDA.x0, 0.3));
    const fallMat = own('materials', new MeshBasicMaterial({ map: own('textures', baldaShadowTexture()), transparent: true, alphaTest: 0.1, depthWrite: false }));
    for (const board of [1.1, BALDA.z0, BALDA.ceiling]) {
      const fall = new Mesh(fallGeo, fallMat);
      fall.position.copy(shelfPoint(1, 0.89, board - 0.15 + lift));
      fall.rotation.y = base;
      fall.userData = { id: 'estanteria' };
      furniture.add(fall);
    }
  }

  // Las mesas: tablero, canto y patas en píxel, con su luz dibujada, y su sombra sobre el suelo. La mesilla, solo la veta
  const tableKits = [];
  const sombraDeMesa = (item, x0, y0, x1, y1, lift) => {
    const MARGIN = 0.12;
    const foot = new Mesh(own('geometries', new PlaneGeometry(x1 - x0 + MARGIN * 2, y1 - y0 + MARGIN * 2)), own('materials', new MeshBasicMaterial({ map: own('textures', footShadowTexture(x1 - x0, y1 - y0, MARGIN)), transparent: true, alphaTest: 0.1, depthWrite: false })));
    foot.rotation.x = -Math.PI / 2;
    // Por encima de una alfombra, si la hay: el suelo de debajo no cambia
    foot.position.set(item.x + (x0 + x1) / 2, lift + 0.056, item.y + (y0 + y1) / 2);
    furniture.add(foot);
  };
  for (const item of room.items) {
    // Las variantes ya se dibujan con los demás muebles: aquí, solo su sombra
    if (MESITAS.has(item.id)) {
      const cat = catalogItem(item.id);
      const [x0, y0, , x1, y1] = turned(cat, item.rot, [0.1, 0.08, 0, cat.w - 0.1, cat.d - 0.08, 0]);
      sombraDeMesa(item, x0, y0, x1, y1, heightOf(room, item));
      continue;
    }
    if (!PIXEL_TABLES.has(item.id) && !TABLES.has(item.id)) continue;
    const cat = catalogItem(item.id);
    const tono = tintar(cat.tonos[item.tono], item.acabado);
    // Los frentes de los cajones y sus tiradores van pintados, no como patas
    const boxes = shapeOf(item.id, tono).map((box) => (item.acabado ? { ...box, c: tintar(box.c, item.acabado) } : box)).filter((box) => item.id !== 'escritorio' || box.b[4] - box.b[1] > 0.1);
    const top = boxes.reduce((a, b) => (b.b[5] > a.b[5] ? b : a));
    const [x0, y0, , x1, y1, z1] = turned(cat, item.rot, top.b);
    const lift = heightOf(room, item);
    if (PIXEL_TABLES.has(item.id)) {
      const lights = lamps.map((l) => {
        const [lx, ly] = unturned(cat, item.rot, l.at.x - item.x, l.at.z - item.y);
        return { x: lx - top.b[0], y: ly - top.b[1], z: l.at.y - lift - top.b[5] };
      });
      const size = [top.b[3] - top.b[0], top.b[4] - top.b[1]];
      const lit = own('textures', tableTexture(tono, { size, lights, lit: true }));
      const off = own('textures', tableTexture(tono, { size, lights, lit: false }));
      const material = tinted(new MeshBasicMaterial({ map: lit }));
      tableKits.push({ material, lit, off });
      if (item.id === 'escritorio') {
        const front = new Mesh(own('geometries', new PlaneGeometry(0.65, 1)), tinted(new MeshBasicMaterial({ map: own('textures', drawerTexture(tono)) })));
        const [fx, fy] = turned(cat, item.rot, [0.425, 0.905, 0, 0.425, 0.905, 0]);
        front.position.set(item.x + fx, lift + 0.6, item.y + fy);
        front.rotation.y = (-item.rot * Math.PI) / 2;
        furniture.add(front);
      }
      const key = `mesa|${item.id}|${item.rot}`;
      if (!shared.has(key)) shared.set(key, pixelTable(boxes, (b) => turned(cat, item.rot, b), item.id === 'escritorio' ? [[0.3, 0.905, 0.815, 0.55, 0.945, 0.885], [0.3, 0.905, 0.315, 0.55, 0.945, 0.385]] : []));
      usedShared.add(shared.get(key));
      const mesh = new Mesh(shared.get(key), material);
      mesh.position.set(item.x, lift, item.y);
      mesh.userData = { uid: item.uid, id: item.id, rot: item.rot ?? 0, size };
      furniture.add(mesh);
      meshes.push(mesh);
      sombraDeMesa(item, x0, y0, x1, y1, lift);
      continue;
    }
    const tex = own('textures', grainTexture(tono, item.uid));
    if (y1 - y0 > x1 - x0) {
      tex.center.set(0.5, 0.5);
      tex.rotation = Math.PI / 2;
    }
    const plate = new Mesh(own('geometries', new PlaneGeometry(x1 - x0, y1 - y0)), tinted(new MeshBasicMaterial({ map: tex })));
    plate.rotation.x = -Math.PI / 2;
    plate.position.set(item.x + (x0 + x1) / 2, lift + z1 + 0.003, item.y + (y0 + y1) / 2);
    plate.userData = { id: item.id };
    furniture.add(plate);
  }

  // Tu lectura actual: sobre la mesa si hay una; si no, en el brazo del sillón
  let estacion = '';
  let cinta = null, marcaGuardada = null, banda = null, brilloMarca = null;
  function retirarCinta() {
    if (!cinta) return;
    cinta.removeFromParent();
    cinta.material.map.dispose();
    cinta.material.dispose();
    cinta = null;
  }
  function vestirLibro() {
    retirarCinta();
    if (!bookGroup) return;
    if (marcaGuardada) {
      if (!banda) {
        const mapa=own('textures',pixelTexture(lienzo(256,256)));
        mapa.magFilter=mapa.minFilter=LinearFilter;
        const material=own('materials',new SpriteMaterial({map:mapa, rotation:.13, depthTest:false, depthWrite:false}));
        banda=new Sprite(material);
        banda.center.set(.5,1);
        banda.renderOrder=90;
        const luz=lienzo(64,64), g=luz.getContext('2d');
        g.fillStyle='#ffdf86';
        g.beginPath();
        g.moveTo(32,0); g.lineTo(39,25); g.lineTo(64,32); g.lineTo(39,39);
        g.lineTo(32,64); g.lineTo(25,39); g.lineTo(0,32); g.lineTo(25,25);
        g.fill();
        brilloMarca=new Sprite(own('materials',new SpriteMaterial({map:own('textures',pixelTexture(luz)),depthTest:false,depthWrite:false})));
        brilloMarca.renderOrder=91;
        banda.add(brilloMarca);
      }
      bordarPosicion(banda.material.map.image,marcaGuardada);
      banda.material.map.needsUpdate=true;
      banda.position.set(0,.035,bookDims(tableBook).length/2);
      bookGroup.add(banda);
      return;
    }
    if (!estacion) return;
    const { length, thick } = bookDims(tableBook);
    const tela = lienzo(15, 22);
    bordar(tela, estacion);
    const material = new MeshBasicMaterial({ map: pixelTexture(tela), alphaTest: 0.5, side: DoubleSide });
    cinta = new Mesh(outGeo, material);
    // El pie del libro mantiene su longitud aunque termine de cargar la portada.
    cinta.scale.set(0.134, 0.219, 1);
    cinta.rotation.x = -Math.PI / 2 + thick * 2.4;
    cinta.position.set(0, thick * 0.36, length / 2 + 0.085);
    bookGroup.add(cinta);
  }
  let bookGroup = null;
  let bookKit = null;
  let tableBook = null;
  let coverReal = false;
  let coverReady = Promise.resolve();
  const buildTableBook = (data) => {
    if (bookGroup) {
      retirarCinta();
      scene.remove(bookGroup);
      for (let k = woodMats.length - 1; k >= 0; k -= 1) if (bookKit.materials.includes(woodMats[k])) woodMats.splice(k, 1);
      release(bookKit);
      const at = meshes.indexOf(bookGroup.userData.hit);
      if (at >= 0) meshes.splice(at, 1);
    }
    bookGroup = null;
    bookKit = null;
    tableBook = data;
    coverReal = false;
    coverReady = Promise.resolve();
    if (!data) return;
    const table = readingTable(room) ?? room.items.find((i) => TABLES.has(i.id));
    const chair = room.items.find((i) => i.id === 'sillon');
    const spot = table ?? chair;
    if (!spot) return;
    const kit = freshKit();
    bookKit = kit;
    const own = (kind, x) => (kit[kind].push(x), x);
    const tinted = (material) => {
      woodMats.push(material);
      return own('materials', material);
    };
    const cat = catalogItem(spot.id);
    const top = table ? (cat.sup ?? 0.7) : 1.12;
    // 1.89.3: en su celda reservada de la mesa (si un piso antiguo la tiene ocupada, en otra libre; no se guarda nada)
    const sitio = table ? sitioDelLibro(room) : null;
    const [bx, bz] = sitio ? [sitio.x + 0.5, sitio.y + 0.5] : [spot.x + 0.3, spot.y + 1.2];
    bookOnSeat = !table;
    const dims = bookDims(data);
    const group = new Group();
    bookGroup = group;
    group.position.set(bx, top, bz);
    // Se gira respecto a tus ojos, estén donde estén la mesa y el sillón
    group.rotation.y = Math.atan2(home.pos.x - bx, home.pos.z - bz) + BOOK_TURN;
    // En el atril, apoyado en su tabla: mira hacia donde mira la mesa, inclinado
    if (table && cat.atril) {
      const [ax, ay] = turned(cat, spot.rot ?? 0, [cat.atril.x, cat.atril.y, 0, cat.atril.x, cat.atril.y, 0]);
      group.position.set(spot.x + ax, cat.atril.z, spot.y + ay);
      group.rotation.set(cat.atril.giro, [0, -Math.PI / 2, Math.PI, Math.PI / 2][spot.rot ?? 0], 0, 'YXZ');
    }
    // Mientras llega la portada, o si no la hay, tela con su título
    const coverTex = own('textures', new CanvasTexture(clothCover(data)));
    coverTex.colorSpace = SRGBColorSpace;
    coverTex.minFilter = LinearFilter;
    coverTex.generateMipmaps = false;
    const coverFace = tinted(new MeshBasicMaterial({ map: coverTex }));
    reflejoDeTela(coverFace, oroMesa);
    const pages = tinted(new MeshBasicMaterial({ map: own('textures', bookTexture(data)) }));
    const body = new Mesh(own('geometries', pixelBook(dims)), [pages, coverFace]);
    const hit = new Mesh(own('geometries', new BoxGeometry(dims.width + 0.22, dims.thick + 0.3, dims.length + 0.22)), pick);
    hit.position.y = dims.thick / 2;
    hit.userData = { id: 'libro' };
    body.userData = { id: 'libro' };
    group.userData.hit = hit;
    group.userData.cuerpo = body;
    // Sombra de contacto: sale del propio libro y se tiende un poco hacia ti, porque la luz viene de delante
    const shadow = new Mesh(own('geometries', new PlaneGeometry(1, 1)), own('materials', new MeshBasicMaterial({ map: own('textures', footShadowTexture(dims.width, dims.length, BOOK_SHADOW, 96)), transparent: true, alphaTest: 0.1, depthWrite: false })));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0.018, 0.004, 0.032);
    const fitShadow = ({ width, length }) => shadow.scale.set(width + BOOK_SHADOW * 2, length + BOOK_SHADOW * 2, 1);
    fitShadow(dims);
    group.add(shadow, body, hit);
    vestirLibro();
    scene.add(group);
    meshes.push(hit);
    // El lomo, el mismo que el de su ejemplar en la estantería: el auténtico si lo hay; si no, reconstruido de su portada
    Promise.resolve(data.face)
      .catch(() => null)
      .then((got) => {
        if (!got?.look || destroyed || bookKit !== kit) return;
        pages.map = own('textures', bookTexture({ ...data, look: got.look }));
        pages.needsUpdate = true;
        invalidate();
      });
    coverReady = Promise.resolve(data.coverLoad).then((image) => {
      if (!image || destroyed || bookKit !== kit) return;
      // El libro toma la forma de su portada
      const fitted = bookDims(data, image.naturalWidth / image.naturalHeight);
      body.geometry = own('geometries', pixelBook(fitted));
      fitShadow(fitted);
      const tex = own('textures', new CanvasTexture(coverCanvas(image, 180, Math.round(180 * (fitted.length / fitted.width)))));
      tex.colorSpace = SRGBColorSpace;
      tex.minFilter = LinearFilter;
      tex.generateMipmaps = false;
      coverFace.map = tex;
      coverFace.needsUpdate = true;
      coverReal = true;
      invalidate();
    });
  };
  buildTableBook(book);

  // Luces: la de la hora, la que entra por la ventana y las lámparas del piso, en su sitio del layout
  const hemi = new HemisphereLight('#fff1d6', '#8a6a52', 1);
  const ambient = new AmbientLight('#8d8ab8', 0);
  const sun = new DirectionalLight('#ffe6bf', 1);
  sun.position.copy(piso.mira === 'izq' ? new Vector3(-6, 7, 3) : new Vector3(3, 7, -6));
  sun.target.position.set(ROOM.w / 2, 0, ROOM.d / 2);
  scene.add(hemi, ambient, sun, sun.target);
  // Cuánto llegan las lámparas reales a donde te sientas (0: ninguna; 1: un rincón bien iluminado)
  const WARM_FILL = new Color('#ffb985');
  const nightWarmth = Math.min(1, lamps.reduce((sum, l) => sum + 1 / (1 + ((l.at.x - home.pos.x) ** 2 + (l.at.z - home.pos.z) ** 2) / 22), 0) * 1.5);
  const lampLights = [...lamps.map((l) => l.at), ...lucesSalas.map(([x, y, z]) => new Vector3(x, y, z))].map((at) => {
    const light = new PointLight('#ffc98a', 1, 9, 2);
    light.position.copy(at);
    scene.add(light);
    return light;
  });

  // Las paredes: su color y la luz de las lámparas de este piso, dibujados y a la misma densidad que el suelo
  const WALLS = [
    { pared: 'fondo', length: ROOM.w, h: ROOM.wallH, panes: panesOf('fondo'), segments: wallSegments(ROOM.w, panesOf('fondo')), lights: lamps.map((l) => ({ s: l.at.x, z: l.at.y, depth: l.at.z })) },
    { pared: 'izq', length: ROOM.d, h: ROOM.wallH, panes: panesOf('izq'), segments: wallSegments(ROOM.d, panesOf('izq')), lights: lamps.map((l) => ({ s: l.at.z, z: l.at.y, depth: l.at.x })) },
    { pared: 'der', length: ROOM.d, h: ROOM.wallH, segments: segmentosConPaso(ROOM.d, ROOM_BASE.wallH, pasoDer, 'der'), lights: lamps.map((l) => ({ s: l.at.z, z: l.at.y, depth: ROOM.w - l.at.x })) },
    // La cuarta, la de enfrente (decisión de Francisco del 9-11-2026: las cuatro del mismo color): antes era solo la caja
    // del armazón, sin el dibujo ni la luz de las demás, y se veía de otro tono
    { pared: 'frente', length: ROOM.w, h: ROOM.wallH, segments: segmentosConPaso(ROOM.w, ROOM_BASE.wallH, pasoFrente, 'frente'), lights: lamps.map((l) => ({ s: l.at.x, z: l.at.y, depth: ROOM.d - l.at.z })) },
  ];
  const plates = wallPlates(WALLS, ROOM);
  const wallLayers = WALLS.map((wallInfo) => {
    const geometry = own('geometries', plates[wallInfo.pared]);
    const material = own('materials', new MeshBasicMaterial({ side: DoubleSide }));
    const placa = new Mesh(geometry, material);
    placa.userData = { pared: wallInfo.pared };
    scene.add(placa);
    return { wallInfo, material, baked: new Map() };
  });
  const ambiente = luzDelPiso({ ventanas, lamps, pane: PANE, Vector3, Color });
  if (!arriba && !room.sala) {
    ambiente.preparar(floorMat, { proyectar: true, satinado: room.suelo === 'tablas' });
    if (woodMat) ambiente.preparar(woodMat, { satinado: true, fundir: true });
    for (const kit of lampKits.values()) ambiente.preparar(kit.body, { laton: true });
    for (const t of tableKits) ambiente.preparar(t.material, { proyectar: true, fundir: true, satinado: true });
    for (const { material } of wallLayers) ambiente.preparar(material, { fundir: true });
    for (const kit of lampKits.values()) ambiente.preparar(kit.shade, { fundir: true, pantalla: true });
    // Contacto en la propia textura del suelo, sin otra malla ni otras llamadas de dibujo.
    const lienzo = floorTex.image, g = lienzo.getContext('2d');
    g.save();
    g.scale(lienzo.width / ROOM.w, lienzo.height / ROOM.d);
    for (const item of room.items) {
      if (!ESTANTERIAS.has(item.id) && item.id !== 'lampara-pie' && item.id !== 'sillon' && item.id !== 'sillon-capa') continue;
      const r = rectOf(item);
      const base = item.id === 'lampara-pie';
      g.fillStyle = 'rgba(27,10,26,.17)';
      for (const margen of [.16, .08, .02]) {
        g.beginPath();
        if (base) g.ellipse(item.x + .5, item.y + .5, .25 + margen, .25 + margen, 0, 0, Math.PI * 2);
        else g.rect(r.x0 - margen, r.y0 - margen, r.x1 - r.x0 + 2 * margen, r.y1 - r.y0 + 2 * margen);
        g.fill();
      }
    }
    g.restore();
    floorTex.needsUpdate = true;
  }
  function paintWalls() {
    for (const layer of wallLayers) {
      if (!layer.baked.has(hora)) layer.baked.set(hora, own('textures', wallTexture(wallColor, { w: layer.wallInfo.length, h: layer.wallInfo.h, lights: layer.wallInfo.lights, hora, warmth: nightWarmth, panes: layer.wallInfo.panes, revest: wallRevest })));
      layer.material.map = layer.baked.get(hora);
      layer.material.needsUpdate = true;
    }
  }

  // El ordenador del escritorio y la puerta de salida: al tocarlos se abren las herramientas o se vuelve al portal
  const pieceKit = (make) => {
    const lit = own('textures', make(true));
    const off = own('textures', make(false));
    const material = own('materials', new MeshBasicMaterial({ map: lit, side: DoubleSide }));
    material.userData.lit = lit;
    material.userData.off = off;
    woodMats.push(material);
    pieceMats.push(material);
    return material;
  };
  for (const item of room.items) {
    if (item.id !== 'ordenador' && item.id !== 'puerta-piso') continue;
    const tono = catalogItem(item.id).tonos[item.tono];
    const door = item.id === 'puerta-piso';
    const material = pieceKit((lit) => (door ? doorTexture(tono, { lit }) : computerTexture(tono, { lit })));
    // El ordenador mira hacia donde esté girado, dentro de su celda
    const turn = [(a, b) => [a, b], (a, b) => [1 - b, a], (a, b) => [1 - a, 1 - b], (a, b) => [b, 1 - a]][item.rot ?? 0];
    const place = door ? (item.pared === 'fondo' ? (a, b) => [item.a + a, b] : (a, b) => [b, item.a + a]) : turn;
    const mesh = new Mesh(own('geometries', door ? pixelDoor(place) : pixelComputer(place)), material);
    if (!door) mesh.position.set(item.x, heightOf(room, item), item.y);
    mesh.userData = { uid: item.uid, id: item.id };
    furniture.add(mesh);
    meshes.push(mesh);
  }

  // El tablón va montado en el escritorio del ordenador, por encima del monitor: se mueve y gira con él, y cada uno se pulsa por separado.
  let boardTexture = null;
  let boardGroup = null;
  let boardSharp = null;
  const BOARD_W = 1.9;
  const BOARD_H = 1.47;
  const BOARD_BAR = 0.09;
  const CORK_W = BOARD_W - BOARD_BAR * 2;
  const CORK_H = BOARD_H - BOARD_BAR * 2;
  const CORK_Z = -0.04;
  const boardPc = room.items.find((i) => i.id === 'ordenador');
  const boardItem = boardPc
    ? room.items.find((i) => {
        if (i.id !== 'escritorio') return false;
        const r = rectOf(i);
        return boardPc.x >= r.x0 && boardPc.x < r.x1 && boardPc.y >= r.y0 && boardPc.y < r.y1;
      }) ?? null
    : null;
  if (boardItem) {
    const group = new Group();
    const solid = (hex) => tinted(new MeshBasicMaterial({ color: new Color(hex) }));
    const FRONT = solid('#9A6440');
    const WOOD = solid('#805033');
    const SIDE = solid('#5A3722');
    const DEEP = solid('#2F1C12');
    const BRASS = solid('#C69845');
    const BRASS_DARK = solid('#7D5A22');
    const data = { uid: boardItem.uid, id: 'tablon' };
    // Orden de las caras: derecha, izquierda, arriba, abajo, delante, detrás. Sin luz real, el relieve lo dan estas tres maderas
    const wood = [SIDE, SIDE, FRONT, DEEP, FRONT, DEEP];
    const box = (w, h, d, x, y, z, material, pulsable = true) => {
      const mesh = new Mesh(own('geometries', new BoxGeometry(w, h, d)), material);
      mesh.position.set(x, y, z);
      if (pulsable) {
        mesh.userData = data;
        meshes.push(mesh);
      }
      group.add(mesh);
      return mesh;
    };
    const start = document.createElement('canvas');
    // Del mismo tamaño que la composición dibujada: la textura no se puede redimensionar después
    start.width = 1536;
    start.height = 1152;
    const ctx = start.getContext('2d');
    ctx.fillStyle = '#AD794D';
    ctx.fillRect(0, 0, 1536, 1152);
    boardTexture = own('textures', new CanvasTexture(start));
    boardTexture.colorSpace = SRGBColorSpace;
    const cork = new Mesh(own('geometries', new PlaneGeometry(CORK_W, CORK_H)), tinted(new MeshBasicMaterial({ map: boardTexture })));
    cork.position.z = CORK_Z;
    cork.userData = data;
    group.add(cork);
    meshes.push(cork);
    box(BOARD_W, BOARD_H, 0.03, 0, 0, -0.085, DEEP);
    const y = (BOARD_H - BOARD_BAR) / 2;
    const x = (BOARD_W - BOARD_BAR) / 2;
    box(BOARD_W, BOARD_BAR, 0.1, 0, y, -0.02, wood);
    box(BOARD_W, BOARD_BAR, 0.1, 0, -y, -0.02, wood);
    box(BOARD_BAR, BOARD_H - BOARD_BAR * 2, 0.1, -x, 0, -0.02, wood);
    box(BOARD_BAR, BOARD_H - BOARD_BAR * 2, 0.1, x, 0, -0.02, wood);
    // El borde interior oscuro separa el marco del corcho, remetido
    const lip = 0.022;
    box(CORK_W + lip * 2, lip, 0.01, 0, CORK_H / 2 + lip / 2, 0.034, DEEP);
    box(CORK_W + lip * 2, lip, 0.01, 0, -CORK_H / 2 - lip / 2, 0.034, DEEP);
    box(lip, CORK_H, 0.01, -CORK_W / 2 - lip / 2, 0, 0.034, DEEP);
    box(lip, CORK_H, 0.01, CORK_W / 2 + lip / 2, 0, 0.034, DEEP);
    // Remate arriba, repisa abajo y esquinas de latón
    box(BOARD_W + 0.14, 0.07, 0.2, 0, BOARD_H / 2 + 0.035, -0.02, wood);
    box(BOARD_W + 0.04, 0.05, 0.24, 0, -BOARD_H / 2 - 0.025, 0.02, wood);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        box(0.11, 0.11, 0.016, sx * x, sy * y, 0.038, [BRASS_DARK, BRASS_DARK, BRASS, BRASS_DARK, BRASS, BRASS_DARK]);
        box(0.03, 0.03, 0.012, sx * x, sy * y, 0.05, BRASS_DARK);
      }
    }
    const CENTER = 2.1 + BOARD_H / 2;
    // Los dos postes salen de la parte trasera de la mesa; no se pulsan
    const DESK_TOP = 1.22;
    const postH = CENTER + BOARD_H / 2 - DESK_TOP;
    for (const sx of [-1, 1]) box(0.08, postH, 0.08, sx * (BOARD_W / 2 - 0.13), DESK_TOP + postH / 2 - CENTER, -0.14, [SIDE, SIDE, WOOD, DEEP, WOOD, DEEP], false);
    const [gx, gz] = turned(catalogItem('escritorio'), boardItem.rot ?? 0, [1, 0.24, 0, 1, 0.24, 0]);
    group.position.set(boardItem.x + gx, CENTER, boardItem.y + gz);
    group.rotation.y = (-(boardItem.rot ?? 0) * Math.PI) / 2;
    furniture.add(group);
    boardGroup = group;
  }

  // El marco y el alféizar de cada ventana, con su madera y su luz dibujada; bajo el alféizar, su sombra sobre la pared
  const sillShadow = own('materials', new MeshBasicMaterial({ map: own('textures', sillShadowTexture()), transparent: true, alphaTest: 0.1, depthWrite: false }));
  const sillShadowGeo = own('geometries', new PlaneGeometry(1.96, 0.3));
  // Con carta pendiente o durante la pausa sin correo. El botón acompaña al modelo sin dibujar otra imagen.
  let colocarLua = null, siestaLua = false, saludoLua = 0, inicioAviso = null;
  function prepararLua() {
    if (!lua && alfeizares.length) {
      lua = crearLua(own);
      scene.add(lua.raiz);
    }
  }
  let retratoLua = false;
  let lua = null;
  let relojLua = 0;
  const alfeizares = ventanas.map((v) =>
    v.pared === 'fondo' ? new Vector3(v.a + 0.65, 1.42, 0.23) : new Vector3(0.23, 1.42, v.a + 1.35),
  );
  let ultimaVentana = null;
  function situarLua() {
    clearTimeout(relojLua);
    if (!lua) return;
    lua.raiz.visible = false;
    const descanso = siestaLua && !colocarLua && !retratoLua;
    if (zoom || zoomRow !== null || arriba || (!descanso && (!colocarLua || (covered && !retratoLua)))) return null;
    const rect = canvas.getBoundingClientRect();
    for (const pie of alfeizares) {
      const centro = pie.clone();
      centro.y += 0.255;
      const q = centro.clone().project(camera);
      if (q.z >= 1 || q.z < -1 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) continue;
      // La cámara quieta no necesita otra prueba de oclusión por cada parpadeo.
      if (ultimaVentana?.pie !== pie || !ultimaVentana.q.equals(q)) {
        const rayo = new Raycaster(camera.position, centro.clone().sub(camera.position).normalize(), 0, camera.position.distanceTo(centro));
        const tapada = rayo.intersectObjects(meshes.filter((m) => m.visible && m.material?.visible !== false), false).length > 0;
        ultimaVentana = { pie, q, tapada };
      }
      if (ultimaVentana.tapada) continue;
      lua.raiz.visible = true;
      lua.raiz.position.copy(pie);
      lua.raiz.userData.lateral = pie.x === 0.23;
      const espera = lua.orientar(camera.position, performance.now(), motion?.matches || descanso, descanso, descanso ? saludoLua : 0);
      if (descanso) return null;
      if (!retratoLua && !motion?.matches) relojLua = setTimeout(invalidate, espera);
      const alto = Math.max(44, (q.y - pie.clone().project(camera).y) * rect.height);
      const x = ((1 + q.x) * rect.width) / 2;
      const y = ((1 - q.y) * rect.height) / 2;
      if (x < 15 || x > rect.width - 15 || y < 62 || y > rect.height - 98) return null;
      return { x: rect.left + x, y: rect.top + y, alto };
    }
    return null;
  }
  const frameKits = new Map();
  for (const v of ventanas) {
    const cat = catalogItem('ventana');
    const tono = cat.tonos[v.tono];
    const place = v.pared === 'fondo' ? (a, b) => [v.a + a, b] : (a, b) => [b, v.a + a];
    // De qué lado le llega la lámpara, si hay alguna cerca de esta pared
    const along = (l) => (v.pared === 'fondo' ? l.at.x : l.at.z);
    const near = lamps.find((l) => Math.abs(along(l) - (v.a + 1)) < 4.5);
    const lamp = near ? (along(near) < v.a + 1 ? -1 : 1) : 0;
    const key = `${v.tono}|${lamp}`;
    if (!frameKits.has(key)) {
      const lit = own('textures', windowTexture(tono, { lamp, lit: true }));
      const off = own('textures', windowTexture(tono, { lamp, lit: false }));
      const material = own('materials', new MeshBasicMaterial({ map: lit, side: DoubleSide }));
      material.userData.lit = lit;
      material.userData.off = off;
      woodMats.push(material);
      frameKits.set(key, material);
    }
    const frame = new Mesh(own('geometries', pixelWindow(place)), frameKits.get(key));
    frame.userData = { uid: v.uid, id: 'ventana' };
    scene.add(frame);
    const under = new Mesh(sillShadowGeo, sillShadow);
    if (v.pared === 'fondo') under.position.set(v.a + 1, 1.05, 0.006);
    else {
      under.position.set(0.006, 1.05, v.a + 1);
      under.rotation.y = Math.PI / 2;
    }
    scene.add(under);
  }

  // Lo que se ve por cada ventana: tres planos a su distancia, alineados desde el sillón, y un cuarto solo con los brillos del agua
  const outGeo = own('geometries', new PlaneGeometry(1, 1));
  const outside = [];
  // Durante la transición conservamos solo el paisaje anterior de cada ventana.
  const paisajesPrevios = new Set();
  function soltarPaisajes() {
    for (const textura of paisajesPrevios) textura.dispose();
    paisajesPrevios.clear();
  }
  const paneOf = (v) => {
    const s0 = v.a + PANE.x0;
    const s1 = v.a + PANE.x1;
    return { s0, s1, z0: PANE.z0, z1: PANE.z1 };
  };
  const wallEye = (v, from) => (v.pared === 'fondo' ? { s: from.x, z: from.y, d: from.z } : { s: from.z, z: from.y, d: from.x });
  const toWorld = (v, s, z, depth) => (v.pared === 'fondo' ? new Vector3(s, z, -depth) : new Vector3(-depth, z, s));
  /** Una ventana que nunca entra en el encuadre desde el sillón no gasta nada: ni texturas, ni el dibujo del hotel. */
  const reachable = (v) => {
    const pane = paneOf(v);
    for (const [s, z] of [[pane.s0, pane.z0], [pane.s1, pane.z0], [pane.s0, pane.z1], [pane.s1, pane.z1]]) {
      const to = (v.pared === 'fondo' ? new Vector3(s, z, 0) : new Vector3(0, z, s)).sub(home.pos);
      const a = Math.atan2(to.x, to.z) - Math.atan2(home.dir.x, home.dir.z);
      const delta = Math.atan2(Math.sin(a), Math.cos(a));
      // `delta` va al revés que el giro: girar a la derecha lo acerca
      if (-delta > yawRange[0] - REACH_MARGIN && -delta < yawRange[1] + REACH_MARGIN) return true;
    }
    return false;
  };
  const horizonInfo = ventanas.map((v) => ({ uid: v.uid, pared: v.pared, vista: v.vista, hotel: v.hotel, horizonY: EYE + v.horizonte, planta: v.planta, painted: false }));
  const pixelTexture = (canvas2d) => {
    const tex = new CanvasTexture(canvas2d);
    tex.colorSpace = SRGBColorSpace;
    tex.magFilter = NearestFilter;
    tex.minFilter = NearestFilter;
    tex.generateMipmaps = false;
    return tex;
  };
  let clima = 'despejado';
  function quitarLluvia(o) {
    for (const mesh of o.lluvia ?? []) {
      scene.remove(mesh);
      mesh.material.map.dispose();
      mesh.material.dispose();
    }
    o.lluvia = null;
  }
  function quitarJardin(o) {
    if (!o.jardin) return;
    scene.remove(o.jardin);
    o.jardin.material.map.dispose();
    o.jardin.material.dispose();
    o.jardin = null;
  }
  function pintarJardin(o) {
    if (!estacion) return quitarJardin(o);
    if (!o.jardin) {
      const material = new MeshBasicMaterial({ map: pixelTexture(lienzo(116, 122)), alphaTest: 0.5 });
      const mesh = new Mesh(outGeo, material);
      mesh.position.copy(toWorld(o.v, o.v.a + 1, (PANE.z0 + PANE.z1) / 2, 0.04));
      mesh.scale.set(PANE.x1 - PANE.x0, PANE.z1 - PANE.z0, 1);
      if (o.v.pared === 'izq') mesh.rotation.y = Math.PI / 2;
      scene.add(mesh);
      o.jardin = mesh;
    }
    const mapa = o.jardin.material.map;
    jardin(mapa.image, estacion, o.faseJardin, hora, clima);
    mapa.needsUpdate = true;
  }
  function prepararClima(o, art) {
    o.faseJardin ??= 0;
    pintarJardin(o);
    o.nubes = art.nubes;
    o.pulso = 0;
    if (clima !== 'lluvia') return quitarLluvia(o);
    // Un plano justo detrás del marco y otro en el balcón. La profundidad oculta la lluvia tras Lúa.
    o.lluvia ??= [false, true].map(cristal => {
      const canvas = cristal ? lienzo(116, 122) : lienzo(240, 240);
      const material = new MeshBasicMaterial({ map: pixelTexture(canvas), transparent: true, depthWrite: false });
      const mesh = new Mesh(outGeo, material);
      mesh.position.copy(toWorld(o.v, o.v.a + 1, (PANE.z0 + PANE.z1) / 2, cristal ? 0.008 : 1.4));
      mesh.scale.set(cristal ? PANE.x1 - PANE.x0 : 4, cristal ? PANE.z1 - PANE.z0 : 4, 1);
      if (o.v.pared === 'izq') mesh.rotation.y = Math.PI / 2;
      scene.add(mesh);
      return mesh;
    });
    mojar(o);
  }
  function mojar(o) {
    o.lluvia?.forEach(({ material }, i) => {
      precipitar(material.map.image, o.pulso, i === 1);
      material.map.needsUpdate = true;
    });
  }
  let vistaElegida = '';
  let paintRun = 0;
  let paintMs = 0;
  async function paintWindows() {
    paintRun += 1;
    const run = paintRun;
    const t0 = performance.now();
    for (const v of ventanas) {
      if (!reachable(v)) continue;
      const horizonZ = EYE + v.horizonte;
      const vista = vistaElegida || v.vista;
      const art = await paintExterior({ vista, hora, clima, estacion, planta: v.planta, horizonZ, plants: v.plants });
      // Otra hora ha llegado antes de que acabara esta: se queda la última
      if (destroyed || run !== paintRun) return;
      const textures = { far: pixelTexture(art.far), mid: pixelTexture(art.mid), near: pixelTexture(art.near), glint: pixelTexture(art.glint) };
      textures.glint.wrapS = RepeatWrapping;
      textures.glint.wrapT = RepeatWrapping;
      textures.glint.repeat.y = 1 / WATER_FRAMES;
      let entry = outside.find((o) => o.uid === v.uid);
      if (!entry) {
        entry = { uid: v.uid, v, layers: {} };
        const centre = v.a + (PANE.x0 + PANE.x1) / 2;
        const eye = wallEye(v, home.pos);
        for (const name of ['far', 'glint', 'mid', 'near']) {
          const layer = name === 'glint' ? 'far' : name;
          const material = new MeshBasicMaterial(name === 'far' ? {} : { transparent: false, alphaTest: 0.5 });
          const mesh = new Mesh(outGeo, material);
          const plane = layerPlane(layer, eye, centre);
          if (name === 'glint') {
            // La franja animada atraviesa el horizonte y queda delante de la capa lejana.
            const zTop = LAYERS.far.z1 - (rowOf('far', horizonZ) - art.alto) / PX_PER_CELL;
            const k = (eye.d + LAYERS.far.depth) / eye.d;
            const bottom = eye.z + (zTop - art.band / PX_PER_CELL - eye.z) * k;
            const top = eye.z + (zTop - eye.z) * k;
            mesh.position.copy(toWorld(v, plane.s, (top + bottom) / 2, plane.depth - 0.02));
            mesh.scale.set(plane.width, top - bottom, 1);
          } else {
            mesh.position.copy(toWorld(v, plane.s, plane.z, plane.depth));
            mesh.scale.set(plane.width, plane.height, 1);
          }
          if (v.pared === 'izq') mesh.rotation.y = Math.PI / 2;
          scene.add(mesh);
          const anterior = ambiente.preparar(material, { fundir: true });
          entry.layers[name] = { mesh, material, plane, anterior };
        }
        outside.push(entry);
        horizonInfo.find((h) => h.uid === v.uid).painted = true;
      }
      prepararClima(entry, art);
      entry.vista = vista;
      entry.paso = vista === 'monte' && (hora === 'dia' || motion?.matches) ? WATER_FRAMES - 1 : 0;
      Object.assign(horizonInfo.find(h => h.uid === v.uid), { vista, hotel: vista === 'hotel' });
      for (const name of Object.keys(textures)) {
        const { material, anterior } = entry.layers[name];
        if (cambioLuz && material.map && anterior.value === material.map) paisajesPrevios.add(material.map);
        else material.map?.dispose();
        material.map = textures[name];
        if (!cambioLuz || !anterior.value) anterior.value = material.map;
        material.needsUpdate = true;
      }
    }
    paintMs = performance.now() - t0;
    showWater();
    programarExterior();
    invalidate();
  }

  // Agua, barcos y luces usan la misma franja animada. No hay animación si la app está en segundo plano, si algo tapa el piso, si pides
  // menos movimiento o si la ventana no está a la vista; entonces no se redibuja nada y la imagen se queda quieta.
  let waterFrame = 0;
  let waterTimer = 0;
  let waterSteps = 0;
  let covered = false;
  let renders = 0;
  let renderMs = 0;
  const motion = typeof matchMedia === 'function' ? matchMedia(MOTION) : null;
  function showWater() {
    for (const o of outside) {
      const map = o.layers.glint.material.map;
      map.offset.x = o.vista === 'mar' ? -o.paso / map.image.width : 0;
      map.offset.y = (WATER_FRAMES - 1 - o.paso % WATER_FRAMES) / WATER_FRAMES;
    }
  }
  const waterAllowed = () => outside.length > 0 && !destroyed && !lost && !covered && !motion?.matches && document.visibilityState !== 'hidden';
  function windowInView(ventanasActivas = outside) {
    camera.updateMatrixWorld();
    for (const o of ventanasActivas) {
      const pane = paneOf(o.v);
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      let behind = false;
      for (const [s, z] of [[pane.s0, pane.z0], [pane.s1, pane.z0], [pane.s0, pane.z1], [pane.s1, pane.z1]]) {
        const q = toWorld(o.v, s, z, 0).project(camera);
        if (q.z > 1) behind = true;
        x0 = Math.min(x0, q.x);
        x1 = Math.max(x1, q.x);
        y0 = Math.min(y0, q.y);
        y1 = Math.max(y1, q.y);
      }
      if (!behind && x1 > -1 && x0 < 1 && y1 > -1 && y0 < 1) return true;
    }
    return false;
  }
  function waterStep() {
    waterTimer = 0;
    if (!waterAllowed()) return;
    aim();
    let cambio = false;
    for (const o of outside) {
      if (!pendiente(o) || !windowInView([o])) continue;
      o.pulso = (o.pulso + 1) % 103680;
      mojar(o);
      if (!o.lluvia || o.pulso % 3 === 0) {
        if (o.jardin) {
          o.faseJardin = (o.faseJardin + 1) % 72;
          pintarJardin(o);
        }
        if (o.vista !== 'monte' || o.paso < WATER_FRAMES - 1) o.paso = (o.paso + 1) % o.layers.glint.material.map.image.width;
        const pasoCielo = o.lluvia ? o.pulso / 3 : o.pulso;
        if (o.nubes && pasoCielo % 2 === 0) {
          o.nubes(pasoCielo);
          o.layers.far.material.map.needsUpdate = true;
        }
      }
      cambio = true;
    }
    if (cambio) {
      waterFrame = (waterFrame + 1) % WATER_FRAMES;
      waterSteps += 1;
      showWater();
      invalidate();
    }
    programarExterior();
  }
  const pendiente = (o) => o.jardin || o.nubes || o.vista !== 'monte' || o.paso < WATER_FRAMES - 1;
  function programarExterior() {
    clearTimeout(waterTimer);
    waterTimer = 0;
    if (motion?.matches) {
      for (const o of outside) if (o.vista === 'monte') o.paso = WATER_FRAMES - 1;
      showWater();
    }
    if (waterAllowed() && outside.some(pendiente)) waterTimer = setTimeout(waterStep, clima === 'lluvia' ? WATER_MS / 3 : WATER_MS);
  }
  function syncWater() {
    programarExterior();
    syncBeings();
  }

  // Los seres se mueven a unos 5 fotogramas por segundo, con las mismas condiciones que el agua (nada en segundo plano, si
  // algo tapa el piso o si pides menos movimiento: entonces se quedan en su postura de siempre, la de la miniatura)
  const BEING_MS = 200;
  let beingTimer = 0;
  let beingT = 1.3;
  let beingSteps = 0;
  const beingsAllowed = () => beings.length > 0 && !destroyed && !covered && !motion?.matches && document.visibilityState !== 'hidden';
  // Solo se repintan (y solo se redibuja la escena) si alguno está a la vista
  const beingInView = (b) => {
    const q = b.sprite.position.clone().project(camera);
    return q.z < 1 && Math.abs(q.x) < 1.4 && q.y > -1.2 && q.y < 1.8;
  };
  function beingStep() {
    beingTimer = 0;
    if (!beingsAllowed()) return;
    beingT += BEING_MS / 1000;
    aim();
    camera.updateMatrixWorld();
    const seen = beings.filter(beingInView);
    for (const b of seen) {
      b.art.paint(beingT, b.opts);
      b.map.needsUpdate = true;
    }
    if (seen.length) {
      beingSteps += 1;
      invalidate();
    }
    beingTimer = setTimeout(beingStep, BEING_MS);
  }
  function syncBeings() {
    clearTimeout(beingTimer);
    beingTimer = 0;
    if (beingsAllowed()) beingTimer = setTimeout(beingStep, BEING_MS);
    syncMapache();
  }
  // 1.109 · El mapache, más suelto que los dibujos (unos 12 fotogramas por segundo) y con las mismas condiciones; solo se
  // redibuja si está a la vista
  const MAPACHE_MS = 80;
  let mapacheTimer = 0;
  const mapacheAllowed = () => mapache.on && mapache.raiz.visible && !destroyed && !covered && !motion?.matches && document.visibilityState !== 'hidden';
  function mapacheStep() {
    mapacheTimer = 0;
    if (!mapacheAllowed()) return;
    aim();
    camera.updateMatrixWorld();
    const q = mapache.raiz.position.clone().setY(0.4).project(camera);
    if (q.z < 1 && Math.abs(q.x) < 1.3 && q.y > -1.3 && q.y < 1.3) {
      poseDelMapache(performance.now() / 1000);
      mapache.steps += 1;
      invalidate();
    }
    mapacheTimer = setTimeout(mapacheStep, MAPACHE_MS);
  }
  // 1.205 · La vista de la terracita, con vida (unas tres fases por segundo), con las mismas condiciones que el agua y solo si se ve:
  // desde la terracita o mirando hacia su puerta
  const VISTA_MS = 340;
  let vistaTimer = 0;
  const vistaAllowed = () => Boolean(vistaMesh) && !arriba && !destroyed && !covered && !motion?.matches && document.visibilityState !== 'hidden';
  function vistaEnPantalla() {
    if (salaEn(room, camera.position.x, camera.position.z)?.id === 'terraza') return true;
    camera.updateMatrixWorld();
    const s = terrazaSuelo;
    for (const [x, z] of [[s.x0 + s.w / 2, s.z0], [s.x0 + 0.5, s.z0 + s.d], [s.x0 + s.w - 0.5, s.z0 + s.d]]) {
      const q = new Vector3(x, 1.6, z).project(camera);
      if (q.z < 1 && Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1) return true;
    }
    return false;
  }
  function vistaStep() {
    vistaTimer = 0;
    if (!vistaAllowed()) return;
    aim();
    if (vistaEnPantalla()) {
      vistaFase = (vistaFase + 1) % VISTA_FASES;
      ponFaseDeVista(vistaFase);
      // Las nubes, un píxel de su lienzo cada paso
      nubesMat.map.offset.x += 1 / nubesMat.map.image.width;
      vistaPasos += 1;
      invalidate();
    }
    vistaTimer = setTimeout(vistaStep, VISTA_MS);
  }
  function syncVista() {
    clearTimeout(vistaTimer);
    vistaTimer = 0;
    if (vistaAllowed()) vistaTimer = setTimeout(vistaStep, VISTA_MS);
  }
  function syncMapache() {
    syncVista();
    clearTimeout(mapacheTimer);
    mapacheTimer = 0;
    if (!mapacheAllowed()) {
      if (mapache.on) poseDelMapache(1.3);
      return;
    }
    mapacheTimer = setTimeout(mapacheStep, MAPACHE_MS);
  }

  // El mismo ciclo de dibujo se detiene al alcanzar la luz final o al pausar el piso.
  let cambioLuz = null;
  function applyLight() {
    soltarPaisajes();
    cambioLuz = null;
    const light = LIGHT[hora];
    hemi.intensity = light.hemi;
    hemi.color.set(light.hemiColor);
    ambient.intensity = light.ambient;
    sun.intensity = light.sun * (clima === 'lluvia' ? 0.6 : clima === 'nublado' ? 0.82 : 1);
    sun.color.set(light.sunColor);
    // De noche, las lámparas que haya colocadas hacen el rincón cálido; sin ninguna, se queda la luz de luna de siempre
    const warm = hora === 'noche' ? nightWarmth : 0;
    if (warm) {
      hemi.intensity = 0.42 - warm * 0.1;
      hemi.color.set(light.hemiColor).lerp(WARM_FILL, warm * 0.08);
      ambient.intensity = 0.3 - warm * 0.14;
      sun.intensity = 0.05;
    }
    for (const l of lampLights) {
      l.intensity = hora === 'noche' ? light.lamp + warm * 6 : light.lamp;
      l.distance = hora === 'noche' ? 8 : 9;
      l.color.set(hora === 'noche' ? '#ffbe80' : '#ffc98a');
    }
    const tintOf = (base, target) => (warm ? `#${new Color(base).lerp(new Color(target), warm * 0.4).getHexString()}` : base);
    const fabricTint = tintOf(light.fabric, '#c6b4ac');
    const woodTint = tintOf(light.wood, '#b0a2a4');
    for (const f of fabrics.values()) f.color.set(fabricTint);
    for (const m of woodMats) {
      m.color.set(woodTint);
      if (m.userData.base) m.color.multiply(m.userData.base);
    }
    if (woodMat) {
      woodMat.map = hora === 'dia' ? woodOff : woodLit;
      woodMat.needsUpdate = true;
    }
    for (const t of tableKits) {
      t.material.map = hora === 'dia' ? t.off : t.lit;
      t.material.needsUpdate = true;
    }
    for (const f of [...frameKits.values(), ...pieceMats]) {
      f.map = hora === 'dia' ? f.userData.off : f.userData.lit;
      f.needsUpdate = true;
    }
    for (const k of lampKits.values()) {
      const map = hora === 'dia' ? k.off : k.lit;
      k.body.map = map;
      k.shade.map = map;
      k.body.color.set(light.brass);
      k.body.needsUpdate = true;
      k.shade.needsUpdate = true;
    }
    paintWalls();
    ambiente.fijar(hora, clima, estacion);
    renderer.setClearColor(arriba ? FONDO_ARRIBA : light.clear);
  }

  /**
   * 1.173 · La vista de Decorar: desde arriba y desde la esquina de las paredes quitadas, mirando al rincón de las dos que
   * quedan. Se aleja lo justo para que quepan el suelo entero y esas dos paredes (hasta `ARRIBA.alto`), y se centra lo que se ve.
   * 1.174 · `v`: { giro, pitch } (desde dónde se mira; lo que se gira con el dedo), `zoom` (1, todo; más, más cerca) y `foco`
   * ({ x, y } en celdas: hacia dónde se acerca, sin que lo visto se salga de lo de zoom 1).
   */
  function vistaArriba(v = {}) {
    const giro = v.giro ?? ARRIBA.giro;
    const pitch = v.pitch ?? ARRIBA.pitch;
    const hacia = new Vector3(Math.sin(giro) * Math.cos(pitch), Math.sin(pitch), Math.cos(giro) * Math.cos(pitch));
    // 1.175 · Lo alto de las paredes que quedan: las de la esquina más lejana a la cámara
    const esquinas = [[0, 0], [ROOM.w, 0], [0, ROOM.d], [ROOM.w, ROOM.d]];
    const lejos = esquinas.reduce((a, b) => (b[0] * hacia.x + b[1] * hacia.z < a[0] * hacia.x + a[1] * hacia.z ? b : a));
    const altas = esquinas.filter(([x, z]) => x === lejos[0] || z === lejos[1]).map(([x, z]) => [x, ARRIBA.alto, z]);
    const puntos = [...esquinas.map(([x, z]) => [x, 0, z]), ...altas].map(([x, y, z]) => new Vector3(x, y, z));
    const target = new Vector3(ROOM.w / 2, 0.8, ROOM.d / 2);
    const medir = (dist) => {
      camera.position.copy(target).addScaledVector(hacia, dist);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      for (const p of puntos) {
        const q = p.clone().project(camera);
        b.x0 = Math.min(b.x0, q.x);
        b.x1 = Math.max(b.x1, q.x);
        b.y0 = Math.min(b.y0, q.y);
        b.y1 = Math.max(b.y1, q.y);
      }
      return b;
    };
    let dist = 20;
    for (let vuelta = 0; vuelta < 4; vuelta += 1) {
      let lo = 3;
      let hi = 80;
      for (let k = 0; k < 24; k += 1) {
        const mid = (lo + hi) / 2;
        const b = medir(mid);
        if ((b.x1 - b.x0) / 2 <= ARRIBA.margen && (b.y1 - b.y0) / 2 <= ARRIBA.margen) hi = mid;
        else lo = mid;
      }
      dist = hi;
      // Lo que se ve, al centro: el punto de la pantalla que está en el centro de lo visto pasa a ser el blanco
      const b = medir(dist);
      const enMedio = new Vector3((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, target.clone().project(camera).z).unproject(camera);
      target.add(enMedio.sub(target));
    }
    // Más cerca, hacia el foco: lo que se ve sigue dentro de lo que se veía de lejos
    const cerca = Math.max(1, v.zoom ?? 1);
    if (cerca > 1) {
      target.lerp(new Vector3(v.foco?.x ?? ROOM.w / 2, 0.45, v.foco?.y ?? ROOM.d / 2), 1 - 1 / cerca);
      dist /= cerca;
    }
    medir(dist);
    return { pos: camera.position.clone(), target: target.clone() };
  }

  /**
   * 1.175 · Desde arriba se quitan las paredes que tapan: las que tienen la cámara por fuera. Con ellas, lo que va pegado a
   * ellas (lo colgado, la ventana con su marco y lo que se ve por ella); sale su murete. Lo de cada pared se busca por su sitio
   * (pegado a ella, a medio paso como mucho) y se vuelve a buscar si la escena cambia.
   */
  const cortes = { fondo: false, izq: false, der: false, frente: false };
  const porPared = { fondo: [], izq: [], der: [], frente: [] };
  let firma = '';
  let clasificadoEn = 0;
  function clasificar() {
    for (const p of NOMBRES_PARED) porPared[p] = [];
    const b = new Box3();
    scene.traverse((o) => {
      if (!(o.isMesh || o.isSprite) || o === floor || o.userData.murete || o.userData.decor || o.userData.fantasma != null) return;
      if (o.userData.pared) {
        porPared[o.userData.pared].push(o);
        return;
      }
      let dueno = null;
      for (let q = o; q && !dueno; q = q.parent) dueno = q.userData?.id ?? null;
      if (dueno && (dueno === 'tablon' || (catalogItem(dueno) && catalogItem(dueno).capa !== 'pared'))) return;
      b.setFromObject(o);
      if (b.isEmpty()) return;
      const lejos = { fondo: b.max.z, izq: b.max.x, der: ROOM.w - b.min.x, frente: ROOM.d - b.min.z };
      const p = NOMBRES_PARED.filter((k) => lejos[k] <= 0.5).sort((x, y) => lejos[x] - lejos[y])[0];
      if (p) porPared[p].push(o);
    });
  }
  const ponerCorte = (o, cortada) => {
    if (Boolean(o.userData.cortada) === cortada) return;
    if (cortada) {
      o.userData.antes = o.visible;
      o.visible = false;
    } else o.visible = o.userData.antes ?? true;
    o.userData.cortada = cortada;
  };
  function cortar() {
    const c = camera.position;
    const ahora = { fondo: c.z < 0, izq: c.x < 0, der: c.x > ROOM.w, frente: c.z > ROOM.d };
    const nueva = `${scene.children.length}|${furniture.children.length}`;
    let todo = false;
    if (nueva !== firma && (!clasificadoEn || performance.now() - clasificadoEn > 400)) {
      firma = nueva;
      clasificadoEn = performance.now();
      clasificar();
      todo = true;
    }
    for (const p of NOMBRES_PARED) {
      if (!todo && ahora[p] === cortes[p]) continue;
      cortes[p] = ahora[p];
      for (const o of porPared[p]) ponerCorte(o, ahora[p]);
      if (muretes[p]) muretes[p].visible = ahora[p];
    }
  }

  // El registro cubre el piso y detiene su render normal. Solo pedimos fotogramas para los gestos.
  let lector = null, relojLector, inicioLector=0, finLector=null, activoLector=false;
  function pintarLector(){
    if (destroyed || !lector?.gato.visible) return;
    mustDraw=true;
    invalidate();
  }
  let previaLibo=false, cambioLibo=0;
  let concentrado=false, nivelFoco=0, luzMesa=null, haloLectura=null, resplandor=null;
  function prepararLuzMesa() {
    // Solo las lámparas del cuarto. La luz de las salas vecinas no se mueve.
    const centro = lector.gato.position.clone().lerp(bookGroup.position,.5);
    luzMesa = lampLights.slice(0,lamps.length).reduce((cerca,luz) =>
      !cerca || centro.distanceToSquared(luz.position)<centro.distanceToSquared(cerca.position) ? luz : cerca, null);
    if (!haloLectura) {
      const tela=lienzo(96,96), g=tela.getContext('2d');
      const grad=g.createRadialGradient(48,48,1,48,48,48);
      grad.addColorStop(0,'#ffb44d');
      grad.addColorStop(.55,'#fb842b88');
      grad.addColorStop(1,'#ff7b1300');
      g.fillStyle=grad;
      g.fillRect(0,0,96,96);
      const map=own('textures',new CanvasTexture(tela));
      map.colorSpace=SRGBColorSpace;
      haloLectura=new Mesh(outGeo,own('materials',new MeshBasicMaterial({
        map,transparent:true,blending:AdditiveBlending,depthWrite:false,opacity:0
      })));
      haloLectura.rotation.x=-Math.PI/2;
      resplandor=new Sprite(own('materials',new SpriteMaterial({
        map,transparent:true,blending:AdditiveBlending,depthWrite:false,opacity:0
      })));
      resplandor.scale.set(1.7,1.7,1);
      scene.add(haloLectura,resplandor);
    }
    if(luzMesa) {
      // Situar el brillo justo delante de la pantalla de la lámpara.
      const haciaOjo = home.pos.clone().sub(luzMesa.position);
      resplandor.position.copy(luzMesa.position).addScaledVector(haciaOjo.normalize(),.48);
    }
    const lateral=Math.abs(lector.gato.position.x-bookGroup.position.x)>.5;
    haloLectura.scale.set(lateral?1.98:.98,lateral ? .98 : 1.98,1);
    haloLectura.position.copy(centro);
    haloLectura.position.y=lector.gato.position.y+.003;
  }
  function sentarLibo(valor, marca=null){
    if(marcaGuardada){
      banda?.removeFromParent();
      marcaGuardada=null;
      camera.clearViewOffset();
      vestirLibro();
    }
    if (previaLibo || cambioLibo) camera.clearViewOffset();
    previaLibo=false;
    cambioLibo=0;
    cancelAnimationFrame(relojLector);
    siestaLua=false;
    saludoLua=0;
    inicioAviso=null;
    concentrado=false;
    nivelFoco=0;
    luzMesa=null;
    if(haloLectura) haloLectura.visible=resplandor.visible=false;
    reposo=0;
    ultimoCuadro=0;
    delete canvas.dataset.libo344;
    // Al volver al reloj sigue habiendo una hoja encima. Repintar una vez
    // con la cámara normal para restaurar el corcho y retirar al lector.
    if (lector?.gato.visible) {
      lector.gato.visible=false;
      mustDraw=true;
    }
    if(!valor || !bookGroup || bookOnSeat){invalidate();return;}
    const zona=zonaLibro(room), sitio=sitioDelLibro(room);
    if(!zona || !sitio)return;
    const c=zona.libres.filter(p=>Math.abs(p.x-sitio.x)+Math.abs(p.y-sitio.y)===1)
      .sort((a,b)=>Math.hypot(a.x+.5-home.pos.x,a.y+.5-home.pos.z)-Math.hypot(b.x+.5-home.pos.x,b.y+.5-home.pos.z))[0];
    if(!c)return;
    if(!lector){
      lector=crearLector(own,geometryOf,solid);
      scene.add(lector.gato);
    }
    const {gato}=lector;
    gato.visible=true;
    gato.position.set(c.x+.5,catalogItem(zona.mesa.id).sup??.7,c.y+.5);
    gato.rotation.y=Math.atan2(home.pos.x-gato.position.x,home.pos.z-gato.position.z);
    // La pata señala la celda del libro también cuando la mesa está al revés.
    gato.scale.x = Math.abs(gato.scale.x);
    if (gato.worldToLocal(bookGroup.position.clone()).x > 0) gato.scale.x *= -1;
    inicioLector=performance.now();
    finLector=null;
    if(marca){
      marcaGuardada=marca;
      vestirLibro();
    }
    canvas.dataset.libo344='mesa';
    pintarLector();
  }
  // Solo interpolación de la pose. El tiempo de lectura pertenece al temporizador.
  let reposo=0, ultimoCuadro=0;
  function ritmoLibo(activa,fin,previa=false, libre=false, foco=false, ultimo=false){
    if (!ultimo) inicioAviso=null;
    else if (inicioAviso===null) inicioAviso=performance.now();
    concentrado=Boolean(foco && lector?.gato.visible && !previa && !fin);
    if(concentrado) prepararLuzMesa();
    siestaLua=Boolean(lector?.gato.visible && libre && (!activa || concentrado || ultimo) && !fin && !previa);
    if(siestaLua) prepararLua();
    if(activa!==activoLector) ultimoCuadro=performance.now();
    if (previaLibo!==previa) {
      previaLibo=previa;
      cambioLibo=performance.now();
    }
    activoLector=activa;
    if(fin && finLector===null)finLector=performance.now();
    pintarLector();
  }
  // Sin sumar el retardo de un temporizador al del siguiente refresco.
  // Los gestos se dibujan en cada refresco, las poses suaves a menor frecuencia.
  function siguientePose(hz) {
    const limite = ultimoCuadro + 1000 / hz - 2;
    function pulso(){
      if (destroyed || lost || document.hidden || !lector?.gato.visible || raf) return;
      if (performance.now() < limite) {
        relojLector=requestAnimationFrame(pulso);
        return;
      }
      mustDraw=true;
      draw();
    }
    relojLector=requestAnimationFrame(pulso);
  }
  function cuadroLibo(){
    cancelAnimationFrame(relojLector);
    const ahora=performance.now(), t=ahora-inicioLector, fin=finLector===null?null:ahora-finLector;
    const quieto=motion?.matches;
    if(marcaGuardada){
      ultimoCuadro=ahora;
      const k=quieto?1:Math.max(0,Math.min(1,(t-300)/550));
      const alto=k*k*(3-2*k);
      banda.scale.set(marcaGuardada.length > 3 ? .405 : .32,.33*alto,1);
      brilloMarca.position.set(.4,-.54,0);
      brilloMarca.scale.setScalar(quieto?0:.32*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-750)/650))));
      lector.animar(t,null,true,quieto,false,0,true);
      camera.setViewOffset(canvas.width,canvas.height,-.055*canvas.width,.036*canvas.height,1.11*canvas.width,1.11*canvas.height);
      if(canvas.dataset.libo344!=='guardado') canvas.dataset.libo344='guardado';
      if(!quieto && t<1450) siguientePose(60);
      return;
    }
    const pausa=!activoLector && !previaLibo && fin===null;
    const destino=fin!==null?reposo:pausa?1:0;
    const pasoPose=Math.max(0,ahora-ultimoCuadro)/1500;
    ultimoCuadro=ahora;
    reposo=quieto || previaLibo || fin!==null ? destino : Math.max(0, Math.min(1, reposo+(pausa?pasoPose:-pasoPose)));
    const metaFoco=concentrado?1:0;
    nivelFoco=quieto ? metaFoco : Math.max(0,Math.min(1,nivelFoco+(concentrado?1:-1)*pasoPose*1.65));
    const luz=nivelFoco*nivelFoco*(3-2*nivelFoco);
    if(haloLectura){
      haloLectura.visible=luz>0;
      haloLectura.material.opacity=.54*luz;
      resplandor.visible=Boolean(luzMesa && luz>0);
      resplandor.material.opacity=.62*luz;
    }
    // Un saludo corto al entrar en el último minuto. Sin otro bucle de dibujo.
    const aviso = inicioAviso===null || quieto ? Infinity : ahora-inicioAviso;
    saludoLua = aviso<3200 ? Math.min(1,aviso/500,(3200-aviso)/850) : 0;
    const mirada = aviso>180 && aviso<3650 ? Math.min(1,(aviso-180)/670,(3650-aviso)/850) : 0;
    const lado = siestaLua && lua?.raiz.visible && lua.raiz.position.x>lector.gato.position.x ? 1 : -1;
    lector.animar(t,fin,pausa,quieto,previaLibo,reposo,false,luz,hora==='noche',lado*mirada);
    const pose=reposo===1?'siesta':reposo>0?(pausa?'cerrando':'despertando'):'mesa';
    if(canvas.dataset.libo344!==pose) canvas.dataset.libo344=pose;
    if (previaLibo || cambioLibo) {
      const paso=quieto ? 1 : Math.min(1,(ahora-cambioLibo)/(previaLibo?600:400));
      const k=paso*paso*(3-2*paso);
      const peso=previaLibo ? k : 1-k;
      // Reservar el tercio inferior para el marcapáginas, sin alterar el giro del piso.
      const ancho=canvas.width, alto=canvas.height;
      const escala=previaLibo ? 1.24-.15*k : 1+.09*peso;
      camera.setViewOffset(ancho,alto,ancho*(1-escala)/2,alto*((1-escala)/2+peso*.193),ancho*escala,alto*escala);
      if(!previaLibo && paso>=1){camera.clearViewOffset();cambioLibo=0;}
    }
    if(!quieto && (fin!==null?fin<950:activoLector || pausa || t<900 || (cambioLibo && ahora-cambioLibo<650))){
      const gesto=aviso<3650 || nivelFoco!==metaFoco || fin!==null || reposo!==destino || (cambioLibo && ahora-cambioLibo<650) || t<900 || (!pausa && (t%9500>8250 || t%4300>3980));
      siguientePose(gesto ? 60 : pausa ? 20 : 30);
    }
  }
  function aim() {
    if (lector?.gato.visible && bookGroup) {
      if(seatMesh) seatMesh.visible=false;
      const centro = lector.gato.position.clone().lerp(bookGroup.position,.39);
      centro.y = lector.gato.position.y + .46;
      camera.position.copy(home.pos);
      camera.lookAt(centro);
      return;
    }
    if (seatMesh) seatMesh.visible = Boolean(zoom) || bookOnSeat || Boolean(pie);
    if (zoom) {
      camera.position.copy(zoom.pos);
      camera.lookAt(zoom.target);
      return;
    }
    // 1.178 · De pie, donde estés: los ojos más altos y la mirada algo más baja, poco a poco al levantarte
    if (pie) {
      camera.position.set(pie.x, EYE + (EYE_PIE - EYE) * pie.k, pie.z);
      const d = home.dir.clone().applyAxisAngle(new Vector3(0, 1, 0), -yaw);
      const h = Math.hypot(d.x, d.z) || 1;
      const sentado = Math.atan2(-home.dir.y, Math.hypot(home.dir.x, home.dir.z));
      d.y = -Math.tan(sentado + (PIE_PITCH - sentado) * pie.k) * h;
      camera.lookAt(camera.position.clone().add(d));
      return;
    }
    // Los ojos se mueven lo justo: más allá del giro de siempre solo gira la mirada, y el exterior ya está comprobado desde ahí
    camera.position.copy(home.pos).addScaledVector(home.side, Math.max(-YAW_MAX, Math.min(YAW_MAX, yaw)) * 0.1);
    const d = home.dir.clone().applyAxisAngle(new Vector3(0, 1, 0), -yaw);
    camera.lookAt(camera.position.clone().add(d));
  }

  // Oculta (en segundo plano, o tapada del todo por otra vista) la habitación no dibuja: se anota y se pinta al volver
  const paused = () => document.visibilityState === 'hidden' || lost || (covered && !mustDraw);
  // Dónde cae el corcho en la pantalla: cuatro esquinas y la transformación que lleva el lienzo nítido hasta ellas
  let boardSharpKey = '';
  let boardCheckAt = 0;
  let boardFree = true;
  function applyBoardLight() {
    if (boardSharp) boardSharp.style.filter = hora === 'noche' ? 'brightness(.62) saturate(.9)' : hora === 'dia' ? 'none' : 'brightness(.95)';
  }
  function syncBoardSharp() {
    if (!boardSharp || !boardGroup) return;
    // La copia HTML no comparte profundidad ni el recorte de la cámara.
    // El corcho de la escena conserva su textura detrás del lector.
    if (lector?.gato.visible) {
      if (boardSharp.style.visibility !== 'hidden') boardSharp.style.visibility = 'hidden';
      boardSharpKey = '';
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const key = `${camera.matrixWorld.elements.join()}|${camera.fov}|${rect.width}|${rect.height}`;
    if (key === boardSharpKey) return;
    boardSharpKey = key;
    const hw = CORK_W / 2;
    const hh = CORK_H / 2;
    const world = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]].map(([x, y]) => boardGroup.localToWorld(new Vector3(x, y, CORK_Z)));
    // 1.205.1 · Y solo desde tu cuarto y por delante del corcho: las paredes no están entre lo que se comprueba abajo, y desde la
    // galería (detrás de la pared) se veía el tablón a través de ella
    const centro = boardGroup.localToWorld(new Vector3(0, 0, CORK_Z));
    const delante = boardGroup.localToWorld(new Vector3(0, 0, CORK_Z + 1)).sub(centro);
    const ojo = camera.getWorldPosition(new Vector3());
    const deFrente = ojo.clone().sub(centro).dot(delante) > 0 && !(conSalas && salaEn(room, ojo.x, ojo.z));
    const inView = deFrente && world.every((p) => p.clone().applyMatrix4(camera.matrixWorldInverse).z < -0.05);
    const now = performance.now();
    if (inView && now - boardCheckAt > 120) {
      boardCheckAt = now;
      // Si algo tapa el corcho se deja de superponer y se ve la textura de la escena, tapada como debe
      const origin = camera.getWorldPosition(new Vector3());
      const solids = meshes.filter((m) => m.visible);
      boardFree = [...world, boardGroup.localToWorld(new Vector3(0, 0, CORK_Z))].every((p) => {
        const to = p.clone().sub(origin);
        const far = to.length();
        ray.set(origin, to.normalize());
        const first = ray.intersectObjects(solids, false)[0];
        return !first || first.object.userData.id === 'tablon' || first.distance >= far - 0.05;
      });
    }
    if (!inView || !boardFree) {
      boardSharp.style.visibility = 'hidden';
      return;
    }
    const [p0, p1, p2, p3] = world.map((p) => {
      const q = p.clone().project(camera);
      return [((q.x + 1) / 2) * rect.width, ((1 - q.y) / 2) * rect.height];
    });
    const dx1 = p1[0] - p2[0];
    const dx2 = p3[0] - p2[0];
    const dx3 = p0[0] - p1[0] + p2[0] - p3[0];
    const dy1 = p1[1] - p2[1];
    const dy2 = p3[1] - p2[1];
    const dy3 = p0[1] - p1[1] + p2[1] - p3[1];
    const den = dx1 * dy2 - dx2 * dy1;
    if (!den) return;
    const g = (dx3 * dy2 - dx2 * dy3) / den;
    const h = (dx1 * dy3 - dx3 * dy1) / den;
    const w = boardSharp.width;
    const t = boardSharp.height;
    const m = [(p1[0] - p0[0] + g * p1[0]) / w, (p1[1] - p0[1] + g * p1[1]) / w, 0, g / w, (p3[0] - p0[0] + h * p3[0]) / t, (p3[1] - p0[1] + h * p3[1]) / t, 0, h / t, 0, 0, 1, 0, p0[0], p0[1], 0, 1];
    boardSharp.style.transform = `matrix3d(${m.join(',')})`;
    boardSharp.style.visibility = 'visible';
  }

  function draw() {
    raf = 0;
    if (destroyed) return;
    if (paused()) {
      stale = true;
      return;
    }
    stale = false;
    mustDraw = false;
    aim();
    if (arriba) cortar();
    const t0 = performance.now();
    if (lector?.gato.visible) cuadroLibo();
    const wantFov = arriba ? FOV_ARRIBA : zoom || zoomRow !== null ? fullFov : Math.min(fullFov, seatedFovMax);
    if (camera.fov !== wantFov) {
      camera.fov = wantFov;
      camera.updateProjectionMatrix();
    }
    if (lua) {
      camera.updateMatrixWorld();
      // Encuadre de la carta sobre el alféizar. Solo cambia la proyección, nunca la posición del lector.
      if (retratoLua) camera.clearViewOffset();
      const aviso = situarLua();
      if (aviso && retratoLua) {
        const rect = canvas.getBoundingClientRect();
        const recorte = Math.min(1, Math.max(.46, aviso.alto / 104));
        camera.setViewOffset(rect.width, rect.height, aviso.x - rect.left - rect.width * recorte * .36,
          aviso.y - rect.top - rect.height * recorte * .215, rect.width * recorte, rect.height * recorte);
      }
      colocarLua?.(aviso);
    }
    if (cambioLuz) {
      const t = reduced() ? 1 : Math.min(1, (performance.now() - cambioLuz.start) / 780);
      const k = t * t * (3 - 2 * t);
      ambiente.animar(t);
      for (const { material, color, final } of cambioLuz.tintes) material.color.lerpColors(color, final, k);
      for (const { light, color, intensity, endColor, end } of cambioLuz.lights) {
        light.color.lerpColors(color, endColor, k);
        light.intensity = intensity + (end - intensity) * k;
      }
      if (t < 1) invalidate();
      else {
        soltarPaisajes();
        cambioLuz = null;
      }
    }
    // Restaurar la intensidad tras cada dibujo, también si cambia la hora.
    if (nivelFoco>0 && luzMesa) {
      const base=luzMesa.intensity;
      luzMesa.intensity+=nivelFoco*3.2;
      try { renderer.render(scene, camera); }
      finally { luzMesa.intensity=base; }
    } else renderer.render(scene, camera);
    syncBoardSharp();
    renderMs += performance.now() - t0;
    if (renders === 0) performance.mark('piso-lab:primer-dibujo');
    renders += 1;
    for (const f of frameHooks.values()) f();
  }
  function invalidate() {
    if (raf || destroyed) return;
    if (paused()) {
      stale = true;
      return;
    }
    raf = requestAnimationFrame(draw);
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const h = Math.max(1, Math.round((ART_W * rect.height) / rect.width));
    // Cambiar el tamaño borra el lienzo: con una hoja encima que no lo tapa del todo hay que repintarlo
    if (canvas.height !== h) mustDraw = true;
    renderer.setSize(ART_W, h, false);
    camera.aspect = rect.width / rect.height;
    fullFov = camera.aspect >= WIDE_ASPECT ? FOV : (2 * Math.atan(Math.tan((FOV * Math.PI) / 360) * (WIDE_ASPECT / camera.aspect)) * 180) / Math.PI;
    camera.fov = arriba ? FOV_ARRIBA : zoom || zoomRow !== null ? fullFov : Math.min(fullFov, seatedFovMax);
    camera.updateProjectionMatrix();
    if (arriba) zoom = vistaArriba(vistaDesdeArriba);
    // El mapache, donde se vea entero con este tamaño
    if (mapache.on && !zoom && zoomRow === null && !arriba) ponerMapache();
    if (zoomRow !== null && zoom) zoom = rowView(zoomRow);
    invalidate();
  }

  /**
   * Lo que se puede usar bajo el dedo. Una lámpara o una planta por delante no quitan el toque; de lo que se puede usar, gana
   * lo más cercano. Si el centro del dedo no da en nada, se mira a su alrededor.
   */
  function usableAt(x, y) {
    const rect = canvas.getBoundingClientRect();
    let onTable = false;
    for (const [dx, dy] of [[0, 0], [FINGER, 0], [-FINGER, 0], [0, FINGER], [0, -FINGER]]) {
      ray.setFromCamera(new Vector2(((x + dx - rect.left) / rect.width) * 2 - 1, -((y + dy - rect.top) / rect.height) * 2 + 1), camera);
      const hits = ray.intersectObjects(meshes.filter((m) => m.visible), false);
      // 1.226 · Una miniatura en su peana de la galería, estando en la galería (desde otra sala, la pared la tapa: se anda hasta allí)
      if (onMiniatura && minisMuseo.size && (room.sala === 'galeria' || salaEn(room, camera.position.x, camera.position.z)?.id === 'galeria')) {
        const hm = ray.intersectObjects([...minisMuseo.values()], true)[0];
        if (hm && (!hits.length || hm.distance < hits[0].distance + 0.05)) return { object: { userData: { id: 'peana-miniatura', serie: hm.object.userData.peana } }, distance: hm.distance };
      }
      // 1.172: la caja de cartón de una pieza, en el suelo junto a la puerta
      const dc = caja?.distancia(ray);
      if (dc != null && (!hits.length || dc < hits[0].distance)) return { object: { userData: { id: 'caja-paquete' } }, distance: dc };
      // 1.210 · La jardinera del huerto, en la barandilla de la terracita
      if (onHuerto && huerto?.grupo.visible) {
        const dh = huerto.tocarRayo(ray);
        if (dh && (!hits.length || dh.distance < hits[0].distance)) return { object: { userData: { id: 'huerto' } }, distance: dh.distance };
      }
      // El monitor y el tablón los decide lo primero que se ve, justo bajo el dedo: nunca lo que hay detrás ni el hueco de al lado
      if (dx === 0 && dy === 0 && (hits[0]?.object.userData.id === 'ordenador' || hits[0]?.object.userData.id === 'tablon')) return hits[0];
      // Una mesa tapa lo que hay detrás: tocarla no abre la puerta ni la estantería del fondo
      const table = hits.findIndex(({ object: { userData: u } }) => PIXEL_TABLES.has(u.id) || MESITAS.has(u.id));
      if (dx === 0 && dy === 0 && table === 0) onTable = true;
      const found = (table < 0 ? hits : hits.slice(0, table)).find(({ object: { userData: u } }) => u.id === 'libro' || (!onTable && (u.id === 'puerta-piso' || u.id === 'estanteria' || (onVitrina && esVitrina(u.id)) || (onHucha && u.id === 'hucha') || (onCalendario && u.id === 'calendario'))));
      if (found) return found;
    }
    return null;
  }

  // ── 1.178 · Andar por tu habitación: tocar el suelo (o un mueble) lleva hasta allí, esquivando los muebles; tocar tu sillón,
  // de pie, te vuelve a sentar ──
  let planoPiso = null;
  /** Lo que se pisa: el suelo entre las paredes, menos los muebles de suelo (las alfombras y lo de encima no estorban). */
  function planoDelPiso() {
    if (planoPiso) return planoPiso;
    // Las paredes, a algo más de un paso: pegado a una, la vista solo es pared
    const m = 0.9;
    // 1.204 · Con salas, toda la casa: cada sala y el paso que cruza la pared (salas3d.js)
    // Las salas son pequeñas (la terracita, 3 de fondo): dentro de ellas, medio paso de la pared basta
    const zonas = conSalas ? zonasDeAndar(room, m, 0.45) : [];
    const borde = { x1: Math.max(ROOM.w, ...zonas.map((z) => z.x1 + m)), y1: Math.max(ROOM.d, ...zonas.map((z) => z.z1 + m)) };
    const p = crearPlano({ x0: 0, y0: 0, x1: borde.x1, y1: borde.y1, paso: 0.15, radio: 0.3, pisa: (x, y) => (x > m && x < ROOM.w - m && y > m && y < ROOM.d - m) || zonas.some((z) => x > z.x0 && x < z.x1 && y > z.z0 && y < z.z1) });
    for (const { item, o } of [...room.items.map((item) => ({ item, o: { x: 0, z: 0 } })), ...enSalas]) {
      if (catalogItem(item.id)?.capa !== 'suelo') continue;
      const r = rectOf(item);
      taparRect(p, o.x + r.x0, o.z + r.y0, o.x + r.x1, o.z + r.y1);
    }
    // 1.206 · Los sitios de las miniaturas de la galería, con sus cordones: no se pisan
    if (conSalas && sitiosMuseo) {
      const o = origenSala(room, 'galeria');
      // 1.225: y los bancos y las plantas del museo de noche
      for (const s of [...SITIOS_GALERIA, ...FIJOS_GALERIA]) taparRect(p, o.x + s.x, o.z + s.y, o.x + s.x + s.w, o.z + s.y + s.d);
    }
    planoPiso = p;
    return p;
  }
  const rumbo0 = Math.atan2(home.dir.x, home.dir.z);
  /** El giro con el que se mira en la dirección (dx, dz). */
  const giroHacia = (dx, dz) => clampYaw(rumbo0 - Math.atan2(dx, dz));
  /** Al llegar a un punto del suelo con la pared justo delante, se mira hacia el centro de la habitación (no a la pared). */
  function miradaAlLlegar(x, z, giro) {
    // 1.204 · En una sala (la terracita, la galería), sus paredes y su centro; si no, de espaldas a la fachada o al arco
    const s = conSalas ? salaEn(room, x, z) : null;
    const [x0, z0, w, d] = s ? [s.x0, s.z0, s.w, s.d] : [0, 0, ROOM.w, ROOM.d];
    const r = rumbo0 - giro;
    const ux = Math.sin(r);
    const uz = Math.cos(r);
    const tx = ux > 1e-6 ? (x0 + w - x) / ux : ux < -1e-6 ? (x0 - x) / ux : Infinity;
    const tz = uz > 1e-6 ? (z0 + d - z) / uz : uz < -1e-6 ? (z0 - z) / uz : Infinity;
    const cx = x0 + w / 2 - x;
    const cz = z0 + d / 2 - z;
    if (Math.min(tx, tz) >= 2.6 || Math.hypot(cx, cz) < 0.5) return giro;
    return giroHacia(cx, cz);
  }
  let andando = null;
  function sentarseYa() {
    pie = null;
    yaw = 0;
    onPie(null);
    draw();
  }
  /**
   * Andar hasta (x, z) por lo libre; si allí hay un mueble, hasta el sitio libre más cercano, y al llegar se le mira. Con
   * `sentarse`, se acaba en tu sitio de siempre (el sillón) y te sientas mirando al frente. Con movimiento reducido, directo.
   */
  function andarA(x, z, { sentarse = false, mirar = null, deprisa = false } = {}) {
    const desde = pie ? [pie.x, pie.z] : [home.pos.x, home.pos.z];
    const r = camino(planoDelPiso(), desde, [x, z]);
    if (!r && !sentarse) return false;
    const pts = r ? r.pts.map(([a, b]) => [a, b]) : [];
    if (sentarse) pts.push([home.pos.x, home.pos.z]);
    const mira = mirar ?? (!sentarse && !r.exacto ? [x, z] : null);
    if (andando) cancelAnimationFrame(andando.raf);
    andando = null;
    if (!pie) {
      pie = { x: desde[0], z: desde[1], k: 0 };
      onPie(seat ? 'sillon' : 'sitio');
    }
    if (reduced()) {
      const [lx, lz] = pts.at(-1) ?? desde;
      pie.x = lx;
      pie.z = lz;
      pie.k = 1;
      if (mira) yaw = giroHacia(mira[0] - lx, mira[1] - lz);
      else if (!sentarse) yaw = miradaAlLlegar(lx, lz, pts.length ? giroHacia(lx - desde[0], lz - desde[1]) : yaw);
      if (sentarse) sentarseYa();
      else draw();
      return true;
    }
    let vel = PIE_VEL;
    if (deprisa) {
      let largo = 0;
      let [px, pz] = desde;
      for (const [qx, qz] of pts) {
        largo += Math.hypot(qx - px, qz - pz);
        [px, pz] = [qx, qz];
      }
      vel = Math.max(ATAJO_VEL, largo / ATAJO_MAX_S);
    }
    // Al ir deprisa, girar y levantarse también más rápido (si no, se queda mirando de lado al llegar)
    const giro = deprisa ? 12 : 6;
    const a = { pts, mira, sentarse, last: performance.now(), raf: 0 };
    andando = a;
    const paso = (now) => {
      if (andando !== a || destroyed) return;
      const dt = Math.min(0.05, (now - a.last) / 1000);
      a.last = now;
      // Levantarse al echar a andar; sentarse al llegar al sillón
      pie.k += ((a.sentarse && !a.pts.length ? 0 : 1) - pie.k) * Math.min(1, dt * giro);
      let t = dt;
      while (t > 0 && a.pts.length) {
        const [tx, tz] = a.pts[0];
        const dx = tx - pie.x;
        const dz = tz - pie.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.03) yaw = clampYaw(yaw + clampYaw(giroHacia(dx, dz) - yaw) * Math.min(1, dt * giro));
        if (d <= vel * t) {
          pie.x = tx;
          pie.z = tz;
          t -= d / vel;
          a.pts.shift();
        } else {
          pie.x += (dx / d) * vel * t;
          pie.z += (dz / d) * vel * t;
          t = 0;
        }
      }
      let quieto = !a.pts.length;
      if (quieto) {
        const quiere = a.sentarse ? 0 : a.mira ? giroHacia(a.mira[0] - pie.x, a.mira[1] - pie.z) : (a.final ??= miradaAlLlegar(pie.x, pie.z, yaw));
        const delta = clampYaw(quiere - yaw);
        if (Math.abs(delta) > 0.01 || (a.sentarse && pie.k > 0.02) || (!a.sentarse && pie.k < 0.98)) {
          yaw = clampYaw(yaw + delta * Math.min(1, dt * (deprisa ? 12 : 7)));
          quieto = false;
        } else yaw = quiere;
      }
      draw();
      if (!quieto) {
        a.raf = requestAnimationFrame(paso);
        return;
      }
      andando = null;
      if (a.sentarse) sentarseYa();
    };
    a.raf = requestAnimationFrame(paso);
    return true;
  }
  const sueloPlano = new Plane(new Vector3(0, 1, 0), 0);
  /** Adónde lleva un toque que no es de nada que se use: el pie del mueble tocado, el suelo, o hacia la pared tocada; o 'sillon'. */
  function destinoDelToque(x, y) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), camera);
    const h = ray.intersectObjects(meshes.filter((m) => m.visible), false)[0];
    const suelo = ray.ray.intersectPlane(sueloPlano, new Vector3());
    if (h && (!suelo || h.distance < ray.ray.origin.distanceTo(suelo))) {
      if (pie && seatMesh && h.object === seatMesh) return 'sillon';
      // 1.204 · El umbral de un paso (lo bajo, con el suelo de una sala detrás) lleva a esa sala, no al borde de tu cuarto
      const tras = h.point.y < 0.3 && conSalas && suelo ? salaEn(room, suelo.x, suelo.z) : null;
      if (h.point.y < 3.2 && !tras) return { x: h.point.x, z: h.point.z };
    }
    if (!suelo) return null;
    // 1.204 · Lo que se ve por un paso y cae fuera de la casa (por encima de la barandilla de la terracita): a la última sala que
    // cruza el rayo
    if (conSalas && !salaEn(room, suelo.x, suelo.z) && !(suelo.x >= 0 && suelo.x <= ROOM.w && suelo.z >= 0 && suelo.z <= ROOM.d)) {
      const o = ray.ray.origin;
      for (let t = 1; t >= 0; t -= 0.01) {
        const px = o.x + (suelo.x - o.x) * t;
        const pz = o.z + (suelo.z - o.z) * t;
        if (salaEn(room, px, pz)) {
          suelo.set(px, 0, pz);
          break;
        }
        if (px >= 0 && px <= ROOM.w && pz >= 0 && pz <= ROOM.d) break;
      }
    }
    // 1.204 · En el suelo de una sala (se ve por el arco o la puerta), a esa sala
    const enSala = conSalas ? salaEn(room, suelo.x, suelo.z) : null;
    if (enSala) return { x: Math.max(enSala.x0 + 0.3, Math.min(enSala.x0 + enSala.w - 0.3, suelo.x)), z: Math.max(enSala.z0 + 0.3, Math.min(enSala.z0 + enSala.d - 0.3, suelo.z)) };
    return { x: Math.max(0.3, Math.min(ROOM.w - 0.3, suelo.x)), z: Math.max(0.3, Math.min(ROOM.d - 0.3, suelo.z)) };
  }

  // Tocar y mirar. Un solo AbortController se lleva todos los oyentes al salir
  const stop = new AbortController();
  const on = { signal: stop.signal };
  const ray = new Raycaster();
  let press = null;
  // El botón proyectado y el lienzo comparten umbral y giro. Un ancho útil equivale a 1,5 radianes.
  function bindLook(target, options) {
    let cancelClick = false;
    target.addEventListener(
      'pointerdown',
      (e) => {
        if (arriba) return;
        cancelClick = false;
        // Un segundo dedo nunca es un toque: el gesto ya no cuenta
        if (press) {
          press.moved = true;
          cancelClick = true;
          return;
        }
        press = { target, scale: 1.5 / canvas.getBoundingClientRect().width, x: e.clientX, y: e.clientY, yaw, moved: false, id: e.pointerId, t: performance.now() };
        target.setPointerCapture?.(e.pointerId);
      },
      options,
    );
    target.addEventListener(
      'pointermove',
      (e) => {
        if (arriba) return;
        // Con ratón, solo lo señalado se nombra; en el móvil basta un toque
        if (target === canvas && !press && e.pointerType === 'mouse' && !zoom && onPoint) {
          const seen = usableAt(e.clientX, e.clientY)?.object.userData.id;
          const name = seen === 'ordenador' ? 'Ordenador' : seen === 'tablon' ? 'Tablón' : seen === 'hucha' ? 'Hucha' : seen === 'calendario' ? 'Calendario' : seen === 'huerto' ? 'Tu huerto' : null;
          canvas.style.cursor = name ? 'pointer' : '';
          const rect = canvas.getBoundingClientRect();
          onPoint(name ? { name, x: e.clientX - rect.left, y: e.clientY - rect.top } : null);
        }
        if (!press || e.pointerId !== press.id) return;
        const dx = e.clientX - press.x;
        // Una vez que se ha movido, ya no es un toque aunque vuelva al mismo sitio
        if (Math.hypot(dx, e.clientY - press.y) > TAP_SLOP) press.moved = true;
        if (press.moved && !zoom) {
          yaw = clampYaw(press.yaw - dx * press.scale);
          invalidate();
        }
      },
      options,
    );
    target.addEventListener(
      'pointercancel',
      (e) => {
        if (press && e.pointerId === press.id) {
          cancelClick = true;
          press = null;
        }
      },
      options,
    );
    target.addEventListener(
      'pointerup',
      (e) => {
        if (!press || e.pointerId !== press.id) return;
        const tapped = !press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) <= TAP_SLOP && performance.now() - press.t <= TAP_MS;
        press = null;
        if (target !== canvas) {
          cancelClick = !tapped;
          return;
        }
        if (!tapped) return;
        if (zoom) {
          onShelfTap();
          return;
        }
        const found = usableAt(e.clientX, e.clientY);
        const hit = found?.object.userData.id;
        if (hit === 'libro') onBook();
        else if (hit === 'caja-paquete') caja?.tocar();
        else if (hit === 'peana-miniatura') onMiniatura?.(found.object.userData.serie);
        else if (hit === 'puerta-piso') onDoor?.();
        else if (hit === 'ordenador') onDesk?.();
        else if (hit === 'tablon') onBoard?.();
        else if (esVitrina(hit)) onVitrina?.();
        else if (hit === 'hucha') onHucha?.();
        else if (hit === 'calendario') onCalendario?.();
        else if (hit === 'huerto') onHuerto?.();
        else if (hit === 'estanteria') onShelf(found.point.y - heightOf(room, shelf) < 1.17 ? 0 : found.point.y - heightOf(room, shelf) < 2.27 ? 1 : 2);
        else if (!found) {
          // 1.178 · Lo demás: andar hasta allí (o, de pie y tocando tu sillón, volver a sentarte)
          const d = destinoDelToque(e.clientX, e.clientY);
          if (d === 'sillon') andarA(home.pos.x, home.pos.z, { sentarse: true });
          else if (d) andarA(d.x, d.z);
        }
      },
      options,
    );
    if (target !== canvas) {
      target.addEventListener('click', (e) => {
        if (cancelClick && e.detail !== 0) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, options);
      options.signal.addEventListener('abort', () => {
        if (press?.target === target) press = null;
      }, { once: true });
    }
  }
  bindLook(canvas, on);
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (arriba || zoom || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      yaw = clampYaw(yaw + (e.key === 'ArrowLeft' ? -0.08 : 0.08));
      invalidate();
    },
    on,
  );
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      // El navegador puede devolverlo, sobre todo al volver de segundo plano: solo se renuncia si no lo hace
      e.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
      syncWater();
      awaitContext();
    },
    on,
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      lost = false;
      restores += 1;
      clearTimeout(lostTimer);
      syncWater();
      mustDraw = true;
      invalidate();
    },
    on,
  );
  // En segundo plano no corre el plazo
  function awaitContext() {
    clearTimeout(lostTimer);
    if (document.visibilityState === 'hidden') return;
    lostTimer = setTimeout(() => {
      if (lost && !destroyed) onLost();
    }, RESTORE_MS);
  }

  document.addEventListener(
    'visibilitychange',
    () => {
      syncWater();
      if (document.hidden) cancelAnimationFrame(relojLector);
      if (document.visibilityState === 'hidden') {
        cancelAnimationFrame(raf);
        raf = 0;
        return;
      }
      if (lost) {
        awaitContext();
        return;
      }
      // Algunos móviles vacían el lienzo en segundo plano
      mustDraw = true;
      invalidate();
    },
    on,
  );
  motion?.addEventListener('change', syncWater, on);
  motion?.addEventListener('change', invalidate, on);
  motion?.addEventListener('change', pintarLector, on);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  applyLight();
  resize();
  // El piso se enseña entero: con su vista por la ventana y, si llega a tiempo, con la cubierta sobre la mesa
  // 1.242.1 · Cada espera, apuntada (el aviso de tu piso que no termina de abrirse dice en cuál se ha quedado)
  onEtapa('pintando la vista de las ventanas');
  await paintWindows();
  if (destroyed) return null;
  onEtapa('esperando las portadas');
  await Promise.race([Promise.all([coverReady, shelfCoverReady]), new Promise((resolve) => setTimeout(resolve, COVER_WAIT))]);
  if (destroyed) return null;
  onEtapa('poniendo el lienzo');
  container.append(canvas);
  draw();
  syncWater();

  /**
   * 1.226 · La vista de la miniatura que se mira (`mira`): delante de ella, hacia el centro de la galería, girada `az` alrededor de
   * ella y sin salirse de la galería.
   */
  function vistaMira() {
    const { w: gw, d: gd } = SALAS.galeria;
    const dir = mira.hacia.clone().applyAxisAngle(new Vector3(0, 1, 0), mira.az);
    const pos = mira.target.clone().addScaledVector(dir, mira.dist);
    pos.y = mira.target.y + mira.dist * 0.34;
    pos.x = Math.max(origenMuseo.x + 0.3, Math.min(origenMuseo.x + gw - 0.3, pos.x));
    pos.z = Math.max(origenMuseo.z + 0.3, Math.min(origenMuseo.z + gd - 0.3, pos.z));
    return { pos, target: mira.target.clone() };
  }
  /** Dónde está la cámara sentada, con el giro de ahora. */
  function seatedView() {
    const was = zoom;
    zoom = null;
    aim();
    const view = { pos: camera.position.clone(), target: camera.position.clone().add(camera.getWorldDirection(new Vector3()).multiplyScalar(4)) };
    zoom = was;
    aim();
    return view;
  }
  /** La balda `row` entera en pantalla, sea cual sea su ancho: se aleja lo justo, sin salir de la habitación. */
  function rowView(row) {
    const view = ROW_VIEW.rows[row];
    const low = ROW_FLOOR[row];
    // Los libros de la balda, con un poco de madera alrededor; sin libros, la balda entera
    const box = rowBoxes[row] ?? { x0: BALDA.x0, x1: BALDA.x1, top: low + 0.9 };
    const [x0, x1] = [Math.max(0, box.x0 - 0.1), Math.min(2.16, box.x1 + 0.1)];
    const [z0, z1] = [low - 0.04, box.top + 0.1];
    const target = shelfPoint((x0 + x1) / 2, ROW_VIEW.y, (z0 + z1) / 2);
    const out = shelfPoint(1, 1, 0).sub(shelfPoint(1, 0, 0)).normalize();
    const across = shelfPoint(1, 0, 0).sub(shelfPoint(0, 0, 0)).normalize();
    const corners = [x0, x1].flatMap((x) => [z0, z1].map((z) => shelfPoint(x, 1.05, z)));
    const rect = canvas.getBoundingClientRect();
    const place = (dist) => {
      const pos = target.clone().addScaledVector(out, dist).addScaledVector(across, dist * ROW_VIEW.side);
      pos.y += view.up * (dist / ROW_VIEW.dist);
      pos.x = Math.max(0.3, Math.min(ROOM.w - 0.3, pos.x));
      pos.z = Math.max(0.3, Math.min(ROOM.d - 0.3, pos.z));
      return pos;
    };
    const was = { pos: camera.position.clone(), q: camera.quaternion.clone() };
    let pos = place(ROW_VIEW.near);
    for (let dist = ROW_VIEW.near; dist <= 6; dist += 0.05) {
      const next = place(dist);
      camera.position.copy(next);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      pos = next;
      const fits = corners.every((c) => {
        const q = c.clone().project(camera);
        const [x, y] = [((q.x + 1) / 2) * rect.width, ((1 - q.y) / 2) * rect.height];
        return x >= ROW_MARGIN.side && x <= rect.width - ROW_MARGIN.side && y >= ROW_MARGIN.top && y <= rect.height - ROW_MARGIN.bottom;
      });
      if (fits) break;
    }
    camera.position.copy(was.pos);
    camera.quaternion.copy(was.q);
    camera.updateMatrixWorld();
    return { pos, target };
  }

  /** Lo que se interpone entre los ojos y la balda se aparta mientras la miras; al volver, a su sitio. Solo se oculta, no se mueve. */
  function clearSight(view, row) {
    showVeiled();
    const low = ROW_FLOOR[row];
    const spots = [0.1, 1.08, 2.06].flatMap((x) => [low + 0.1, low + 0.9].map((z) => shelfPoint(x, 1, z)));
    const veil = new Set();
    const line = new Raycaster();
    for (const spot of spots) {
      const dir = spot.clone().sub(view.pos);
      const far = dir.length();
      line.set(view.pos, dir.normalize());
      line.far = far;
      for (const { object } of line.intersectObjects(meshes, false)) {
        if (object.userData.id !== 'estanteria' && object.userData.id !== 'libro') veil.add(object);
      }
    }
    veiled = [...veil];
    for (const mesh of veiled) mesh.visible = false;
  }
  function showVeiled() {
    for (const mesh of veiled) mesh.visible = true;
    veiled = [];
  }
  /**
   * 1.192 · Como `clearSight`, para la caja de las miniaturas: lo que tapa los puntos `spots` vistos desde `pos` se aparta (solo
   * se oculta) hasta `showVeiled`. Nunca las paredes ni el mueble `menos` (el expositor al que llega la pieza).
   */
  function despejar(pos, spots, menos = null) {
    showVeiled();
    const veil = new Set();
    const line = new Raycaster();
    for (const spot of spots) {
      const dir = spot.clone().sub(pos);
      const far = dir.length();
      if (far < 1e-3) continue;
      line.set(pos, dir.normalize());
      line.far = far;
      for (const { object } of line.intersectObjects(meshes, false)) {
        const u = object.userData;
        if (!object.visible || u.pared || u.murete || u.id === 'libro' || u.id === 'hucha' || u.id === 'calendario' || u.id === 'huerto' || (menos != null && u.uid === menos)) continue;
        veil.add(object);
      }
    }
    veiled = [...veil];
    for (const mesh of veiled) mesh.visible = false;
    invalidate();
  }

  // 1.172 · La caja de cartón de una pieza de miniatura (caja3d.js): se monta la primera vez que se pide, solo en tu piso
  let caja = null;
  // 1.192 · La pieza de la caja abierta ({ id, antes }), por si cambia de expositor
  let cajaAbierta = null;
  // 1.193 · Lo que pasa al tocarla, que se queda aunque se monte otra caja con otro aspecto
  let cajaTocada = null;
  /**
   * Un hueco libre en el suelo junto a la puerta, sin pisar muebles ni el regalo de una visita: pegada a la pared a un lado de
   * la puerta o, si la pared está llena, delante de la puerta, un poco hacia dentro. { x, z, ang } (Three).
   */
  // 1.220 · `e`: cuánto más grande es que la de siempre (la de varios paquetes). Si no cabe en ningún sitio, encoge hasta que quepa
  function sitioDeLaCaja(e = 1) {
    const door = room.items.find((i) => i.id === 'puerta-piso');
    if (!door || (door.pared !== 'fondo' && door.pared !== 'izq')) return null;
    const largo = door.pared === 'fondo' ? ROOM.w : ROOM.d;
    const hondo = door.pared === 'fondo' ? ROOM.d : ROOM.w;
    const solids = room.items.filter((i) => catalogItem(i.id)?.capa === 'suelo').map(rectOf);
    const regalo = door.a + (door.a + 2.5 <= largo ? 2.45 : -0.45);
    // Un rectángulo en (a lo largo de la pared, hacia dentro): ¿pisa algún mueble?
    const choca = (s0, s1, f0, f1) => {
      const [x0, x1, y0, y1] = door.pared === 'fondo' ? [s0, s1, f0, f1] : [f0, f1, s0, s1];
      return solids.some((r) => x0 < r.x1 && x1 > r.x0 && y0 < r.y1 && y1 > r.y0);
    };
    const libre = ([s, f]) => {
      if (s - 0.4 * e < 0.05 || s + 0.4 * e > largo - 0.05 || f - 0.3 * e < 0.05 || f + 0.35 * e > hondo - 0.05) return false;
      // Pegada a la pared, no delante de la puerta ni del regalo
      if (f < 0.5 + 0.3 * e && s + 0.36 * e > door.a && s - 0.36 * e < door.a + 2) return false;
      if (f < 0.9 + 0.3 * e && Math.abs(s - regalo) < 0.44 + 0.36 * e) return false;
      return !choca(s - 0.36 * e, s + 0.36 * e, f - 0.3 * e, f + 0.3 * e);
    };
    // 1.192 · Y que se vea al abrirla: la cámara se pone un metro hacia dentro (vistaDeApertura, en caja3d.js), así que ese
    // pasillo también tiene que estar libre. Antes, con la pared de la puerta llena, la caja caía delante de la puerta aunque
    // hubiera un mueble y se quedaba metida dentro de él (en el iPhone de la pareja de Francisco solo se veía la «!»).
    const seVe = ([s, f]) => f + 1.2 * e <= hondo - 0.1 && !choca(s - 0.45 * e, s + 0.45 * e, f + 0.3 * e, f + 1.15 * e);
    const opciones = [
      ...[-0.5, 2.5, -1.3, 3.3].map((d) => [door.a + d, 0.5]),
      ...[0.6, 1.4, 1].map((d) => [door.a + d, 1]),
      ...[-2.1, 4.1, -2.9, 4.9, -3.7, 5.7].map((d) => [door.a + d, 0.5]),
      ...[0.6, 1.4, 1, -0.2, 2.2].flatMap((d) => [1.6, 2.3].map((f) => [door.a + d, f])),
    ];
    // Si junto a la puerta no hay hueco, el más cercano a ella en todo el suelo; nunca dentro de un mueble
    const rejilla = [];
    for (let s = 0.5; s <= largo - 0.45; s += 0.25) for (let f = 0.5; f <= hondo - 0.4; f += 0.25) rejilla.push([s, f]);
    const lejos = ([s, f]) => Math.hypot(s - (door.a + 1), f);
    rejilla.sort((p, q) => lejos(p) - lejos(q));
    const bueno = [...opciones, ...rejilla].find((p) => libre(p) && seVe(p));
    if (!bueno && e > 1) return sitioDeLaCaja(Math.max(1, e - 0.35));
    const [x, f] = bueno ?? [...opciones, ...rejilla].find(libre) ?? [door.a + 1, 1];
    return { ...(door.pared === 'fondo' ? { x, z: f, ang: 0 } : { x: f, z: x, ang: Math.PI / 2 }), escala: e };
  }
  // 1.193 · La caja tiene dos aspectos (caja3d.js): `carton` (miniaturas y pedidos) y `regalo`; al cambiar, se monta otra
  function cajaLista(tema) {
    if (destroyed) return null;
    // 1.193.2 · Nunca la que está abierta: se cambia al cerrarse (si no, desaparecía a mitad y la cámara miraba al hueco)
    if (caja && tema && caja.tema !== tema && !caja.abierta()) {
      const tocar = cajaTocada;
      caja.destroy();
      caja = null;
      cajaTocada = tocar;
    }
    if (caja) return caja;
    const varios = String(tema ?? '').startsWith('varios:') ? Number(tema.slice(7)) : 0;
    const sitio = sitioDeLaCaja(varios ? escalaDeCaja(varios) : 1);
    if (!sitio) return null;
    caja = crearCaja({ scene, camera, container, sitio, geometryOf, mats: [skinMat, glow], tinted, own, fly, aim, invalidate, reduced, home, despejar, aclarar: showVeiled, tema: tema ?? 'carton' });
    if (cajaTocada) caja.alTocar(cajaTocada);
    // Con el tinte de la hora, como los muebles
    applyLight();
    return caja;
  }
  /**
   * Lo que trae la caja de la pieza `id` (solo lo que añade a `antes`), ya puesto como irá en su sitio: en la miniatura colocada
   * (`destino.donde === 'sitio'`, con su giro y su tono) o en la balda de su expositor. Con su centro, la escala para enseñarla
   * encima de la caja y, si tiene sitio, dónde acaba en el mundo y desde dónde lo mira la cámara.
   */
  function piezaDeLaCaja(id, antes, destino, ladoMax = 0.4) {
    // 1.218 · Un regalo de pared de la hucha: un rollo de papel pintado (revestimientos.js), sin sitio al que volar
    if (String(id).startsWith('pared:')) {
      const geometry = geometryOf(rolloDePared(String(id).slice(6)));
      geometry.computeBoundingBox();
      const tam = geometry.boundingBox.getSize(new Vector3());
      return { geometry, mats: [skinMat, glow], centro: geometry.boundingBox.getCenter(new Vector3()), lado: ladoMax / Math.max(0.05, tam.x, tam.y, tam.z), final: null };
    }
    const cat = catalogItem(id);
    if (!cat) return null;
    const item = destino ? room.items.find((i) => i.uid === destino.uid) : null;
    const tono = cat.tonos[item && destino.donde === 'sitio' ? (item.tono ?? 0) : 0] ?? cat.tonos[0];
    const viejas = new Set(antes ? shapeOf(antes, tono).map((b) => JSON.stringify(b)) : []);
    let boxes = shapeOf(id, tono).filter((b) => !viejas.has(JSON.stringify(b)));
    if (!boxes.length) boxes = shapeOf(id, tono);
    let pos = null;
    // 1.225 · Una con peana propia, en su sitio de la galería: vuela hasta allí y se monta en la peana
    const peana = destino?.donde === 'peana' && origenMuseo ? SITIOS_GALERIA.find((x) => x.serie === destino.serie) : null;
    if (peana) {
      const sc = 0.82;
      boxes = boxes.map((b) => ({ ...b, b: turned(cat, (peana.rot + (girosMuseo[peana.serie] ?? 0)) % 4, b.b) }));
      const geometry = geometryOf(boxes);
      geometry.computeBoundingBox();
      const centro = geometry.boundingBox.getCenter(new Vector3());
      const tam = geometry.boundingBox.getSize(new Vector3());
      const at = new Vector3(origenMuseo.x + peana.x + (peana.w * (1 - sc)) / 2, ALTO_PEANA, origenMuseo.z + peana.y + (peana.d * (1 - sc)) / 2);
      const target = at.clone().add(centro.clone().multiplyScalar(sc));
      // Desde el centro de la galería, en diagonal: así no la tapan las columnas de al lado, que están contra la misma pared
      const { w: gw, d: gd } = SALAS.galeria;
      const hacia = new Vector3(origenMuseo.x + gw / 2 - target.x, 0, origenMuseo.z + gd / 2 - target.z);
      if (hacia.lengthSq() < 1e-6) hacia.set(0, 0, 1);
      hacia.normalize();
      const distancia = destino.distancia ?? 3.2;
      const vista = { pos: target.clone().addScaledVector(hacia, distancia), target };
      vista.pos.y = target.y + distancia * 0.32;
      return { geometry, mats: [skinMat, glow], centro, lado: ladoMax / Math.max(0.05, tam.x, tam.y, tam.z), final: { pos: at, escala: sc, vista, uid: null } };
    }
    if (item && destino.donde === 'sitio') {
      boxes = boxes.map((b) => ({ ...b, b: turned(cat, item.rot ?? 0, b.b) }));
      pos = new Vector3(item.x, heightOf(room, item), item.y);
    } else if (item && esVitrina(item.id)) {
      const vcat = catalogItem(item.id);
      const en = colocacionEnVitrina(item.id, serieDe(id));
      boxes = boxes.map((box) => ({ ...box, b: turned(vcat, item.rot ?? 0, aBalda(box, en).b) }));
      pos = new Vector3(item.x, heightOf(room, item), item.y);
    }
    const geometry = geometryOf(boxes);
    geometry.computeBoundingBox();
    const centro = geometry.boundingBox.getCenter(new Vector3());
    const tam = geometry.boundingBox.getSize(new Vector3());
    const lado = ladoMax / Math.max(0.05, tam.x, tam.y, tam.z);
    let final = null;
    if (pos) {
      const target = pos.clone().add(centro);
      const hacia = new Vector3(home.pos.x - target.x, 0, home.pos.z - target.z);
      if (hacia.lengthSq() < 1e-6) hacia.set(0, 0, 1);
      hacia.normalize();
      const distancia = destino.distancia ?? 1.3;
      const vista = { pos: target.clone().addScaledVector(hacia, distancia), target };
      vista.pos.y = target.y + distancia * 0.22;
      final = { pos, escala: 1, vista, uid: item.uid };
    }
    return { geometry, mats: [skinMat, glow], centro, lado, final };
  }

  /** Lleva la cámara a `to` ({ pos, target }) o, con null, a su sitio en el sillón. Termina al llegar. */
  function fly(to, ms, instant = false, oro = null) {
    cancelAnimationFrame(tween);
    oroMesa.value = oroBalda.value = -1;
    const finish = (value) => {
      zoom = value;
      draw();
    };
    if (instant || reduced()) {
      finish(to);
      return Promise.resolve();
    }
    const seated = seatedView();
    const from = zoom ?? seated;
    const end = to ?? seated;
    const t0 = performance.now();
    return new Promise((resolve) => {
      const step = (now) => {
        if (destroyed) return resolve();
        const t = Math.min(1, (now - t0) / ms);
        const e = t * t * (3 - 2 * t);
        if (oro) oro.value = t < 1 && !reduced() ? 1.66 * t - 0.2 : -1;
        if (t < 1) {
          finish({ pos: from.pos.clone().lerp(end.pos, e), target: from.target.clone().lerp(end.target, e) });
          tween = requestAnimationFrame(step);
        } else {
          finish(to);
          resolve();
        }
        return undefined;
      };
      tween = requestAnimationFrame(step);
    });
  }

  // 1.173 · Lo que necesita Decorar de esta escena (solo desde arriba): se prepara la primera vez que se pide
  let decor = null;
  return {
    canvas,
    hasShelf: Boolean(shelf),
    /** 1.173 · Decorar en 3D: qué hay bajo el dedo, dónde cae en el suelo o la pared y el mueble en la mano (decorEscena.js). */
    decor() {
      if (!arriba || destroyed) return null;
      // Lo nuevo de la balda, con los materiales que tendría en la escena (como en el bucle de los muebles)
      const materialesDe = (item, cat) => {
        const skin = tintar(cat.tonos[item.tono], item.acabado);
        if (item.id === 'sillon' || item.id === 'sillon-capa') return fabricOf(skin);
        if (item.id === 'lampara-pie') {
          const kit = lampKit(skin);
          return [kit.body, kit.shade];
        }
        return [skinMat, glow];
      };
      // 1.175 · Otro color: la copia de la pieza principal se pinta ya con él (sin esperar a que se rehaga la escena). La
      // estantería y las piezas propias, al rehacerse
      const repintar = (o, item) => {
        const cat = catalogItem(item.id);
        if (!o.isMesh || o.userData?.id !== item.id || !cat || OWN_PIECES.has(item.id) || item.id === 'estanteria') return false;
        if (PIXEL_TABLES.has(item.id)) {
          if (!o.userData.size) return false;
          const tono = tintar(cat.tonos[item.tono], item.acabado);
          const lit = own('textures', tableTexture(tono, { size: o.userData.size, lights: [], lit: true }));
          const off = own('textures', tableTexture(tono, { size: o.userData.size, lights: [], lit: false }));
          const material = tinted(new MeshBasicMaterial({ map: lit }));
          tableKits.push({ material, lit, off });
          o.material = material;
        } else {
          o.geometry = catalogGeometry(item, cat);
          o.material = materialesDe(item, cat);
        }
        // Con la luz de la hora, como lo demás
        applyLight();
        return true;
      };
      decor ??= crearDecor({ scene, camera, container, room, shelf, floor, geometria: catalogGeometry, materialesDe, repintar, origenPared: (item) => origenPared(item, ROOM), cortadas: () => ({ ...cortes }), own, invalidate, aim });
      return decor;
    },
    /** 1.174 · Decorar: desde dónde se mira ({ giro, pitch, zoom, foco }; ver vistaArriba). `ahora`: se dibuja ya, sin esperar. */
    vistaDecor(v, ahora = false) {
      if (!arriba || destroyed) return;
      vistaDesdeArriba = v;
      zoom = vistaArriba(v);
      if (!ahora) return invalidate();
      cancelAnimationFrame(raf);
      draw();
      return undefined;
    },
    setEstacion(valor) {
      if (valor === estacion || !['', 'primavera', 'verano', 'otono', 'invierno'].includes(valor)) return;
      estacion = valor;
      vestirLibro();
      applyLight();
      invalidate();
      return paintWindows();
    },
    setClima(value) {
      if (clima === value || !['despejado', 'nublado', 'lluvia'].includes(value)) return;
      clima = value;
      applyLight();
      return paintWindows();
    },
    setVista(value) {
      if (value === vistaElegida) return;
      vistaElegida = value;
      return paintWindows();
    },
    setHora(value) {
      const start = hora !== value && !reduced()
        ? [hemi, ambient, sun, ...lampLights].map(light => ({ light, color: light.color.clone(), intensity: light.intensity }))
        : null;
      const inicio = start && ambiente.estado();
      const tintes = start && [...woodMats, ...fabrics.values(), ...Array.from(lampKits.values(), kit => kit.body)]
        .map(material => ({ material, color: material.color.clone() }));
      hora = value;
      applyLight();
      if (start) {
        ambiente.iniciar(inicio);
        cambioLuz = {
          tintes: tintes.map(item => ({ ...item, final: item.material.color.clone() })),
          start: performance.now(),
          lights: start.map(item => ({ ...item, endColor: item.light.color.clone(), end: item.light.intensity })),
        };
      }
      applyBoardLight();
      paintWindows();
      if (vistaMat) {
        tirarFasesDeVista();
        ponFaseDeVista(vistaFase);
        vistaMat.needsUpdate = true;
        for (const c of capasVista) c.mat.needsUpdate = true;
        const corrido = nubesMat.map.offset.x;
        nubesMat.map.dispose();
        nubesMat.map = texturaVista(pintarNubes(hora));
        nubesMat.map.offset.x = corrido;
        nubesMat.needsUpdate = true;
      }
      invalidate();
    },
    /** 1.218 · Otro revestimiento en tu cuarto (el regalo de la hucha, «Ponerla ahora»): solo se repintan las paredes. */
    setRevest(id) {
      if (room.sala || (id ?? null) === wallRevest) return;
      wallRevest = id ?? null;
      for (const layer of wallLayers) {
        for (const t of layer.baked.values()) t.dispose();
        layer.baked.clear();
      }
      paintWalls();
      ambiente.fijar(hora, clima, estacion);
      soltarPaisajes();
      cambioLuz = null;
      invalidate();
    },
    /** Con la ficha o el registro encima no se ve el piso: el agua se para. */
    setCovered(value) {
      const resume = covered && !value;
      covered = value;
      syncWater();
      if (!covered && (resume || stale)) invalidate();
    },
    /** Recoloca los libros: lo que has dejado sobre la mesa y la estantería que depende de ello. Sin rehacer nada más. */
    sentarLibo, ritmoLibo,
    setBooks({ book: nextBook, shelfBooks: nextShelf }) {
      buildShelfBooks(nextShelf);
      buildTableBook(nextBook);
      applyLight();
      invalidate();
    },
    /** Lo que sobra de cada capa, en metros, desde los ojos dados, para comprobar que nunca se ve su final. */
    exteriorMargins(eyes) {
      return outside.map((o) => ({
        uid: o.uid,
        pared: o.v.pared,
        layers: Object.fromEntries(['far', 'mid', 'near'].map((name) => [name, layerMargins(name, o.layers[name].plane, paneOf(o.v), eyes.map((e) => wallEye(o.v, new Vector3(...e))))])),
      }));
    },
    /** Los ojos reales: del sillón con todo el giro, y el recorrido hasta cada balda. */
    eyePath() {
      const saved = yaw;
      const out = [];
      for (const value of [-YAW_MAX, 0, YAW_MAX]) {
        yaw = value;
        aim();
        out.push(camera.position.toArray());
      }
      yaw = saved;
      aim();
      if (shelf) {
        const seated = { pos: camera.position.clone(), target: camera.position.clone().add(camera.getWorldDirection(new Vector3()).multiplyScalar(4)) };
        const wasZoom = zoom;
        for (const [row] of ROW_VIEW.rows.entries()) {
          const { pos, target } = rowView(row);
          // Solo los tramos del recorrido en los que la ventana está en el encuadre
          for (let k = 0.05; k <= 1; k += 0.05) {
            zoom = { pos: seated.pos.clone().lerp(pos, k), target: seated.target.clone().lerp(target, k) };
            aim();
            if (windowInView()) out.push(camera.position.toArray());
          }
        }
        zoom = wasZoom;
        aim();
      }
      return out;
    },
    /**
     * Se acerca a la balda `row` (0 abajo, 2 la de la lámpara) o, con null, vuelve al encuadre desde el que saliste: el
     * giro no cambia. Termina cuando ha llegado. `instant`: sin recorrido, al montar ya en la balda.
     */
    zoomShelf(row, { instant = false } = {}) {
      const on2 = row !== null;
      if (!shelf) return Promise.resolve();
      if (!on2 && !zoom) return Promise.resolve();
      zoomRow = on2 ? row : null;
      if (!on2) {
        showVeiled();
        return fly(null, TWEEN_MS, instant);
      }
      const view = rowView(row);
      clearSight(view, row);
      return fly(view, TWEEN_MS, instant, oroBalda);
    },
    /**
     * Inclinarse sobre el libro antes de registrar y, con false, volver al encuadre del que saliste, con el mismo giro. Con
     * movimiento reducido no se mueve nada: el registro se abre sin más.
     */
    leanToBook(on) {
      if (on) {
        if (!bookGroup || zoom || reduced()) return Promise.resolve();
        const from = seatedView();
        const target = bookGroup.position.clone();
        target.y += 0.06;
        return fly({ pos: from.pos.clone().lerp(target, LEAN), target }, LEAN_MS, false, oroMesa);
      }
      return zoom ? fly(null, LEAN_MS) : Promise.resolve();
    },
    /** Lo mismo con el ordenador: se acerca hasta que llena la pantalla sin salirse de ella, y el giro se conserva. */
    leanToDesk() {
      const pc = room.items.find((i) => i.id === 'ordenador');
      if (!pc || zoom || reduced()) return Promise.resolve();
      const from = seatedView();
      const target = placeOf(pc);
      target.y = heightOf(room, pc) + 0.4;
      const rect = canvas.getBoundingClientRect();
      const halfWide = Math.tan((camera.fov * Math.PI) / 360) * (rect.width / rect.height);
      // A esta distancia, el monitor (unos 0,8 m) ocupa algo más de la mitad del ancho
      const near = 0.8 / (0.6 * 2 * halfWide);
      const dist = from.pos.distanceTo(target);
      const k = Math.max(0, Math.min(0.8, 1 - near / Math.max(dist, 0.01)));
      return fly({ pos: from.pos.clone().lerp(target, k), target }, LEAN_MS);
    },
    /** Lo mismo con el tablón: de frente, hasta que llena la pantalla. Con movimiento reducido no se mueve. */
    leanToBoard() {
      if (!boardItem || zoom || reduced()) return Promise.resolve();
      const from = seatedView();
      const target = boardGroup.getWorldPosition(new Vector3());
      const rect = canvas.getBoundingClientRect();
      const halfWide = Math.tan((camera.fov * Math.PI) / 360) * (rect.width / rect.height);
      const near = BOARD_W / (0.92 * 2 * halfWide);
      const dist = from.pos.distanceTo(target);
      const k = Math.max(0, Math.min(0.85, 1 - near / Math.max(dist, 0.01)));
      return fly({ pos: from.pos.clone().lerp(target, k), target }, LEAN_MS);
    },
    /**
     * Salir a pie («Exteriores en 3D», bloque 2): te levantas y vas andando hasta la puerta del piso, mirándola, y la
     * promesa se cumple al llegar (el portal sigue desde el umbral). Sin puerta o con movimiento reducido, no se mueve.
     */
    walkToDoor(ms = 950) {
      const door = room.items.find((i) => i.id === 'puerta-piso');
      if (!door || reduced()) return Promise.resolve();
      const fondo = door.pared === 'fondo';
      const target = fondo ? new Vector3(door.a + 1, 1.35, 0.05) : new Vector3(0.05, 1.35, door.a + 1);
      const from = zoom ?? seatedView();
      const pos = target.clone().add(fondo ? new Vector3(0, 0, 0.75) : new Vector3(0.75, 0, 0));
      pos.y = from.pos.y;
      return fly({ pos, target }, ms);
    },
    /** La composición dibujada en el corcho; se cambia solo cuando hay otra revisión. */
    setBoardImage(image) {
      if (!boardTexture) return;
      boardTexture.image = image;
      boardTexture.needsUpdate = true;
      // La escena se dibuja a muy baja resolución: el contenido va encima, nítido, en su sitio exacto
      image.className = 'plab-board-sharp';
      image.setAttribute('aria-hidden', 'true');
      if (boardSharp) boardSharp.replaceWith(image);
      else canvas.after(image);
      boardSharp = image;
      boardSharpKey = '';
      applyBoardLight();
      draw();
    },
    hasBoard: () => Boolean(boardItem),
    /** Para las pruebas: dónde cae en pantalla el centro de un objeto y qué se pulsaría ahí. */
    probe(id) {
      const mesh = meshes.find((m) => m.userData.id === id);
      if (!mesh) return null;
      aim();
      camera.updateMatrixWorld();
      const point = new Box3().setFromObject(mesh.parent?.type === 'Group' && id === 'tablon' ? mesh.parent : mesh).getCenter(new Vector3());
      const q = point.project(camera);
      const rect = canvas.getBoundingClientRect();
      const x = ((q.x + 1) / 2) * rect.width + rect.left;
      const y = ((1 - q.y) / 2) * rect.height + rect.top;
      return { x, y, hit: usableAt(x, y)?.object.userData.id ?? null };
    },
    hitAt: (x, y) => usableAt(x, y)?.object.userData.id ?? null,
    /** 1.209 · El calendario de la puerta: { marcadas, vuelta, hoy }; null lo quita. */
    pintarCalendario,
    /**
     * 1.209 · El calendario, en la escena (CalendarioEscena.jsx): `ancla()`, dónde va su cartelito (px del lienzo, y si se ve);
     * `acercar()` y `alejar()`, la cámara; `tocar(x, y)`, si en ese punto (px del lienzo) está y en qué casilla ({ casilla } o
     * null); `marcar(n, premio, estado)`, el sello y las monedas.
     */
    calendario: {
      hay: () => Boolean(calendario?.grupo.visible),
      ancla() {
        if (!calendario?.grupo.visible || destroyed) return null;
        const q = calendario.arriba().project(camera);
        const r = canvas.getBoundingClientRect();
        return { x: ((q.x + 1) / 2) * r.width, y: ((1 - q.y) / 2) * r.height, width: r.width, height: r.height, dentro: q.z < 1 && Math.abs(q.x) < 0.92 && q.y < 0.95 && q.y > -0.9 };
      },
      async acercar() {
        if (!calendario) return;
        onPoint?.(null);
        canvas.style.cursor = '';
        const v = calendario.vista();
        despejar(v.pos, [calendario.centro(), calendario.arriba()]);
        calendario.activo(true);
        await fly(v, 900);
      },
      async alejar() {
        calendario?.activo(false);
        await fly(null, 800);
        showVeiled();
      },
      tocar(x, y) {
        if (!calendario?.grupo.visible) return null;
        const r = canvas.getBoundingClientRect();
        // Primero justo en el dedo y, si no, un poco alrededor
        for (const [dx, dy] of [[0, 0], [FINGER, 0], [-FINGER, 0], [0, FINGER], [0, -FINGER]]) {
          ray.setFromCamera(new Vector2(((x + dx) / r.width) * 2 - 1, -((y + dy) / r.height) * 2 + 1), camera);
          const t = calendario.tocar(ray);
          if (t) return t;
        }
        return null;
      },
      marcar: (n, premio, estado) => calendario?.marcar(n, premio, estado) ?? Promise.resolve(),
      /** Para las pruebas: dónde está la casilla `n` en la pantalla (px de la página). */
      punto(n) {
        if (!calendario) return null;
        const q = calendario.celda(n).project(camera);
        const r = canvas.getBoundingClientRect();
        return { x: ((q.x + 1) / 2) * r.width + r.left, y: ((1 - q.y) / 2) * r.height + r.top };
      },
    },
    /** 1.210 · El huerto de la terracita (`huertoDe`); null lo quita. `crece`: la maceta cuya planta acaba de brotar. */
    pintarHuerto,
    /**
     * 1.210 · El huerto, en la escena (HuertoEscena.jsx): `ancla()`, dónde va su cartel; `acercar(k)` y `alejar()`, la cámara
     * (delante de la maceta `k`); `tocar(x, y)`, si en ese punto (px del lienzo) está y qué maceta ({ maceta } o null);
     * `verter(k, si)`, `agua(k, f)`, `secar(k)`, `sembrar(k, planta)` y `recoger(k, cuantas, fruto)`, lo que pasa.
     */
    huerto: {
      hay: () => Boolean(huerto?.grupo.visible),
      ancla() {
        if (!huerto?.grupo.visible || destroyed) return null;
        const q = huerto.arriba().project(camera);
        const r = canvas.getBoundingClientRect();
        return { x: ((q.x + 1) / 2) * r.width, y: ((1 - q.y) / 2) * r.height, width: r.width, height: r.height, dentro: q.z < 1 && Math.abs(q.x) < 0.92 && q.y < 0.95 && q.y > -0.9 };
      },
      async acercar(k = 1, ms = 900) {
        if (!huerto) return;
        onPoint?.(null);
        canvas.style.cursor = '';
        const v = huerto.vista(k);
        despejar(v.pos, [huerto.maceta(k)]);
        await fly(v, ms);
      },
      async alejar() {
        await fly(null, 800);
        showVeiled();
      },
      tocar(x, y) {
        if (!huerto?.grupo.visible) return null;
        const r = canvas.getBoundingClientRect();
        for (const [dx, dy] of [[0, 0], [FINGER, 0], [-FINGER, 0], [0, FINGER], [0, -FINGER]]) {
          ray.setFromCamera(new Vector2(((x + dx) / r.width) * 2 - 1, -((y + dy) / r.height) * 2 + 1), camera);
          const t = huerto.tocar(ray);
          if (t) return t;
        }
        return null;
      },
      verter: (k, si) => huerto?.verter(k, si) ?? Promise.resolve(),
      agua: (k, f) => huerto?.agua(k, f),
      secar: (k) => huerto?.secar(k),
      sembrar: (k, planta) => huerto?.sembrar(k, planta) ?? Promise.resolve(),
      recoger: (k, cuantas, fruto) => huerto?.recoger(k, cuantas, fruto) ?? Promise.resolve(),
      arrancar: (k, semillas, fruto) => huerto?.arrancar(k, semillas, fruto) ?? Promise.resolve(),
      /** Para las pruebas: dónde está la maceta `k` en la pantalla (px de la página). */
      punto(k) {
        if (!huerto) return null;
        const q = huerto.maceta(k).project(camera);
        const r = canvas.getBoundingClientRect();
        return { x: ((q.x + 1) / 2) * r.width + r.left, y: ((1 - q.y) / 2) * r.height + r.top };
      },
    },
    /** 1.208 · La hucha encima de tu estantería, con lo lleno que esté (0 a 1); null la quita. */
    llenarHucha,
    /** 1.212 · El brillo de tus plantas perfectas, el día que traes una (true) o no (false); `halosForTest()`, cuántas brillan. */
    brilloPerfecta,
    halosForTest: () => halos.length,
    /**
     * 1.208 · La hucha, en la escena (HuchaEscena.jsx): `ancla()`, dónde va su cartelito (px del lienzo, y si se ve);
     * `acercar()` y `alejar()`, la cámara; `tocar(x, y)`, si en ese punto (px del lienzo) está el cerdito; `echar(n, lleno)`,
     * `golpe(k)`, `calmar()` y `romper(hayOtra)`, lo que le pasa.
     */
    hucha: {
      hay: () => Boolean(hucha?.mesh.visible),
      ancla() {
        if (!hucha?.mesh.visible || destroyed) return null;
        aim();
        camera.updateMatrixWorld();
        const q = hucha.arriba().project(camera);
        const r = canvas.getBoundingClientRect();
        return { x: ((q.x + 1) / 2) * r.width, y: ((1 - q.y) / 2) * r.height, width: r.width, height: r.height, dentro: q.z < 1 && Math.abs(q.x) < 0.92 && q.y < 0.95 && q.y > -0.9 };
      },
      async acercar() {
        if (!hucha) return;
        // Sin la etiqueta de «Hucha» que dejó el ratón al señalarla
        onPoint?.(null);
        canvas.style.cursor = '';
        const v = hucha.vista(home.pos);
        despejar(v.pos, [hucha.centro(), hucha.arriba()]);
        await fly(v, 900);
      },
      async alejar() {
        hucha?.calmar();
        await fly(null, 800);
        showVeiled();
      },
      tocar(x, y) {
        if (!hucha?.mesh.visible) return false;
        const r = canvas.getBoundingClientRect();
        aim();
        camera.updateMatrixWorld();
        for (const [dx, dy] of [[0, 0], [FINGER * 2, 0], [-FINGER * 2, 0], [0, FINGER * 2], [0, -FINGER * 2]]) {
          ray.setFromCamera(new Vector2(((x + dx) / r.width) * 2 - 1, -((y + dy) / r.height) * 2 + 1), camera);
          if (ray.intersectObject(hucha.mesh, false).length) return true;
        }
        return false;
      },
      echar: (n, lleno) => hucha?.echar(n, lleno) ?? Promise.resolve(),
      golpe: (k) => hucha?.golpe(k),
      calmar: () => hucha?.calmar(),
      romper: (otra) => hucha?.romper(otra) ?? Promise.resolve(),
    },
    /**
     * 1.226 · Una miniatura de la galería, de cerca (MiniaturaEscena.jsx): `acercar(serie)` lleva la cámara delante de su peana;
     * `orbitar(da)`, la cámara alrededor de ella (radianes, con el dedo); `girar(serie, giro, hacia)`, la miniatura en su peana a
     * `giro` cuartos de vuelta sobre su sitio, con su animación (`hacia` 1, a la derecha; -1, a la izquierda); `alejar()`, de vuelta.
     */
    miniatura: {
      hay: (serie) => minisMuseo.has(serie),
      async acercar(serie) {
        const g = minisMuseo.get(serie);
        if (!g || !origenMuseo) return false;
        onPoint?.(null);
        canvas.style.cursor = '';
        const s = sitiosMuseo?.find((x) => x.serie === serie);
        const target = new Vector3(g.position.x, g.position.y + g.userData.alto * 0.45, g.position.z);
        const { w: gw, d: gd } = SALAS.galeria;
        const hacia = new Vector3(origenMuseo.x + gw / 2 - target.x, 0, origenMuseo.z + gd / 2 - target.z);
        if (hacia.lengthSq() < 1e-6) hacia.set(0, 0, 1);
        hacia.normalize();
        mira = { serie, target, hacia, dist: s?.grande ? 2.6 : 1.7, az: 0 };
        const v = vistaMira();
        despejar(v.pos, [target]);
        await fly(v, 900);
        return true;
      },
      orbitar(da) {
        if (!mira) return;
        mira.az = Math.max(-1.15, Math.min(1.15, mira.az + da));
        cancelAnimationFrame(tween);
        zoom = vistaMira();
        despejar(zoom.pos, [mira.target]);
        draw();
      },
      girar(serie, giro, hacia = 1) {
        const s = sitiosMuseo?.find((x) => x.serie === serie);
        const vieja = minisMuseo.get(serie);
        if (!s || !vieja || !s.id) return Promise.resolve(false);
        const antes = girosMuseo[serie] ?? 0;
        if (giro) girosMuseo[serie] = giro;
        else delete girosMuseo[serie];
        const nueva = mallaDePeana(s, s.id);
        if (!nueva) return Promise.resolve(false);
        furniture.remove(vieja);
        furniture.add(nueva);
        minisMuseo.set(serie, nueva);
        // Los cuartos de vuelta de más, con su signo (a la derecha, +): la malla nueva empieza como la vieja y gira hasta su sitio. Un
        // cuarto de vuelta de la pieza es -90° de la escena (turned)
        let q = (giro - antes + 4) % 4;
        if (q === 3) q = -1;
        if (q === 2 && hacia < 0) q = -2;
        if (!q || reduced()) {
          invalidate();
          return Promise.resolve(true);
        }
        const t0 = performance.now();
        return new Promise((resolve) => {
          const paso = (now) => {
            if (destroyed) return resolve(true);
            const t = Math.min(1, (now - t0) / 460);
            nueva.rotation.y = q * (Math.PI / 2) * (1 - t) ** 3;
            draw();
            if (t < 1) requestAnimationFrame(paso);
            else resolve(true);
          };
          requestAnimationFrame(paso);
        });
      },
      async alejar() {
        mira = null;
        await fly(null, 800);
        showVeiled();
      },
      /** Para las pruebas: dónde está la miniatura `serie` en la pantalla (px de la página), y si se ve. */
      punto(serie) {
        const g = minisMuseo.get(serie);
        if (!g) return null;
        aim();
        camera.updateMatrixWorld();
        const q = new Vector3(g.position.x, g.position.y + g.userData.alto * 0.5, g.position.z).project(camera);
        const r = canvas.getBoundingClientRect();
        return { x: ((q.x + 1) / 2) * r.width + r.left, y: ((1 - q.y) / 2) * r.height + r.top, dentro: q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 };
      },
      giroForTest: (serie) => girosMuseo[serie] ?? 0,
      vistaForTest: () => (mira ? { serie: mira.serie, az: Math.round(mira.az * 100) / 100 } : null),
    },
    /** 1.184 · Sentado, mirar al frente (como al llegar): la bienvenida de Libo empieza así para señalar la mesa y el escritorio. */
    mirarAlFrente() {
      if (pie || zoom) return;
      yaw = 0;
      invalidate();
    },
    /** 1.219 · La vista, desde tu sitio, hacia un mueble (tu estantería o tu mesita nuevas): vale también para la escena que se monte después. */
    mirarMueble(uid) {
      const i = room.items.find((x) => x.uid === uid);
      if (!i || zoom) return;
      const r = rectOf(i);
      yaw = giroHacia((r.x0 + r.x1) / 2 - home.pos.x, (r.y0 + r.y1) / 2 - home.pos.z);
      invalidate();
    },
    /** 1.184 · Si estás de pie (has ido andando a algún sitio): la pista «Arrastra para mirar alrededor» se va con eso. */
    dePie: () => Boolean(pie),
    /** 1.178 · Volver a tu sitio (el sillón) andando, si estás de pie. */
    alSillon() {
      if (pie) andarA(home.pos.x, home.pos.z, { sentarse: true });
    },
    /**
     * 1.206 · El acceso rápido a las habitaciones (Francisco, 4-12-2026: «cuando tienes varias habitaciones tanto tu como la
     * persona que te visite estaría bien que tuviese un acceso rapido a las distintas habitaciones»): 'cuarto' vuelve a tu sitio;
     * una sala, andando hasta pasar su puerta y mirando hacia dentro (con movimiento reducido, directo).
     */
    irA(id) {
      if (destroyed) return false;
      // 1.230: con los atajos, deprisa
      if (id === 'cuarto') {
        if (pie) andarA(home.pos.x, home.pos.z, { sentarse: true, deprisa: true });
        return true;
      }
      const sitio = conSalas ? sitioEnSala(room, id) : null;
      return sitio ? andarA(sitio.x, sitio.z, { mirar: sitio.mira, deprisa: true }) : false;
    },
    /** 1.206 · Dónde estás: 'cuarto' (también sentado) o la sala que pisas. */
    dondeEstas: () => (pie && conSalas ? salaEn(room, pie.x, pie.z)?.id ?? 'cuarto' : 'cuarto'),
    /** 1.178 · Para las pruebas: dónde estás de pie (o null, sentado), si aún andas, y andar hasta (x, z) como con un toque. */
    pieForTest: () => (pie ? { x: pie.x, z: pie.z, k: pie.k, andando: Boolean(andando) } : null),
    /** De pie, mirar hacia tu sillón (o tu sitio). */
    mirarAlSillonForTest() {
      if (!pie) return;
      yaw = giroHacia(home.pos.x - pie.x, home.pos.z - pie.z);
      draw();
    },
    andarForTest: (x, z) => andarA(x, z),
    destinoForTest: (x, y) => {
      aim();
      camera.updateMatrixWorld();
      const d = destinoDelToque(x, y);
      const h = ray.intersectObjects(meshes.filter((m) => m.visible), false)[0];
      return { d, obj: h ? h.object.userData.id ?? h.object.name ?? '?' : null };
    },
    libreForTest: (x, z) => {
      const p = planoDelPiso();
      const i = Math.floor(x / p.paso);
      const j = Math.floor(z / p.paso);
      return i >= 0 && j >= 0 && i < p.cols && j < p.rows && p.libre[j * p.cols + i] === 1;
    },
    setYawForTest(value) {
      yaw = clampYaw(value);
      invalidate();
      return yaw;
    },
    /** El giro de ahora, para volver a él si se desmonta la habitación. */
    yaw: () => yaw,
    /** 1.109 · El compañero de quien vive aquí: si es el mapache crupier, se queda contigo en el suelo, a la vista. */
    setCompanero(id) {
      mapache.on = !arriba && id === 'mapache-crupier';
      ponerMapache();
      syncMapache();
      invalidate();
    },
    /** 1.109 · Para las pruebas: el mapache, dónde está y si se ve desde el sillón. */
    mapache() {
      if (!mapache.on) return null;
      aim();
      camera.updateMatrixWorld();
      const p = mapache.raiz.position;
      const q = p.clone().setY(0.4).project(camera);
      return { visible: mapache.raiz.visible, x: p.x, y: p.z, front: q.z < 1 && Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.95, steps: mapache.steps, running: Boolean(mapacheTimer) };
    },
    yawRange: () => [...yawRange],
    ofrecerCarta() {
      if (!lua?.raiz.visible || !colocarLua || motion?.matches || paused()) return 0;
      const espera = lua.ofrecer(performance.now());
      invalidate();
      return espera;
    },
    seguirVentana(colocar, cartaHotel = false) {
      prepararLua();
      ultimaVentana = null;
      colocarLua = colocar;
      retratoLua = cartaHotel;
      if (cartaHotel) mustDraw = true;
      invalidate();
      return () => {
        if (colocarLua !== colocar) return;
        colocarLua = null;
        if (retratoLua) camera.clearViewOffset();
        retratoLua = false;
        clearTimeout(relojLua);
        if (lua) lua.raiz.visible = false;
        invalidate();
      };
    },
    giroDesdeMarca(el) {
      const controller = new AbortController();
      bindLook(el, { signal: controller.signal });
      return () => controller.abort();
    },
    // Extremos reales de la cubierta, en píxeles de la ventana. No usar la caja táctil ampliada ni la sombra.
    origenBarco() {
      const rect = canvas.getBoundingClientRect();
      for (const pie of alfeizares) {
        const q = pie.clone().add(new Vector3(0, .63, 0)).project(camera);
        if (q.z > -1 && q.z < 1 && Math.abs(q.x) < .95 && Math.abs(q.y) < .95)
          return { x: rect.left + (q.x + 1) * rect.width / 2, y: rect.top + (1 - q.y) * rect.height / 2 };
      }
      return null;
    },
    metaLibro(id) {
      if (!bookGroup || tableBook?.id !== id || bookOnSeat || zoom || zoomRow !== null || arriba || covered || !bookGroup.visible) return null;
      const body = bookGroup.userData.cuerpo;
      const geo = body.geometry;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const { min, max } = geo.boundingBox;
      const rect = canvas.getBoundingClientRect();
      const centro = geo.boundingBox.getCenter(new Vector3()).applyMatrix4(body.matrixWorld);
      const q = centro.clone().project(camera);
      if (q.z < -1 || q.z >= 1 || Math.abs(q.x) >= 1 || Math.abs(q.y) >= 1) return null;
      // Mientras solo se anime el ambiente, evitar repetir las pruebas de visibilidad.
      const prev = bookGroup.userData.meta;
      if (prev?.geo === geo && prev.q.equals(q) && prev.w === rect.width && prev.h === rect.height &&
          prev.x === rect.left && prev.y === rect.top && prev.view.equals(camera.matrixWorld)) return prev.result;
      const cache = { geo, q, w: rect.width, h: rect.height, x: rect.left, y: rect.top, view: camera.matrixWorld.clone(), result: null };
      bookGroup.userData.meta = cache;
      let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
      const p = new Vector3();
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
        p.set(x,y,z).applyMatrix4(body.matrixWorld).project(camera);
        if (p.z < -1 || p.z >= 1) return null;
        const u = rect.left + (p.x + 1) * rect.width / 2;
        const v = rect.top + (1 - p.y) * rect.height / 2;
        left = Math.min(left,u);
        right = Math.max(right,u);
        top = Math.min(top,v);
        bottom = Math.max(bottom,v);
      }
      if (right-left < 35 || right-left > rect.width * 0.7) return null;
      const ray = new Raycaster(camera.position, centro.clone().sub(camera.position).normalize(), 0, camera.position.distanceTo(centro));
      const blocked = ray.intersectObjects(meshes.filter(m => m.visible && m.material?.visible !== false && m.userData.id !== 'libro'), false).length;
      if (blocked) return null;
      cache.result = { left, right, top, bottom, x: rect.left + (q.x + 1) * rect.width / 2, y: rect.top + (1 - q.y) * rect.height / 2 };
      return cache.result;
    },
    /** Dónde poner una indicación junto al libro (o, sin libro, sobre la mesa), en px del contenedor. */
    bookAnchor() {
      const table = readingTable(room) ?? room.items.find((i) => TABLES.has(i.id));
      // Más allá del libro, para no taparlo: por encima de su borde del fondo
      const far = bookGroup && new Vector3().subVectors(bookGroup.position, home.pos).setY(0).normalize();
      const point = bookGroup ? bookGroup.position.clone().addScaledVector(far, 0.42) : table ? new Vector3(table.x + catalogItem(table.id).w / 2, catalogItem(table.id).sup ?? 0.7, table.y + catalogItem(table.id).d / 2) : null;
      if (!point) return { shown: false, x: 0, y: 0 };
      point.y += 0.1;
      aim();
      camera.updateMatrixWorld();
      const q = point.project(camera);
      const rect = container.getBoundingClientRect();
      const x = ((q.x + 1) / 2) * rect.width;
      const y = ((1 - q.y) / 2) * rect.height;
      return { shown: !zoom && q.z < 1 && x > 0 && x < rect.width && y > 0 && y < rect.height, x, y, width: rect.width, height: rect.height };
    },
    /** Avisa después de cada dibujo: lo que hay en HTML pegado a la escena se recoloca solo si la escena se ha movido. */
    onFrame(fn, clave = 'principal') {
      if (fn) frameHooks.set(clave, fn);
      else frameHooks.delete(clave);
    },
    /**
     * 1.164 · En la visita a un vecino, dónde van el post-it en blanco (pegado en el marco de la puerta, junto al pomo) y la
     * caja de regalo (en el suelo, al lado de la puerta), en px del contenedor. `delante`: si el punto está delante de la
     * cámara (si no, la proyección no vale). Sin puerta en una pared, null.
     */
    doorAnchors() {
      const door = room.items.find((i) => i.id === 'puerta-piso');
      if (!door || (door.pared !== 'fondo' && door.pared !== 'izq')) return null;
      const largo = door.pared === 'fondo' ? ROOM.w : ROOM.d;
      aim();
      camera.updateMatrixWorld();
      const rect = container.getBoundingClientRect();
      // `lx`: a lo largo de la pared desde el borde de la puerta (pixelDoor: hoja de 0,2 a 1,8, jamba hasta 1,92, pomo a 1,6)
      const at = (lx, fondo, alto) => {
        const p = door.pared === 'fondo' ? new Vector3(door.a + lx, alto, fondo) : new Vector3(fondo, alto, door.a + lx);
        const q = p.project(camera);
        return { x: ((q.x + 1) / 2) * rect.width, y: ((1 - q.y) / 2) * rect.height, delante: q.z < 1 };
      };
      // La caja, al lado del pomo si cabe; si la puerta está al final de la pared, al otro lado
      const lado = door.a + 2.5 <= largo ? 2.45 : -0.45;
      // 1.172: la caja de cartón de una pieza de miniatura, al otro lado (o más allá, si la puerta está en una esquina)
      const otro = lado > 0 ? (door.a >= 0.8 ? -0.5 : 3.35) : -1.4;
      return { postit: at(1.86, 0.14, 1.95), regalo: at(lado, 0.55, 0.25), paquete: at(otro, 0.6, 0.25), width: rect.width, height: rect.height, cerca: Boolean(zoom) };
    },
    /**
     * 1.172 · Al colocar la pieza de una caja (CajaMiniatura.jsx): la cámara se acerca al mueble `uid` hasta tener delante su
     * punto `local` ([x, y, z] sin girar, como sitioEnVitrina) y, al llegar, dice dónde cae en la pantalla (px del contenedor).
     * Con movimiento reducido, de golpe. `alejar()` la devuelve al sillón.
     */
    async acercarA(uid, local, distancia = 1.6) {
      const item = room.items.find((i) => i.uid === uid);
      const mesh = meshes.find((m) => m.userData.uid === uid);
      const cat = mesh && catalogItem(mesh.userData.id);
      if (!item || !cat) return null;
      const [lx, ly, lz] = local;
      const [a, b] = turned(cat, item.rot ?? 0, [lx, ly, 0, lx, ly, 0]);
      const target = new Vector3(item.x + a, heightOf(room, item) + lz, item.y + b);
      const hacia = new Vector3(home.pos.x - target.x, 0, home.pos.z - target.z);
      if (hacia.lengthSq() < 1e-6) hacia.set(0, 0, 1);
      hacia.normalize();
      const pos = target.clone().addScaledVector(hacia, distancia);
      pos.y = target.y + distancia * 0.22;
      await fly({ pos, target }, 900);
      if (destroyed) return null;
      aim();
      camera.updateMatrixWorld();
      const q = target.clone().project(camera);
      const rect = container.getBoundingClientRect();
      return { x: ((q.x + 1) / 2) * rect.width, y: ((1 - q.y) / 2) * rect.height, width: rect.width, height: rect.height };
    },
    alejar: () => fly(null, 800),
    /**
     * 1.195 · Ver cómo quedaría una miniatura en tu piso (Francisco: «añade una opción de preview de como quedaría la miniatura en
     * tu hogar»). `item` ({ id, x, y, rot, tono }): se dibuja ahí, sin entrar en el piso (no se toca ni se guarda) y la cámara se
     * acerca; `cambia` ({ uid, id }): en vez de eso, un mueble que ya tienes se dibuja como `id` (la misma miniatura, acabada).
     * Con null, todo vuelve a como estaba y la cámara, al sillón.
     */
    async probar(item, cambia = null) {
      if (destroyed) return null;
      if (prueba?.mesh) furniture.remove(prueba.mesh);
      if (prueba?.cambia) this.rehacer([{ uid: prueba.cambia.uid, id: prueba.cambia.antes }]);
      if (prueba) showVeiled();
      prueba = null;
      if (!item && !cambia) {
        invalidate();
        await fly(null, 800);
        return null;
      }
      let sitio = item;
      // Desde dónde se mira: hacia el sillón o, si se ha girado de frente, por delante y un poco por su derecha (sus dos lados abiertos)
      let mira = null;
      if (cambia) {
        const puesto = room.items.find((i) => i.uid === cambia.uid);
        if (!puesto || !catalogItem(cambia.id)) return null;
        prueba = { cambia: { uid: cambia.uid, antes: puesto.id } };
        this.rehacer([{ uid: cambia.uid, id: cambia.id }]);
        sitio = { ...puesto, id: cambia.id };
      } else {
        const cat = catalogItem(item.id);
        if (!cat) return null;
        // Si es cuadrada, de frente al sillón (su frente, y = d, gira con `rot`: 0 → +z, 1 → −x, 2 → −z, 3 → +x)
        if (cat.w === cat.d) {
          const hx = home.pos.x - (item.x + cat.w / 2);
          const hz = home.pos.z - (item.y + cat.d / 2);
          const frentes = [[0, 1], [-1, 0], [0, -1], [1, 0]];
          // Lo que se ve mejor: por delante y algo por su derecha (sus dos lados abiertos); el giro que pone eso hacia el sillón
          const lado = (r) => new Vector3(frentes[r][0] + frentes[(r + 3) % 4][0] * 0.55, 0, frentes[r][1] + frentes[(r + 3) % 4][1] * 0.55).normalize();
          const rot = [0, 1, 2, 3].reduce((m, r) => (lado(r).x * hx + lado(r).z * hz > lado(m).x * hx + lado(m).z * hz ? r : m), 0);
          item = { ...item, rot };
          sitio = item;
          mira = lado(rot);
        }
        const geometry = catalogGeometry(item, cat);
        usedShared.add(geometry);
        const mesh = new Mesh(geometry, [skinMat, glow]);
        mesh.position.set(item.x, heightOf({ ...room, items: [...room.items, item] }, item), item.y);
        mesh.userData = { uid: -1, id: item.id, rot: item.rot ?? 0, prueba: true };
        furniture.add(mesh);
        prueba = { mesh };
        applyLight();
      }
      const cat = catalogItem(sitio.id);
      const grande = cat.capa === 'suelo';
      const f = turned(cat, sitio.rot ?? 0, [cat.w / 2, cat.d / 2, 0, cat.w / 2, cat.d / 2, 0]);
      const base = cambia ? heightOf(room, sitio) : heightOf({ ...room, items: [...room.items, sitio] }, sitio);
      const target = new Vector3(sitio.x + f[0], base + (grande ? 1.5 : 0.32), sitio.y + f[1]);
      const alSillon = new Vector3(home.pos.x - target.x, 0, home.pos.z - target.z);
      if (alSillon.lengthSq() < 1e-6) alSillon.set(0, 0, 1);
      alSillon.normalize();
      // Desde donde se ve entera: lo más lejos que quepa dentro del piso, primero desde su lado bueno y, si no, hacia el sillón;
      // lo que quede en medio (o donde se pone la cámara) se aparta un momento, como con la caja de cartón
      const lejos = grande ? 4.4 : 2.3;
      const dentro = (p) => p.x > 0.4 && p.x < ROOM.w - 0.4 && p.z > 0.4 && p.z < ROOM.d - 0.4;
      let pos = null;
      let mejor = 0;
      for (const dir of [mira, alSillon].filter(Boolean)) {
        let d = lejos;
        while (d > 1.4 && !dentro(target.clone().addScaledVector(dir, d))) d -= 0.1;
        if (d > mejor + 0.6) {
          mejor = d;
          pos = target.clone().addScaledVector(dir, d);
        }
      }
      pos ??= target.clone().addScaledVector(alSillon, 1.6);
      pos.y = grande ? base + 1.9 : target.y + mejor * 0.3;
      const alto = grande ? 3 : 0.6;
      despejar(pos, [0.15, 0.5, 0.85].map((k) => target.clone().setY(base + alto * k)));
      const encima = meshes.filter((m) => {
        const i = room.items.find((x) => x.uid === m.userData.uid);
        const c = i && catalogItem(i.id);
        if (!m.visible || !c || c.capa === 'pared' || c.capa === 'alfombra' || m.userData.pared || m.userData.murete) return false;
        const r = rectOf(i);
        return pos.x > r.x0 - 0.25 && pos.x < r.x1 + 0.25 && pos.z > r.y0 - 0.25 && pos.z < r.y1 + 0.25;
      });
      for (const m of encima) m.visible = false;
      veiled = [...veiled, ...encima];
      await fly({ pos, target }, 900);
      return destroyed ? null : true;
    },
    /** 1.195 · Para las pruebas: qué se está probando ({ id, x, y } o { uid, id }), o null. */
    pruebaForTest: () => (prueba?.mesh ? { id: prueba.mesh.userData.id, x: prueba.mesh.position.x, y: prueba.mesh.position.z } : prueba?.cambia ? { uid: prueba.cambia.uid, id: meshes.find((m) => m.userData.uid === prueba.cambia.uid)?.userData.id } : null),
    /**
     * 1.172 · La caja de cartón en 3D (caja3d.js), para CajaMiniatura.jsx. `mostrar(on, tema)`: en el suelo junto a la puerta, de cartón o de regalo (1.193);
     * `alTocar(fn)`; `ancla()`: dónde poner su etiqueta; `abrir({ id, antes, destino }, { onEtapa, onSonido })`: la cámara baja
     * y se abre a mano (`gesto(tipo, x, y)` en px del contenedor, `auto()` con un toque o Intro, `aviso()` para la «!»);
     * `colocar()`: la pieza vuela a su sitio; `terminar()` y `cerrar()` devuelven la cámara al sillón.
     */
    caja: {
      mostrar: (on, tema) => cajaLista(tema)?.mostrar(on),
      alTocar: (fn) => {
        cajaTocada = fn;
        cajaLista()?.alTocar(fn);
      },
      ancla: () => cajaLista()?.ancla() ?? null,
      visible: () => Boolean(caja?.visible()),
      tema: () => caja?.tema ?? null,
      abrir: ({ id, antes, destino, tema, lado }, eventos = {}) => {
        cajaAbierta = { id, antes, lado };
        return cajaLista(tema)?.abrir({ pieza: piezaDeLaCaja(id, antes, destino, lado), ...eventos });
      },
      /** 1.220 · La caja grande de varios paquetes: `lista` [{ id, clase }]; `ya`, si estaba abierta de antes. */
      abrirVarios: (lista, { tema, ya = false, ...eventos }) => cajaLista(tema)?.abrir({ varios: lista, ya, ...eventos }),
      sacarBulto: (bulto, { id, antes = null, destino = null, lado }, eventos = {}) => {
        cajaAbierta = { id, antes, lado };
        caja?.sacarBulto(bulto, { pieza: piezaDeLaCaja(id, antes, destino, lado), ...eventos });
      },
      aDentro: (lista, queda) => caja?.aDentro(lista, queda) ?? Promise.resolve(),
      sacarTodo: () => caja?.sacarTodo() ?? Promise.resolve(),
      bultos: () => caja?.bultos() ?? [],
      /** 1.193 · El siguiente mueble de un pedido: sale del mismo paquete, en lugar del que se ha ido a la balda. */
      mostrarPieza: (id) => {
        cajaAbierta = { ...cajaAbierta, id, antes: null };
        caja?.cambiarPieza(piezaDeLaCaja(id, null, null, cajaAbierta.lado));
      },
      /** 1.192 · Otro expositor elegido en la hoja: la pieza que flota pasa a tener la forma y el sitio de ese. */
      destino: (destino) => cajaAbierta && caja?.cambiarPieza(piezaDeLaCaja(cajaAbierta.id, cajaAbierta.antes, destino, cajaAbierta.lado)),
      gesto: (tipo, x, y) => caja?.gesto(tipo, x, y),
      auto: () => caja?.auto(),
      aviso: () => caja?.aviso() ?? null,
      puntos: () => caja?.puntos() ?? null,
      colocar: () => caja?.colocar() ?? Promise.resolve(null),
      terminar: () => caja?.terminar() ?? Promise.resolve(),
      cerrar: () => caja?.cerrar() ?? Promise.resolve(),
      etapa: () => caja?.etapa() ?? null,
      medidas: CAJA,
    },
    /** 1.172 · Cambia lo que se dibuja de unos muebles sin volver a montar la habitación: [{ uid, id }] (la fase nueva de una miniatura, o la misma vitrina con lo que enseña ahora). */
    rehacer(cambios) {
      repartoDeExpositores(reparto);
      for (const { uid, id } of cambios ?? []) {
        const mesh = meshes.find((m) => m.userData.uid === uid);
        // 1.204: también lo de las salas de la casa (con su geometría entera)
        const item = todosLosMuebles(room).find((i) => i.uid === uid);
        const cat = catalogItem(id);
        const enSala = Boolean(mesh?.userData.sala);
        if (!mesh || !item || !cat || OWN_PIECES.has(id) || (PIXEL_TABLES.has(id) && !enSala)) continue;
        const geometry = catalogGeometry({ ...item, id }, cat, false, enSala);
        usedShared.add(geometry);
        mesh.geometry = geometry;
        mesh.userData.id = id;
      }
      invalidate();
    },
    /**
     * 1.225 · En la galería, el sitio de la serie `serie` enseña ahora la fase `id` (la pieza recién montada desde su caja): se
     * quita el paño, se cambia la miniatura y su placa, sin volver a montar la escena. Con `id` null, otra vez tapada.
     */
    peana(serie, id) {
      const s = sitiosMuseo?.find((x) => x.serie === serie);
      if (!s || !origenMuseo) return false;
      const vieja = minisMuseo.get(serie);
      if (vieja) {
        furniture.remove(vieja);
        minisMuseo.delete(serie);
      }
      const nueva = id ? mallaDePeana(s, id) : null;
      if (nueva) {
        furniture.add(nueva);
        minisMuseo.set(serie, nueva);
      }
      const tela = telas.get(serie);
      if (tela) tela.visible = !nueva;
      Object.assign(s, { estado: nueva ? 'aqui' : 'tapada', id: nueva ? id : null });
      const placa = placasPorSerie.get(serie);
      if (placa) {
        placa.plano.material.map = texturaDePlaca(s, placa.p);
        placa.plano.material.needsUpdate = true;
      }
      invalidate();
      return true;
    },
    /** 1.225 · Para las pruebas: lo que enseña el sitio de la serie `serie` en la galería ({ estado, id }), o null. */
    peanaForTest(serie) {
      const s = sitiosMuseo?.find((x) => x.serie === serie);
      return s ? { estado: s.estado, id: s.id ?? null, malla: minisMuseo.get(serie)?.userData.id ?? null, pano: telas.get(serie)?.visible ?? null } : null;
    },
    /** 1.192 · Otro reparto de las miniaturas en los expositores ("expositores" del piso): rehace solo los expositores. */
    repartir(expositores) {
      reparto = repartoResuelto({ ...room, expositores });
      this.rehacer(todosLosMuebles(room).filter((i) => esVitrina(i.id)).map((i) => ({ uid: i.uid, id: i.id })));
    },
    /** 1.135 · Dónde cae la esquina de arriba a la derecha del monitor (px dentro del contenedor): ahí va la «!» del almacén. */
    deskAnchor() {
      const pc = room.items.find((i) => i.id === 'ordenador');
      if (!pc || !meshes.some(({ userData: u }) => u.id === 'ordenador')) return { shown: false, x: 0, y: 0 };
      aim();
      camera.updateMatrixWorld();
      // La esquina de arriba a la derecha de la cara del monitor (pixelComputer: x 0,1–0,9, delante en 0,44, arriba a 0,72), girada
      // como la pieza
      const [a, b] = [(u, v) => [u, v], (u, v) => [1 - v, u], (u, v) => [1 - u, 1 - v], (u, v) => [v, 1 - u]][pc.rot ?? 0](0.9, 0.44);
      const q = new Vector3(pc.x + a, heightOf(room, pc) + 0.72, pc.y + b).project(camera);
      const rect = container.getBoundingClientRect();
      const [x, y, z] = [((q.x + 1) / 2) * rect.width, ((1 - q.y) / 2) * rect.height, q.z];
      return { shown: !zoom && z < 1 && x > 0 && x < rect.width && y > 0 && y < rect.height, x, y };
    },
    /**
     * El libro elegido sale de la balda y gira hasta enseñarte su portada; el anterior vuelve antes a su sitio (primero se
     * gira y luego entra), y solo entonces sale el nuevo: dos libros nunca se mueven a la vez. Tu lectura, que ya está de
     * frente, solo se adelanta. Con movimiento reducido, sin animación. Con null, todos a su sitio.
     */
    selectBook(id) {
      cancelAnimationFrame(pullRaf);
      const goal = (s) => (s.id === id ? 1 : 0);
      if (reduced()) {
        for (const s of shelfSpots) {
          s.show = goal(s);
          poseSpot(s);
        }
        draw();
        return undefined;
      }
      let last = performance.now();
      const step = (now) => {
        if (destroyed) return;
        const dt = (now - last) / SHOW_MS;
        last = now;
        // Mientras otro no haya vuelto del todo, el elegido espera
        const busy = shelfSpots.some((s) => s.id !== id && s.show > 0);
        let moving = false;
        for (const s of shelfSpots) {
          const g = goal(s) && !busy ? 1 : 0;
          if (s.show !== g) {
            s.show = g > s.show ? Math.min(g, s.show + dt) : Math.max(g, s.show - dt);
          }
          moving = moving || s.show !== goal(s);
          poseSpot(s);
        }
        draw();
        if (moving) pullRaf = requestAnimationFrame(step);
      };
      pullRaf = requestAnimationFrame(step);
      return undefined;
    },
    /**
     * Para las pruebas: recorre la salida y el giro de cada ejemplar en `steps` posturas y dice con qué vecinos se cruzaría
     * (vistos desde arriba, cada libro es un rectángulo girado). También los cruces en reposo. [{ id, at, with }]
     */
    sweep(steps = 24) {
      const quad = (s) => {
        const body = s.hit.children[0];
        body.geometry.computeBoundingBox();
        const { min, max } = body.geometry.boundingBox;
        s.group.updateMatrixWorld(true);
        return [[min.x, min.z], [max.x, min.z], [max.x, max.z], [min.x, max.z]].map(([x, z]) => new Vector3(x, 0, z).applyMatrix4(body.matrixWorld)).map((v) => [v.x, v.z]);
      };
      // Separación por ejes (SAT): se cruzan si en ningún eje de los dos rectángulos quedan separados más de 2 mm
      const cross = (p, q) => {
        for (const poly of [p, q]) {
          for (let k = 0; k < 4; k += 1) {
            const [ax, az] = poly[k];
            const [bx, bz] = poly[(k + 1) % 4];
            const [nx, nz] = [az - bz, bx - ax];
            const len = Math.hypot(nx, nz);
            const proj = (pts) => pts.map(([x, z]) => (x * nx + z * nz) / len);
            const [pa, pb] = [proj(p), proj(q)];
            if (Math.max(...pa) <= Math.min(...pb) + 0.002 || Math.max(...pb) <= Math.min(...pa) + 0.002) return false;
          }
        }
        return true;
      };
      const saved = shelfSpots.map((s) => s.show);
      const found = [];
      for (const s of shelfSpots) s.show = 0;
      for (const s of shelfSpots) poseSpot(s);
      for (const s of shelfSpots) {
        const others = shelfSpots.filter((o) => o !== s && o.row === s.row);
        const rest = others.map((o) => [o.id, quad(o)]);
        for (let k = 0; k <= steps; k += 1) {
          s.show = k / steps;
          poseSpot(s);
          const mine = quad(s);
          const hit = rest.filter(([, q]) => cross(mine, q)).map(([oid]) => oid);
          if (hit.length) {
            found.push({ id: s.id, at: Math.round(s.show * 100) / 100, with: hit });
            break;
          }
        }
        s.show = 0;
        poseSpot(s);
      }
      shelfSpots.forEach((s, k) => {
        s.show = saved[k];
        poseSpot(s);
      });
      return found;
    },
    /** Dónde caen en pantalla (px dentro del contenedor) los ejemplares de una balda: [{ id, left, top, width, height }]. */
    bookSlots(row) {
      if (!shelf) return [];
      aim();
      camera.updateMatrixWorld();
      const rect = container.getBoundingClientRect();
      return shelfSpots.filter((s) => s.row === row).map(({ id, group }) => {
        const [w, h, d] = group.userData.size;
        group.updateMatrixWorld();
        let x0 = Infinity;
        let y0 = Infinity;
        let x1 = -Infinity;
        let y1 = -Infinity;
        // Solo la cara de delante, que es la que se toca; la de la cubierta, ya girada
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const q = new Vector3((a * w) / 2, (b * h) / 2, d / 2).applyMatrix4(group.matrixWorld).project(camera);
          const sx = ((q.x + 1) / 2) * rect.width;
          const sy = ((1 - q.y) / 2) * rect.height;
          x0 = Math.min(x0, sx);
          x1 = Math.max(x1, sx);
          y0 = Math.min(y0, sy);
          y1 = Math.max(y1, sy);
        }
        return { id, left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
      });
    },
    /**
     * Cuánto se ve de una pieza con la cámara de ahora: `inside`, la parte de su caja dentro de la pantalla; `clear`, de
     * los puntos de ella que llegan a la pantalla, los que no tapa otra cosa; `by`, quién tapa el resto.
     */
    frameOf(what) {
      aim();
      camera.updateMatrixWorld();
      const mine = meshes.filter(({ userData: u }) => u.id === what || (what === 'ordenador' && u.id === 'ordenador'));
      if (!mine.length) return null;
      const box = new Box3();
      for (const m of mine) box.expandByObject(m);
      const rect = canvas.getBoundingClientRect();
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 8; i += 1) {
        const q = new Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
        const [x, y] = [((q.x + 1) / 2) * rect.width, ((1 - q.y) / 2) * rect.height];
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      const width = Math.max(0, Math.min(x1, rect.width) - Math.max(x0, 0));
      const height = Math.max(0, Math.min(y1, rect.height) - Math.max(y0, 0));
      const inside = ((width * height) / Math.max(1, (x1 - x0) * (y1 - y0)));
      let seen = 0;
      let free = 0;
      const by = {};
      for (let i = 0; i < 9; i += 1) {
        for (let j = 0; j < 9; j += 1) {
          const [x, y] = [x0 + ((x1 - x0) * (i + 0.5)) / 9, y0 + ((y1 - y0) * (j + 0.5)) / 9];
          if (x < 0 || y < 0 || x > rect.width || y > rect.height) continue;
          ray.setFromCamera(new Vector2((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1), camera);
          const hits = ray.intersectObjects(meshes, false);
          if (!hits.some(({ object }) => mine.includes(object))) continue;
          seen += 1;
          if (mine.includes(hits[0].object)) free += 1;
          else by[hits[0].object.userData.id ?? 'otro'] = (by[hits[0].object.userData.id ?? 'otro'] ?? 0) + 1;
        }
      }
      return { inside: Math.round(inside * 100) / 100, clear: seen ? Math.round((free / seen) * 100) / 100 : 0, by, box: [x0, y0, x1, y1].map(Math.round), screen: [Math.round(rect.width), Math.round(rect.height)] };
    },
    /** Coloca la mirada en un giro exacto y dibuja ya: lo usan las comprobaciones de parpadeo. */
    lookTo(value) {
      yaw = clampYaw(value);
      draw();
    },
    /** Giro sostenido para medir la fluidez: fotogramas por segundo y percentil 95 del tiempo de fotograma. */
    measureYaw(ms = 3000, { sync = false } = {}) {
      return new Promise((resolve) => {
        const frames = [];
        const work = [];
        const saved = yaw;
        const t0 = performance.now();
        let last = t0;
        const step = (now) => {
          frames.push(now - last);
          last = now;
          yaw = Math.sin((now - t0) / 700) * YAW_MAX;
          aim();
          const before = performance.now();
          renderer.render(scene, camera);
          // Sin esto la GPU trabaja aparte y el tiempo de fotograma no la incluye: leer un píxel obliga a esperarla
          if (sync) renderer.getContext().readPixels(0, 0, 1, 1, renderer.getContext().RGBA, renderer.getContext().UNSIGNED_BYTE, new Uint8Array(4));
          work.push(performance.now() - before);
          if (destroyed || now - t0 >= ms) {
            frames.shift();
            const sorted = [...frames].sort((a, b) => a - b);
            const total = frames.reduce((s, v) => s + v, 0);
            yaw = saved;
            invalidate();
            const at = (q) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] * 10) / 10;
            resolve({ fps: Math.round((frames.length * 10000) / total) / 10, p50ms: at(0.5), p95ms: at(0.95), p99ms: at(0.99), maxMs: at(1), over33: frames.filter((v) => v > 33.4).length, frames: frames.length, dibujoMs: Math.round((work.reduce((s, v) => s + v, 0) / work.length) * 10) / 10 });
          } else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    },
    /**
     * 1.184 · Lo que Libo señala en su bienvenida (docs/qa/app-intuitiva.md §6), como un rectángulo en px de la ventana: 'libro'
     * (el de la mesa) u 'ordenador' (el escritorio con el ordenador y el tablón). null si no está o no se ve entero desde aquí.
     */
    rectoEnPantalla(what) {
      aim();
      camera.updateMatrixWorld();
      const box = new Box3();
      if (what === 'libro') {
        if (!bookGroup) return null;
        box.setFromObject(bookGroup);
      } else if (what === 'ordenador') {
        const partes = meshes.filter((m) => m.visible && ['ordenador', 'tablon', 'escritorio'].includes(m.userData.id));
        if (!partes.some((m) => m.userData.id === 'ordenador')) return null;
        for (const m of partes) box.expandByObject(m.parent?.type === 'Group' && m.userData.id === 'tablon' ? m.parent : m);
      } else return null;
      if (box.isEmpty()) return null;
      const r = canvas.getBoundingClientRect();
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const cx of [box.min.x, box.max.x])
        for (const cy of [box.min.y, box.max.y])
          for (const cz of [box.min.z, box.max.z]) {
            const q = new Vector3(cx, cy, cz).project(camera);
            if (q.z >= 1) return null;
            const sx = r.left + ((q.x + 1) / 2) * r.width;
            const sy = r.top + ((1 - q.y) / 2) * r.height;
            x0 = Math.min(x0, sx);
            y0 = Math.min(y0, sy);
            x1 = Math.max(x1, sx);
            y1 = Math.max(y1, sy);
          }
      if (x0 < r.left || x1 > r.right || y0 < r.top || y1 > r.bottom) return null;
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    },
    /**
     * Dónde tocar (px de la ventana) para alcanzar el libro, la estantería o, con 'balda', la cubierta en ella; con 'balda:N',
     * el centro de los libros de esa balda: lo usan las pruebas.
     */
    screenOf(what) {
      aim();
      camera.updateMatrixWorld();
      // 1.178 · Un punto cualquiera de la habitación, [x, y, z] (z arriba): para tocar el suelo en las pruebas
      if (Array.isArray(what)) {
        const q = new Vector3(what[0], what[2] ?? 0, what[1]).project(camera);
        const r = canvas.getBoundingClientRect();
        return { x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height, front: q.z < 1 && Math.abs(q.x) < 0.85 && q.y > -0.85 && q.y < 0.85 };
      }
      const rowOf = /^balda:([0-2])$/.exec(what);
      if (rowOf) {
        const row = Number(rowOf[1]);
        const spots = shelf ? shelfSpots.filter((sp) => sp.row === row) : [];
        if (!spots.length) return null;
        const q = spots.reduce((sum, sp) => sum.add(sp.group.position), new Vector3()).divideScalar(spots.length).project(camera);
        const r = canvas.getBoundingClientRect();
        return { x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height };
      }
      const piece = (what === 'ordenador' || what === 'puerta') && room.items.find((i) => i.id === (what === 'puerta' ? 'puerta-piso' : 'ordenador'));
      const point = piece ? (what === 'puerta' ? new Vector3(piece.pared === 'fondo' ? piece.a + 1 : 0.05, 1.5, piece.pared === 'fondo' ? 0.05 : piece.a + 1) : new Vector3(piece.x + 0.5, heightOf(room, piece) + 0.45, piece.y + 0.44)) : what === 'libro' ? bookGroup?.position.clone().add(new Vector3(0, 0.06, 0)) : shelf && (what === 'balda' ? shelfSpots[0]?.group.position.clone() : shelfPoint(1.7, 1, 1.75));
      if (!point) return null;
      const q = point.project(camera);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + ((q.x + 1) / 2) * rect.width, y: rect.top + ((1 - q.y) / 2) * rect.height };
    },
    debug() {
      return {
        piso: piso.id,
        yaw,
        lamps: lamps.map((l) => ({ uid: l.item.uid, x: l.mesh.position.x, z: l.mesh.position.z, rot: l.mesh.userData.rot })),
        windows: horizonInfo,
        memory: { ...renderer.info.memory },
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        book: bookGroup ? { id: tableBook.id, color: tableBook.color, coverReal } : null,
        shelf: { coverReal: shelfCoverReal, faces: shelfFaces, spines: shelfSpines, shown: shelfSpots.filter((sp) => sp.show === 1).map((sp) => sp.id), books: shelfSpots.map((s) => s.id), rows: [0, 1, 2].map((r) => shelfSpots.filter((s) => s.row === r).length) },
        // Dónde está la estantería que se dibuja (la del piso guardado): para comprobar que Decorar llega a la primera persona
        // Los seres dibujados (místicos, mascota, vivos y destellos de acabado) y dónde están
        // La cámara del asiento real: si queda en la habitación, si cae dentro de otro mueble y si llega a cada esencial
        camera: {
          dir: { x: home.dir.x, z: home.dir.z },
          pitch: seatPitch,
          tableAhead,
          fov: camera.fov,
          nightWarmth,
          seat: seat ? { uid: seat.uid, id: seat.id, x: seat.x, y: seat.y, rot: seat.rot } : null,
          x: home.pos.x,
          z: home.pos.z,
          inRoom: home.pos.x > 0.1 && home.pos.x < ROOM.w - 0.1 && home.pos.z > 0.1 && home.pos.z < ROOM.d - 0.1,
          inside: room.items
            .filter((i) => i.uid !== seat?.uid && catalogItem(i.id)?.capa === 'suelo')
            .filter((i) => {
              const r = rectOf(i);
              return home.pos.x > r.x0 && home.pos.x < r.x1 && home.pos.z > r.y0 && home.pos.z < r.y1;
            })
            .map((i) => i.id),
          seatVisible: seatMesh ? seatMesh.visible : null,
          yawRange: [...yawRange],
          reach: essentialItems(room).map((i) => ({ id: i.id, yaw: headingTo(placeOf(i)), ok: Math.abs(headingTo(placeOf(i))) <= YAW_REACH })),
        },
        beings: { list: beings.map((b) => ({ uid: b.uid, id: b.id, x: b.sprite.position.x, y: b.sprite.position.y, z: b.sprite.position.z })), steps: beingSteps, running: Boolean(beingTimer) },
        // Cada pieza del piso dibujada (una vez por uid) y dónde: para comparar con el piso guardado y su isométrico
        placed: (() => {
          const out = new Map();
          scene.traverse((o) => {
            const u = o.userData;
            if (u?.uid === undefined || u.being || out.has(u.uid)) return;
            const p = o.getWorldPosition(new Vector3());
            out.set(u.uid, { uid: u.uid, id: u.id, rot: u.rot ?? 0, x: Math.round(p.x * 1000) / 1000, y: Math.round(p.y * 1000) / 1000, z: Math.round(p.z * 1000) / 1000 });
          });
          return [...out.values()];
        })(),
        shelfAt: shelf ? { uid: shelf.uid, x: shelf.x, y: shelf.y, rot: shelf.rot ?? 0 } : null,
        zoomed: Boolean(zoom),
        // Para comparar encuadres entre navegadores: la balda, la cámara y el tamaño del lienzo
        view: { row: zoomRow, pos: zoom ? zoom.pos.toArray().map((v) => Math.round(v * 1000) / 1000) : null, target: zoom ? zoom.target.toArray().map((v) => Math.round(v * 1000) / 1000) : null, rect: (({ width, height }) => [Math.round(width), Math.round(height)])(canvas.getBoundingClientRect()), fov: Math.round(camera.fov * 100) / 100 },
        paused: paused(),
        contextLost: lost,
        restores,
        exterior: { estacion, cinta: Boolean(cinta), jardines: outside.filter(o => o.jardin).length, fases: outside.map(o => o.faseJardin), clima, pulsos: outside.map(o => o.pulso), lluvia: outside.map(o => o.lluvia?.length ?? 0), pasos: outside.map(o => o.paso), paintMs: Math.round(paintMs), layers: outside.reduce((n, o) => n + 4 + Number(Boolean(o.jardin)) + (o.lluvia?.length ?? 0), 0), windows: outside.length, waterSteps, waterFrame, waterRunning: Boolean(waterTimer), vista: vistaMesh ? { pasos: vistaPasos, fase: vistaFase, corriendo: Boolean(vistaTimer), nubes: nubesMat.map.offset.x, capas: capasVista.map((c) => c.capa) } : null, renders, renderMs: Math.round(renderMs * 10) / 10, inView: (aim(), windowInView()) },
        hora,
        transicionLuz: Boolean(cambioLuz),
        eye: camera.position.y,
      };
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearInterval(haloTimer);
      cancelAnimationFrame(relojLector);
      clearTimeout(relojLua);
      caja?.destroy();
      decor?.destroy();
      boardSharp?.remove();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(tween);
      cancelAnimationFrame(pullRaf);
      clearTimeout(waterTimer);
      clearTimeout(beingTimer);
      clearTimeout(mapacheTimer);
      clearTimeout(vistaTimer);
      clearTimeout(lostTimer);
      stop.abort();
      observer.disconnect();
      soltarPaisajes();
      for (const o of outside) {
        quitarJardin(o);
        quitarLluvia(o);
        for (const { material } of Object.values(o.layers)) {
          material.map?.dispose();
          material.dispose();
        }
      }
      if (shelfKit) release(shelfKit);
      retirarCinta();
      if (bookKit) release(bookKit);
      for (const m of owned.materials) m.dispose();
      for (const t of owned.textures) t.dispose();
      tirarFasesDeVista();
      nubesMat?.map?.dispose();
      for (const g of owned.geometries) g.dispose();
      for (const g of usedShared) g.dispose();
      hucha?.destroy();
      calendario?.destroy();
      huerto?.destroy();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

// Se exporta para las pruebas: cuántas piezas del catálogo están en memoria (acotado, no crece con las visitas)
export const sharedGeometries = () => shared.size;
