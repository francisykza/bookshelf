// 1.239 · ¿Ya has abierto «Tu perfil» alguna vez? (la cinta «Nuevo» de su placa en el Menú), recordado en el dispositivo.
const VISTO = 'bookshelf:perfil-visto';

export function perfilVisto() {
  try {
    return localStorage.getItem(VISTO) === '1';
  } catch {
    return true;
  }
}

export function marcarPerfilVisto() {
  try {
    localStorage.setItem(VISTO, '1');
  } catch {
    // Sin almacenamiento: la cinta se queda
  }
}
