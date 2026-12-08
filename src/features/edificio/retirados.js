// Objetos retirados temporalmente (1.89, SPEC §89). Los sprites planos con partículas desentonan con los muebles modelados,
// así que dejan de dibujarse y de ofrecerse, pero siguen siendo tuyos: no se tocan inventario, identificadores ni posiciones.
//
// En memoria, un piso tiene `items` (lo que se ve y se edita) y `ocultos` (lo retirado, que no bloquea nada). Al guardar:
//  - lo oculto vuelve a `items` en su sitio si sigue cabiendo: el piso guardado es igual que antes;
//  - si ya no cabe (has puesto algo encima de su celda), se aparca en `layout.ocultos`, con sus coordenadas intactas.
// Para restaurar uno: quitarlo de RETIRADOS. Al cargar vuelve a su sitio solo si sigue libre; si no, se queda en `ocultos`,
// «esperando sitio» y avisado en Decorar. Nunca se recoloca en otra parte ni se solapa con nada.
import { acabadoOf } from './acabados';
import { CATALOG, catalogItem } from './catalog';
import { check, medidas, validateRoom } from './room';
import { limpiarReparto } from './expositores';
import { limpiarGiros } from './galeriaMuseo';
import { libreDeSitios } from './galeriaMuseo';

/** 1.89: se retiran enteros farol, rosa y búho sobre peana, y el perrito sobre su cojín. */
const MISTICOS_PLANOS = ['farol-azul', 'rosa-estrellas', 'buho-estrellas', 'perrito'];
/**
 * Reestructuración de muebles (Francisco, 9-11-2026, «que cada mueble se sienta bien»): fuera las sagas y los muebles
 * hechos de cajas que no están a la altura de los de la casa. Vuelven cuando se rehagan con un modelo como el del sillón,
 * la estantería o las mesas. Se quedan los de la casa y lo de pared con dibujo propio.
 */
export const EN_REFORMA = [
  // De suelo
  'silla', 'banco', 'mesilla', 'estufa', 'planta-grande', 'gato', 'puf', 'comoda', 'baul', 'farol', 'monstera',
  'perchero', 'cesto-mantas', 'chimenea', 'piano', 'telescopio', 'mesa-tapete', 'gramola', 'taburete-barra',
  // Encima de un mueble
  'lampara-mesa', 'planta-pequena', 'libros', 'tetera', 'velas', 'cactus', 'pecera', 'globo', 'tocadiscos', 'taza', 'jarron',
  'tarro-garbanzos', 'baraja-naipes',
  // Alfombras
  'alfombra', 'alfombra-redonda', 'alfombra-rayas',
];
// 1.200 · Vuelve rehecha la cama (Francisco, 4-12-2026: «añadas una cama»; cama.js), la primera de la reforma.
// 1.206 · Vuelve rehecho el sofá (Francisco, 4-12-2026: «deberían salir tambien los sofas como puntos de vista»; sofa.js).
// 1.222 · Vuelven rehechas la mecedora y la radio, en «El rincón de la abuela» (furnitureColecciones2.js).
const SAGAS = CATALOG.filter((c) => c.set).map((c) => c.id);
export const RETIRADOS = new Set([...MISTICOS_PLANOS, ...EN_REFORMA, ...SAGAS]);
/** Destellos de los acabados y animación encima de gramola y mesa de tapete: el mueble y su color se quedan, el efecto no. */
export const EFECTOS_APAGADOS = true;

export const isRetirado = (id) => RETIRADOS.has(id);

/** ¿Este objeto colocado necesita animarse? Con los efectos apagados solo quedaría un místico no retirado. */
export function tieneVida(item) {
  const cat = catalogItem(item.id);
  if (!cat || isRetirado(item.id)) return false;
  if (cat.rareza === 'mistico' || cat.mascota) return true;
  return !EFECTOS_APAGADOS && Boolean(cat.vivo || item.acabado);
}

