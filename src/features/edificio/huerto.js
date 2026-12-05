// 1.210 · Tu huertecito (docs/qa/huertecito.md). Francisco, 4-12-2026: «pensemos en un minijuego en 3D de cultivar tus semillas muy
// cozy y artesanal en macetas para tener tu propio huertecito»; el 5-12-2026 eligió «La terracita», «Riego y sol», «Cosecha diaria»
// y «Hasta 20 al día», y añadió: «que si la persona cuida sus plantas y hace los minijuegos bien cuando las coseche recoja monedas
// extra diarias como recompensa» (sexta excepción a «los Libocoins solo se ganan leyendo», pedida por él).
//
// Lo que la app sabe del huerto; las cifras, las mismas que el servidor (20270122120000_huerto.sql; lo comprueba huerto.rls.test.js).
// Cada planta crece una fase por cada día que la riegas; nada se muere ni se seca. Cada riego se hace con su minijuego y se puntúa de
// 1 a 3 (en su punto, casi, o de más o de menos): la media son sus estrellas. Ya madura, cada día que la riegas da fruto y, al
// recogerlo, Libocoins según sus estrellas (y uno más si ese día has leído: su sol). Entre todas las macetas, como mucho 20 al día.

/** Las macetas de la jardinera de la terracita. */
export const MACETAS = 6;
/** Lo más que da el huerto en un día, entre todas las macetas. */
export const TOPE_DIA = 20;

/**
 * Las plantas: `fases`, los riegos (en días distintos) hasta madurar; `maceta`, su color; `fruto`, lo que se recoge. Las tres
 * primeras son las del sobre de bienvenida.
 */
export const PLANTAS = Object.freeze({
  albahaca: Object.freeze({ id: 'albahaca', nombre: 'Albahaca', fases: 4, maceta: 'barro', fruto: 'hojas de albahaca' }),
  fresas: Object.freeze({ id: 'fresas', nombre: 'Fresas', fases: 5, maceta: 'barro', fruto: 'fresas' }),
  girasol: Object.freeze({ id: 'girasol', nombre: 'Girasol enano', fases: 6, maceta: 'barro', fruto: 'pipas' }),
});
export const ORDEN_PLANTAS = Object.freeze(['albahaca', 'fresas', 'girasol']);
/** El sobre de bienvenida: una semilla de cada. */
export const BIENVENIDA = Object.freeze({ albahaca: 1, fresas: 1, girasol: 1 });

/** El riego, en su minijuego: cuánta agua (0 a 1) está en su punto, casi, o no. */
export const RIEGO = Object.freeze({ desde: 0.62, hasta: 0.8, casi: 0.12 });

/** Lo que vale un riego (1 a 3) según el agua echada (0 a 1): en su punto, 3; cerca, 2; si no, 1. */
export function puntoDeRiego(agua) {
  if (!(agua > 0)) return 1;
  if (agua >= RIEGO.desde && agua <= RIEGO.hasta) return 3;
  if (agua >= RIEGO.desde - RIEGO.casi && agua <= RIEGO.hasta + RIEGO.casi) return 2;
  return 1;
}

/** Las estrellas de una planta (1 a 3): la media de sus riegos. Sin riegos, una. */
export function estrellasDe(mimo, riegos) {
  if (!(riegos > 0)) return 1;
  const media = mimo / riegos;
  return media >= 2.5 ? 3 : media >= 1.75 ? 2 : 1;
}

/** Lo que da recoger una planta madura: 2, 3 o 4 Libocoins según sus estrellas, y uno más con sol (si ese día has leído). */
export const monedasDe = (estrellas, sol = false) => [0, 2, 3, 4][Math.max(1, Math.min(3, estrellas))] + (sol ? 1 : 0);

/**
 * El huerto tal y como lo da el servidor, ya limpio: { terraza, macetas: [{ maceta, planta, fase, fases, riegos, estrellas, regada,
 * recogida, madura }], semillas, ganado, tope, sol, tickets }, o null si no vale (sin la migración, la app no enseña el huerto).
 */
export function huertoDe(r) {
  if (!r || typeof r !== 'object' || !Array.isArray(r.macetas)) return null;
  const macetas = Array.from({ length: MACETAS }, (_, k) => {
    const m = r.macetas.find((x) => x?.maceta === k + 1);
    const p = m && PLANTAS[m.planta];
    if (!p) return { maceta: k + 1, planta: null };
    const fase = Math.max(0, Math.min(p.fases, Number(m.fase) || 0));
    return { maceta: k + 1, planta: p.id, fase, fases: p.fases, riegos: m.riegos ?? 0, estrellas: estrellasDe(m.mimo ?? 0, m.riegos ?? 0), regada: Boolean(m.regada), recogida: Boolean(m.recogida), madura: fase >= p.fases };
  });
  const semillas = {};
  for (const id of ORDEN_PLANTAS) semillas[id] = Math.max(0, Number(r.semillas?.[id]) || 0);
  return {
    terraza: Boolean(r.terraza),
    macetas,
    semillas,
    ganado: Math.max(0, Number(r.ganado) || 0),
    tope: Number.isInteger(r.tope) ? r.tope : TOPE_DIA,
    sol: Boolean(r.sol),
    tickets: Number.isInteger(r.tickets) ? r.tickets : 0,
  };
}

/** Lo que pide cada maceta hoy: 'plantar' (vacía), 'regar', 'recoger' (madura, regada y con fruto) o 'esperar'. */
export function queToca(m) {
  if (!m?.planta) return 'plantar';
  if (!m.regada) return 'regar';
  if (m.madura && !m.recogida) return 'recoger';
  return 'esperar';
}

/** Lo que hay que hacer hoy en todo el huerto: { regar, recoger } (cuántas macetas). */
export function pendientesDe(h) {
  const out = { regar: 0, recoger: 0 };
  for (const m of h?.macetas ?? []) {
    const q = queToca(m);
    if (q === 'regar') out.regar += 1;
    if (q === 'recoger') out.recoger += 1;
  }
  return out;
}
