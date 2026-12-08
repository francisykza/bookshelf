// 1.226 · Una miniatura de la galería, de cerca y girándola (Francisco, 8-12-2026: «añadas una opción para que si pulsas la
// miniatura en cuestión o expositor puedas ver la miniatura, poder girar facilmente las miniaturas, ya que hay varias colocadas de
// manera que no se realzan del todo»). Al tocar una miniatura en su peana, la cámara se acerca a ella (interior3d.js, `miniatura`):
// arrastrando, la cámara da la vuelta alrededor para verla por todos lados; con los dos botones, la miniatura gira en su peana
// (un cuarto de vuelta; la torre del dragón, que es alargada, media) y se queda así guardada en tu piso (`giros`, galeriaMuseo.js).
// En una visita solo se mira. Atrás, la × o Escape vuelven a donde estabas.
import { useEffect, useRef, useState } from 'react';
import { playUiSound } from '../../audio/uiSounds';
import { useAtras } from '../../hooks/useAtras';
import { UNICAS, enGaleria, girosPosibles, nombreDeSitio } from '../edificio/galeriaMuseo';
import { PIEZAS_MINIATURA, faseDe, serieDe } from '../edificio/miniatura';
import './miniatura-escena.css';

/** Radianes que gira la cámara por píxel arrastrado. */
const POR_PX = 0.007;

/** Cómo va la miniatura del sitio `serie`: «Pieza única», «Completa: 6 de 6 piezas» o «3 de 6 piezas». */
function estadoDe(serie) {
  if (UNICAS[serie]) return 'Pieza única';
  const fase = faseDe(enGaleria().find((id) => serieDe(id) === serie)) || 0;
  return fase >= PIEZAS_MINIATURA ? `Completa: ${PIEZAS_MINIATURA} de ${PIEZAS_MINIATURA} piezas` : `${fase} de ${PIEZAS_MINIATURA} piezas`;
}

/**
 * `apiRef`: la escena (su `miniatura`); `serie`: la que se mira (null, cerrada); `de`: en una visita, el nombre de quien vive allí
 * (sin girarla); `onGirar(serie, hacia)`: la gira en tu piso y la guarda (devuelve una promesa); `onCerrar`.
 */
export function MiniaturaEscena({ apiRef, serie, de = null, onGirar = null, onCerrar }) {
  const [ocupado, setOcupado] = useState(false);
  // La serie en la que ya se ha arrastrado (la indicación se va)
  const [movidaEn, setMovidaEn] = useState(null);
  const movida = movidaEn === serie;
  const arrastre = useRef(null);
  const cerrando = useRef(false);

  useEffect(() => {
    if (!serie) return undefined;
    cerrando.current = false;
    playUiSound('panel-open');
    apiRef.current?.miniatura?.acercar(serie);
    return undefined;
  }, [serie, apiRef]);

  const cerrar = async () => {
    if (cerrando.current) return;
    cerrando.current = true;
    playUiSound('panel-close');
    onCerrar();
    await apiRef.current?.miniatura?.alejar();
  };
  const cerrarRef = useRef(cerrar);
  useEffect(() => {
    cerrarRef.current = cerrar;
  });
  useAtras(Boolean(serie), () => cerrarRef.current());

  const orbitar = (da) => {
    apiRef.current?.miniatura?.orbitar(da);
    setMovidaEn(serie);
  };
  const girar = async (hacia) => {
    if (ocupado || !onGirar) return;
    setOcupado(true);
    playUiSound('ui-press');
    try {
      await onGirar(serie, hacia);
    } finally {
      setOcupado(false);
    }
  };
  const girarRef = useRef(girar);
  useEffect(() => {
    girarRef.current = girar;
  });
  useEffect(() => {
    if (!serie) return undefined;
    const tecla = (e) => {
      if (e.key === 'Escape') cerrarRef.current();
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        // Las flechas mueven la cámara; con Mayúsculas, giran la miniatura
        e.preventDefault();
        const hacia = e.key === 'ArrowLeft' ? -1 : 1;
        if (e.shiftKey) girarRef.current(hacia);
        else orbitar(hacia * 0.18);
      }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  if (!serie) return null;
  const nombre = nombreDeSitio(serie);
  const media = girosPosibles(serie).length === 1;
  const alBajar = (e) => {
    arrastre.current = { id: e.pointerId, x: e.clientX };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const alMover = (e) => {
    const a = arrastre.current;
    if (!a || a.id !== e.pointerId) return;
    const dx = e.clientX - a.x;
    a.x = e.clientX;
    if (dx) orbitar(-dx * POR_PX);
  };
  const alSoltar = (e) => {
    if (arrastre.current?.id === e.pointerId) arrastre.current = null;
  };

  return (
    <section className="mne-capa" role="dialog" aria-modal="true" aria-label={`${nombre}, de cerca`} data-serie={serie} data-escape-local="open">
      <header className="mne-banda">
        <div>
          <p className="mne-banda__de">{de ? `En la galería de ${de}` : 'En tu galería'}</p>
          <h2 className="mne-banda__nombre">{nombre}</h2>
          <p className="mne-banda__estado">{estadoDe(serie)}</p>
        </div>
        <button type="button" className="mne-x" onClick={cerrar} aria-label="Cerrar (volver a la galería)">
          ×
        </button>
      </header>
      <div
        className="mne-toque"
        tabIndex={0}
        role="application"
        aria-label={`${nombre}. Arrastra a los lados (o usa las flechas) para verla por todos lados`}
        onPointerDown={alBajar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
      />
      <p className="mne-indica" data-movida={movida || undefined} aria-hidden="true">
        <span className="mne-indica__mano">⟷</span> Arrastra para verla por todos lados
      </p>
      <div className="mne-pie">
        {onGirar ? (
          <>
            <div className="mne-botones" data-una={media || undefined}>
              {media ? (
                <button type="button" className="mne-girar" disabled={ocupado} onClick={() => girar(1)}>
                  <i aria-hidden="true">⟳</i>
                  Darle la vuelta
                </button>
              ) : (
                <>
                  <button type="button" className="mne-girar" disabled={ocupado} onClick={() => girar(-1)} aria-label="Girarla a la izquierda">
                    <i aria-hidden="true">⟲</i>
                    Girar
                  </button>
                  <button type="button" className="mne-girar" disabled={ocupado} onClick={() => girar(1)} aria-label="Girarla a la derecha">
                    Girar
                    <i aria-hidden="true">⟳</i>
                  </button>
                </>
              )}
            </div>
            <p className="mne-nota">Se queda girada en su peana, también cuando te visitan.</p>
          </>
        ) : (
          <p className="mne-nota">Así la tiene {de} en su galería.</p>
        )}
      </div>
    </section>
  );
}
