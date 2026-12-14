// 1.249 · La memoria de lector y el cierre de caja (Francisco, 13-12-2026, «Sí, constrúyela»; SPEC §249). Quién vuelve y lo que paga lo
// decide el servidor (20270215120000_cafe_cierre.sql); aquí, las mismas cifras y lo que se dice. Sin React.

/** El bono por turno completado, en granos (una vez por día de café). */
export const BONO_TURNO = 15;
/** Lo que deja con 3 estrellas un lector que vuelve. */
export const FIEL = 4;
/** Cuántos de tus leídos recomendados con éxito recuerda el café. */
export const HISTORIAL = 8;

/** El lector que vuelve, tal como llega del servidor: { clave, titulo, genero, cara } o null. */
export function vuelveDe(v) {
  if (!v || typeof v !== 'object' || typeof v.titulo !== 'string' || !v.titulo.trim()) return null;
  return { clave: String(v.clave ?? ''), titulo: v.titulo.trim(), genero: String(v.genero ?? 'novela'), cara: Number.isInteger(v.cara) ? Math.max(0, v.cara) : 0 };
}

// Un título muy largo se corta por una palabra: la frase entera cabe en el cuadro
const TITULO_MAX = 48;
export function tituloCorto(t) {
  if (t.length <= TITULO_MAX) return t;
  const c = t.slice(0, TITULO_MAX);
  return `${c.slice(0, Math.max(24, c.lastIndexOf(' '))).replace(/[\s,.:;]+$/, '')}…`;
}
const PARECIDO = [
  (t) => `¡Me encantó «${t}» la última vez! Hoy busco algo parecido para acompañar mi taza.`,
  (t) => `¡Hola otra vez! Me leí «${t}» de una sentada. ¿Tienes algo por el estilo?`,
  (t) => `Vengo por tu culpa: «${t}» me tuvo en vela. Quiero algo parecido.`,
];
const OTRO = [
  (t) => `¡Me encantó «${t}» la última vez! Hoy me apetece cambiar de aires.`,
  (t) => `¡Hola otra vez! Acertaste con «${t}», así que vuelvo a fiarme de ti.`,
];
/**
 * Lo que dice al llegar. `pedido`, lo que pide hoy: solo promete «algo parecido» si de verdad pide el mismo género. Sin ejemplares
 * en la balda, solo agradece el libro.
 */
export function saludoVuelve(vuelve, pedido, semilla = 0) {
  const t = tituloCorto(vuelve.titulo);
  if (pedido?.id !== 'libro') return `¡Hola otra vez! Me encantó «${t}».`;
  const frases = pedido.genero === vuelve.genero ? PARECIDO : OTRO;
  return frases[Math.abs(Math.floor(semilla)) % frases.length](t);
}

/** El resumen del turno que llega del servidor, o null. */
export function cierreDe(c) {
  if (!c || typeof c !== 'object') return null;
  const n = (v) => (Number.isInteger(v) ? Math.max(0, v) : 0);
  return { clientes: n(c.clientes), racha: n(c.racha), granos: n(c.granos), reputacion: n(c.reputacion), bono: n(c.bono), nuevo: c.nuevo === true };
}
