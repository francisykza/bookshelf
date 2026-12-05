// 1.207 · Las ventanas, a la vista (Francisco, 5-12-2026, de parte de su pareja: «si podemos hacer que los muebles como esos de las
// plantas no tapen las ventanas»; eligió «No dejar ponerlos»). En Decorar, un mueble de suelo más alto que el alféizar no se puede
// poner pegado a la pared justo delante de una ventana. Es una regla de Decorar (la `guard` del piso, esenciales.js), no de lo
// guardado: lo que ya estaba ahí se queda hasta que lo muevas, y ningún piso deja de cargar por ella.
//
// La ventana (materials.js, pixelWindow) ocupa 2 casillas de su pared; su cristal empieza a 1,42 del suelo, encima del alféizar.
import { catalogItem } from './catalog';
import { shapeOf } from './furniture';
import { rectOf } from './room';

/** Desde esta altura (en casillas, como las cajas de los muebles) un mueble ya tapa el cristal. */
export const ALTO_CRISTAL = 1.42;
const ANCHO_VENTANA = 2;

const altos = new Map();
/** Lo alto que es un mueble: la caja más alta de su dibujo (0 si no tiene dibujo de cajas). */
export function altoDe(id) {
  if (!altos.has(id)) {
    const cat = catalogItem(id);
    const cajas = cat ? shapeOf(id, cat.tonos?.[0] ?? [128, 128, 128]) : [];
    altos.set(id, cajas.reduce((m, c) => Math.max(m, c.b?.[5] ?? 0), 0));
  }
  return altos.get(id);
}

const delanteDe = (v, r) =>
  (v.pared === 'fondo' && r.y0 === 0 && r.x0 < v.a + ANCHO_VENTANA && v.a < r.x1) ||
  (v.pared === 'izq' && r.x0 === 0 && r.y0 < v.a + ANCHO_VENTANA && v.a < r.y1);
const esAlto = (i) => catalogItem(i.id)?.capa === 'suelo' && [i.x, i.y].every(Number.isInteger) && altoDe(i.id) > ALTO_CRISTAL;

/**
 * La ventana que taparía `item` puesto así en `room`, o null. Solo lo de suelo y más alto que el alféizar, pegado a la pared de la
 * ventana (fondo: la primera fila; izquierda: la primera columna) y a lo largo de ella.
 */
export function ventanaTapada(room, item) {
  if (!esAlto(item)) return null;
  const r = rectOf(item);
  return (room.items ?? []).find((v) => v.id === 'ventana' && v.uid !== item.uid && delanteDe(v, r)) ?? null;
}

/** Al revés: el mueble alto que taparía la ventana `v` si se cuelga ahí, o null. */
export function tapaLaVentana(room, v) {
  if (v.id !== 'ventana') return null;
  return (room.items ?? []).find((i) => i.uid !== v.uid && esAlto(i) && delanteDe(v, rectOf(i))) ?? null;
}

/** Para la `guard` del piso: el veto, o null. */
export function vetoVentana(room, item) {
  const con = item.id === 'ventana' ? tapaLaVentana(room, item) : ventanaTapada(room, item);
  return con ? { ok: false, reason: 'ventana', con: con.id } : null;
}
