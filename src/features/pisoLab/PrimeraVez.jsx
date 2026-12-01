// 1.184 · La primera vez en tu piso (docs/qa/app-intuitiva.md §6; Francisco, 1-12-2026, «Sí, así» a la maqueta):
// · PistaMirar: «Arrastra para mirar alrededor» (y «Toca el suelo para ir andando»), una nota pequeña sobre el suelo, solo la
//   primera vez en este dispositivo y hasta que mires alrededor o vayas andando. No tapa nada: los toques la atraviesan.
// · AvisoEjemplos: en la estantería, mientras queden libros de ejemplo, «Son libros de ejemplo» con «Empezar con los míos» y
//   «Dejarlos por ahora».
// · HojaEmpezar: lo que hace «Empezar con los míos» (quita los de ejemplo y sus lecturas, nunca nada tuyo) y adónde lleva.
import { useEffect, useRef, useState } from 'react';
import { useAtras } from '../../hooks/useAtras';
import { dejarEjemplos } from '../../domain/ejemplos';
import '../libo/libo.css';
import './primeraVez.css';

export const PISTA_KEY = 'bookshelf:pista-mirar';
const pistaVista = () => {
  try {
    return localStorage.getItem(PISTA_KEY) === '1';
  } catch {
    return true;
  }
};
const marcarPista = () => {
  try {
    localStorage.setItem(PISTA_KEY, '1');
  } catch {
    // Sin almacenamiento, la pista se va igual hasta la próxima vez
  }
};

/** Un dibujo de píxel con filas de caracteres: «#» el borde y «o» el relleno. */
function Pixeles({ filas, ancho, alto, colores }) {
  return (
    <svg width={ancho} height={alto} viewBox={`0 0 ${filas[0].length} ${filas.length}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {filas.flatMap((f, y) => [...f].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={colores[c]} />)))}
    </svg>
  );
}

// Un toque entre dos flechas: arrastrar a un lado o al otro
const ARRASTRA = ['...#.................#....', '..##.................##...', '.###.......###.......###..', '####.....##ooo##.....####.', '.###.....#ooooo#.....###..', '..##.....##ooo##.....##...', '...#.......###.......#....'];

/** `api()`: la escena 3D (para saber si has mirado alrededor o has ido andando). Se monta solo en tu piso, sentado y sin nada encima. */
export function PistaMirar({ api }) {
  const [vista, setVista] = useState(pistaVista);
  useEffect(() => {
    if (vista) return undefined;
    const a = api();
    if (!a) return undefined;
    const desde = a.yaw();
    const id = setInterval(() => {
      const b = api();
      if (!b) return;
      const giro = Math.abs(Math.atan2(Math.sin(b.yaw() - desde), Math.cos(b.yaw() - desde)));
      if (giro > 0.2 || b.dePie?.()) {
        marcarPista();
        setVista(true);
      }
    }, 250);
    return () => clearInterval(id);
  }, [api, vista]);
  if (vista) return null;
  return (
    <div className="pv-pista" role="note">
      <Pixeles filas={ARRASTRA} ancho={104} alto={28} colores={{ '#': '#8a6a2f', o: '#f2c46d' }} />
      <p>Arrastra para mirar alrededor</p>
      <small>Toca el suelo para ir andando</small>
    </div>
  );
}

/** En la estantería, mientras queden libros de ejemplo. */
export function AvisoEjemplos({ onEmpezar, onDejar }) {
  return (
    <section className="pv-aviso" aria-labelledby="pv-aviso-t">
      <h2 id="pv-aviso-t">Son libros de ejemplo</h2>
      <p>Están para que veas cómo queda tu estantería. Cuando quieras, empieza con los tuyos.</p>
      <div className="pv-acciones">
        <button type="button" className="libo-btn libo-btn--principal" onClick={onEmpezar}>
          Empezar con los míos
        </button>
        <button
          type="button"
          className="libo-btn"
          onClick={() => {
            dejarEjemplos();
            onDejar();
          }}
        >
          Dejarlos por ahora
        </button>
      </div>
    </section>
  );
}

// La flecha de «Traer», de píxel
const TRAER = ['..###..', '..###..', '..###..', '#######', '.#####.', '..###..', '...#...'];

/**
 * «Empezar con los míos»: cuántos de ejemplo se quitan (y cuáles, de muestra) y dos caminos. `onAnadir` y `onTraer` quitan los de
 * ejemplo antes de llevarte; «Seguir con los de ejemplo» solo cierra. Atrás y Escape la cierran; el foco vuelve a donde estaba.
 */
export function HojaEmpezar({ cuantos, muestra, onAnadir, onTraer, onCerrar }) {
  const ref = useRef(null);
  useAtras(true, onCerrar);
  useEffect(() => {
    const antes = document.activeElement;
    ref.current?.querySelector('h2')?.focus();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onCerrar();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      antes?.focus?.({ preventScroll: true });
    };
  }, [onCerrar]);
  const ejemplos = muestra.length ? ` (${muestra.join(', ')}…)` : '';
  return (
    <div className="pv-velo" onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <section ref={ref} className="pv-hoja" role="dialog" aria-modal="true" aria-labelledby="pv-hoja-t" data-escape-local="open">
        <h2 id="pv-hoja-t" tabIndex={-1}>
          Empezar con tus libros
        </h2>
        <p>
          Quito {cuantos === 1 ? 'el libro de ejemplo' : `los ${cuantos} libros de ejemplo`}
          {ejemplos} y lo que se apuntó de {cuantos === 1 ? 'él' : 'ellos'}. Lo que hayas hecho tú no se toca.
        </p>
        <button type="button" className="pv-op pv-op--principal" onClick={onAnadir}>
          <i aria-hidden="true">+</i>
          <span>
            <strong>Añadir mi primer libro</strong>
            <small>Por título, autor o ISBN</small>
          </span>
        </button>
        <button type="button" className="pv-op" onClick={onTraer}>
          <i aria-hidden="true">
            <Pixeles filas={TRAER} ancho={28} alto={28} colores={{ '#': '#30251f' }} />
          </i>
          <span>
            <strong>Traer mi biblioteca</strong>
            <small>Desde un archivo de Goodreads</small>
          </span>
        </button>
        <button type="button" className="libo-btn libo-btn--leve pv-seguir" onClick={onCerrar}>
          Seguir con los de ejemplo
        </button>
      </section>
    </div>
  );
}
