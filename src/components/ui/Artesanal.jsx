// 1.221 · El acabado artesanal (Francisco, 7-12-2026): las piezas de adorno que comparten «Lo de hoy», el mapa y el corcho.
// Solo dibujo: van con aria-hidden y sin toque (pointer-events: none), así nunca tapan un botón ni cambian lo que se lee.
import './artesanal.css';

/** Las cuatro esquinas de latón con su remache, para un marco con `position: relative` (o absoluto). */
export function EsquinasLaton({ className = '' }) {
  return (
    <span className={`arte-esquinas ${className}`.trim()} aria-hidden="true">
      <i data-esquina="ai" />
      <i data-esquina="ad" />
      <i data-esquina="bi" />
      <i data-esquina="bd" />
    </span>
  );
}

// Dónde caen las chispas en la cabecera (en % del ancho y del alto) y si son la grande (cruz de 5) o un punto
const CHISPAS = [
  { x: 6, y: 18, g: true },
  { x: 30, y: 70, g: false },
  { x: 68, y: 14, g: true },
  { x: 74, y: 72, g: false },
  { x: 81, y: 30, g: false },
  { x: 60, y: 80, g: false },
];

/** Las chispas de píxel de una cabecera esmeralda, en oro y quietas. */
export function Chispas({ className = '' }) {
  return (
    <span className={`arte-chispas ${className}`.trim()} aria-hidden="true">
      {CHISPAS.map((c, i) => (
        <svg key={i} viewBox={c.g ? '0 0 5 5' : '0 0 1 1'} width={c.g ? 7 : 2} height={c.g ? 7 : 2} shapeRendering="crispEdges" style={{ left: `${c.x}%`, top: `${c.y}%` }}>
          <path d={c.g ? 'M2 0h1v2h2v1H3v2H2V3H0V2h2z' : 'M0 0h1v1H0z'} />
        </svg>
      ))}
    </span>
  );
}
