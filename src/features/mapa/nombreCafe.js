// Mapa de Libotown (1.188): el nombre de tu café, apuntado en este aparato (por cuenta) al entrar en él, para que su cartel del
// mapa diga cómo lo llamaste sin preguntar al servidor. Hasta la primera vez, «Tu café».
const clave = (uid) => `bookshelf:mapa-cafe:${uid}`;

export function apuntarNombreCafe(uid, nombre, storage = globalThis.localStorage) {
  if (!uid || typeof nombre !== 'string' || !nombre.trim()) return;
  try {
    storage?.setItem(clave(uid), nombre.trim().slice(0, 80));
  } catch {
    // Sin almacenamiento, el cartel dice «Tu café»
  }
}

export function nombreCafeApuntado(uid, storage = globalThis.localStorage) {
  if (!uid) return null;
  try {
    const n = storage?.getItem(clave(uid));
    return typeof n === 'string' && n.trim() ? n : null;
  } catch {
    return null;
  }
}
