// 1.192 · Cada miniatura, en un solo expositor (Francisco, 2-12-2026, «Cada una en uno», tras la maqueta de
// qa-report/caja-propuesta/). Hasta la 1.191 cada expositor enseñaba todas tus miniaturas; ahora el piso guarda a cuál va cada
// una: `room.expositores` = { [serie]: uid de un expositor del piso }. Lo que no tiene expositor elegido (o lo tenía en uno que
// ya no está) vive en el primero que llegó al piso (el de uid más bajo). Funciones puras, sin dibujo: las usan la carga y el
// guardado del piso (retirados.js), el dibujo de los expositores (vitrinaMiniaturas.js) y la caja de cada pieza.
// En el servidor lo admite `piso_valido` desde 20270109120000_expositores.sql (la aplica Francisco); sin ella, el reparto se
// queda solo en el dispositivo (service.js).
import { COLA } from './miniatura';
import { todosLosMuebles } from './salas';

/** Los tres expositores de miniaturas, por id. */
export const EXPOSITORES = ['vitrina-miniaturas', 'aparador-miniaturas', 'torre-miniaturas'];
const esExpositor = (item) => EXPOSITORES.includes(item?.id);

/**
 * Los expositores que se ven en el piso, por orden de llegada (uid). 1.204: en toda la casa (también en sus salas; al decorar una
 * sala, también los de fuera de ella, `fuera` de salaComoPiso).
 */
export const expositoresDe = (room) => [...todosLosMuebles(room), ...(room?.fuera ?? [])].filter(esExpositor).sort((a, b) => a.uid - b.uid);

/** El nombre corto de un expositor, para las frases («Va a su balda, en la torre»). */
export const NOMBRE_EXPOSITOR = { 'vitrina-miniaturas': 'la vitrina', 'aparador-miniaturas': 'el aparador', 'torre-miniaturas': 'la torre' };

/**
 * El reparto que llega guardado, limpio: solo miniaturas de la cola y expositores que están en el piso (a la vista o
 * apartados en `ocultos`, que pueden volver). null si no queda nada.
 */
export function limpiarReparto(raw, room) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const uids = new Set([...todosLosMuebles(room), ...(room?.ocultos ?? [])].filter(esExpositor).map((i) => i.uid));
  const out = {};
  for (const [serie, uid] of Object.entries(raw)) if (COLA.some((c) => c.serie === serie) && Number.isInteger(uid) && uids.has(uid)) out[serie] = uid;
  return Object.keys(out).length ? out : null;
}

/** El expositor (el mueble del piso) donde vive la miniatura `serie`: el elegido si se ve; si no, el primero. null sin ninguno. */
export function expositorDe(room, serie) {
  const lista = expositoresDe(room);
  if (!lista.length) return null;
  const uid = room.expositores?.[serie];
  return lista.find((i) => i.uid === uid) ?? lista[0];
}

/** ¿Tiene ya expositor elegido la miniatura `serie` (y sigue en el piso)? */
export const elegido = (room, serie) => expositoresDe(room).some((i) => i.uid === room?.expositores?.[serie]);

/** El piso con la miniatura `serie` en el expositor `uid`. */
export const ponerEn = (room, serie, uid) => ({ ...room, expositores: { ...(room.expositores ?? {}), [serie]: uid } });

/** Para el dibujo: { serie: uid } con todas las miniaturas de la cola ya resueltas (la elegida o el primero). */
export function repartoResuelto(room) {
  const out = new Map();
  for (const c of COLA) {
    const e = expositorDe(room, c.serie);
    if (e) out.set(c.serie, e.uid);
  }
  return out;
}
