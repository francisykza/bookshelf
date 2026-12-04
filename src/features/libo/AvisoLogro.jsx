// 1.202 · El aviso de una miniatura nueva, según su rareza (Francisco, 4-12-2026, con su maqueta: «me gustaría que la notificación
// de que has conseguido una pieza saliese así para las unicas y de manera más sutil pero tambien siguiendo ese estilo para las
// otras, acorde a su rareza»). Va arriba del bocadillo de Libo, encima de lo que cuenta y de su albarán: una cinta con lo que es,
// la pieza dentro de su vitrina de madera iluminada, su placa con el nombre y una etiqueta. Cinco niveles, de menos a más:
// · `pieza`: otra pieza de una miniatura (cinta de madera, sin brillos).
// · `nueva`: la primera pieza de una miniatura nueva (cinta verde, tres brillos quietos).
// · `especial`: una pieza de una miniatura especial (cinta azul, brillos que titilan).
// · `acabada`: la última pieza (cinta ámbar, brillos y un poco de confeti).
// · `unica`: una miniatura única, premio de las obras (marco dorado, «¡Logro completado!», etiqueta «¡Única!» y confeti).
// Con movimiento reducido, todo quieto. `dibujar(lado)` devuelve el dibujo de la pieza (una URL); se pide un poco después de
// abrirse, para que el bocadillo salga sin esperar, y mientras tanto la vitrina enseña solo su luz.
import { useEffect, useState } from 'react';

const BRILLOS = { pieza: 0, nueva: 3, especial: 5, acabada: 6, unica: 8 };
const CONFETI = { acabada: 10, unica: 22 };
const LADO = { pieza: 64, nueva: 72, especial: 80, acabada: 84, unica: 104 };

export function AvisoLogro({ nivel = 'pieza', cinta, nombre, etiqueta, dibujar }) {
  const [url, setUrl] = useState(null);
  const lado = LADO[nivel] ?? 64;
  useEffect(() => {
    if (!dibujar) return undefined;
    let vivo = true;
    const t = setTimeout(() => {
      try {
        const u = dibujar(lado * 2);
        if (vivo && u) setUrl(u);
      } catch {
        // Sin dibujo, queda la vitrina con su luz y la placa con el nombre
      }
    }, 120);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [dibujar, lado]);
  return (
    <div className="libo-logro" data-nivel={nivel}>
      {(CONFETI[nivel] ?? 0) > 0 && (
        <span className="libo-logro__confeti" aria-hidden="true">
          {Array.from({ length: CONFETI[nivel] }, (_, k) => (
            <i key={k} style={{ '--x': `${(k * 37) % 100}%`, '--d': `${(k * 53) % 9}`, '--g': `${((k * 29) % 7) - 3}` }} data-c={k % 4} />
          ))}
        </span>
      )}
      <p className="libo-logro__cinta">{cinta}</p>
      {nivel === 'unica' && <p className="libo-logro__titulo">¡Logro completado!</p>}
      <div className="libo-logro__vitrina" style={{ '--lado': `${lado}px` }}>
        {url ? <img src={url} alt="" width={lado} height={lado} /> : <span className="libo-logro__hueco" />}
        {Array.from({ length: BRILLOS[nivel] ?? 0 }, (_, k) => (
          <i key={k} className="libo-logro__brillo" aria-hidden="true" style={{ '--k': k, '--bx': `${2 + ((k * 37) % 84)}%`, '--by': `${4 + ((k * 53) % 74)}%` }} />
        ))}
        {etiqueta && <span className="libo-logro__etiqueta">{etiqueta}</span>}
      </div>
      <p className="libo-logro__placa">{nombre}</p>
    </div>
  );
}
