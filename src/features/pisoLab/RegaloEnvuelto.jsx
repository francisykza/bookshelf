// 1.166 · El regalo envuelto en tu habitación (docs/qa/comunidad-amigos.md, bloque 1; Francisco, 28-11-2026: «que luego se vea
// el regalo [...] en la habitación de la otra persona envuelto y que le des y salga el objeto»). Lo que te regalan ya es tuyo
// (está en tu inventario); hasta que lo abres, espera envuelto en el suelo junto a tu puerta. Al tocarlo, una nota de papel lo
// desenvuelve (la caja tiembla, el papel se rasga, salta el lazo y sale el mueble) y el servidor lo da por abierto. Con
// movimiento reducido, directo al mueble. La caja sigue a la puerta al girar, como la de regalar en una visita (VisitaPiso).
import { useEffect, useMemo, useRef, useState } from 'react';
import { playUiSound } from '../../audio/uiSounds';
import { useAtras } from '../../hooks/useAtras';
import { CATALOG } from '../edificio/catalog';
import { renderThumb } from '../edificio/render';
import { abrirRegalo, regalosPorAbrir } from '../edificio/service';
import './regalo-envuelto.css';

const MARGEN = 30;
const ARRIBA = 76;
const ABAJO = 180; // Libo y su moneda, en la esquina de abajo, y la barra del piso
const nombreDe = (id) => CATALOG.find((c) => c.id === id)?.nombre ?? 'Un mueble';
const reducido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ESPERA = { temblar: 520, rasgar: 640 };

/** La caja envuelta de píxel: papel verde con lunares, cinta dorada y lazo. */
export function CajaEnvuelta() {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <rect x="2" y="6" width="12" height="9" fill="#4f7a4a" />
      <rect x="2" y="14" width="12" height="1" fill="#35563a" />
      <rect x="4" y="8" width="1" height="1" fill="#a9c79a" />
      <rect x="10" y="11" width="1" height="1" fill="#a9c79a" />
      <rect x="4" y="12" width="1" height="1" fill="#a9c79a" />
      <rect x="11" y="8" width="1" height="1" fill="#a9c79a" />
      <rect x="1" y="4" width="14" height="3" fill="#6b9a5e" />
      <rect x="1" y="6" width="14" height="1" fill="#3f6440" />
      <rect x="7" y="4" width="2" height="11" fill="#e6c25c" />
      <rect x="1" y="5" width="14" height="1" fill="#e6c25c" />
      <rect x="4" y="1" width="3" height="3" fill="#e6c25c" />
      <rect x="9" y="1" width="3" height="3" fill="#e6c25c" />
      <rect x="5" y="2" width="1" height="1" fill="#b98d2c" />
      <rect x="10" y="2" width="1" height="1" fill="#b98d2c" />
      <rect x="7" y="3" width="2" height="1" fill="#b98d2c" />
    </svg>
  );
}

/**
 * El dibujo del mueble, sin el margen vacío de la miniatura y ampliado a píxeles enteros hasta llenar `lado` (los muebles
 * pequeños, como el puf, se quedaban en un rincón diminuto).
 */
function dibujoLleno(id, acabado, lado = 96) {
  const src = renderThumb(id, 0, 96, acabado);
  const ctx = src.getContext('2d');
  const { data, width, height } = ctx.getImageData(0, 0, src.width, src.height);
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return src.toDataURL();
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const k = Math.max(1, Math.floor(lado / Math.max(w, h)));
  const out = document.createElement('canvas');
  out.width = lado;
  out.height = lado;
  const o = out.getContext('2d');
  o.imageSmoothingEnabled = false;
  o.drawImage(src, x0, y0, w, h, Math.round((lado - w * k) / 2), Math.round((lado - h * k) / 2), w * k, h * k);
  return out.toDataURL();
}

/** El mueble que sale de la caja (su dibujo de la tienda, llenando 96 px). */
function Mueble({ id, acabado }) {
  const src = useMemo(() => {
    try {
      return dibujoLleno(id, acabado);
    } catch {
      return null;
    }
  }, [id, acabado]);
  return src ? <img className="regalo-env__mueble" src={src} alt="" width={96} height={96} /> : <span className="regalo-env__mueble" aria-hidden="true" />;
}

/**
 * `apiRef`: la escena de tu piso (doorAnchors, onFrame); `listo`: ya dibujada; `oculto`: con algo abierto encima;
 * `onDecorar`: abrir Decorar para colocarlo.
 */
