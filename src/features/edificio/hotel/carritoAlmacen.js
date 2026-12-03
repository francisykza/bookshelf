// 1.194 · El carrito del Almacén del Puerto, por cuenta (Francisco, 3-12-2026, tras lo que le pasó a Patri al pagar).
// Antes era uno por dispositivo (`bookshelf:almacen-carrito`): si dos personas compraban en el mismo móvil, o volvías otro día,
// el carrito seguía lleno sin decirlo. Ahora cada cuenta tiene el suyo (`bookshelf:almacen-carrito:<usuario>`) y cada línea
// recuerda cuándo se metió (`desde`, el día del almacén) y a cuánto (`precio`, con la oferta de ese momento, y su `pct`), para
// avisar antes de pagar si lo llevas de otro día o si su oferta acabó. Lo que se cobra lo sigue calculando el servidor.

export const CARRITO_VIEJO = 'bookshelf:almacen-carrito';
export const claveCarrito = (uid) => `bookshelf:almacen-carrito:${uid || 'sin-cuenta'}`;

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const entero = (v) => (Number.isInteger(v) && v >= 0 ? v : null);

/** Las líneas que valen: un mueble que existe (`existe(id)`), de 1 a `maxN` unidades; lo demás se ignora. */
export function sanoCarrito(lista, existe, maxN = 10) {
  if (!Array.isArray(lista)) return [];
  return lista
    .filter((l) => l && typeof l.id === 'string' && existe(l.id) && Number.isInteger(l.n) && l.n > 0)
    .map((l) => ({
      id: l.id,
      n: Math.min(maxN, l.n),
      desde: typeof l.desde === 'string' && DIA.test(l.desde) ? l.desde : null,
      precio: entero(l.precio),
      pct: entero(l.pct) ?? 0,
    }));
}

const leerJson = (almacen, k) => {
  try {
    return JSON.parse(almacen.getItem(k));
  } catch {
    return null;
  }
};

/**
 * El carrito de esta cuenta. Si aún no tiene y queda el carrito de antes (de un dispositivo, sin dueño), se lo queda la primera
 * cuenta que entra: sus líneas llegan sin fecha ni precio, así que salen como «de otra visita». La clave vieja se retira.
 */
export function leerCarrito(uid, existe, maxN = 10, almacen = globalThis.localStorage) {
  if (!almacen) return [];
  const clave = claveCarrito(uid);
  const propio = leerJson(almacen, clave);
  if (Array.isArray(propio)) return sanoCarrito(propio, existe, maxN);
  const viejo = leerJson(almacen, CARRITO_VIEJO);
  if (!Array.isArray(viejo)) return [];
  const heredado = sanoCarrito(viejo, existe, maxN).map((l) => ({ ...l, desde: null, precio: null, pct: 0 }));
  try {
    almacen.setItem(clave, JSON.stringify(heredado));
    almacen.removeItem(CARRITO_VIEJO);
  } catch {
    // Sin almacenamiento: se queda en memoria mientras dure la visita
  }
  return heredado;
}

export function guardarCarrito(uid, lineas, almacen = globalThis.localStorage) {
  try {
    if (!lineas.length) almacen?.removeItem(claveCarrito(uid));
    else almacen?.setItem(claveCarrito(uid), JSON.stringify(lineas));
  } catch {
    // Sin almacenamiento: el carrito vive mientras dure la visita
  }
}

/** Añade, cambia la cantidad o quita (n ≤ 0). Una línea nueva apunta el día y el precio de ahora; las demás los conservan. */
export function cambiarLinea(carrito, id, n, { hoy, precio, pct = 0, maxN = 10, maxLineas = 12 }) {
  const cur = carrito.find((l) => l.id === id);
  if (n <= 0) return carrito.filter((l) => l.id !== id);
  if (!cur) return carrito.length >= maxLineas ? carrito : [...carrito, { id, n: Math.min(maxN, n), desde: hoy ?? null, precio: entero(precio), pct: entero(pct) ?? 0 }];
  return carrito.map((l) => (l.id === id ? { ...l, n: Math.min(maxN, n) } : l));
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const comoFecha = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

/**
 * Desde cuándo lo llevas, si no es de hoy: «desde ayer», «desde el lunes» (esta semana), «desde el 28 de noviembre», o «de otra
 * visita» si no se sabe (el carrito de antes). De hoy, ''.
 */
export function desdeCuando(desde, hoy) {
  if (!desde) return 'de otra visita';
  if (!hoy || !DIA.test(hoy) || desde >= hoy) return '';
  const a = comoFecha(desde);
  const dias = Math.round((comoFecha(hoy) - a) / 86400000);
  if (dias === 1) return 'desde ayer';
  if (dias < 7) return `desde el ${DIAS[a.getUTCDay()]}`;
  return `desde el ${a.getUTCDate()} de ${MESES[a.getUTCMonth()]}`;
}

/**
 * Lo que ha cambiado en una línea desde que la metiste. `ahora`: su precio por unidad hoy. `sube`: cuesta más que entonces
 * (`acabo`: porque su oferta acabó); `otroDia`: el texto de `desdeCuando`, si no es de hoy.
 */
export function cambiosDe(linea, ahora, hoy) {
  const sube = linea.precio != null && Number.isInteger(ahora) && ahora > linea.precio;
  return { sube, acabo: sube && linea.pct > 0, antes: linea.precio, otroDia: desdeCuando(linea.desde, hoy) };
}
