import { useCartaHotel } from './useCartaHotel';
import { useCartas } from '../viajeros/useCartas';
import { avisoCarta } from '../../domain/cartasPrestamo';
import { avisosViajes, avisoViaje } from '../../domain/viajeros';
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
export function useCorreo(uid, inventario) {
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
  const cartas = useCartas(disponible).rows.filter(avisoCarta);
  const viajes = avisosViajes(state.settings.viajes, hoy);
  const claveViajes = clave + ':viajes';
  const firma = [...viajes.map(v=>[v.id,v.due,avisoViaje(v,hoy)].join('/')), ...cartas.map(c=>c.id+c.estado+(c.turno||"")+(c.prorroga||""))].join('|');
  const [leidos, ver] = useState('');
  const nuevo = Boolean(disponible && firma && leidos !== claveViajes + firma && !leida(claveViajes, firma));
  const verViajes = () => {
    ver(claveViajes + firma);
    try { localStorage.setItem(claveViajes, firma); } catch { /* Acuse de esta visita */ }
  };
  const enHotel = abierta === clave + ':hotel';
  const hotel = useCartaHotel(disponible ? uid : null, inventario, state, hoy, enHotel);
  const mensual = disponible && visto !== id && !leida(clave, mes);
  return {
    disponible,
    mes,
    hoy,
    mensual,
    viajes, cartas, verViajes,
    hotel, enHotel, abrirHotel: () => setAbierta(clave + ':hotel'),
    pendiente: hotel.nueva || nuevo || mensual || Boolean(disponible && proxima),
    abierto: disponible && (enHotel || abierta === id || abierta === id + ':archivo' || abierta.startsWith(clave + ':futuro:')),
    futuro: abierta.startsWith(clave + ':futuro:'),
    seleccion: abierta.slice((clave + ':futuro:').length),
    archivo: abierta === id + ':archivo',
    abrirArchivo: () => setAbierta(id + ':archivo'),
    abrir: () => setAbierta(proxima ? clave + ':futuro:' + proxima.id : nuevo ? id + ':archivo' : hotel.nueva ? clave + ':hotel' : id),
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
