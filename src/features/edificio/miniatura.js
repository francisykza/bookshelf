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
// 1.195 · La casa de baños de los farolillos, la colección especial (Francisco, 3-12-2026: «más alta y espectacular, tanto que
// tuviese su propio expositor con luces y que sea parte de una colección especial»): viene dentro de su pabellón, que es el mueble
// (2 × 2, de suelo), así que no va en vitrinas ni expositores (no está en `COLA`). Cada pieza, 150 Plumas.
export const BANOS = { serie: 'banos', nombre: 'casa de baños', una: 'una casa de baños', el: 'la casa de baños', acabada: 'acabada', especial: true, expositor: 'su pabellón con luces' };
// 1.196 · Dos especiales más, cada una en su expositor: el duelo en la bruma (su urna) y la arena de la laguna (su cúpula)
export const BRUMA = { serie: 'bruma', nombre: 'duelo en la bruma', una: 'un duelo en la bruma', el: 'el duelo en la bruma', acabada: 'acabado', especial: true, expositor: 'su urna de cristal ahumado' };
export const ARENA = { serie: 'arena', nombre: 'arena de la laguna', una: 'una arena de la laguna', el: 'la arena de la laguna', acabada: 'acabada', especial: true, expositor: 'su cúpula de paneles' };
// 1.199 · La estatua de Libo en la bruma, sobre su peana de luz (miniaturaLibo.js)
export const LIBO = { serie: 'libo', nombre: 'estatua de Libo', una: 'una estatua de Libo', el: 'la estatua de Libo', acabada: 'acabada', especial: true, expositor: 'su peana de luz' };
// 1.216 · La botica del palacio, en su vitrina de palacio (miniaturaBotica.js)
export const BOTICA = { serie: 'botica', nombre: 'botica del palacio', una: 'una botica del palacio', el: 'la botica del palacio', acabada: 'acabada', especial: true, expositor: 'su vitrina de palacio' };
/** 1.195 · Todas las miniaturas que se pueden elegir, en el orden de siempre (el que sigue el servidor si no eliges). */
export const MINIATURAS = [...COLA, BANOS, BRUMA, ARENA, LIBO, BOTICA];
/**
 * 1.244 · La serie de socio de LiboPremium+ (docs/qa/libopremium.md §2.4 y §2.6): «El puente de los jinetes», en su expositor de
 * roca y bronce (miniaturaPuente.js). No se monta con Plumas ni se elige: la primera pieza llega al unirte a LiboPremium+ y otra cada
 * mes, y lo montado se queda (socio_cobrar). Por eso no está en `MINIATURAS` (el selector, la cola y las Plumas), sino en `TODAS`.
 */
export const PUENTE = { serie: 'puente', nombre: 'puente de los jinetes', una: 'un puente de los jinetes', el: 'el puente de los jinetes', acabada: 'acabado', especial: true, socio: true, expositor: 'su expositor de roca y bronce' };
export const SOCIO = [PUENTE];
/** 1.244 · Todas las miniaturas que se pueden tener: las de Plumas y las de socio. */
export const TODAS = [...MINIATURAS, ...SOCIO];
/** 1.196 · Si una serie es de las especiales (traen su expositor y no van en vitrinas). */
export const esEspecialSerie = (serie) => TODAS.some((c) => c.serie === serie && c.especial);
/** 1.244 · Si una serie es de socio (sus piezas llegan con LiboPremium+, no con Plumas). */
export const esDeSocio = (serie) => SOCIO.some((c) => c.serie === serie);
/** Todas las piezas que hay (cuando las tengas, ya no llegan más). */
export const PIEZAS_TOTALES = PIEZAS_MINIATURA * MINIATURAS.length;
/** 1.195 · Lo que cuesta cada pieza de una miniatura, en Plumas (las mismas que `piso_miniatura_precio`). */
export const PLUMAS_DE = Object.freeze({ libreria: 90, victoriana: 90, barco: 90, dragon: 90, bar: 90, banos: 150, bruma: 150, arena: 150, libo: 150, botica: 150 });
export const plumasDe = (serie) => PLUMAS_DE[serie] ?? 90;
/** 1.195 · Libocoins por Plumas: 2 por Pluma, de 10 en 10, hasta 30 Plumas a la semana (las mismas que `piso_plumas_cambiar`). */
export const CAMBIO = Object.freeze({ libocoins: 2, paso: 10, semana: 30 });

/**
 * 1.195 · La miniatura que montas: la elegida si no está acabada; si no, la primera sin acabar en el orden de siempre; null con
 * todas acabadas (como `piso_miniatura_montando`). `series`: { serie: piezas }.
 */
export function montandoDe(series, elegida = null) {
  const n = (s) => (Number.isInteger(series?.[s]) ? series[s] : 0);
  if (elegida && MINIATURAS.some((c) => c.serie === elegida) && n(elegida) < PIEZAS_MINIATURA) return elegida;
  return MINIATURAS.find((c) => n(c.serie) < PIEZAS_MINIATURA)?.serie ?? null;
}

const FASES = CATALOG.filter((c) => c.serie && c.miniatura);
const POR_ID = new Map(FASES.map((c) => [c.id, c]));

/** El id del mueble de una fase (1 a 6) de una serie, o null. */
export const idMiniatura = (fase, serie = 'libreria') => FASES.find((c) => c.serie === serie && c.miniatura === fase)?.id ?? null;
/** La fase de un id del catálogo dentro de su serie (1 a 6), o 0 si no es de una miniatura. */
export const faseDe = (id) => POR_ID.get(id)?.miniatura ?? 0;
/** La serie de un id del catálogo ('libreria', 'victoriana', 'barco', 'dragon', 'bar' y, desde la 1.195, 'banos'), o null. */
export const serieDe = (id) => POR_ID.get(id)?.serie ?? null;
export const esMiniatura = (id) => POR_ID.has(id);
/** Lo que se sabe de la serie de un id (su nombre para Libo y su puesto en la cola), o null. Desde la 1.195, también la casa de baños. */
export const colaDe = (id) => TODAS.find((c) => c.serie === serieDe(id)) ?? null;
/** 1.195 · Lo que se sabe de una serie por su clave ('libreria'…'banos'), o null. */
export const miniaturaDeSerie = (serie) => TODAS.find((c) => c.serie === serie) ?? null;
/** 1.195 · Si la miniatura de un id va en vitrinas y expositores (todas menos la casa de baños, que trae su pabellón). */
export const vaEnVitrina = (id) => COLA.some((c) => c.serie === serieDe(id));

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
  return ids.sort((a, b) => TODAS.indexOf(colaDe(b)) - TODAS.indexOf(colaDe(a)))[0] ?? null;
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
  // 1.204 · También en las salas de la casa (salas.js): la galería es su sitio
  const salas = room.salas ? Object.fromEntries(Object.entries(room.salas).map(([id, lista]) => [id, cambia(lista)])) : room.salas;
  const salasIguales = !room.salas || Object.keys(salas).every((id) => salas[id] === room.salas[id]);
  return items === room.items && ocultos === room.ocultos && salasIguales ? room : { ...room, items, ...(room.ocultos ? { ocultos } : {}), ...(room.salas ? { salas } : {}) };
}

// Las fases que tiene la cuenta de esta pestaña (las últimas que ha dicho el servidor): las usa savePiso antes de guardar
let actuales = [];
export const miniaturaActual = () => actuales;
export function recordarMiniatura(ids) {
  actuales = (Array.isArray(ids) ? ids : [ids]).filter(esMiniatura);
}
