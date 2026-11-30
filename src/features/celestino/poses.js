// 1.179 · Las poses de don Celestino, quien te da las misiones del día (Francisco, 30-11-2026, «Sí, así»). Las dibujó Francisco;
// `scripts/celestino-poses.mjs` las recorta de su hoja (quitando el cuadriculado pintado del fondo) en lienzos iguales, apoyadas
// abajo y a la misma escala: cambiar de pose no cambia su tamaño. Reglas puras, sin React: qué pose toca en cada momento.

export const POSES = Object.freeze([
  'lee',
  'saluda',
  'lee-sentado',
  'camina',
  'cafe',
  'celebra',
  'duerme',
  'duda',
  'carino',
  'enfado',
  'sorpresa',
  'abraza-libro',
  'corre',
  'gatito',
  'asoma',
  'espaldas',
  'mareado',
  'estudia',
  'descansa',
  'llora',
  'brilla',
  'salta',
]);

/** El lienzo de todas las poses (px del recorte). */
export const LIENZO = Object.freeze({ w: 330, h: 267 });

/** La imagen de una pose (si no existe, leyendo). */
export const poseCelestinoUrl = (pose) => `/assets/celestino/poses/${POSES.includes(pose) ? pose : 'lee'}.webp`;

/** Su retrato de cuerpo entero (640 o 320 px de alto). */
export const retratoCelestinoUrl = (alto = 320) => `/assets/celestino/celestino-${alto >= 640 ? 640 : 320}.webp`;

/** Cuánto saluda al abrir sus encargos antes de volver a lo suyo (ms). */
export const SALUDO_MS = 1800;

/**
 * La pose de su hoja de encargos: con las tres hechas, salta de alegría; de noche (de 23 a 6), duerme sobre el libro; al abrirla,
 * saluda; por la mañana (hasta las 11), con su café; y si quedan encargos, lee esperándote.
 */
export function poseDeEncargos({ hora = 12, hechas = 0, total = 3, recienAbierta = false } = {}) {
  if (total > 0 && hechas >= total) return 'salta';
  if (hora >= 23 || hora < 6) return 'duerme';
  if (recienAbierta) return 'saluda';
  if (hora < 11) return 'cafe';
  return 'lee';
}

/** La pose de su aviso al hacer una misión: se alegra; con la última del día, salta. */
export const poseDelAviso = ({ hechas = 1, total = 3 } = {}) => (total > 0 && hechas >= total ? 'salta' : 'celebra');

/** Lo que dice al abrir sus encargos, según cómo vas. */
export function saludoDeEncargos({ hora = 12, hechas = 0, total = 3 } = {}) {
  if (total > 0 && hechas >= total) return '¡Los tres encargos de hoy! Mañana te apunto otros.';
  if (hora >= 23 || hora < 6) return 'Zzz… Los encargos siguen ahí, sin prisa.';
  if (hechas === 0) return hora < 11 ? 'Buenos días. Te he apuntado tres encargos para hoy.' : 'Te he apuntado tres encargos para hoy.';
  return total - hechas === 1 ? 'Solo te queda uno. Sin prisa.' : 'Vas bien: te quedan dos.';
}

/**
 * Lo que dice al asomarse en tu piso con encargos pendientes (Francisco, 30-11-2026, «Que se asome»): una vez al día, corto, y
 * que se sepa que tocándole te los enseña.
 */
export function saludoDelAsomo({ quedan = 3, total = 3 } = {}) {
  if (quedan >= total) return 'Psst… Te he apuntado tres encargos para hoy. Tócame y te los enseño.';
  return quedan === 1 ? 'Psst… Solo te queda un encargo. Tócame y te lo enseño.' : `Psst… Te quedan ${quedan} encargos. Tócame y te los enseño.`;
}
