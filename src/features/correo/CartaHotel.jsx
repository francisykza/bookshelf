import { useEffect, useRef, useState } from 'react';
import { Libocoin } from '../../ui/Libocoin';
import './cartaHotel.css';
export default function CartaHotel({ correo, alias, irHotel }) {
  const dialog = useRef(null),
    viaje = useRef(null);
  const [viajando, salir] = useState(false);
  const { total, texto } = correo.hotel;
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => {
      clearTimeout(viaje.current);
      el.close();
    };
  }, []);
  function ir() {
    if (viaje.current !== null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return irHotel();
    salir(true);
    viaje.current = setTimeout(irHotel, 480);
  }
  return (
    <dialog
      ref={dialog}
      data-escape-local="open"
      className="carta343"
      aria-label="Carta del Gran Hotel"
      data-viaje={viajando}
      onCancel={(e) => {
        e.preventDefault();
        correo.cerrar();
      }}
    >
      <div className="sobre343">
        <article>
          <header>Gran Hotel del Puerto</header>
          <h2>{alias ? 'Para ' + alias : 'Para ti'}</h2>
          {total ? (
            <>
              <p>
                {texto}
                <br />
                Tu recompensa te espera en recepción.
              </p>
              <strong>
                <Libocoin size={27} />
                {total} Libocoins
              </strong>
            </>
          ) : (
            <p>Ya no quedan recompensas por cobrar esta semana.</p>
          )}
          <button type="button" onClick={ir} disabled={viajando}>
            Ir a recepción
          </button>
          <button type="button" onClick={correo.cerrar}>
            Más tarde
          </button>
        </article>
        <span aria-hidden="true" className="lacre343">
          <svg viewBox="0 0 32 32" width="30" fill="#ffdb83">
            <path d="M2 19l10 3h18l-7 5H9zM15 5v15H5zm2 3 10 12H17z" />
          </svg>
        </span>
        <button type="button" aria-label="Volver al piso" onClick={correo.cerrar}>
          ×
        </button>
      </div>
    </dialog>
  );
}
