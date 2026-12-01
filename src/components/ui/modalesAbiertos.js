// Cuántos diálogos del sistema (`ModalShell`) hay abiertos (Design System, Fase 1). Mientras haya uno, `<html data-modal-abierto>`:
// la hoja ui.css esconde con eso las etiquetas del mundo (los letreros 3D y los bocadillos de la escena, `--z-world-tags`), y los
// avisos (`ToastNotification`) esperan a que se cierre para no pisarlo. Es el «isAnyModalOpen» de la especificación.
//
// Sin React ni DOM obligatorio: `crearRegistro(raiz)` recibe el elemento que lleva el atributo (en las pruebas, uno simulado).

export const ATRIBUTO = 'data-modal-abierto';

export function crearRegistro(raiz = () => (typeof document === 'undefined' ? null : document.documentElement)) {
  let abiertos = 0;
  const oyentes = new Set();
  const elemento = () => (typeof raiz === 'function' ? raiz() : raiz);

  const pintar = () => {
    const el = elemento();
    if (el) {
      if (abiertos > 0) el.setAttribute(ATRIBUTO, String(abiertos));
      else el.removeAttribute(ATRIBUTO);
    }
    for (const f of [...oyentes]) f(abiertos > 0);
  };

  return {
    /** Apunta un diálogo abierto. Devuelve la función que lo quita (llamarla dos veces no resta dos). */
    abrir() {
      abiertos += 1;
      pintar();
      let hecho = false;
      return () => {
        if (hecho) return;
        hecho = true;
        abiertos = Math.max(0, abiertos - 1);
        pintar();
      };
    },
    hayAbierto: () => abiertos > 0,
    cuantos: () => abiertos,
    /** `f(hayAbierto)` en cada cambio. Devuelve la función que deja de escuchar. */
    escuchar(f) {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
  };
}

/** El registro de la app (uno solo para todas las escenas). */
export const modales = crearRegistro();
