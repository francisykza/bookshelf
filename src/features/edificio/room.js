// Reglas del piso de «El edificio del puerto» (1.63, SPEC §63). Funciones puras, sin dibujo ni DOM: el piso siempre es
// válido (cada cambio se comprueba antes de aplicarse) y `validateRoom` hace lo mismo que el servidor (`piso_valido`,
// comparados en edificio.rls.test.js) antes de guardar un piso o enseñarlo: solo muebles del catálogo, dentro de la
// cuadrícula y sin solapes.
import { acabadoOf, admiteAcabado } from './acabados';
import { CATALOG, PAREDES, REVESTIMIENTOS, SUELOS, catalogItem } from './catalog';
import { esSueloNuevo, tonoDeSuelo } from './suelos';
import { GRUESO, ORDEN_SALAS, SALAS, huecoEn, pasoDeSala, todosLosMuebles } from './salas';
import { esDePeana, tapaSitio } from './galeriaMuseo';

/** Medidas del piso en celdas; `wallH`: altura de las paredes (en celdas); `maxItems`: cosas como mucho. Las de un piso sin obras. */
export const ROOM = { w: 9, d: 9, wallH: 4.2, maxItems: 40 };

/**
 * 1.197 · Las obras de tu piso (Francisco, 3-12-2026: «la habitación crece por obras», y en la segunda vuelta «La obra debería
 * ser más cara»): las paredes de delante y de la derecha se corren y caben más muebles, en tres pasos. Lo que ya está no se
 * mueve (las paredes del fondo y de la izquierda se quedan). Cada obra cuesta Libocoins y pide miniaturas acabadas. Las mismas
 * cifras que `piso_obra` en el servidor.
 */
export const OBRAS = Object.freeze([
  { n: 1, lado: 10, muebles: 46, precio: 1200, acabadas: 1 },
  // 1.201 · Con premio: la primera miniatura única, El maestro y el alumno (piso_obra_premio en el servidor)
  { n: 2, lado: 11, muebles: 52, precio: 2800, acabadas: 3, premio: 'maestro-miniatura' },
  { n: 3, lado: 12, muebles: 60, precio: 6000, acabadas: 5 },
]);
const MUEBLES_DE = { 9: ROOM.maxItems, ...Object.fromEntries(OBRAS.map((o) => [o.lado, o.muebles])) };
/** El lado del piso (9 sin obras; 10, 11 o 12 con ellas): `tam` en el piso guardado. */
export const ladoDe = (room) => (Number.isInteger(room?.tam) && MUEBLES_DE[room.tam] && room.tam > ROOM.w ? room.tam : ROOM.w);
/** Las medidas de un piso, con sus obras (como `ROOM`). 1.204: una sala de la casa (`sala`, salas.js), con las suyas. */
export function medidas(room) {
  const sala = room?.sala && SALAS[room.sala];
  if (sala) return { w: sala.w, d: sala.d, wallH: ROOM.wallH, maxItems: sala.muebles };
  const lado = ladoDe(room);
  return lado === ROOM.w ? ROOM : { w: lado, d: lado, wallH: ROOM.wallH, maxItems: MUEBLES_DE[lado] };
}
/** 1.204 · Dónde empieza la sala `id` en la escena (en celdas, desde la esquina del fondo a la izquierda de tu cuarto): { x, z }. */
export function origenSala(room, id) {
  const M = medidas({ tam: room?.tam });
  return id === 'terraza' ? { x: 0, z: M.d + GRUESO } : { x: M.w + GRUESO, z: 0 };
}
/** La obra que toca después (o null con las tres hechas). */
export const siguienteObra = (room) => OBRAS.find((o) => o.lado === ladoDe(room) + 1) ?? null;
export const ROOM_VERSION = 1;
const ORDER = { alfombra: 0, suelo: 1, encima: 2, pared: 3 };

