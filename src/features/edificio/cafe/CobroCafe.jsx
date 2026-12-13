// 1.247 · El cobro, por pasos (Francisco, 13-12-2026; SPEC §247): las estrellas saltan una a una (150 ms entre ellas), la barra
// de reputación se llena y los granos se cuentan con su desglose (la taza, el libro, la comida, el tueste, los gestos al punto y la
// buena mano). Un toque lo salta; con movimiento reducido sale todo de una vez. Las cifras son las del servidor.
import { useEffect, useState } from 'react';
import { progresoNivel } from './cafeCatalogo';
import { tiemposCobro } from './cafeRitmo';
import { GRANO } from './cafeIconos';
import { CORONA } from './cafeIconosBarra';
import { PixelArt } from './PixelArt';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const LINEA_MS = 160;
const CUENTA_MS = 600;
const TITULO = { 1: 'Servido', 2: '¡Muy rico!', 3: '¡Perfecto!' };

/** El tiempo del cobro en ms (Infinity: todo a la vista). */
function useTiempo(fin) {
  const [t, setT] = useState(() => (reduced() ? Infinity : 0));
  const parado = t >= fin;
  useEffect(() => {
    if (parado) return undefined;
    let id = 0;
    let t0 = null;
    const paso = (now) => {
      t0 ??= now;
      setT((v) => (v === Infinity ? v : now - t0));
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [parado]);
  return [t, () => setT(Infinity)];
}

/**
 * `dado`: lo que ha pagado el servidor; `lineas`: el desglose de los granos ([{ id, texto }]); `antes`: { nivel, reputacion } al
 * llegar el cliente; `children`: lo que va entre las estrellas y los granos (el repaso, lo del influencer…).
 */
export function CobroCafe({ dado, estrellas, lineas, antes, children }) {
  const cuando = tiemposCobro(estrellas);
  const fin = cuando.granos + Math.max(CUENTA_MS, lineas.length * LINEA_MS) + 50;
  const [t, saltar] = useTiempo(fin);
  const granos = Math.round(dado.granos * Math.min(1, Math.max(0, (t - cuando.granos) / CUENTA_MS)));
  const a = progresoNivel(antes.nivel, antes.reputacion);
  const b = progresoNivel(antes.nivel, antes.reputacion + dado.reputacion);
  const p = t >= cuando.barra ? b : a;
  return (
    // Tocar el resultado lo enseña entero (no hace falta para seguir: «Hasta luego» está siempre)
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div className="cf3-resultado" data-cobro={t >= fin ? 'listo' : 'contando'} onClick={saltar}>
      <p className="cf3-cobro__titulo" data-estrellas={estrellas}>
        {TITULO[estrellas] ?? TITULO[1]}
      </p>
      <span className="cf3-estrellas cf3-estrellas--cobro" data-estrellas={estrellas} role="img" aria-label={`${estrellas} de 3 estrellas`}>
        {[1, 2, 3].map((k) => (
          <span key={k} className="cf3-estrella" data-llena={k <= estrellas && t >= cuando.estrella(k - 1) ? 'true' : undefined} aria-hidden="true" />
        ))}
      </span>
      {children}
      <div className="cf3-repu" aria-hidden="true">
        <span className="cf3-repu__barra">
          <span className="cf3-repu__lleno" style={{ width: `${Math.round(p.hecho * 100)}%` }} />
        </span>
      </div>
      <p className="cf3-dado" aria-label={`Has ganado ${dado.granos} granos y ${dado.reputacion} de reputación`}>
        <span className="cf3-dado__ficha cf3-dado__ficha--total">
          <PixelArt icono={GRANO} />+{granos} granos
        </span>
        {lineas.map(
          (l, k) =>
            t >= cuando.granos + k * LINEA_MS && (
              <span key={l.id} className={`cf3-dado__ficha cf3-dado__ficha--linea cf3-dado__ficha--${l.id}`}>
                {l.texto}
              </span>
            ),
        )}
        <span className="cf3-dado__ficha cf3-dado__ficha--rep">
          <PixelArt icono={CORONA} />+{dado.reputacion} reputación
        </span>
      </p>
    </div>
  );
}
