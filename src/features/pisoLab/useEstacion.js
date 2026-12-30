import { useState, useEffect } from 'react';
import { estacionDelMes } from '../../domain/calendario';

export const estaciones = { primavera: 'Primavera', verano: 'Verano', otono: 'Otoño', invierno: 'Invierno' };
const clave = 'libotown:estacion';
const actual = () => estacionDelMes(new Date().getMonth());
export function useEstacion() {
  const [modo, elegir] = useState(() => {
    try {
      const valor = localStorage.getItem(clave);
      if (valor === 'sin' || Object.hasOwn(estaciones, valor)) return valor;
    } catch {
      /* En modo privado se usa el calendario. */
    }
    return 'auto';
  });
  const [mes, actualizar] = useState(actual);
  useEffect(() => {
    if (modo !== 'auto') return;
    let timer;
    function revisar() {
      clearTimeout(timer);
      if (document.hidden) return;
      const d = new Date();
      actualizar(actual());
      timer = setTimeout(revisar, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d + 100);
    }
    revisar();
    document.addEventListener('visibilitychange', revisar);
    window.addEventListener('pageshow', revisar);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', revisar);
      window.removeEventListener('pageshow', revisar);
    };
  }, [modo]);
  function cambiar(valor) {
    actualizar(actual());
    elegir(valor);
    try {
      localStorage.setItem(clave, valor);
    } catch {
      /* Mantener la selección en memoria. */
    }
  }
  return { modo, cambiar, estacion: modo === 'auto' ? mes : modo === 'sin' ? '' : modo };
}