export function createRoom(extra = {}) {
  return { v: ROOM_VERSION, pared: 'yeso', suelo: 'tablas', items: [], ...extra };
}

/** Medidas en el suelo según el giro (0..3): girado un cuarto, el ancho y el fondo se cambian. */
export function footprint(cat, rot = 0) {
  return rot % 2 ? { w: cat.d, d: cat.w } : { w: cat.w, d: cat.d };
}

/**
 * 1.175 · Las cuatro paredes (Francisco: «me han pedido que se pueda decorar las paredes que no se ven»). Las dos de delante
 * («der», la de la derecha, y «frente») son solo para lo que se cuelga: la ventana, la puerta y el tablón van en las del fondo.
 * En una pared, `a` cuenta desde la esquina del fondo o de la izquierda (`frente`, por x; `der`, por y).
 */
export const PAREDES_TODAS = ['fondo', 'izq', 'der', 'frente'];
export const SOLO_AL_FONDO = new Set(['ventana', 'puerta-piso', 'tablon']);
export const paredesDe = (id) => (SOLO_AL_FONDO.has(id) ? ['fondo', 'izq'] : PAREDES_TODAS);
export const wallLength = (pared, room = null) => (pared === 'fondo' || pared === 'frente' ? medidas(room).w : medidas(room).d);

export function rectOf(item) {
  const cat = catalogItem(item.id);
  const f = footprint(cat, item.rot);
  return { x0: item.x, y0: item.y, x1: item.x + f.w, y1: item.y + f.d };
}

const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const inside = (a, b) => a.x0 >= b.x0 && a.x1 <= b.x1 && a.y0 >= b.y0 && a.y1 <= b.y1;
const capaOf = (item) => catalogItem(item.id)?.capa;

/**
 * ¿Puede ir `item` donde dice? Devuelve `{ ok: true, support }` (el mueble que lo sostiene, si va encima) o
 * `{ ok: false, reason, con }` (`con`: el id del catálogo con el que choca). `ignore`: uids que no cuentan.
 */
export function check(room, item, { ignore = [] } = {}) {
  const cat = catalogItem(item.id);
  if (!cat || !Number.isInteger(item.tono) || item.tono < 0 || item.tono >= cat.tonos.length) return { ok: false, reason: 'desconocido' };
  if (item.acabado && !(acabadoOf(item.acabado) && admiteAcabado(cat))) return { ok: false, reason: 'desconocido' };
  const others = room.items.filter((i) => i.uid !== item.uid && !ignore.includes(i.uid));
  if (cat.capa === 'pared') {
    if (!PAREDES_TODAS.includes(item.pared) || !Number.isInteger(item.a)) return { ok: false, reason: 'fuera' };
    if (!paredesDe(item.id).includes(item.pared)) return { ok: false, reason: 'al-fondo' };
    if (item.a < 0 || item.a + cat.w > wallLength(item.pared, room)) return { ok: false, reason: 'fuera' };
    // 1.204 · En las salas no se cuelga nada; en tu cuarto, nada en el paso a una sala (el arco, la puerta de cristal)
    if (room.sala) return { ok: false, reason: 'sala-pared' };
    const hueco = huecoEn(room, item.pared);
    if (hueco && item.a < hueco.a1 && hueco.a0 < item.a + cat.w) return { ok: false, reason: 'hueco' };
    const hit = others.find((o) => o.pared === item.pared && capaOf(o) === 'pared' && item.a < o.a + catalogItem(o.id).w && o.a < item.a + cat.w);
    if (hit) return { ok: false, reason: 'choque', con: hit.id };
    return room.guard?.check(room, item, null) ?? { ok: true };
  }
  if (![item.x, item.y, item.rot].every(Number.isInteger) || item.rot < 0 || item.rot > 3) return { ok: false, reason: 'fuera' };
  const r = rectOf(item);
  const M = medidas(room);
  if (r.x0 < 0 || r.y0 < 0 || r.x1 > M.w || r.y1 > M.d) return { ok: false, reason: 'fuera' };
  // 1.204 · En una sala, nada de suelo justo detrás del paso: por ahí se entra
  if (room.sala && SALAS[room.sala] && cat.capa === 'suelo' && overlap(r, pasoDeSala(room.sala))) return { ok: false, reason: 'paso' };
  // 1.206 · La galería, un museo: cada miniatura tiene su sitio fijo (galeriaMuseo.js); ahí no va nada de suelo, y las que tienen
  // peana propia no se ponen sueltas (se ven solas en la suya)
  if (room.sala === 'galeria' && esDePeana(item.id)) return { ok: false, reason: 'su-peana' };
  if (room.sala === 'galeria' && cat.capa === 'suelo' && tapaSitio(r)) return { ok: false, reason: 'peana' };
  let support = null;
  if (cat.capa === 'encima') {
    support = others.find((o) => capaOf(o) === 'suelo' && catalogItem(o.id).sup && inside(r, rectOf(o)));
    if (!support) return { ok: false, reason: 'apoyo' };
  }
  const hit = others.find((o) => capaOf(o) === cat.capa && overlap(r, rectOf(o)));
  if (hit) return { ok: false, reason: 'choque', con: hit.id };
  // Una habitación puede traer reglas propias (`guard`): el piloto del piso protege así sus elementos esenciales
  const veto = room.guard?.check(room, item, support?.uid ?? null);
  if (veto) return veto;
  return { ok: true, support: support?.uid ?? null };
}

