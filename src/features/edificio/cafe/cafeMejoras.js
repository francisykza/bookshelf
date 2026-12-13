// 1.248 · «Mejoras del local» (Francisco, 13-12-2026; SPEC §248): las cuatro piezas de la barra que se mejoran con granos, tres
// niveles cada una y para siempre. Las cobra el servidor (20270214120000_cafe_equipo.sql), que también paga el sello y el
// molinillo; aquí, las mismas cifras para enseñarlas y lo que cambia en los gestos (`ajusteDe`). Sin React.
import { siguienteHito, textoHito, NIVEL_MAX } from './cafeNiveles';

export const NIVEL_EQUIPO = 3;
export const MEJORAS = [
  { id: 'tetera_cobre', nombre: 'Tetera de Cobre', que: 'Infusionar y agitar, más rápido.', precios: [60, 120, 220], ahora: (n) => `${n * 15} % menos de espera` },
  { id: 'espumador_laton', nombre: 'Espumador de Latón', que: 'Ensancha la Zona Dorada.', precios: [55, 85, 180], ahora: (n) => `Zona un ${n * 20} % más ancha` },
  { id: 'sello_lacre', nombre: 'Sello de Lacre Real', que: 'Más granos por tus leídos.', precios: [70, 130, 240], ahora: (n) => `+${n * 2} granos por libro tuyo` },
  { id: 'molinillo_artesanal', nombre: 'Molinillo Artesanal', que: 'Más granos, y muele antes.', precios: [60, 110, 200], ahora: (n) => `+${n * 2} granos por taza` },
];

/** Los niveles que llegan del servidor, comprobados (o null, sin la migración). */
export function equipoDe(x) {
  if (!x || typeof x !== 'object') return null;
  return Object.fromEntries(MEJORAS.map(({ id }) => [id, Number.isInteger(x[id]) ? Math.min(NIVEL_EQUIPO, Math.max(0, x[id])) : 0]));
}

/** Cómo está una mejora: { nivel, precio (null: al máximo), llega (¿hay granos?) }. */
export function estadoMejora(m, equipo, granos = 0) {
  const nivel = equipo?.[m.id] ?? 0;
  const precio = m.precios[nivel] ?? null;
  return { nivel, precio, llega: precio != null && granos >= precio };
}
/** ¿Hay granos para alguna? (El puntito del botón.) */
export const algunaMejora = (equipo, granos) => Boolean(equipo) && MEJORAS.some((m) => estadoMejora(m, equipo, granos).llega);

/** Lo que suman a cada taza servida y a cada libro tuyo que se llevan (lo paga el servidor). */
export const granosMolinillo = (equipo) => 2 * (equipo?.molinillo_artesanal ?? 0);
export const granosSello = (equipo) => 2 * (equipo?.sello_lacre ?? 0);

const DE_TETERA = new Set(['tetera', 'colador', 'agitar', 'coctelera']);
/**
 * Lo que cambia el equipo en un gesto:
 * - `menos`, cuánto cuesta respecto a lo normal (1, 0,85, 0,7 o 0,55): la tetera, al infusionar y agitar; el molinillo, en la
 *   manivela (de vuelta y media a una).
 * - `ancho`, cuánto se ensancha la Zona Dorada (1, 1,2, 1,4 o 1,6).
 */
export function ajusteDe(tipo, equipo = null) {
  const menos = DE_TETERA.has(tipo) ? 1 - 0.15 * (equipo?.tetera_cobre ?? 0) : tipo === 'manivela' ? 1 - (equipo?.molinillo_artesanal ?? 0) / 9 : 1;
  return { menos, ancho: 1 + 0.2 * (equipo?.espumador_laton ?? 0) };
}

// Lo que abre de verdad cada nivel del café, en una línea (lo detallado, en `ABRE`)
const PROXIMO = {
  2: 'El bajo entero y un cliente más',
  3: 'La chimenea y el taller de libros',
  4: 'El ala lateral y el obrador',
  5: 'La terraza y tu escaparate',
  6: 'La bodega, bajo la trampilla',
  7: 'El tostadero, con su tambor',
  8: 'La sala de catas de la bodega',
};
/** El próximo desbloqueo: { nivel, texto }; en el último nivel, su siguiente hito ({ texto }) o null si ya no queda. */
export function proximoDesbloqueo(nivel = 1, reputacion = 0, nombreMueble) {
  if (nivel < NIVEL_MAX) return { nivel: nivel + 1, texto: PROXIMO[nivel + 1] };
  const h = siguienteHito(reputacion);
  return h ? { nivel: null, texto: textoHito(h, nombreMueble) } : null;
}
