import { useSyncExternalStore } from 'react';
import { timeOfDayByClock } from '../../domain/dates';

// La bienvenida y la ficha pueden estar montadas a la vez. Un reloj para ambas.
const oyentes = new Set();
function luzActual() {
  const tema = document.documentElement.dataset.uiTheme;
  return tema === 'dia' || tema === 'noche' ? tema : timeOfDayByClock() === 'morning' ? 'dia' : 'noche';
}
let detener;
function escuchar(avisar) {
  oyentes.add(avisar);
  if (oyentes.size === 1) {
    let timer;
    function actualizar() {
      clearTimeout(timer);
      if (document.hidden) return;
      for (const avisar of oyentes) avisar();
      if (['dia', 'noche'].includes(document.documentElement.dataset.uiTheme)) return;
      const ahora = new Date();
      const cambio = new Date(ahora);
      cambio.setHours(ahora.getHours() < 7 ? 7 : ahora.getHours() < 18 ? 18 : 31, 0, 0, 0);
      timer = setTimeout(actualizar, cambio - ahora);
    }
    const observador = new MutationObserver(actualizar);
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['data-ui-theme'] });
    document.addEventListener('visibilitychange', actualizar);
    window.addEventListener('pageshow', actualizar);
    actualizar();
    detener = () => {
      clearTimeout(timer);
      observador.disconnect();
      document.removeEventListener('visibilitychange', actualizar);
      window.removeEventListener('pageshow', actualizar);
    };
  }
  return () => {
    oyentes.delete(avisar);
    if (!oyentes.size) detener();
  };
}
export function useLuzBarrio() {
  return useSyncExternalStore(escuchar, luzActual, () => 'dia');
}
