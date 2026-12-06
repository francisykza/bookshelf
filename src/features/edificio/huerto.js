// 1.210 · Tu huertecito (docs/qa/huertecito.md). Francisco, 4-12-2026: «pensemos en un minijuego en 3D de cultivar tus semillas muy
// cozy y artesanal en macetas para tener tu propio huertecito»; el 5-12-2026 eligió «La terracita», «Riego y sol», «Cosecha diaria»
// y «Hasta 20 al día», y añadió: «que si la persona cuida sus plantas y hace los minijuegos bien cuando las coseche recoja monedas
// extra diarias como recompensa» (sexta excepción a «los Libocoins solo se ganan leyendo», pedida por él).
//
// Lo que la app sabe del huerto; las cifras, las mismas que el servidor (20270122120000_huerto.sql; lo comprueba huerto.rls.test.js).
// Cada planta crece una fase por cada día que la riegas; nada se muere ni se seca. Cada riego se hace con su minijuego y se puntúa de
// 1 a 3 (en su punto, casi, o de más o de menos): la media son sus estrellas. Ya madura, cada día que la riegas da fruto y, al
// recogerlo, Libocoins según sus estrellas (y uno más si ese día has leído: su sol). Entre todas las macetas, como mucho 20 al día.

// 1.212 · La planta perfecta (20270123120000_huerto_perfecta_y_visitas.sql; Francisco, 6-12-2026: «Si consigues una planta perfecta
// que tenga x porcentaje de salir, te de el doble de monedas y la puedas traspasar a tu hogar y te de un efecto durante un día»;
// eligió «1 de cada 5 con 3★» y «Lectura con premio»). La que madura con tres estrellas sale perfecta 1 de cada 5 veces (lo sortea
// el servidor); da el doble en cada cosecha (dentro del tope) y se puede llevar a tu piso como adorno: ese día, leer da 20.

// 1.213 · Bloque 2 (20270124120000_huerto_cosecha_herbario.sql; Francisco, 6-12-2026: «Vamos con los bloques 2 y 3 del huerto»;
// eligió «Solo la perfecta» y «Según estrellas»): tres plantas más (menta, tomatitos y lavanda, cuyas semillas traerán los sobres de
// don Celestino), cosechar entera (la planta madura se arranca, la maceta queda libre y vuelven semillas según sus estrellas) y el
// herbario (una lámina por planta que has cultivado hasta el final: cosechada entera o llevada a tu piso por perfecta).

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
  menta: Object.freeze({ id: 'menta', nombre: 'Menta', fases: 4, maceta: 'barro', fruto: 'hojas de menta' }),
  tomatitos: Object.freeze({ id: 'tomatitos', nombre: 'Tomatitos', fases: 5, maceta: 'barro', fruto: 'tomatitos' }),
  lavanda: Object.freeze({ id: 'lavanda', nombre: 'Lavanda', fases: 6, maceta: 'barro', fruto: 'espigas de lavanda' }),
});
export const ORDEN_PLANTAS = Object.freeze(['albahaca', 'fresas', 'girasol', 'menta', 'tomatitos', 'lavanda']);
/** Las que vienen en el sobre de bienvenida; las otras, solo con los sobres de don Celestino. */
export const DE_BIENVENIDA = Object.freeze(['albahaca', 'fresas', 'girasol']);
/** Lo que se dice de una planta en femenino o masculino, singular o plural («la albahaca perfecta», «los tomatitos perfectos»). */
export const GENERO = Object.freeze({ albahaca: 'fs', fresas: 'fp', girasol: 'ms', menta: 'fs', tomatitos: 'mp', lavanda: 'fs' });
const TERMINA = { fs: 'a', fp: 'as', ms: 'o', mp: 'os' };
/** «perfecta», «perfectas», «perfecto» o «perfectos», según la planta. */
export const perfectaDe = (planta) => `perfect${TERMINA[GENERO[planta] ?? 'fs']}`;
/** La planta perfecta: lo que sale (1 de cada 5, solo con tres estrellas), lo que multiplica la cosecha y lo que da leer el día que la llevas a tu piso. */
export const PERFECTA = Object.freeze({ prob: 0.2, estrellas: 3, cosecha: 2, leer: 20 });
/** El adorno de tu piso con la planta perfecta de `planta`. */
export const muebleDePerfecta = (planta) => `planta-perfecta-${planta}`;

/** El sobre de bienvenida: una semilla de cada. */
export const BIENVENIDA = Object.freeze({ albahaca: 1, fresas: 1, girasol: 1 });

/** Cosechar entera: las semillas que vuelven según sus estrellas (1 o 2, una; 3, dos). */
export const semillasDeCosecha = (estrellas) => (estrellas >= 3 ? 2 : 1);

/**
 * El herbario tal y como lo da el servidor, ya limpio: { planta: { dia (AAAA-MM-DD, la primera vez), veces, estrellas, perfecta } },
 * solo con las plantas que existen.
 */
export function herbarioDe(r) {
  const out = {};
  if (!r || typeof r !== 'object') return out;
  for (const id of ORDEN_PLANTAS) {
    const x = r[id];
    if (!x || typeof x !== 'object') continue;
    out[id] = { dia: typeof x.dia === 'string' ? x.dia : null, veces: Math.max(1, Number(x.veces) || 1), estrellas: Math.max(1, Math.min(3, Number(x.estrellas) || 1)), perfecta: Boolean(x.perfecta) };
  }
  return out;
}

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
export const monedasDe = (estrellas, sol = false, perfecta = false) => ([0, 2, 3, 4][Math.max(1, Math.min(3, estrellas))] + (sol ? 1 : 0)) * (perfecta ? PERFECTA.cosecha : 1);

/**
 * El huerto tal y como lo da el servidor, ya limpio: { terraza, macetas: [{ maceta, planta, fase, fases, riegos, estrellas, regada,
 * recogida, madura, perfecta }], semillas, ganado, tope, sol, efecto, herbario, tickets }, o null si no vale (sin la migración, la app no
 * enseña el huerto). `efecto`: hoy has llevado una planta perfecta a tu piso (leer da 20).
 */
export function huertoDe(r) {
  if (!r || typeof r !== 'object' || !Array.isArray(r.macetas)) return null;
  const macetas = Array.from({ length: MACETAS }, (_, k) => {
    const m = r.macetas.find((x) => x?.maceta === k + 1);
    const p = m && PLANTAS[m.planta];
    if (!p) return { maceta: k + 1, planta: null };
    const fase = Math.max(0, Math.min(p.fases, Number(m.fase) || 0));
    return { maceta: k + 1, planta: p.id, fase, fases: p.fases, riegos: m.riegos ?? 0, estrellas: estrellasDe(m.mimo ?? 0, m.riegos ?? 0), regada: Boolean(m.regada), recogida: Boolean(m.recogida), madura: fase >= p.fases, perfecta: Boolean(m.perfecta) && fase >= p.fases };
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
    efecto: Boolean(r.efecto),
    herbario: herbarioDe(r.herbario),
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