/** Lo que hay encima de un mueble (lámparas, plantas, libros…). */
export function itemsOn(room, uid) {
  const base = room.items.find((i) => i.uid === uid);
  if (!base || capaOf(base) !== 'suelo' || !catalogItem(base.id).sup) return [];
  const r = rectOf(base);
  return room.items.filter((i) => capaOf(i) === 'encima' && inside(rectOf(i), r));
}

/** Altura a la que se apoya una cosa de la capa «encima» (0 si no tiene mueble debajo). */
export function heightOf(room, item) {
  if (capaOf(item) !== 'encima') return 0;
  const r = rectOf(item);
  const base = room.items.find((o) => o.uid !== item.uid && capaOf(o) === 'suelo' && catalogItem(o.id).sup && inside(r, rectOf(o)));
  return base ? catalogItem(base.id).sup : 0;
}

// Lo oculto (retirados.js) conserva su identificador: uno nuevo nunca lo reutiliza. 1.204: ni lo de las salas de la casa (o, al
// decorar una sala, lo del resto de la casa: `uidTope`)
const nextUid = (room) => [...todosLosMuebles(room), ...(room.ocultos ?? [])].reduce((n, i) => Math.max(n, i.uid), room.uidTope ?? 0) + 1;
const replace = (room, changed) => ({ ...room, items: room.items.map((i) => changed.find((c) => c.uid === i.uid) ?? i) });

/** Primer sitio libre para algo nuevo, lo más cerca posible de `near` (por defecto, el centro del piso). */
export function findFreeSpot(room, id, { rot = 0, tono = 0, near = null } = {}) {
  const cat = catalogItem(id);
  if (!cat) return null;
  const uid = -1;
  if (cat.capa === 'pared') {
    for (const pared of paredesDe(id)) {
      const centre = Math.floor((wallLength(pared, room) - cat.w) / 2);
      const order = [...Array(wallLength(pared, room) - cat.w + 1).keys()].sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre));
      for (const a of order) {
        const item = { uid, id, pared, a, tono };
        if (check(room, item).ok) return item;
      }
    }
    return null;
  }
  const f = footprint(cat, rot);
  const M = medidas(room);
  const cx = near?.x ?? M.w / 2;
  const cy = near?.y ?? M.d / 2;
  const spots = [];
  for (let y = 0; y + f.d <= M.d; y += 1) for (let x = 0; x + f.w <= M.w; x += 1) spots.push({ x, y, dist: Math.hypot(x + f.w / 2 - cx, y + f.d / 2 - cy) });
  spots.sort((a, b) => a.dist - b.dist || a.y - b.y || a.x - b.x);
  for (const s of spots) {
    const item = { uid, id, x: s.x, y: s.y, rot, tono };
    if (check(room, item).ok) return item;
  }
  return null;
}

