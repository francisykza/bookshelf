// La caja de regalo de píxel (de la 1.164): cuerpo, tapa, cinta y lazo; cerrada y con su etiqueta cuando ya está dejada.
// Desde la 1.182 no está en la escena de la visita: sale en la hoja del regalo, con lo que vas a dejar ya envuelto.
export function CajaRegalo({ cerrada = false }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <rect x="2" y="7" width="12" height="8" fill="#9c3d34" />
      <rect x="2" y="14" width="12" height="1" fill="#6e2a24" />
      <rect x="1" y="5" width="14" height="3" fill="#c0564a" />
      <rect x="1" y="7" width="14" height="1" fill="#8a352e" />
      <rect x="7" y="5" width="2" height="10" fill="#e6c25c" />
      <rect x="7" y="5" width="1" height="10" fill="#f5dc8c" />
      {cerrada ? (
        <>
          <rect x="5" y="3" width="6" height="2" fill="#e6c25c" />
          <rect x="12" y="9" width="3" height="3" fill="#f3e4bd" />
          <rect x="11" y="9" width="1" height="1" fill="#3a2412" />
        </>
      ) : (
        <>
          <rect x="4" y="2" width="3" height="3" fill="#e6c25c" />
          <rect x="9" y="2" width="3" height="3" fill="#e6c25c" />
          <rect x="5" y="3" width="1" height="1" fill="#9c3d34" />
          <rect x="10" y="3" width="1" height="1" fill="#9c3d34" />
          <rect x="7" y="4" width="2" height="1" fill="#f5dc8c" />
        </>
      )}
    </svg>
  );
}
