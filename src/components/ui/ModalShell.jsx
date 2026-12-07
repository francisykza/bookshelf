// El diálogo del sistema (Design System, Fase 1): papel crema opaco desde el primer fotograma, cabecera verde bosque con el título
// en la letra de píxel y la «×» cuadrada a la derecha, y como mucho 90dvh de alto, con su cuerpo desplazable y un pie fijo
// opcional (para formularios: el teclado del móvil no lo tapa). Sube en 200 ms (sin movimiento con «reducir movimiento»).
// Mientras está abierto: se apunta en `modales` (esconde las etiquetas del mundo y hace esperar a los avisos), Escape y el Atrás del
// móvil lo cierran, el foco no sale de él y, al cerrarse, vuelve a donde estaba.
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAtras } from '../../hooks/useAtras.js';
import { modales } from './modalesAbiertos.js';
import { Aspa } from './Pixeles.jsx';

const ENFOCABLES = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// La cabecera del diálogo, sola: la usan también los paneles que ya llevan el Atrás, Escape y la navegación (PanelShell, la hoja de
// la visita), para tener el mismo aspecto sin apuntar el Atrás dos veces. `antes` va a la izquierda del título (un avatar) y
// `despues`, entre el título y la «×» (Libo, «Más acciones»). Sin `onCerrar`, sin «×». `claseTitulo`: "lt-modal__titulo--libro" deja el
// título en dos líneas como mucho. `atras` (1.194): la «×» es la que pulsa el Atrás del móvil en las escenas que lo buscan por
// `data-atras` (el almacén).
export function ModalCabecera({ titulo, onCerrar = null, etiquetaCerrar = 'Cerrar', tituloId, tituloRef, nivel = 2, antes = null, despues = null, className = '', claseTitulo = '', atras = false }) {
  const H = `h${nivel}`;
  return (
    <header className={`lt-modal__cabecera ${className}`.trim()}>
      {antes}
      <H id={tituloId} ref={tituloRef} className={`lt-modal__titulo ${claseTitulo}`.trim()} tabIndex={tituloRef ? -1 : undefined}>
        {titulo}
      </H>
      {despues}
      {onCerrar ? (
        <button type="button" className="lt-modal__cerrar" aria-label={etiquetaCerrar} onClick={onCerrar} data-atras={atras || undefined}>
          <Aspa />
        </button>
      ) : null}
    </header>
  );
}

// `cabeceraAntes` (1.221): lo que va a la izquierda del título (la brújula del mapa); `adorno`, dentro del marco y encima de todo
// (las esquinas de latón del acabado artesanal). Solo aspecto.
export function ModalShell({ abierto, titulo, onCerrar, pie = null, children, className = '', etiquetaCerrar = 'Cerrar', cabeceraAntes = null, adorno = null }) {
  const caja = useRef(null);
  const tituloRef = useRef(null);
  const cerrarRef = useRef(onCerrar);
  const id = useId();
  useEffect(() => {
    cerrarRef.current = onCerrar;
  });
  useAtras(abierto, () => cerrarRef.current?.());

  useEffect(() => {
    if (!abierto) return undefined;
    const quitar = modales.abrir();
    const antes = document.activeElement;
    tituloRef.current?.focus({ preventScroll: true });
    const tecla = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        cerrarRef.current?.();
        return;
      }
      if (e.key !== 'Tab' || !caja.current) return;
      const lista = [...caja.current.querySelectorAll(ENFOCABLES)].filter((el) => el.getClientRects().length > 0);
      if (!lista.length) return;
      const primero = lista[0];
      const ultimo = lista.at(-1);
      const dentro = caja.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === primero || !dentro || document.activeElement === tituloRef.current)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (document.activeElement === ultimo || !dentro)) {
        e.preventDefault();
        primero.focus();
      }
    };
    document.addEventListener('keydown', tecla, true);
    return () => {
      document.removeEventListener('keydown', tecla, true);
      quitar();
      if (antes instanceof HTMLElement && antes.isConnected) antes.focus({ preventScroll: true });
    };
  }, [abierto]);

  if (!abierto || typeof document === 'undefined') return null;
  return createPortal(
    <div className="lt-modal-capa">
      <div className="lt-velo" aria-hidden="true" onClick={() => cerrarRef.current?.()} />
      <section ref={caja} className={`lt-modal ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={`${id}-titulo`}>
        {adorno}
        <ModalCabecera titulo={titulo} tituloId={`${id}-titulo`} tituloRef={tituloRef} etiquetaCerrar={etiquetaCerrar} onCerrar={() => cerrarRef.current?.()} antes={cabeceraAntes} />
        <div className="lt-modal__cuerpo">{children}</div>
        {pie ? <footer className="lt-modal__pie">{pie}</footer> : null}
      </section>
    </div>,
    document.body,
  );
}
