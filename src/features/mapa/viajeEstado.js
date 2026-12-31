// Mapa de Libotown (1.188, docs/qa/mapa/): el estado del viaje directo (viaje.jsx lo pinta). La app (App.jsx) crea el viaje con
// `useViajeRaiz` y lo reparte; el botón «Mapa» de cada escena (BotonMapa.jsx) lo abre diciendo dónde estás, y «Ir ahora» cierra el mapa, funde a madera oscura
// (250 ms, capa de transición), salta por el historial con el camino de siempre (navigation.js `saltar`) y vuelve a abrir el
// telón en cuanto la escena de destino está puesta. Solo hay una escena montada a la vez: la de antes se desmonta con su lienzo
// (cada escena 3D libera su renderer y su contexto WebGL al desmontarse) y la nueva empieza de cero (`saltos`, la llave del panel).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useCommunity } from '../social/hooks/useCommunity';
import { cargarHoyLibo, useAvisosLibo } from '../libo/useAvisosLibo';
import { nombreCafeApuntado } from './nombreCafe';
import { BASE, lugaresConAviso } from './lugares';

const FUNDIDO_MS = 250;
export const ViajeContext = createContext(null);

const sinMovimiento = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * El estado del viaje, una vez para toda la app. `nav` y `location` son los de useAppNavigation. Devuelve lo que se reparte por
 * el contexto, más `saltos` (cuántos viajes van: App lo usa de llave del panel del edificio para que llegue limpio).
 */
export function useViajeRaiz({ nav, location }) {
  const community = useCommunity();
  const socio = community.status === 'ready' && community.member;
  const userId = community.userId ?? null;
  // Los botones «Mapa» montados: los avisos solo se miran mientras hay alguno a la vista
  const [botones, setBotones] = useState(0);
  const [mapa, setMapa] = useState(null); // { donde } con el mapa abierto
  const [hoy, setHoy] = useState(null);
  const [telon, setTelon] = useState(null); // null | 'entra' | 'tapado' | 'sale'
  const [saltos, setSaltos] = useState(0);
  const regreso = useRef(null);
  const esperando = useRef(false);
  const relojes = useRef([]);
  const avisos = useAvisosLibo(Boolean(socio && botones > 0), userId);

  // Lo del día (el casino, la ruleta, los encargos): se pregunta al abrir el mapa, con la caché de un minuto de Libo
  useEffect(() => {
    if (!mapa || !socio || !userId) return undefined;
    let vivo = true;
    cargarHoyLibo(userId).then((h) => vivo && setHoy(h ?? null), () => {});
    return () => {
      vivo = false;
    };
  }, [mapa, socio, userId]);

  const conAviso = useMemo(() => (socio ? lugaresConAviso({ avisos, hoy }) : new Set()), [socio, avisos, hoy]);

  const esperar = (fn, ms) => {
    const id = setTimeout(fn, ms);
    relojes.current.push(id);
  };
  useEffect(() => () => relojes.current.forEach(clearTimeout), []);

  // Llegada: la escena de destino ya está en la ubicación; dos fotogramas para que se pinte y se abre el telón
  useEffect(() => {
    if (!esperando.current) return;
    esperando.current = false;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setTelon('sale');
        esperar(() => setTelon(null), FUNDIDO_MS + 30);
      }),
    );
  }, [location]);

  const ir = useCallback(
    (l, bienvenida = null) => {
      // Primero se cierra el mapa (su entrada del historial se va) y el salto espera a que se haya ido (navigation.js)
      setMapa(null);
      // La escena nueva (otra llave) a la vez que la ubicación nueva: si no, la de antes se volvería a montar con su sitio
      const saltar = () => nav.saltar(l.pasos, BASE, () => {
        regreso.current = bienvenida;
        setSaltos((n) => n + 1);
      });
      if (sinMovimiento()) {
        saltar();
        return;
      }
      setTelon('entra');
      esperar(() => {
        setTelon('tapado');
        esperando.current = true;
        saltar();
        // Por si la ubicación no llegara a cambiar: el telón no se queda echado
        esperar(() => {
          if (!esperando.current) return;
          esperando.current = false;
          setTelon('sale');
          esperar(() => setTelon(null), FUNDIDO_MS + 30);
        }, 1500);
      }, FUNDIDO_MS);
    },
    [nav],
  );

  const registrar = useCallback(() => {
    setBotones((n) => n + 1);
    return () => setBotones((n) => n - 1);
  }, []);
  const abrir = useCallback((donde) => setMapa({ donde: donde ?? null }), []);
  const valor = useMemo(() => ({ regreso, disponible: Boolean(socio), conAviso, abrir, registrar }), [socio, conAviso, abrir, registrar]);
  const cafe = mapa && userId ? nombreCafeApuntado(userId) : null;
  return { valor, saltos, mapa, cerrar: () => setMapa(null), ir, conAviso, telon, nombreCafe: cafe };
}

/** Para el botón «Mapa»: null fuera del proveedor (las pruebas de una escena sola). */
export const useViaje = () => useContext(ViajeContext);
