// 1.249 · El cierre de caja (Francisco, 13-12-2026, «Sí, constrúyela»; SPEC §249): al despedir al último cliente del día, el ticket del
// turno, en pergamino sobre caoba con su cabecera burdeos. Las cuentas y el bono son del servidor (`cafe_cierre`); aquí, los
// renglones caen uno a uno, el bono se estampa y sus granos suben contando a tu caja. Con movimiento reducido, todo de una vez.
import { useEffect, useRef, useState } from 'react';
import { EsquinasLaton } from '../../../components/ui/Artesanal';
import { GRANO, TAZA } from './cafeIconos';
import { CORONA, LLAMA } from './cafeIconosBarra';
import { PixelArt } from './PixelArt';
import { reduced, useCuenta } from './useCuenta';
import './cafeCierre.css';

const RENGLON_MS = 170;
const BONO_MS = 5 * RENGLON_MS + 250;

export function CierreTurno({ cierre, local, sfx = null, salida = null, onMejoras = null, onCerrar }) {
  // El bono ya está en tus granos: se enseña llegar, la primera vez
  const llega = cierre.nuevo && cierre.bono > 0;
  const [cobrado, setCobrado] = useState(() => !llega || reduced());
  const granos = useCuenta(cobrado ? local.granos : local.granos - cierre.bono);
  const raiz = useRef(null);
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  });
  useEffect(() => {
    const antes = document.activeElement;
    raiz.current?.focus({ preventScroll: true });
    sfx?.play('papel');
    return () => antes?.isConnected && antes.focus?.({ preventScroll: true });
  }, [sfx]);
  useEffect(() => {
    if (!llega) return undefined;
    const t = setTimeout(
      () => {
        setCobrado(true);
        sfx?.play('comprar');
      },
      reduced() ? 0 : BONO_MS,
    );
    return () => clearTimeout(t);
  }, [llega, sfx]);
  // Escape cierra solo el ticket, no el café (como «Mejoras del local»)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      cerrar.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const renglones = [
    { id: 'clientes', icono: TAZA, que: 'Clientes atendidos', cuanto: cierre.clientes },
    { id: 'racha', icono: LLAMA, que: 'Mejor racha', cuanto: cierre.racha > 1 ? `${cierre.racha} seguidos` : cierre.racha },
    { id: 'granos', icono: GRANO, que: 'Granos ganados', cuanto: `+${cierre.granos}` },
    { id: 'reputacion', icono: CORONA, que: 'Reputación ganada', cuanto: `+${cierre.reputacion}` },
  ];
  return (
    <div className="cf3-cierre" role="dialog" aria-modal="true" aria-labelledby="cf3-cierre-titulo" tabIndex={-1} ref={raiz} data-escape-local="open" data-cobrado={cobrado ? 'true' : undefined}>
      <div className="cf3-cierre__marco">
        <EsquinasLaton />
        <header className="cf3-cierre__cabeza">
          <h2 id="cf3-cierre-titulo">Cierre de caja</h2>
          <p>{local.nombre} · Turno completado</p>
          <button type="button" className="cf3-cierre__x" aria-label="Cerrar el ticket" onClick={onCerrar} data-atras>
            <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
              <path d="M0 0h2v1h1v1h1v1h1V2h1V1h1V0h2v2H8v1H7v1H6v1h1v1h1v1h1v2H7V8H6V7H5V6H4v1H3v1H2v1H0V7h1V6h1V5h1V4H2V3H1V2H0z" />
            </svg>
          </button>
        </header>
        <div className="cf3-cierre__ticket">
          <dl>
            {renglones.map((r, k) => (
              <div key={r.id} className="cf3-cierre__renglon" data-renglon={r.id} style={{ animationDelay: `${k * RENGLON_MS}ms` }}>
                <dt>
                  <PixelArt icono={r.icono} />
                  {r.que}
                </dt>
                <dd>{r.cuanto}</dd>
              </div>
            ))}
          </dl>
          <p className="cf3-cierre__bono" style={{ animationDelay: `${4 * RENGLON_MS}ms` }}>
            <span>Bono por turno</span>
            <strong>
              <PixelArt icono={GRANO} />+{cierre.bono} granos
            </strong>
          </p>
          <p className="cf3-cierre__caja" aria-label={`Tienes ${local.granos} granos`}>
            <span>En tu caja</span>
            <strong aria-hidden="true">
              <PixelArt icono={GRANO} />
              {granos}
              {llega && cobrado && <i className="cf3-cierre__sube">+{cierre.bono}</i>}
            </strong>
          </p>
        </div>
        <footer className="cf3-cierre__pie">
          {onMejoras && (
            <button type="button" className="cf3-cierre__btn" onClick={onMejoras}>
              Ver mejoras
            </button>
          )}
          <button type="button" className="cf3-cierre__btn cf3-cierre__btn--verde" onClick={salida?.ir ?? onCerrar}>
            {salida?.texto ?? 'Seguir en el café'}
          </button>
        </footer>
      </div>
    </div>
  );
}
