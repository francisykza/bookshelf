// 1.171 · La librería en miniatura, por piezas (docs/qa/miniatura-libreria.md): lo que la app sabe de ella. Cada fase es un
// mueble del catálogo (`libreria-miniatura-uno` a `-cinco` y `libreria-miniatura`, la acabada) y tú tienes una sola copia, la de
// la fase en la que vas. El servidor la cambia por la siguiente con cada pieza, también en tu piso; aquí se pone al día lo
// que esta pestaña recuerda del piso, para que nunca se intente guardar una fase que ya no tienes.
import { CATALOG } from './catalog';

export const PIEZAS_MINIATURA = 6;
const FASES = CATALOG.filter((c) => c.miniatura).sort((a, b) => a.miniatura - b.miniatura);
const IDS = new Set(FASES.map((c) => c.id));

/** El id del mueble de cada fase (1 a 6), o null. */
export const idMiniatura = (fase) => FASES.find((c) => c.miniatura === fase)?.id ?? null;
/** La fase de un id del catálogo (1 a 6), o 0 si no es de la miniatura. */
export const faseDe = (id) => (IDS.has(id) ? CATALOG.find((c) => c.id === id).miniatura : 0);
export const esMiniatura = (id) => IDS.has(id);

/** La fase que tienes, según tu inventario ({ copias }); null si aún no tienes ninguna pieza. */
export function miniaturaDe(inventario) {
  let fase = 0;
  for (const [id, n] of Object.entries(inventario?.copias ?? {})) if (n > 0 && faseDe(id) > fase) fase = faseDe(id);
  return fase ? idMiniatura(fase) : null;
}

/** El piso con cualquier fase de la miniatura (colocada o aparcada) cambiada por `actual`. Si no hay nada que cambiar, el mismo. */
export function miniaturaAlDia(room, actual) {
  if (!room || !actual) return room;
  const cambia = (lista) => (Array.isArray(lista) && lista.some((i) => IDS.has(i.id) && i.id !== actual) ? lista.map((i) => (IDS.has(i.id) && i.id !== actual ? { ...i, id: actual } : i)) : lista);
  const items = cambia(room.items);
  const ocultos = cambia(room.ocultos);
  return items === room.items && ocultos === room.ocultos ? room : { ...room, items, ...(room.ocultos ? { ocultos } : {}) };
}

// La fase que tiene la cuenta de esta pestaña (la última que ha dicho el servidor): la usa savePiso antes de guardar
let actual = null;
export const miniaturaActual = () => actual;
export function recordarMiniatura(id) {
  actual = esMiniatura(id) ? id : null;
}