/** Añade algo del catálogo en el primer sitio libre. Devuelve `{ room, item }` o `{ error }`. */
export function addItem(room, id, opts = {}) {
  if (!catalogItem(id)) return { error: 'desconocido' };
  if (room.items.length >= medidas(room).maxItems) return { error: 'lleno' };
  const spot = findFreeSpot(room, id, opts);
  if (!spot) return { error: 'sitio' };
  const item = { ...spot, uid: nextUid(room), ...(opts.acabado ? { acabado: opts.acabado } : null) };
  return { room: { ...room, items: [...room.items, item] }, item };
}

/**
 * Mueve un objeto a `target` ({ x, y } en el suelo o { pared, a } en la pared). Lo que tiene encima se mueve con él.
 * Devuelve `{ room }` o `{ error, con }`.
 */
export function moveItem(room, uid, target) {
  const item = room.items.find((i) => i.uid === uid);
  if (!item) return { error: 'desconocido' };
  const tops = itemsOn(room, uid);
  const moved = { ...item, ...target };
  const res = check(room, moved, { ignore: tops.map((t) => t.uid) });
  if (!res.ok) return { error: res.reason, con: res.con };
  const dx = (moved.x ?? 0) - (item.x ?? 0);
  const dy = (moved.y ?? 0) - (item.y ?? 0);
  return { room: replace(room, [moved, ...tops.map((t) => ({ ...t, x: t.x + dx, y: t.y + dy }))]) };
}

/** Gira un cuarto de vuelta. Si girado no cabe donde está, busca el sitio libre más cercano. */
export function rotateItem(room, uid) {
  const item = room.items.find((i) => i.uid === uid);
  if (!item) return { error: 'desconocido' };
  if (capaOf(item) === 'pared') return { error: 'pared' };
  const tops = itemsOn(room, uid);
  if (tops.length && !room.guard?.turnsWithTops(tops, item)) return { error: 'encima' };
  const turned = { ...item, rot: (item.rot + 1) % 4 };
  // Lo que va encima gira con él, en su misma celda del mueble (solo piezas de una celda)
  const depth = footprint(catalogItem(item.id), item.rot).d;
  const carried = (at) => tops.map((t) => ({ ...t, x: at.x + depth - 1 - (t.y - item.y), y: at.y + (t.x - item.x), rot: (t.rot + 1) % 4 }));
  const ignore = tops.map((t) => t.uid);
  if (check(room, turned, { ignore }).ok) return { room: replace(room, [turned, ...carried(turned)]) };
  const r = rectOf(item);
  const spot = findFreeSpot({ ...room, items: room.items.filter((i) => i.uid !== uid && !ignore.includes(i.uid)) }, item.id, { rot: turned.rot, tono: item.tono, near: { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 } });
  if (!spot || Math.hypot(spot.x - item.x, spot.y - item.y) > 3) return { error: 'gira' };
  const placed = { ...turned, x: spot.x, y: spot.y };
  return { room: replace(room, [placed, ...carried(placed)]) };
}

export function recolorItem(room, uid) {
  const item = room.items.find((i) => i.uid === uid);
  if (!item) return { error: 'desconocido' };
  return { room: replace(room, [{ ...item, tono: (item.tono + 1) % catalogItem(item.id).tonos.length }]) };
}

/** Guarda un objeto (lo quita del piso). Un mueble con cosas encima no se puede guardar. */
export function removeItem(room, uid) {
  const item = room.items.find((i) => i.uid === uid);
  if (!item) return { error: 'desconocido' };
  if (room.guard?.keeps(room, item)) return { error: 'esencial' };
  if (itemsOn(room, uid).length) return { error: 'encima' };
  return { room: { ...room, items: room.items.filter((i) => i.uid !== uid) } };
}

