// Los filtros del sistema (Design System, Fase 1): siempre una sola fila que se desliza de lado, sin partir ni cortar ningún
// nombre («Dormito…») ni pasar a dos filas. El elegido va en verde bosque y, al elegirlo, la fila lo trae a la vista.
//   opciones: [{ id, etiqueta, cuenta?, props? }]   valor: el id elegido   onCambiar(id)   etiqueta: lo que filtra (para lectores
//   de pantalla). `props` pasa atributos sueltos a ese botón (un id, `aria-controls`, un `data-`).
//   rol (Fase 3): 'filtros' (por defecto, botones con `aria-pressed`), 'pestanas' (una lista de pestañas: `tablist`, `tab` y
//   `aria-selected`, con flechas para pasar de una a otra) o 'radio' (`radiogroup`, `radio` y `aria-checked`). Se ve igual.
//   reparto (Fase 3): para pocas opciones cortas (pestañas): aprieta el relleno y las reparte a lo ancho para que quepan todas
//   sin desplazar; si aun así no caben, se desliza como siempre.
// Cuando la fila sigue fuera de la vista, ese borde se desvanece (`data-sigue`): se ve que hay más sin cortar ningún nombre.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const ROLES = {
  filtros: { fila: 'group', boton: undefined, estado: 'aria-pressed' },
  pestanas: { fila: 'tablist', boton: 'tab', estado: 'aria-selected' },
  radio: { fila: 'radiogroup', boton: 'radio', estado: 'aria-checked' },
};

export function FilterChip({ activo = false, cuenta = null, children, className = '', rol = 'filtros', ...resto }) {
  const r = ROLES[rol] ?? ROLES.filtros;
  const semantica = { role: r.boton, [r.estado]: activo };
  if (rol !== 'filtros') semantica.tabIndex = activo ? 0 : -1;
  return (
    <button type="button" className={`lt-chip${activo ? ' lt-chip--activo' : ''} ${className}`.trim()} {...semantica} {...resto}>
      <span>{children}</span>
      {cuenta != null ? <span className="lt-chip__cuenta">{cuenta}</span> : null}
    </button>
  );
}

export function FilterBar({ opciones, valor, onCambiar, etiqueta = 'Filtros', className = '', rol = 'filtros', reparto = false }) {
  const fila = useRef(null);
  const r = ROLES[rol] ?? ROLES.filtros;
  // Por qué lado sigue la fila: 'izq', 'der', 'ambos' o nada
  const [sigue, setSigue] = useState(null);
  const medir = useCallback(() => {
    const el = fila.current;
    if (!el) return;
    const izq = el.scrollLeft > 2;
    const der = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setSigue(izq && der ? 'ambos' : izq ? 'izq' : der ? 'der' : null);
  }, []);
  useLayoutEffect(() => {
    const el = fila.current;
    if (!el) return undefined;
    medir();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [medir, opciones.length]);
  useEffect(() => {
    const el = fila.current?.querySelector('.lt-chip--activo');
    const contenedor = fila.current;
    if (!el || !contenedor) return;
    // Solo de lado: `scrollIntoView` movería también la página o el diálogo que la contiene
    const izq = el.offsetLeft; // la fila tiene `position: relative` (ui.css): la medida es desde su borde
    const der = izq + el.offsetWidth;
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (izq < contenedor.scrollLeft + 8) contenedor.scrollTo({ left: Math.max(0, izq - 16), behavior: reducido ? 'auto' : 'smooth' });
    else if (der > contenedor.scrollLeft + contenedor.clientWidth - 8) contenedor.scrollTo({ left: der - contenedor.clientWidth + 16, behavior: reducido ? 'auto' : 'smooth' });
  }, [valor]);
  // Pestañas y radios: las flechas pasan a la de al lado (y la eligen), como en una lista de pestañas de verdad
  const teclas =
    rol === 'filtros'
      ? undefined
      : (e) => {
          const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!paso) return;
          const i = opciones.findIndex((o) => o.id === valor);
          const sig = opciones[(i + paso + opciones.length) % opciones.length];
          if (!sig) return;
          e.preventDefault();
          onCambiar?.(sig.id);
          requestAnimationFrame(() => fila.current?.querySelectorAll('.lt-chip')[opciones.indexOf(sig)]?.focus());
        };
  return (
    <div
      ref={fila}
      className={`lt-filtros${reparto ? ' lt-filtros--reparto' : ''} ${className}`.trim()}
      role={r.fila}
      aria-label={etiqueta}
      data-sigue={sigue ?? undefined}
      onKeyDown={teclas}
      onScroll={medir}
    >
      {opciones.map((o) => (
        <FilterChip key={o.id} rol={rol} activo={o.id === valor} cuenta={o.cuenta} onClick={() => onCambiar?.(o.id)} {...o.props}>
          {o.etiqueta}
        </FilterChip>
      ))}
    </div>
  );
}
