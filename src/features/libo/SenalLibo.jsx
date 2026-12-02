// 1.190 · Libo te lo señala (bloque 4 de docs/qa/app-intuitiva.md §8): al elegir algo en «¿Cómo hago…?», Libo te lleva (si
// está en otro sitio) y, cuando su control ya se ve, lo señala con el velo y su tarjeta, como en su guía: qué hacer en una frase
// y «La próxima vez: …», el camino de siempre. Vive encima de cualquier pantalla (se monta una vez, en App.jsx). Lo señalado se
// toca directamente; tocar fuera, «Entendido», Escape o Atrás la cierran. Si el control no aparece (no hay donde señalar, o has
// ido a otra parte), no sale nada.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useAtras } from '../../hooks/useAtras';
import { colocar } from './colocar';
import { ESPERA_SENAL, leer, quitarSenal, suscribir } from './senal';
import { poseUrl } from './poses';

/** Pasado este rato, se señala aunque algo tape el control (otra capa que no se va). */
const TAPADO_VALE = 4000;

const visible = (el) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};
// Lo que hay bajo el centro del control es él (no una pantalla de carga ni otra capa encima)
const destapado = (el) => {
  const r = el.getBoundingClientRect();
  const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
  const y = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
  const arriba = document.elementFromPoint(x, y);
  return Boolean(arriba && (el === arriba || el.contains(arriba)));
};
const buscar = (ancla, tapadoVale) => [...document.querySelectorAll(ancla)].find((el) => visible(el) && (tapadoVale || destapado(el))) ?? null;

export function SenalLibo() {
  const senal = useSyncExternalStore(suscribir, leer, () => null);
  // Lo hallado, de qué encargo es (uno nuevo no enseña el control del anterior)
  const [hallado, setHallado] = useState(null);

  // Esperar a que el control esté a la vista
  useEffect(() => {
    if (!senal) return undefined;
    let id = 0;
    // Se señala cuando el control lleva un momento quieto (la escena puede estar llegando: la fachada se acerca al entrar)
    let antes = null;
    let quieto = 0;
    const mirar = () => {
      const pasado = Date.now() - senal.desde;
      const hallado = buscar(senal.ancla, pasado > TAPADO_VALE);
      if (hallado) {
        if (!antes) hallado.scrollIntoView?.({ block: 'center', inline: 'center' });
        const r = hallado.getBoundingClientRect();
        const igual = antes && Math.abs(r.x - antes.x) < 1 && Math.abs(r.y - antes.y) < 1 && Math.abs(r.width - antes.width) < 1;
        antes = r;
        quieto = igual ? quieto + 1 : 0;
        if (quieto >= 2 || pasado > ESPERA_SENAL) {
          setHallado({ n: senal.n, el: hallado });
          return;
        }
      } else if (pasado > ESPERA_SENAL) {
        quitarSenal();
        return;
      }
      id = setTimeout(mirar, 150);
    };
    id = setTimeout(mirar, 60);
    return () => clearTimeout(id);
  }, [senal]);

  if (!senal || hallado?.n !== senal.n) return null;
  return createPortal(<Tarjeta key={senal.n} senal={senal} el={hallado.el} />, document.body);
}

function Tarjeta({ senal, el }) {
  const tarjeta = useRef(null);
  const principal = useRef(null);
  const [geo, setGeo] = useState(null);
  const cerrar = useCallback(() => quitarSenal(), []);
  useAtras(true, cerrar);

  const medir = useCallback(() => {
    if (!el.isConnected) {
      quitarSenal();
      return;
    }
    const r = el.getBoundingClientRect();
    const caja = { w: innerWidth, h: innerHeight };
    const objetivo = { x: r.left, y: r.top, w: r.width, h: r.height };
    const t = { w: Math.min(340, tarjeta.current?.offsetWidth || 340), h: tarjeta.current?.offsetHeight || 200 };
    const n = { objetivo, sitio: colocar(caja, objetivo, t) };
    setGeo((g) => (JSON.stringify(g) === JSON.stringify(n) ? g : n));
  }, [el]);

  useLayoutEffect(() => {
    medir();
    const ro = new ResizeObserver(medir);
    if (tarjeta.current) ro.observe(tarjeta.current);
    ro.observe(el);
    window.addEventListener('resize', medir);
    window.addEventListener('scroll', medir, { capture: true, passive: true });
    // La escena puede estar llegando (la fachada se acerca al entrar): mientras se ve, se vuelve a medir cada poco (si nada
    // cambia, no se repinta)
    const id = setInterval(medir, 250);
    return () => {
      clearInterval(id);
      ro.disconnect();
      window.removeEventListener('resize', medir);
      window.removeEventListener('scroll', medir, { capture: true });
    };
  }, [medir, el]);

  const colocada = Boolean(geo);
  useEffect(() => {
    if (colocada) principal.current?.focus({ preventScroll: true });
  }, [colocada]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      cerrar();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [cerrar]);

  // Tocar lo señalado lo usa (un campo se enfoca); tocar fuera solo cierra
  const alTocar = (e) => {
    if (tarjeta.current?.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    const o = geo?.objetivo;
    const dentro = o && e.clientX >= o.x - 6 && e.clientX <= o.x + o.w + 6 && e.clientY >= o.y - 6 && e.clientY <= o.y + o.h + 6;
    cerrar();
    if (!dentro) return;
    const campo = el.matches('input, textarea') ? el : el.querySelector('input, textarea');
    if (campo) campo.focus();
    else el.click();
  };

  const o = geo?.objetivo;
  const s = geo?.sitio;
  return (
    <div className="libo-guia libo-senal" data-escape-local="open" data-no-room-swipe data-sin-toque onClick={alTocar}>
      {o && <span className="libo-guia__hueco" style={{ left: o.x - 6, top: o.y - 6, width: o.w + 12, height: o.h + 12 }} aria-hidden="true" />}
      <section
        ref={tarjeta}
        className="libo-tarjeta"
        data-paso="senal"
        data-lado={s && !s.arriba ? 'abajo' : 'arriba'}
        data-gato={s && !s.arriba && s.flecha > s.ancho / 2 ? 'izquierda' : undefined}
        style={s ? { left: s.x, top: s.y, width: s.ancho, '--flecha': `${s.flecha ?? -100}px` } : { visibility: 'hidden' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="libo-senal-t"
        aria-describedby="libo-senal-d"
      >
        {!(s && s.y < 66) && <img className="libo-tarjeta__gato" src={poseUrl(senal.otra ? 'saluda' : 'camina')} alt="" aria-hidden="true" draggable="false" />}
        <h2 id="libo-senal-t">
          <svg className="libo-corazon" viewBox="0 0 7 6" aria-hidden="true" shapeRendering="crispEdges">
            <path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" />
          </svg>
          {senal.titulo}
        </h2>
        <p id="libo-senal-d">{senal.texto}</p>
        {senal.camino && (
          <p className="libo-senal__camino">
            La próxima vez: <b>{senal.camino}</b>
          </p>
        )}
        <div className="libo-tarjeta__acciones">
          <button ref={principal} type="button" className="libo-btn libo-btn--principal" onClick={cerrar}>
            Entendido
          </button>
          {senal.otra && (
            <button
              type="button"
              className="libo-btn libo-btn--leve"
              onClick={() => {
                const otra = senal.otra;
                cerrar();
                otra();
              }}
            >
              Otra cosa
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