export function setWall(room, pared) {
  return PAREDES.some((p) => p.id === pared) ? { ...room, pared } : room;
}

/** 1.218 · El revestimiento de la pared; el liso no se guarda (es el de siempre). */
export function setRevest(room, revest) {
  if (!REVESTIMIENTOS.some((r) => r.id === revest)) return room;
  const { revest: _fuera, ...resto } = room;
  return revest === 'liso' ? resto : { ...room, revest };
}

/** El suelo y, en los nuevos, su tono (suelos.js); el primer tono no se guarda. */
export function setFloor(room, suelo, tono = 0) {
  if (!SUELOS.some((s) => s.id === suelo)) return room;
  const { sueloTono: _fuera, ...resto } = room;
  const t = tonoDeSuelo(suelo, tono);
  return t ? { ...resto, suelo, sueloTono: t } : { ...resto, suelo };
}

/** Un mueble que llega de fuera, con solo lo suyo (o null si no es del catálogo o no es un objeto). */
function limpioDe(raw) {
  if (!raw || typeof raw !== 'object' || !Number.isInteger(raw.uid) || raw.uid < 1) return null;
  const cat = catalogItem(raw.id);
  if (!cat) return null;
  const piel = raw.acabado ? { acabado: raw.acabado } : null;
  return cat.capa === 'pared' ? { uid: raw.uid, id: raw.id, pared: raw.pared, a: raw.a, tono: raw.tono, ...piel } : { uid: raw.uid, id: raw.id, x: raw.x, y: raw.y, rot: raw.rot, tono: raw.tono, ...piel };
}

/** Coloca `lista` en `room` por capas (primero lo que sostiene, luego lo de encima), comprobando cada uno; null si algo no vale. */
function colocarTodo(room, lista) {
  const orden = [...lista].sort((a, b) => ORDER[capaOf(a)] - ORDER[capaOf(b)] || a.uid - b.uid);
  for (const item of orden) {
    if (!check(room, item).ok) return null;
    room = { ...room, items: [...room.items, item] };
  }
  return room;
}

/**
 * Comprueba un piso que llega de fuera (guardado, de otro dispositivo o de un vecino) y devuelve una copia limpia, o
 * null si algo no vale. Es la misma comprobación que tendría que hacer el servidor antes de aceptarlo.
 */
