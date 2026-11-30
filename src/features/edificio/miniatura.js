// 1.171 · Las miniaturas por piezas (docs/qa/miniatura-libreria.md) y, desde la 1.172, en cola (docs/qa/miniaturas-cola.md):
// lo que la app sabe de ellas. Cada miniatura es una serie del catálogo (`serie`) con seis fases (`miniatura`: 1 a 6; la
// sexta, la acabada) y de cada serie tienes una sola copia, la de la fase en la que vas. Las piezas llegan en orden: primero
// la librería, después la casa victoriana, el barco en botella y, desde la 1.177, la torre del dragón y el bar del sótano
// (`COLA`); el servidor cuenta las piezas en total (0 a 30) y, con cada una, cambia tu copia por la siguiente, también en tu piso. Aquí se pone al día lo que esta pestaña
// recuerda del piso, para que nunca se intente guardar una fase que ya no tienes.
import { CATALOG } from './catalog';

export const PIEZAS_MINIATURA = 6;
/** Las miniaturas en el orden en que se montan, con su nombre para Libo (`el`: con su artículo, «cuando acabes el barco…»). */
export const COLA = [
  { serie: 'libreria', nombre: 'librería en miniatura', una: 'una librería en miniatura', el: 'la librería en miniatura', acabada: 'acabada' },
  { serie: 'victoriana', nombre: 'casa victoriana en miniatura', una: 'una casa victoriana en miniatura', el: 'la casa victoriana en miniatura', acabada: 'acabada' },
  { serie: 'barco', nombre: 'barco en botella', una: 'un barco en botella', el: 'el barco en botella', acabada: 'acabado' },
  // 1.177 · Las dos de después del barco (Francisco, 29-11-2026: «una inspirada en alas de sangre […] y otra que sea el bar
  // iconico de como conoci a vuestra madre»; solo el género y el ambiente). La torre ocupa dos celdas (2 × 1).
  { serie: 'dragon', nombre: 'torre del dragón', una: 'una torre del dragón', el: 'la torre del dragón', acabada: 'acabada' },
  { serie: 'bar', nombre: 'bar del sótano', una: 'un bar del sótano', el: 'el bar del sótano', acabada: 'acabado' },
];
/** Todas las piezas de la cola (cuando las tengas, ya no llegan más). */
export const PIEZAS_TOTALES = PIEZAS_MINIATURA * COLA.length;

const FASES = CATALOG.filter((c) => c.serie && c.miniatura);
const POR_ID = new Map(FASES.map((c) => [c.id, c]));

/** El id del mueble de una fase (1 a 6) de una serie, o null. */
export const idMiniatura = (fase, serie = 'libreria') => FASES.find((c) => c.serie === serie && c.miniatura === fase)?.id ?? null;
/** La fase de un id del catálogo dentro de su serie (1 a 6), o 0 si no es de una miniatura. */
export const faseDe = (id) => POR_ID.get(id)?.miniatura ?? 0;
/** La serie de un id del catálogo ('libreria', 'victoriana', 'barco', 'dragon', 'bar'), o null. */
export const serieDe = (id) => POR_ID.get(id)?.serie ?? null;
export const esMiniatura = (id) => POR_ID.has(id);
/** Lo que se sabe de la serie de un id (su nombre para Libo y su puesto en la cola), o null. */
export const colaDe = (id) => COLA.find((c) => c.serie === serieDe(id)) ?? null;

/** Las fases que tienes, una por serie empezada, según tu inventario ({ copias }). */
export function miniaturasDe(inventario) {
  const mejor = new Map();
  for (const [id, n] of Object.entries(inventario?.copias ?? {})) {
    if (!(n > 0) || !esMiniatura(id)) continue;
    const s = serieDe(id);
    if (!mejor.has(s) || faseDe(id) > faseDe(mejor.get(s))) mejor.set(s, id);
  }
  return [...mejor.values()];
}

/** La fase más reciente de tu inventario (la de la serie más avanzada en la cola), o null. */
export function miniaturaDe(inventario) {
  const ids = miniaturasDe(inventario);
  return ids.sort((a, b) => COLA.indexOf(colaDe(b)) - COLA.indexOf(colaDe(a)))[0] ?? null;
}

/**
 * El piso con cualquier fase vieja de una miniatura (colocada o aparcada) cambiada por la de `actual` de su misma serie
 * (`actual`: un id o una lista de ids). Si no hay nada que cambiar, el mismo.
 */
export function miniaturaAlDia(room, actual) {
  const ids = (Array.isArray(actual) ? actual : [actual]).filter(esMiniatura);
  if (!room || !ids.length) return room;
  const porSerie = new Map(ids.map((id) => [serieDe(id), id]));
  const nueva = (i) => (esMiniatura(i.id) && porSerie.has(serieDe(i.id)) && porSerie.get(serieDe(i.id)) !== i.id ? porSerie.get(serieDe(i.id)) : null);
  const cambia = (lista) => (Array.isArray(lista) && lista.some(nueva) ? lista.map((i) => (nueva(i) ? { ...i, id: nueva(i) } : i)) : lista);
  const items = cambia(room.items);
  const ocultos = cambia(room.ocultos);
  return items === room.items && ocultos === room.ocultos ? room : { ...room, items, ...(room.ocultos ? { ocultos } : {}) };
}

// Las fases que tiene la cuenta de esta pestaña (las últimas que ha dicho el servidor): las usa savePiso antes de guardar
let actuales = [];
export const miniaturaActual = () => actuales;
export function recordarMiniatura(ids) {
  actuales = (Array.isArray(ids) ? ids : [ids]).filter(esMiniatura);
}
