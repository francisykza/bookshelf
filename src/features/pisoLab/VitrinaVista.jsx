// 1.172 · Tus miniaturas de cerca (docs/qa/miniaturas-cola.md §6; Francisco, 29-11-2026: «Vitrina que las enseña»). Al tocar una
// vitrina de miniaturas en tu piso (o en el de quien visitas), una nota de papel las enseña una a una, en grande: su nombre, cómo
// va y, si aún no ha llegado, cuándo llega. Las flechas (y las teclas de flecha) pasan de una a otra; Atrás o la × la cierran.
// 1.226 · Y se gira (Francisco, 8-12-2026: «si pulsas la miniatura en cuestión o expositor puedas ver la miniatura»): arrastrando
// sobre la peana o con ⟲ y ⟳ (las teclas, con Mayúsculas), de cuarto en cuarto de vuelta. Solo se mira: no cambia la vitrina.
import { useEffect, useMemo, useRef, useState } from 'react';
import { playUiSound } from '../../audio/uiSounds';
import { useAtras } from '../../hooks/useAtras';
import { CATALOG } from '../edificio/catalog';
import { COLA, faseDe, PIEZAS_MINIATURA, serieDe } from '../edificio/miniatura';
import { renderThumb } from '../edificio/render';
import { enVitrina } from '../edificio/vitrinaMiniaturas';
import './vitrina-vista.css';

// 1.226 · Los dibujos girados ya hechos (id|giro → imagen): son siempre iguales
const GIRADOS = new Map();

/** El dibujo de la miniatura sin el margen vacío, en grande (a doble densidad: se ve a 200 px), ampliado a píxeles enteros hasta llenar `lado`. */
function dibujo(id, lado = 400, rot = 0) {
  const src = renderThumb(id, 0, 400, null, 400, rot);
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

/** `de`: el nombre de quien vive en el piso, en una visita (sin él, son las tuyas); `serie`: la que se enseña primero; `onCerrar`. */
export function VitrinaVista({ de = null, serie = null, onCerrar }) {
  const [k, setK] = useState(() => Math.max(0, COLA.findIndex((c) => c.serie === serie)));
  const fichas = useMemo(() => {
    const tiene = enVitrina();
    return COLA.map((c, i) => {
      const id = tiene.find((x) => serieDe(x) === c.serie) ?? null;
      const fase = id ? faseDe(id) : 0;
      const nombre = CATALOG.find((x) => x.serie === c.serie && x.miniatura === PIEZAS_MINIATURA)?.nombre ?? c.nombre;
      const antes = COLA[i - 1];
      const estado = !id
        ? i === 0
          ? 'Llega con las Plumas de las misiones del día.'
          : `Llega con las Plumas, cuando ${de ? 'acabe' : 'acabes'} ${antes.el}.`
        : fase >= PIEZAS_MINIATURA
          ? c.acabada === 'acabado'
            ? 'Acabado'
            : 'Acabada'
          : `Pieza ${fase} de ${PIEZAS_MINIATURA}`;
      let src = null;
      if (id) {
        try {
          src = dibujo(id);
        } catch {
          src = null;
        }
      }
      return { serie: c.serie, id, nombre, estado, src };
    });
  }, [de]);
  const ficha = fichas[k];
  const ir = (d) => {
    setK((v) => (v + d + fichas.length) % fichas.length);
    setGiro(0);
    playUiSound('ui-press');
  };
  // 1.226 · Girada en cuartos de vuelta (a la derecha, +1); cada dibujo girado se hace una vez
  const [giro, setGiro] = useState(0);
  const src = useMemo(() => {
    if (!ficha.id || !giro) return ficha.src;
    const clave = `${ficha.id}|${giro}`;
    if (!GIRADOS.has(clave)) {
      try {
        GIRADOS.set(clave, dibujo(ficha.id, 400, giro));
      } catch {
        GIRADOS.set(clave, ficha.src);
      }
    }
    return GIRADOS.get(clave);
  }, [ficha, giro]);
  const girar = (d) => {
    if (!ficha.id) return;
    setGiro((g) => (g + d + 4) % 4);
    playUiSound('ui-press');
  };
  const arrastre = useRef(null);
  const alBajar = (e) => {
    if (!ficha.id) return;
    arrastre.current = { id: e.pointerId, x: e.clientX };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const alMover = (e) => {
    const a = arrastre.current;
    if (!a || a.id !== e.pointerId || Math.abs(e.clientX - a.x) < 36) return;
    girar(e.clientX > a.x ? 1 : -1);
    a.x = e.clientX;
  };
  const alSoltar = (e) => {
    if (arrastre.current?.id === e.pointerId) arrastre.current = null;
  };
  useAtras(true, onCerrar);
  useEffect(() => {
    playUiSound('panel-open');
  }, []);
  useEffect(() => {
    const tecla = (e) => {
      if (e.key === 'Escape') onCerrar();
      else if (e.key === 'ArrowLeft') (e.shiftKey ? girar : ir)(-1);
      else if (e.key === 'ArrowRight') (e.shiftKey ? girar : ir)(1);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });
  const titulo = de ? `Las miniaturas de ${de}` : 'Tus miniaturas';
  return (
    <div className="vitrina-vista__velo" onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <section className="vitrina-vista__nota" role="dialog" aria-modal="true" aria-label={titulo} data-serie={ficha.serie} data-escape-local="open">
        <button type="button" className="vitrina-vista__x" onClick={onCerrar} aria-label="Cerrar">
          ×
        </button>
        <p className="vitrina-vista__titulo">{titulo}</p>
        <div className="vitrina-vista__escena">
          <button type="button" className="vitrina-vista__flecha" onClick={() => ir(-1)} aria-label="La anterior">
            ‹
          </button>
          <div className="vitrina-vista__peana" data-tapada={ficha.id ? 'no' : 'si'} data-giro={giro} onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar}>
            {src ? <img src={src} alt="" width={200} height={200} draggable={false} /> : <span className="vitrina-vista__pano" aria-hidden="true" />}
          </div>
          <button type="button" className="vitrina-vista__flecha" onClick={() => ir(1)} aria-label="La siguiente">
            ›
          </button>
        </div>
        <h2 className="vitrina-vista__nombre" aria-live="polite">
          {ficha.nombre}
        </h2>
        <p className="vitrina-vista__estado">{ficha.estado}</p>
        {ficha.id ? (
          <div className="vitrina-vista__giro" role="group" aria-label="Girarla">
            <button type="button" onClick={() => girar(-1)} aria-label="Girarla a la izquierda">
              ⟲
            </button>
            <span>Arrastra para girarla</span>
            <button type="button" onClick={() => girar(1)} aria-label="Girarla a la derecha">
              ⟳
            </button>
          </div>
        ) : null}
        <div className="vitrina-vista__puntos" aria-hidden="true">
          {fichas.map((f, i) => (
            <span key={f.serie} data-activo={i === k ? 'si' : 'no'} />
          ))}
        </div>
      </section>
    </div>
  );
}
