// 1.183 · Lo último que se sabe de `amigos_panel`, compartido por Libo, el número del Menú de tu rincón y la pestaña Amigos: al
// añadir a alguien o contestarle en Amigos, el Menú y Libo lo cuentan ya, sin esperar a su próxima consulta. Sin React ni servidor.
let cache = null; // { uid, t, amigos }

export const amigosGuardados = (uid) => (cache?.uid === uid ? cache : null);

export function guardarAmigos(uid, amigos, t = Date.now()) {
  if (uid) cache = { uid, t, amigos: amigos ?? null };
}
