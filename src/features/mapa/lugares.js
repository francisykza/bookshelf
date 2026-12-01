// Mapa de Libotown (1.188, docs/qa/mapa/): los seis sitios a los que se va directamente. Cada uno dice su nombre, una línea que lo
// describe, su sitio en el plano (en % del lienzo, sobre los dos edificios en corte de PlanoBarrio.jsx) y su camino: las entradas
// del historial desde tu piso hasta él (navigation.js `saltar`), las mismas que se apilarían yendo andando. Así volver y el Atrás
// del móvil deshacen después ese camino paso a paso. Puro: se prueba sin React.
import { HOME_PISO } from '../pisoLab/inicio.js';
import { mesasQueEsperan } from '../edificio/hotel/veintiuna.js';

const ROOM = 'room';
export const BASE = Object.freeze({ view: ROOM, panel: { type: 'pisoLab', id: HOME_PISO } });
const CALLE = { view: ROOM, panel: { type: 'edificio' } };
const CAFE = { view: ROOM, panel: { type: 'edificio', id: 'tienda' } };
// `from: 'mapa'`: se llega a la plaza del hotel sin la limusina, y a una sala sin el modo «directo» de Libo o del ordenador. Las
// salas no tienen entrada propia (como al bajar en el ascensor): la sala es una capa del hotel (useAtras), y volver sale a la plaza
const HOTEL = { view: ROOM, panel: { type: 'edificio', id: 'hotel', from: 'mapa' } };
const SALA = (section) => ({ view: ROOM, panel: { type: 'edificio', id: 'hotel', section, from: 'mapa' } });

/**
 * Los sitios, en el orden en que se recorren con el teclado (de arriba abajo, primero tu edificio y luego el hotel). `x` e `y`:
 * el centro del cartel en % del lienzo. El café no tiene nombre fijo: es el que elegiste (`nombreCafe`).
 */
export const LUGARES = Object.freeze([
  { id: 'piso', nombre: 'Tu piso', descripcion: 'Tu habitación, tus libros y tu sillón', x: 24, y: 22, pasos: [] },
  { id: 'vecinos', nombre: 'Vecinos', descripcion: 'El portal de tu edificio: llama a una puerta', x: 24, y: 37, pasos: [CALLE] },
  { id: 'cafe', nombre: 'Tu café', descripcion: 'Prepara bebidas y sirve libros', x: 24, y: 57, pasos: [CALLE, CAFE] },
  { id: 'hotel', nombre: 'Gran Hotel', descripcion: 'El vestíbulo, el ascensor y sus salas', x: 76, y: 27, pasos: [CALLE, HOTEL] },
  { id: 'almacen', nombre: 'Almacén', descripcion: 'Muebles para tu piso, con sus ofertas', x: 76, y: 41, pasos: [CALLE, SALA('lonja')] },
  { id: 'casino', nombre: 'Casino', descripcion: 'Las 21 páginas, en el sótano del hotel', x: 76, y: 80, pasos: [CALLE, SALA('casino')] },
]);

export const lugar = (id) => LUGARES.find((l) => l.id === id) ?? null;

/** El nombre que se enseña: el de tu café, si ya lo elegiste (y este aparato lo sabe). */
export const nombreDe = (l, nombreCafe = null) => (l.id === 'cafe' && nombreCafe ? nombreCafe : l.nombre);

/**
 * Dónde estás, con la ubicación de la app y lo que solo sabe la escena: la sala del hotel en la que estás (`salaHotel`) y si es el
 * café de otro lector (`cafeAjeno`). null: un sitio que no está en el mapa (el piso de un vecino, el café de otro).
 */
export function dondeEstoy(loc, { salaHotel = null, cafeAjeno = false } = {}) {
  const p = loc?.panel;
  if (!p) return null;
  if (p.type === 'pisoLab') return 'piso';
  if (p.type !== 'edificio') return null;
  if (!p.id) return 'vecinos';
  if (p.id === 'tienda') return cafeAjeno ? null : 'cafe';
  if (p.id === 'hotel') return salaHotel === 'casino' ? 'casino' : salaHotel === 'lonja' ? 'almacen' : 'hotel';
  return null;
}

/** Las misiones del día (dailyMissions.js) y el sitio donde se hace cada una. */
export const MISION_EN = Object.freeze({ leer: 'piso', tablon: 'piso', decorar: 'piso', armario: 'piso', cafe: 'cafe', casino: 'casino', albaran: 'almacen', visita: 'vecinos' });

/**
 * Los sitios con algo pendiente, solo con lo que ya sabe la app (lo mismo que cuenta Libo): `avisos` (useAvisosLibo: el buzón,
 * el almacén y el café) y `hoy` (cargarHoyLibo: el casino, la ruleta y las misiones; null si no se ha podido preguntar). Devuelve
 * un Set de ids de LUGARES.
 */
export function lugaresConAviso({ avisos = [], hoy = null } = {}) {
  const con = new Set();
  for (const a of avisos) {
    if (a.id === 'correo') con.add('vecinos');
    else if (a.id === 'almacen') con.add('almacen');
    else if (a.id === 'cafe') con.add('cafe');
  }
  if (hoy) {
    const { casino, ruleta, armario, misiones = [] } = hoy;
    if (casino && (casino.quedan > 0 || mesasQueEsperan(casino.mesas ?? []).length)) con.add('casino');
    if (ruleta && !ruleta.giro) con.add('casino');
    // Los encargos de don Celestino que quedan hoy: en el sitio donde se hace cada uno
    if (armario) for (const m of misiones) if (!armario.hechas?.includes(m) && MISION_EN[m]) con.add(MISION_EN[m]);
  }
  return con;
}

/** El primero que tiene algo pendiente y no es donde estás; si no hay, donde estás (o el primero). */
export function eleccionInicial(donde, conAviso) {
  return LUGARES.find((l) => l.id !== donde && conAviso.has(l.id))?.id ?? lugar(donde)?.id ?? LUGARES[0].id;
}