export function validateRoom(data) {
  if (!data || typeof data !== 'object' || data.v !== ROOM_VERSION) return null;
  if (!PAREDES.some((p) => p.id === data.pared) || !SUELOS.some((s) => s.id === data.suelo)) return null;
  // 1.197 · Con obras, `tam` (10, 11 o 12): el servidor comprueba que las tienes hechas
  if (data.tam !== undefined && ladoDe(data) !== data.tam) return null;
  if (!Array.isArray(data.items) || data.items.length > medidas(data).maxItems) return null;
  // 1.204 · Las salas de la casa (salas.js): un objeto con las que tienes, cada una con su lista
  if (data.salas !== undefined && (!data.salas || typeof data.salas !== 'object' || Array.isArray(data.salas) || Object.entries(data.salas).some(([id, lista]) => !SALAS[id] || !Array.isArray(lista)))) return null;
  const seen = new Set();
  const limpios = (lista) => {
    const out = [];
    for (const raw of lista) {
      const item = limpioDe(raw);
      if (!item || seen.has(item.uid)) return null;
      seen.add(item.uid);
      out.push(item);
    }
    return out;
  };
  const clean = limpios(data.items);
  if (!clean) return null;
  const salas = {};
  for (const id of ORDEN_SALAS) {
    if (!Array.isArray(data.salas?.[id])) continue;
    if (data.salas[id].length > SALAS[id].muebles) return null;
    const lista = limpios(data.salas[id]);
    const sala = lista && colocarTodo({ ...createRoom({ pared: data.pared, suelo: SALAS[id].suelo }), sala: id }, lista);
    if (!sala) return null;
    salas[id] = sala.items;
  }
  const conSalas = Object.keys(salas).length ? { salas } : null;
  // Tu cuarto, con las salas ya puestas (sus huecos en la pared cuentan)
  // 1.218 · El revestimiento: uno de la lista, o ninguno (liso)
  if (data.revest !== undefined && !REVESTIMIENTOS.some((r) => r.id === data.revest && r.id !== 'liso')) return null;
  const revest = data.revest !== undefined ? { revest: data.revest } : null;
  // El tono de un suelo nuevo: 1 o 2 (el primero no se guarda); en los de siempre, ninguno
  if (data.sueloTono !== undefined && (!esSueloNuevo(data.suelo) || !Number.isInteger(data.sueloTono) || data.sueloTono < 1 || tonoDeSuelo(data.suelo, data.sueloTono) !== data.sueloTono)) return null;
  const sueloTono = data.sueloTono !== undefined ? { sueloTono: data.sueloTono } : null;
  return colocarTodo(createRoom({ pared: data.pared, suelo: data.suelo, ...revest, ...sueloTono, ...(data.tam !== undefined ? { tam: data.tam } : null), ...conSalas }), clean);
}

export const exportRoom = (room) => JSON.stringify(room);

export function importRoom(text) {
  try {
    return validateRoom(JSON.parse(text));
  } catch {
    return null;
  }
}

/** Texto para cada motivo de rechazo (en la interfaz y en el lector de pantalla). */
export function reasonText(reason, con = null, room = null) {
  const name = con ? catalogItem(con)?.nombre.toLowerCase() : null;
  switch (reason) {
    case 'fuera':
      return 'Ahí no cabe.';
    case 'choque':
      return name ? `Choca con: ${name}.` : 'Ahí ya hay algo.';
    case 'apoyo':
      return 'Va encima de una mesa, una mesilla, un banco o una estantería.';
    case 'encima':
      return 'Primero quita lo que tiene encima.';
    case 'lleno':
      return `Tu piso ya tiene ${medidas(room).maxItems} cosas: guarda alguna antes.`;
    case 'sitio':
      return 'No queda sitio libre para eso.';
    case 'gira':
      return 'Girado no cabe aquí.';
    case 'pared':
      return 'Lo que va en la pared no se gira.';
    case 'al-fondo':
      return 'Eso va en las paredes del fondo.';
    case 'esencial':
      return 'Es el último de este esencial: puedes moverlo, girarlo o sustituirlo desde Esenciales.';
    case 'escritorio':
      return 'El ordenador va sobre el escritorio.';
    case 'zona':
      return name ? `Ahí hay que dejar paso hasta: ${name}.` : 'Ahí hay que dejar paso.';
    case 'libro':
      return 'Ese hueco de la mesa es para tu libro de lectura.';
    case 'reservado':
      return 'Esa mesa está reservada para tu lectura.';
    case 'hueco':
      return 'Ahí está el paso a otra sala de tu casa.';
    case 'paso':
      return 'Por ahí se entra a la sala: deja el paso libre.';
    case 'peana':
      return 'Ese sitio es de una miniatura, con su peana y sus cordones: ponlo en otra parte.';
    case 'su-peana':
      return 'Esta miniatura tiene su peana en la galería: se pone sola allí.';
    case 'ventana':
      return 'Ahí taparía la ventana: lo alto, mejor en una pared sin ventana o un poco más adelante.';
    case 'sala-pared':
      return 'En esta sala no se cuelga nada: solo lo que va en el suelo.';
    default:
      return 'Eso no se puede hacer.';
  }
}

export const CATALOG_IDS = CATALOG.map((c) => c.id);
