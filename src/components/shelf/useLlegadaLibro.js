import { useEffect, useEffectEvent } from 'react';

// El alta entrega un único id al volver. Ni los filtros ni una sincronización crean llegadas.
export function useLlegadaLibro(recoger, contenedor, situar) {
  const situarFila = useEffectEvent(situar);
  useEffect(() => {
    const raiz = contenedor.current;
    if (!raiz) return;
    const id = recoger?.();
    if (!id) return;
    const clave = CSS.escape(id);
    const mostrar = () => {
      const libro = raiz.querySelector(`[data-book-id="${clave}"], [data-book="${clave}"]`);
      if (!libro) return false;
      libro.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        libro.dataset.llegada = 'true';
        const limpiar = (evento) => {
          if (evento.target !== libro || evento.animationName !== 'libro-llegada') return;
          delete libro.dataset.llegada;
          libro.removeEventListener('animationend', limpiar);
          libro.removeEventListener('animationcancel', limpiar);
        };
        libro.addEventListener('animationend', limpiar);
        libro.addEventListener('animationcancel', limpiar);
      }
      return true;
    };
    if (mostrar() || !situarFila(id)) return;
    // Las filas virtuales aparecen tras el desplazamiento.
    const observador = new MutationObserver(() => {
      if (mostrar()) detener();
    });
    const detener = () => {
      observador.disconnect();
      clearTimeout(timer);
    };
    const timer = setTimeout(detener, 800);
    observador.observe(raiz, { childList: true, subtree: true });
    return detener;
  }, [recoger, contenedor]);
}
