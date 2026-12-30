import { useEffect, useState } from 'react';
import { FACADE_HORA } from '../edificio/facade';

const clave = 'libotown:luzAutomatica';
export function franja(h) {
  if (h < 6 || h >= 21) return 'noche';
  if (h < 9) return 'alba';
  return h < 18 ? 'dia' : 'tarde';
}
const actual = () => franja(new Date().getHours());

export function useLuzLocal() {
  const [modo, elegir] = useState(() => {
    try {
      if (localStorage.getItem(clave) === '1') return 'auto';
    } catch { /* Almacenamiento restringido. */ }
    return FACADE_HORA;
  });
  const [local, actualizar] = useState(actual);
  useEffect(() => {
    if (modo !== 'auto') return;
    let timer;
    function sincronizar() {
      clearTimeout(timer);
      if (document.hidden) return;
      actualizar(actual());
      // Comprobar también cambios de huso o ajustes manuales del reloj.
      timer = setTimeout(sincronizar, 60000 - Date.now() % 60000);
    }
    sincronizar();
    document.addEventListener('visibilitychange', sincronizar);
    window.addEventListener('pageshow', sincronizar);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', sincronizar);
      window.removeEventListener('pageshow', sincronizar);
    };
  }, [modo]);
  function setHora(valor) {
    if (valor === 'auto') actualizar(actual());
    elegir(valor);
    try {
      if (valor === 'auto') localStorage.setItem(clave, '1');
      else localStorage.removeItem(clave);
    } catch { /* La elección sigue funcionando durante la estancia. */ }
  }
  return { hora: modo === 'auto' ? local : modo, modo, setHora };
}