export function RegaloEnvuelto({ apiRef, listo, oculto = false, onDecorar }) {
  const [envueltos, setEnvueltos] = useState([]);
  const [abierto, setAbierto] = useState(null);
  const [fase, setFase] = useState('cerrado');
  const [error, setError] = useState('');
  const cajaRef = useRef(null);
  const timers = useRef([]);

  useEffect(() => {
    if (!listo) return undefined;
    let vivo = true;
    regalosPorAbrir().then((l) => vivo && setEnvueltos(l), () => {});
    return () => {
      vivo = false;
    };
  }, [listo]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const primero = envueltos[0] ?? null;
  const conCaja = Boolean(listo && primero && !oculto);

  // La caja sigue a tu puerta al girar, sin pasar por React; si la puerta queda fuera, espera en el borde más cercano
  useEffect(() => {
    if (!conCaja) return undefined;
    const api = apiRef.current;
    if (!api?.doorAnchors) return undefined;
    const place = () => {
      const el = cajaRef.current;
      const at = apiRef.current?.doorAnchors();
      if (!el || !at) return;
      const p = at.regalo;
      // Entera dentro de la pantalla (con su etiqueta) y por encima de la esquina de Libo y de la barra de abajo: en el borde,
      // en el suelo, por encima de Libo (antes esperaba abajo, debajo de Libo, y la etiqueta se salía por el lado). La etiqueta
      // es más ancha que la caja: cuenta la más ancha de las dos
      const ancho = Math.max(el.offsetWidth, el.lastElementChild?.offsetWidth ?? 0);
      const mitad = Math.max(MARGEN, Math.ceil(ancho / 2) + 8);
      const x = p.delante ? p.x : p.x < at.width / 2 ? at.width - mitad : mitad;
      const y = p.delante ? p.y : at.height * 0.6;
      const cx = Math.round(Math.max(mitad, Math.min(at.width - mitad, x)));
      const cy = Math.round(Math.max(ARRIBA, Math.min(at.height - ABAJO, y)));
      el.dataset.borde = cx !== Math.round(x) || cy !== Math.round(y) || !p.delante ? 'si' : 'no';
      el.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
      el.hidden = at.cerca;
    };
    place();
    api.onFrame(place, 'regalo-envuelto');
    return () => api.onFrame(null, 'regalo-envuelto');
  }, [conCaja, apiRef]);

  const despues = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  const abrir = () => {
    if (!primero) return;
    setError('');
    setAbierto(primero);
    playUiSound('panel-open');
    // El servidor lo da por abierto ya; si falla, se dice y el regalo sigue envuelto
    abrirRegalo(primero.id).then(
      (quedan) => setEnvueltos(quedan),
      (e) => {
        setError(e?.message || 'No se ha podido abrir ahora mismo.');
        setFase('cerrado');
      },
    );
    if (reducido()) {
      setFase('abierto');
      return;
    }
    setFase('temblar');
    despues(ESPERA.temblar, () => {
      setFase('rasgar');
      playUiSound('panel-close');
    });
    despues(ESPERA.temblar + ESPERA.rasgar, () => setFase('abierto'));
  };
  const cerrar = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setAbierto(null);
    setFase('cerrado');
    setError('');
  };
  useAtras(Boolean(abierto), cerrar);
  useEffect(() => {
    if (!abierto) return undefined;
    const tecla = (e) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  const quedan = envueltos.length;
  return (
    <>
      {conCaja && !abierto && (
        <button ref={cajaRef} type="button" className="regalo-env__caja" aria-label={`Abrir el regalo de ${primero.alias}${quedan > 1 ? ` (tienes ${quedan})` : ''}`} onClick={abrir}>
          <CajaEnvuelta />
          <span className="regalo-env__etiqueta" aria-hidden="true">
            {quedan > 1 ? `${quedan} regalos` : 'Un regalo'}
          </span>
        </button>
      )}
      {abierto && (
        <div className="regalo-env__velo" onClick={(e) => e.target === e.currentTarget && fase === 'abierto' && cerrar()}>
          <section className="regalo-env__nota" role="dialog" aria-modal="true" aria-label={`Un regalo de ${abierto.alias}`} data-fase={fase}>
            <button type="button" className="regalo-env__x" onClick={cerrar} aria-label="Cerrar">
              ×
            </button>
            <p className="regalo-env__de">
              Un regalo de <b>{abierto.alias}</b>
            </p>
            <div className="regalo-env__escena" aria-hidden="true">
              <span className="regalo-env__brillo" />
              <Mueble id={abierto.mueble} acabado={abierto.acabado} />
              <span className="regalo-env__envoltorio">
                <CajaEnvuelta />
              </span>
              {['a', 'b', 'c', 'd', 'e'].map((k) => (
                <span key={k} className={`regalo-env__trozo regalo-env__trozo--${k}`} />
              ))}
              <span className="regalo-env__lazo" />
            </div>
            {error ? (
              <p className="regalo-env__error" role="alert">
                {error}
              </p>
            ) : (
              <div className="regalo-env__texto" role="status">
                {fase === 'abierto' ? (
                  <>
                    <h3>{nombreDe(abierto.mueble)}</h3>
                    <p>Ya está en tu inventario. Colócalo en Decorar cuando quieras.</p>
                  </>
                ) : (
                  <p>Abriéndolo…</p>
                )}
              </div>
            )}
            {fase === 'abierto' && !error && (
              <div className="regalo-env__botones">
                {onDecorar && (
                  <button
                    type="button"
                    className="px-btn regalo-env__decorar"
                    onClick={() => {
                      cerrar();
                      onDecorar();
                    }}
                  >
                    Colocarlo
                  </button>
                )}
                <button type="button" className="px-btn" onClick={cerrar}>
                  {quedan > 0 ? `Seguir (${quedan} más)` : 'Gracias'}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
