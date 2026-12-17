import { useEffect, useRef, lazy, Suspense } from 'react';
import { useAtras } from '../../hooks/useAtras';
import './correo.css';
const Archivo = lazy(() => import('./Archivo'));
const Carta = lazy(() => import('./Carta'));

export function Correo({ correo, apiRef, escena, oculto }) {
  const lua = useRef(null);
  const mostrar = correo.pendiente && !correo.abierto && !oculto;
  useEffect(() => {
    const el = lua.current;
    if (!mostrar || !el) return;
    el.hidden = true;
    return apiRef.current?.seguirVentana?.((p) => {
      el.hidden = !p;
      if (!p) return;
      const lado = Math.min(256, Math.round(p.alto));
      el.style.width = el.style.height = lado + 'px';
      el.style.transform = 'translate3d(' + Math.round(p.x - lado / 2) + 'px,' + Math.round(p.y - lado / 2) + 'px,0)';
    });
  }, [apiRef, escena, mostrar]);
  useAtras(correo.abierto, correo.cerrar);
  return (
    <>
      {mostrar && (
        <button type="button" hidden ref={lua} className="lua-aviso" onClick={correo.abrir} aria-label="Lúa trae una carta sin leer">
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
          {correo.archivo ? <Archivo correo={correo} /> : <Carta correo={correo} />}
        </Suspense>
      )}
    </>
  );
}
