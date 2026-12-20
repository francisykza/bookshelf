import { useCallback, useEffect, useState } from 'react';
import { shiftMonth } from '../../domain/monthSummary';
import { dayKey } from '../../domain/dates';
import { useLibrary } from '../../state/useLibrary';
import { siguienteCarta } from './cartasFuturas';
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
  const { state } = useLibrary();
  const [hoy, setHoy] = useState(() => dayKey());
  const actual = hoy.slice(0, 7);
  const proxima = siguienteCarta(state.progress.futureLetters, hoy);
  const mes = shiftMonth(actual, -1);
  const clave = 'bookshelf:correo:' + uid;
  const id = clave + ':' + mes;
  const [visto, setVisto] = useState('');
  const [abierta, setAbierta] = useState('');
  const disponible = Boolean(uid && cloud?.user?.id === uid && cloud.status !== 'loading');
  useEffect(() => {
    if (!disponible) return;
    const revisar = () => setHoy(dayKey());
    const sincronizar = (e) => {
      if (e.key === clave) setVisto(e.newValue === mes ? id : '');
    };
    let timer;
    function programar() {
      const ahora = new Date();
      const cambio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1, 0, 0, 1);
      timer = setTimeout(
        () => {
          revisar();
          programar();
        },
        Math.min(cambio - ahora, 86400000),
      );
    }
    revisar();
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
  const mensual = disponible && visto !== id && !leida(clave, mes);
  return {
    disponible,
    mes,
    hoy,
    mensual,
    pendiente: mensual || Boolean(disponible && proxima),
    abierto: disponible && (abierta === id || abierta === id + ':archivo' || abierta.startsWith(clave + ':futuro:')),
    futuro: abierta.startsWith(clave + ':futuro:'),
    seleccion: abierta.slice((clave + ':futuro:').length),
    abrirFuturo: () => setAbierta(clave + ':futuro:'),
    archivo: abierta === id + ':archivo',
    abrirArchivo: () => setAbierta(id + ':archivo'),
    abrir: () => setAbierta(proxima ? clave + ':futuro:' + proxima.id : id),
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
