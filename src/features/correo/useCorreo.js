import { useCallback, useEffect, useState } from 'react';
import { monthOf, shiftMonth } from '../../domain/monthSummary';
import { useCloud } from '../../state/cloudSync';

function leida(clave, mes) {
  try {
    return localStorage.getItem(clave) === mes;
  } catch {
    return false;
  }
}

// El acuse es local. No modifica la biblioteca ni guarda el contenido de la carta.
export function useCorreo(uid) {
  const cloud = useCloud();
  const [actual, setActual] = useState(() => monthOf());
  const mes = shiftMonth(actual, -1);
  const clave = 'bookshelf:correo:' + uid;
  const id = clave + ':' + mes;
  const [visto, setVisto] = useState('');
  const [abierta, setAbierta] = useState('');
  const disponible = Boolean(uid && cloud?.user?.id === uid && cloud.status !== 'loading');
  useEffect(() => {
    if (!disponible) return;
    const revisar = () => setActual(monthOf());
    const sincronizar = (e) => {
      if (e.key === clave) setVisto(e.newValue === mes ? id : '');
    };
    let timer;
    function programar() {
      const ahora = new Date();
      const cambio = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 1, 0, 0, 1);
      timer = setTimeout(
        () => {
          revisar();
          programar();
        },
        Math.min(cambio - ahora, 86400000),
      );
    }
    programar();
    window.addEventListener('focus', revisar);
    window.addEventListener('storage', sincronizar);
    document.addEventListener('visibilitychange', revisar);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', revisar);
      window.removeEventListener('storage', sincronizar);
      document.removeEventListener('visibilitychange', revisar);
    };
  }, [disponible, clave, id, mes]);
  const cerrar = useCallback(() => setAbierta(''), [setAbierta]);
  const pendiente = disponible && visto !== id && !leida(clave, mes);
  return {
    disponible,
    mes,
    pendiente,
    abierto: disponible && (abierta === id || abierta === id + ':archivo'),
    archivo: abierta === id + ':archivo',
    abrirArchivo: () => setAbierta(id + ':archivo'),
    abrir: () => setAbierta(id),
    cerrar,
    leer: () => {
      setVisto(id);
      try {
        localStorage.setItem(clave, mes);
      } catch {
        /* Sin almacenamiento, vale durante esta visita. */
      }
    },
  };
}
