// Libocoins, bloques 2 y 3 (docs/qa/libocoins.md): el saldo que se ve junto a Libo. Un solo dato para toda la app, sin React ni
// servidor: lo publica cada respuesta del servidor que trae el saldo (el inventario, la Lonja, la caja del almacén…) y lo leen
// quienes lo enseñan. Al cambiar de cuenta o cerrar sesión se olvida (useCommunity), para no enseñar nunca el de otra cuenta.
// Bloque 3: si el saldo sube respecto al último que se sabía, se apunta lo ganado hasta que Libo lo celebra (`tomarGanado`).
// La primera cifra de una sesión nunca cuenta como ganada: es lo que ya tenías.

// Cada entrada tiene identidad propia, también si se vuelve a la misma cuenta.
let sesion = {};
let siguiente = 0;
let aplicado = 0;
const limpiezas = new Set();
export const sesionSaldo = () => sesion;
export const turnoSaldo = () => ({ sesion, orden: ++siguiente });
export const saldoVigente = (turno) => turno.sesion === sesion && turno.orden >= aplicado;
export function alOlvidarSaldo(fn) {
  limpiezas.add(fn);
  return () => limpiezas.delete(fn);
}

let actual = { tickets: null, t: 0, ganado: 0 };
const oyentes = new Set();
const avisar = () => oyentes.forEach((f) => f());

/** Apunta el saldo que acaba de dar el servidor. Lo que no sea una cifra válida no cambia nada. */
export function publicarSaldo(tickets, turno = turnoSaldo()) {
  if (!Number.isInteger(tickets) || tickets < 0) return;
  if (!saldoVigente(turno)) return;
  aplicado = turno.orden;
  const antes = actual.tickets;
  const sube = antes !== null && tickets > antes ? tickets - antes : 0;
  // Lo que aún no se ha celebrado nunca supera el saldo (si se gasta antes de verlo, se celebra menos)
  const ganado = Math.min(tickets, actual.ganado + sube);
  if (antes === tickets && ganado === actual.ganado) {
    actual = { ...actual, t: Date.now() };
    return;
  }
  actual = { tickets, t: Date.now(), ganado };
  avisar();
}

/** Lo ganado y aún sin celebrar; al tomarlo queda a cero. */
export function tomarGanado() {
  const g = actual.ganado;
  if (g) {
    actual = { ...actual, ganado: 0 };
    avisar();
  }
  return g;
}

// 1.238 · Los Libocoins de LiboPremium llegan con su propia fiesta (el cofre o la corona, `LluviaSocio.jsx`): mientras dura, Libo
// espera para sumarlos (`ganadoRetenido`), y lo cobrado cuenta como ganado aunque sea la primera cifra de la sesión.
let retenido = false;
/** Que Libo espere (true) o celebre ya lo ganado (false). */
export function retenerGanado(si) {
  if (retenido === Boolean(si)) return;
  retenido = Boolean(si);
  avisar();
}
export const ganadoRetenido = () => retenido;
/** Lo ganado sin celebrar llega al menos a `n` (sin pasar del saldo). */
export function asegurarGanado(n) {
  if (!Number.isInteger(n) || n <= 0 || actual.tickets === null) return;
  const ganado = Math.min(actual.tickets, Math.max(actual.ganado, n));
  if (ganado === actual.ganado) return;
  actual = { ...actual, ganado };
  avisar();
}

/** Olvida el saldo (cambio de cuenta, cierre de sesión o las pruebas). */
export function olvidarSaldo() {
  sesion = {};
  aplicado = 0;
  for (const limpiar of limpiezas) limpiar();
  retenido = false;
  actual = { tickets: null, t: 0, ganado: 0 };
  avisar();
}

/** { tickets: número o null, t: cuándo llegó (ms), ganado }. El mismo objeto mientras no cambie (para useSyncExternalStore). */
export const leerSaldo = () => actual;

export function oirSaldo(f) {
  oyentes.add(f);
  return () => oyentes.delete(f);
}
