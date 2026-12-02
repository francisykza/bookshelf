// 1.190 · El encargo de la señal de Libo (SenalLibo.jsx), uno a la vez: { ancla, titulo, texto, camino, otra }
let pedida = null;
let cuenta = 0;
const oyentes = new Set();
const avisar = () => oyentes.forEach((f) => f());
/** Pide a Libo que señale un control en cuanto se vea. `otra`: qué hace «Otra cosa» (sin ella, no sale). */
export function pedirSenal(senal) {
  pedida = { ...senal, desde: Date.now(), n: (cuenta += 1) };
  avisar();
}
export function quitarSenal() {
  if (!pedida) return;
  pedida = null;
  avisar();
}
export const suscribir = (f) => {
  oyentes.add(f);
  return () => oyentes.delete(f);
};
export const leer = () => pedida;


/** Cuánto se espera a que aparezca el control (la escena puede estar cargando); pasado, no sale nada. */
export const ESPERA_SENAL = 12000;
