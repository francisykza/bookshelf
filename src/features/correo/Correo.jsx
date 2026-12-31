import { useEffect, useRef, lazy, Suspense } from 'react';
import { useAtras } from '../../hooks/useAtras';
import './correo.css';
const CartaHotel = lazy(() => import('./CartaHotel'));
const Futuro = lazy(() => import('./Futuro'));
const Archivo = lazy(() => import('./Archivo'));
const Carta = lazy(() => import('./Carta'));

export function Correo({ alias, irHotel, correo, apiRef, escena, oculto }) {
  const lua = useRef(null);
  const entrega = useRef(null);
  function recibir() {
    if (entrega.current !== null) return;
    const espera = apiRef.current?.ofrecerCarta?.() ?? 0;
    if (!espera) return correo.abrir();
    entrega.current = setTimeout(() => {
      entrega.current = null;
      correo.abrir();
    }, espera);
  }
  const mostrar = correo.pendiente && !correo.abierto && !oculto;
  useEffect(() => {
    if (correo.enHotel) return apiRef.current?.seguirVentana?.(() => {}, true);
    const el = lua.current;
    if (!mostrar || !el) return;
    el.hidden = true;
    const dejarVentana = apiRef.current?.seguirVentana?.((p) => {
      el.hidden = !p;
      if (!p) return;
      const lado = Math.min(256, Math.round(p.alto));
      el.style.width = el.style.height = lado + 'px';
      el.style.transform = 'translate3d(' + Math.round(p.x - lado / 2) + 'px,' + Math.round(p.y - lado / 2) + 'px,0)';
    });
    return () => {
      clearTimeout(entrega.current);
      entrega.current = null;
      dejarVentana?.();
    };
  }, [apiRef, escena, mostrar, correo.mes, correo.enHotel]);
  useAtras(correo.abierto, correo.cerrar);
  return (
    <>
      {mostrar && (
        <button type="button" hidden ref={lua} className="lua-aviso" onClick={recibir} aria-label="Lúa trae una carta sin leer">
          <b aria-hidden="true">!</b>
        </button>
      )}
      {correo.abierto && (
        <Suspense
          fallback={
            <button type="button" className="lua-carga" onClick={correo.cerrar}>
              Abriendo el correo… Cancelar
            </button>
          }
        >
          {correo.enHotel ? <CartaHotel correo={correo} alias={alias} irHotel={irHotel} /> : correo.futuro ? <Futuro correo={correo} /> : correo.archivo ? <Archivo correo={correo} /> : <Carta correo={correo} />}
        </Suspense>
      )}
    </>
  );
}
