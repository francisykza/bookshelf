// 1.247 · El ritmo del café (Francisco, 13-12-2026; SPEC §247): la propina de los gestos al punto (la Zona Dorada, `ZONAS` en
// cafeGestos.js) y la racha «Buena mano». Las cuentas las hace el servidor (`cafe_despachar`, 20270213120000_cafe_ritmo.sql);
// aquí, las mismas cifras para lo que se enseña. Sin React.

/** Cada gesto al punto deja estos granos, con un máximo de gestos por cliente. */
export const PROPINA = { granos: 2, max: 2 };
export const propinaDe = (puntos) => PROPINA.granos * Math.min(PROPINA.max, Math.max(0, puntos));

/** Desde el tercer cliente seguido de 3 estrellas (él incluido), la base de la taza se paga a x1,5. */
export const BUENA_MANO = { desde: 3, por: 1.5 };
/** Lo que suma la buena mano a esa base (hacia arriba). */
export const buenaMano = (base, racha) => (racha >= BUENA_MANO.desde ? Math.ceil(base * (BUENA_MANO.por - 1)) : 0);

/** El cobro por pasos (CobroCafe.jsx): cuándo empieza cada cosa, en ms desde que sale el resultado; los sonidos, a la vez. */
export const ESTRELLA_MS = 150;
const EMPIEZA_MS = 120;
export const tiemposCobro = (estrellas) => {
  const barra = EMPIEZA_MS + estrellas * ESTRELLA_MS + 100;
  return { estrella: (k) => EMPIEZA_MS + k * ESTRELLA_MS, barra, granos: barra + 350 };
};

/** Una vibración corta, donde se puede (el iPhone no deja desde la web) y solo tras un toque. */
export function vibrar(ms = 15) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Sin vibración
  }
}
