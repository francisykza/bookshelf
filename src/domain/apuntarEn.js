// 1.212 · Apuntar por página o por % (Francisco, 6-12-2026: «añadir que puedas avanzar el porcentaje de lectura no las paginas»;
// eligió «Elegir página o %»): lo último que usaste se recuerda en el dispositivo, en «¡Sesión completada!» y en «Registrar
// lectura». Por dentro se apunta igual.
export const CLAVE_APUNTAR = 'bookshelf:apuntar-en';

export function apuntarEn() {
  try {
    return localStorage.getItem(CLAVE_APUNTAR) === 'percent' ? 'percent' : 'page';
  } catch {
    return 'page';
  }
}

export function recordarApuntar(modo) {
  try {
    localStorage.setItem(CLAVE_APUNTAR, modo === 'percent' ? 'percent' : 'page');
  } catch {
    // Sin almacenamiento: solo para esta vez
  }
}
