// El dibujo de una divisa (`divisas.js`): una cuadrícula de píxeles como SVG de bordes duros, o la imagen recortada del
// material de Francisco en el tamaño justo. Siempre de adorno: el nombre y la cifra van en texto.

const justo = (tamanos, px) => tamanos.find((n) => n >= px) ?? tamanos.at(-1);

export function Pixeles({ icono, size = 24, className = '' }) {
  if (icono.base) {
    const url = (n) => `/assets/libo/${icono.base}-${justo(icono.tamanos, n)}.webp`;
    return (
      <img
        className={`lt-pixeles ${className}`.trim()}
        src={url(size)}
        srcSet={`${url(size)} 1x, ${url(size * 2)} 2x, ${url(size * 3)} 3x`}
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        draggable="false"
        decoding="async"
      />
    );
  }
  const { filas, paleta } = icono;
  const ancho = Math.max(...filas.map((f) => f.length));
  const rects = [];
  filas.forEach((fila, y) => {
    let x = 0;
    while (x < fila.length) {
      const ch = fila[x];
      let n = 1;
      while (fila[x + n] === ch) n += 1;
      if (ch !== '.' && paleta[ch]) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={n} height={1} fill={paleta[ch]} />);
      x += n;
    }
  });
  return (
    <svg className={`lt-pixeles ${className}`.trim()} width={size} height={size} viewBox={`0 0 ${ancho} ${filas.length}`} shapeRendering="crispEdges" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      {rects}
    </svg>
  );
}

/** La flecha de volver, de píxel (la de un cartel, no la de una librería de iconos). */
export function FlechaVolver({ size = 18 }) {
  return (
    <svg className="lt-flecha" width={size} height={size} viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d="M3 1h1v1H3zM2 2h2v1H2zM1 3h2v1H1zM0 4h9v1H0zM1 5h2v1H1zM2 6h2v1H2zM3 7h1v1H3z" />
    </svg>
  );
}

/** La «×» de cerrar, de píxel. */
export function Aspa({ size = 18 }) {
  return (
    <svg className="lt-aspa" width={size} height={size} viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d="M0 0h2v1H0zM1 1h2v1H1zM2 2h2v1H2zM3 3h2v2H3zM2 5h2v1H2zM1 6h2v1H1zM0 7h2v1H0zM6 0h2v1H6zM5 1h2v1H5zM4 2h2v1H4zM4 5h2v1H4zM5 6h2v1H5zM6 7h2v1H6z" />
    </svg>
  );
}
