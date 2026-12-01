// El aviso del sistema (Design System, Fase 1): arriba, compacto, y se cierra solo (4 s por defecto; el tiempo se para mientras
// el dedo o el foco están encima). Nunca se lleva el foco. No pisa un diálogo abierto: si hay un `ModalShell` abierto, espera a que
// se cierre y entonces sale, con su tiempo entero (decisión de la Fase 1, docs/DESIGN_SYSTEM.md).
//   abierto, onCerrar, icono (un dibujo de 28 px), duracion (ms)
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { modales } from './modalesAbiertos.js';
import { Aspa } from './Pixeles.jsx';

const suscribir = (f) => modales.escuchar(f);
const hayModal = () => modales.hayAbierto();

export function ToastNotification({ abierto, onCerrar, icono = null, duracion = 4000, children, className = '' }) {
  const conModal = useSyncExternalStore(suscribir, hayModal, () => false);
  const visible = abierto && !conModal;
  const [parado, setParado] = useState(false);
  const cerrarRef = useRef(onCerrar);
  useEffect(() => {
    cerrarRef.current = onCerrar;
  });

  useEffect(() => {
    if (!visible || parado || !duracion) return undefined;
    const t = setTimeout(() => cerrarRef.current?.(), duracion);
    return () => clearTimeout(t);
  }, [visible, parado, duracion]);

  // La región de aviso está siempre puesta (los lectores de pantalla solo leen lo que entra en una región que ya existía)
  return (
    <div className={`lt-aviso-zona ${className}`.trim()} role="status" aria-live="polite">
      {visible ? (
        <div
          className="lt-aviso"
          onPointerEnter={() => setParado(true)}
          onPointerLeave={() => setParado(false)}
          onFocus={() => setParado(true)}
          onBlur={() => setParado(false)}
        >
          {icono ? <span className="lt-aviso__icono">{icono}</span> : null}
          <p className="lt-aviso__texto">{children}</p>
          <button type="button" className="lt-aviso__cerrar" aria-label="Cerrar el aviso" onClick={() => cerrarRef.current?.()}>
            <Aspa size={14} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
