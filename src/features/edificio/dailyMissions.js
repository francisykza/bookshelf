// Misiones del día en tu piso (1.70, SPEC §70; decisión de Francisco del 1-11-2026): tres cosas pequeñas que hacer
// en la habitación cada día. Hechas las tres, llega una prenda nueva para tu personaje. Desde la 1.79 (decisión de
// Francisco del 3-11-2026), con toda la ropa ya ganada, las tres dan `DIARIA_TICKETS` tickets en su lugar. Las tres del
// día son las mismas para todo el mundo y salen de la fecha; el servidor las calcula igual (`piso_diarias_del_dia`) y
// solo cuenta esas, una vez cada una.
//
// 1.171 (Francisco, 29-11-2026: «que se incentive el uso de todas las funciones de la app»): las misiones se rehacen por toda
// la app. La primera es siempre apuntar una lectura y las otras dos rotan entre siete. Cada una da además 10 Plumas, la
// moneda de Olmo, y cada 90 llega una pieza de la miniatura (20270105120000_miniatura_libreria.sql). Las cuenta el servidor
// cuando la app avisa con `cumplirMision` (misionesDia.js) desde el sitio donde se hace cada cosa.

/** Los tickets de las tres del día cuando ya tienes todo el armario (los mismos que en `piso_mision_diaria`). */
export const DIARIA_TICKETS = 5;

/** Las Plumas de cada misión y lo que cuesta una pieza (los mismos que en el servidor). */
export const PLUMAS_MISION = 10;
export const PLUMAS_PIEZA = 90;

/** La de todos los días. */
export const LEER = { id: 'leer', texto: 'Apunta una lectura', donde: 'En tu sillón o en tu biblioteca' };

/** Las que rotan, dos cada día (el orden importa: es el mismo que en `piso_diarias_del_dia`). */
export const DAILY = [
  { id: 'cafe', texto: 'Atiende a un cliente en tu café', donde: 'En el café del bajo' },
  { id: 'casino', texto: 'Juega una mano en el casino', donde: 'En el sótano del hotel' },
  { id: 'albaran', texto: 'Sella el albarán del almacén', donde: 'En la caja del almacén del hotel' },
  { id: 'tablon', texto: 'Guarda un cambio en tu tablón', donde: 'Sobre el ordenador de tu piso' },
  { id: 'visita', texto: 'Visita el piso de otro lector', donde: 'Desde la Comunidad o el portal' },
  { id: 'decorar', texto: 'Cambia algo de tu piso', donde: 'Con «Decorar», en tu piso' },
  { id: 'armario', texto: 'Cámbiate de ropa', donde: 'En tu armario' },
];

const EPOCH = Date.UTC(2026, 0, 1);

/** El día de hoy en el dispositivo, como «AAAA-MM-DD». */
export function todayKey(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Las tres misiones de un día: leer y dos de la lista, a tres de distancia (nunca se repiten). */
export function missionsOf(day) {
  const [y, m, d] = day.split('-').map(Number);
  const n = Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000);
  const len = DAILY.length;
  return [LEER, ...[0, 3].map((k) => DAILY[(((n + k) % len) + len) % len])];
}
