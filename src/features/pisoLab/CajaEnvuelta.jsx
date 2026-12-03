// 1.166 · La caja envuelta de píxel del regalo de un vecino. Hasta la 1.192 la usaba el regalo plano junto a la puerta
// (RegaloEnvuelto.jsx, retirado en la 1.193: el regalo es ya una caja 3D, caja3d.js); hoy, la banda de esa caja (CajaMiniatura.jsx).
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
