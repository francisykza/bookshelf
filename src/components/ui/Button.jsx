// El botón del sistema (Design System, Fase 1; docs/DESIGN_SYSTEM.md). Borde de 2 px en tinta con las esquinas en escalón de
// píxel, sombra dura y, al pulsar, baja 2 px y pierde la sombra. Siempre se toca en 44 px, aunque el pequeño se dibuje en 36.
//   variant: primary (bosque, la acción principal), secondary (crema), accent (terracota: comprar, lo destacado), ghost (texto)
//   size: sm, md, lg

const VARIANTES = ['primary', 'secondary', 'accent', 'ghost'];
const TAMANOS = ['sm', 'md', 'lg'];

export function Button({ variant = 'primary', size = 'md', icono = null, ancho = false, className = '', type = 'button', children, ref, ...resto }) {
  const v = VARIANTES.includes(variant) ? variant : 'primary';
  const t = TAMANOS.includes(size) ? size : 'md';
  return (
    <button ref={ref} type={type} className={`lt-btn lt-btn--${v} lt-btn--${t}${ancho ? ' lt-btn--ancho' : ''} ${className}`.trim()} {...resto}>
      {icono ? <span className="lt-btn__icono">{icono}</span> : null}
      {children != null ? <span className="lt-btn__texto">{children}</span> : null}
    </button>
  );
}
