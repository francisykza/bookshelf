// La cifra que cuenta hasta su valor (los granos de «Mejoras del local» y del cierre de caja). Con movimiento reducido, de una vez.
import { useEffect, useRef, useState } from 'react';

export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const CUENTA_MS = 600;

/** La cifra que baja (o sube) contando hasta `valor`. */
export function useCuenta(valor) {
  const [n, setN] = useState(valor);
  const desde = useRef(valor);
  useEffect(() => {
    const a = desde.current;
    if (a === valor) return undefined;
    let id = 0;
    let t0 = null;
    const paso = (now) => {
      t0 ??= now;
      const t = reduced() ? 1 : Math.min(1, (now - t0) / CUENTA_MS);
      desde.current = Math.round(a + (valor - a) * t);
      setN(desde.current);
      if (t < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [valor]);
  return n;
}
