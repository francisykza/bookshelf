// La cápsula de una divisa (Design System, Fase 1): arriba a la derecha de la escena, con su dibujo y la cifra en la letra de
// píxel. Es la única pieza redonda del sistema (cápsula). Al tocarla, una nota de una línea debajo: cómo se gana y dónde se gasta
// (`divisas.js`). La nota se cierra al volver a tocar, al tocar fuera, con Escape o con el Atrás del móvil.
//   divisa: libocoins, granos, reputacion, fichas, garbanzos, sellos, plumas
//   enEsquina: true (por defecto) la coloca en la esquina de la escena que la contiene (posición absoluta, capa del HUD)
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { useAtras } from '../../hooks/useAtras.js';
import { divisa as datosDe, etiquetaCantidad, formatoCantidad } from './divisas.js';
import { Pixeles } from './Pixeles.jsx';

export function CurrencyPill({ divisa = 'libocoins', cantidad = 0, enEsquina = true, className = '' }) {
  const d = datosDe(divisa);
  const [abierta, setAbierta] = useState(false);
  const raiz = useRef(null);
  const id = useId();
  useAtras(abierta, () => setAbierta(false));

  useEffect(() => {
    if (!abierta) return undefined;
    const fuera = (e) => {
      if (!raiz.current?.contains(e.target)) setAbierta(false);
    };
    // Escape cierra la nota y nada más: se atiende antes que nadie (en `window`, al capturar) y no sigue, porque las escenas
    // escuchan Escape en el documento para salir (el almacén, el casino, la sala de lectura…)
    const tecla = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      e.preventDefault();
      setAbierta(false);
    };
    document.addEventListener('pointerdown', fuera, true);
    window.addEventListener('keydown', tecla, true);
    return () => {
      document.removeEventListener('pointerdown', fuera, true);
      window.removeEventListener('keydown', tecla, true);
    };
  }, [abierta]);

  return (
    // data-escape-local: con la nota abierta, Escape la cierra a ella y no al panel que la contiene (PanelShell)
    <div ref={raiz} className={`lt-divisa lt-divisa--${d.id}${enEsquina ? ' lt-divisa--esquina' : ''} ${className}`.trim()} data-escape-local={abierta ? 'open' : undefined}>
      <button
        type="button"
        className="lt-divisa__capsula"
        aria-expanded={abierta}
        aria-controls={`${id}-nota`}
        aria-describedby={abierta ? `${id}-nota` : undefined}
        aria-label={etiquetaCantidad(d.id, cantidad)}
        onClick={() => setAbierta((v) => !v)}
      >
        <Pixeles icono={d.icono} size={26} className="lt-divisa__dibujo" />
        <span className="lt-divisa__cifra" aria-hidden="true">
          {/* El punto de PuertoPixel deja un hueco ancho detrás («1. 240»): va aparte, con el espacio recortado (ui.css) */}
          {formatoCantidad(cantidad)
            .split('.')
            .map((grupo, i) => (
              <Fragment key={i}>
                {i > 0 && <span className="lt-divisa__punto">.</span>}
                {grupo}
              </Fragment>
            ))}
        </span>
      </button>
      <p id={`${id}-nota`} className="lt-divisa__nota" role="note" hidden={!abierta}>
        <strong>{d.titulo}.</strong> {d.explica}
      </p>
    </div>
  );
}
