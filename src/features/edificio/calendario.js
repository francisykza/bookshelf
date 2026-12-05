// 1.209 · El calendario de visitas (20270121120000_calendario_visitas.sql): lo que la app sabe de él. Francisco, 5-12-2026: un
// «login» con premio final, «una miniatura de una pelicula iconica»; eligió «28 visitas, sin racha» y «Bosque bajo la lluvia».
// Cada día que entras marcas una casilla, sin tener que ser seguidos; 28 por vuelta. Las cifras, las mismas que
// `piso_calendario_premio` del servidor (lo comprueba calendario.rls.test.js).

export const CASILLAS = 28;
/** La miniatura de la casilla 28 de la primera vuelta. */
export const MINIATURA_CALENDARIO = 'bosque-miniatura';

/** Lo que da la casilla `n` (1 a 28) de la vuelta `vuelta`: { tickets, mueble } (mueble: null si no trae). */
export function premioDe(n, vuelta = 1) {
  if (n === CASILLAS) return vuelta === 1 ? { tickets: 150, mueble: MINIATURA_CALENDARIO } : { tickets: 300, mueble: null };
  if (n % 7 === 0) return { tickets: 60 + (n / 7) * 20, mueble: null };
  return { tickets: 15 + (Math.floor((n - 1) / 7) + 1) * 5, mueble: null };
}

/** Las casillas especiales (las de cada semana y la última), como hitos. */
export const HITOS = [7, 14, 21, 28];

/** Lo que se gana leyendo (piso_cobrar_lectura y piso_cobrar_libro): las mismas cifras que el servidor. */
export const LEYENDO = Object.freeze({ dia: 10, libro: 40, librosSemana: 3 });

/**
 * El estado del calendario tal y como lo da el servidor, ya limpio: { visitas, marcadas, vuelta, puede, tickets }, o null si no
 * vale (sin la migración, la app no enseña el calendario).
 */
export function calendarioDe(r) {
  if (!r || !Number.isInteger(r.visitas) || !Number.isInteger(r.marcadas)) return null;
  return {
    visitas: r.visitas,
    marcadas: Math.max(0, Math.min(CASILLAS, r.marcadas)),
    vuelta: Number.isInteger(r.vuelta) && r.vuelta > 0 ? r.vuelta : 1,
    puede: Boolean(r.puede),
    tickets: Number.isInteger(r.tickets) ? r.tickets : 0,
  };
}

/**
 * La casilla que toca hoy (1 a 28) y la vuelta en la que cae: con la vuelta llena, la primera de la siguiente. null si hoy ya
 * se marcó.
 */
export function casillaDeHoy(cal) {
  if (!cal?.puede) return null;
  const total = cal.visitas + 1;
  return { n: ((total - 1) % CASILLAS) + 1, vuelta: Math.floor((total - 1) / CASILLAS) + 1 };
}

/** Lo que enseña el calendario: las casillas de la vuelta que se ve (la llena se queda a la vista hasta marcar otra). */
export function vistaDe(cal) {
  const hoy = casillaDeHoy(cal);
  // Con la vuelta llena y hoy por marcar, ya se ve la siguiente, vacía
  if (hoy && hoy.n === 1 && cal.visitas > 0) return { marcadas: 0, vuelta: hoy.vuelta, hoy: 1 };
  return { marcadas: cal?.marcadas ?? 0, vuelta: cal?.vuelta ?? 1, hoy: hoy?.n ?? null };
}

/** El siguiente hito por llegar desde `marcadas` (7, 14, 21 o 28), y cuántas visitas faltan. */
export function siguienteHito(marcadas) {
  const h = HITOS.find((k) => k > marcadas) ?? CASILLAS;
  return { n: h, faltan: Math.max(0, h - marcadas) };
}