function limpio(raw) {
  const cat = raw && typeof raw === 'object' ? catalogItem(raw.id) : null;
  if (!cat || !Number.isInteger(raw.uid) || raw.uid < 1 || !Number.isInteger(raw.tono) || raw.tono < 0 || raw.tono >= cat.tonos.length) return null;
  const piel = raw.acabado && acabadoOf(raw.acabado) ? { acabado: raw.acabado } : null;
  if (cat.capa === 'pared') return Number.isInteger(raw.a) ? { uid: raw.uid, id: raw.id, pared: raw.pared, a: raw.a, tono: raw.tono, ...piel } : null;
  return [raw.x, raw.y, raw.rot].every(Number.isInteger) ? { uid: raw.uid, id: raw.id, x: raw.x, y: raw.y, rot: raw.rot, tono: raw.tono, ...piel } : null;
}

/** De un piso validado y lo aparcado en su layout, la habitación de memoria: lo retirado sale de `items` y pasa a `ocultos`. */
export function repartir(room, aparcados = null) {
  if (!room) return room;
  const items = room.items.filter((i) => !isRetirado(i.id));
  const ocultos = room.items.filter((i) => isRetirado(i.id));
  const usados = new Set(room.items.map((i) => i.uid));
  const vuelta = [];
  for (const raw of Array.isArray(aparcados) ? aparcados : []) {
    const item = limpio(raw);
    if (!item || usados.has(item.uid)) continue;
    usados.add(item.uid);
    if (isRetirado(item.id)) ocultos.push(item);
    else vuelta.push(item);
  }
  let out = { ...room, items };
  // Ya no está retirado: vuelve a su sitio exacto si sigue libre; si no, espera
  for (const item of vuelta) {
    if (out.items.length < medidas(out).maxItems && check(out, item).ok) out = { ...out, items: [...out.items, item] };
    else ocultos.push(item);
  }
  return ocultos.length ? { ...out, ocultos } : out;
}

/** Lo que llega del servidor: validado y repartido. */
export function leerPiso(guardado) {
  // 1.206 · La galería, un museo (galeriaMuseo.js): lo que estaba encima del sitio de una miniatura, o una especial suelta, vuelve a
  // la balda al leer el piso (la migración 20270119120000 lo hace en el servidor; esto, por si llega de antes)
  const galeria = guardado?.salas?.galeria;
  const libre = Array.isArray(galeria) ? libreDeSitios(galeria) : galeria;
  const layout = libre === galeria ? guardado : { ...guardado, salas: { ...guardado.salas, galeria: libre } };
  const room = repartir(validateRoom(layout), layout?.ocultos);
  // 1.192 · A qué expositor va cada miniatura (expositores.js)
  const reparto = room && limpiarReparto(layout?.expositores, room);
  // 1.226 · Cómo va girada cada miniatura en su peana de la galería
  const giros = room && limpiarGiros(layout?.giros);
  return room ? { ...room, ...(reparto ? { expositores: reparto } : null), ...(giros ? { giros } : null) } : room;
}

/** Lo que se guarda: lo visible, más todo lo oculto (en su sitio si cabe; aparcado si no). Nunca una lista filtrada. */
export function empaquetar(room) {
  const layout = validateRoom(room);
  if (!layout) return null;
  let out = layout;
  const aparcados = [];
  for (const item of [...(room.ocultos ?? [])].sort((a, b) => a.uid - b.uid)) {
    if (out.items.length < medidas(out).maxItems && check(out, item).ok) out = { ...out, items: [...out.items, item] };
    else aparcados.push(item);
  }
  const final = aparcados.length ? { ...out, ocultos: aparcados } : out;
  const reparto = limpiarReparto(room.expositores, final);
  const giros = limpiarGiros(room.giros);
  return { ...final, ...(reparto ? { expositores: reparto } : null), ...(giros ? { giros } : null) };
}

/** Los que ya podrían volver pero tienen ocupado su sitio. */
export const esperanSitio = (room) => (room.ocultos ?? []).filter((i) => !isRetirado(i.id));
