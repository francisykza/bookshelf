// 1.221 · Un dibujo de píxel de iconos.js (la brújula y los sitios del mapa, el aplique, el sobre, el pincel y la hiedra del tablón),
// en SVG con los bordes nítidos. El ancho y el alto salen de sus filas.
import { ICONOS, trazos } from './iconos';

const hechos = new Map();

export function IconoPixel({ nombre, className = '' }) {
  if (!hechos.has(nombre)) hechos.set(nombre, trazos(nombre));
  const filas = ICONOS[nombre] ?? [];
  return (
    <svg className={className} viewBox={`0 0 ${filas[0]?.length ?? 11} ${filas.length || 11}`} shapeRendering="crispEdges" aria-hidden="true" data-icono={nombre}>
      {hechos.get(nombre).map((t) => (
        <path key={t.color} fill={t.color} d={t.d} />
      ))}
    </svg>
  );
}
