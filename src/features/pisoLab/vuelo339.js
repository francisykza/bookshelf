import { dayKey } from '../../domain/dates';

export function volar(regreso, uid, api, libro) {
  const billete = regreso?.current;
  if (!billete || !api || !uid) return;
  const movimiento = matchMedia('(prefers-reduced-motion: reduce)');
  const control = new AbortController();
  const signal = control.signal;
  let raf, lienzo;
  function parar() {
    control.abort();
    cancelAnimationFrame(raf);
    lienzo?.remove();
  }
  function saltar() {
    if (regreso.current === billete) regreso.current = null;
    parar();
  }
  // Se consume tras el montaje efectivo, también con el doble montaje de desarrollo.
  const espera = performance.now();
  function empezar() {
    if (
      regreso.current !== billete ||
      uid !== billete.uid ||
      billete.dia !== dayKey() ||
      Date.now() - billete.inicio > 15000 ||
      document.hidden ||
      movimiento.matches
    ) {
      saltar();
      return;
    }
    if (performance.now() - espera < 320) {
      raf = requestAnimationFrame(empezar);
      return;
    }
    regreso.current = null;
    const destino = api.metaLibro(libro);
    const origen = api.origenBarco();
    if (!destino && !origen) {
      parar();
      return;
    }
    lienzo = document.createElement('canvas');
    lienzo.setAttribute('aria-hidden', 'true');
    lienzo.className = 'vuelo339';
    lienzo.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;image-rendering:pixelated;z-index:2147483600;pointer-events:none';
    const w = (lienzo.width = window.innerWidth),
      h = (lienzo.height = window.innerHeight);
    document.body.append(lienzo);
    const c = lienzo.getContext('2d');
    const x0 = origen?.x ?? w * 0.23,
      y0 = origen?.y ?? h * 0.31;
    const x1 = destino?.x ?? x0 + 35,
      y1 = destino?.y ?? y0 - 50;
    const inicio = performance.now();
    function punto(t) {
      const arco = Math.sin(t * Math.PI);
      return [Math.round(x0 + (x1 - x0) * t + arco * (x0 < w / 2 ? 1 : -1) * Math.min(w * 0.36, 144)), Math.round(y0 + (y1 - y0) * t - 54 * arco)];
    }
    function dibujar(ahora) {
      const t = (ahora - inicio) / 1360;
      if (t >= 1.4) {
        parar();
        return;
      }
      c.clearRect(0, 0, w, h);
      const f = Math.min(1, t);
      const a = Math.min(1, t * 8, (1.4 - t) * 3.4);
      for (let i = 1; i <= 26; i++) {
        const u = t - i * 0.014;
        if (u <= 0 || u > 1) continue;
        const [x, y] = punto(u * u * (3 - 2 * u));
        c.globalAlpha = a * (1 - i / 27);
        c.fillStyle = i % 3 ? '#ffc140' : '#fff8c0';
        c.fillRect(x + Math.round(Math.sin(i * 15) * i * 0.39), y + Math.round(Math.cos(i * 9) * i * 0.23), i % 4 ? 2 : 4, 2);
      }
      const [x, y] = punto(f * f * (3 - 2 * f));
      c.save();
      c.translate(x, y);
      const luz = c.createRadialGradient(0, 0, 1, 0, 0, 42);
      luz.addColorStop(0, '#ffb20cea');
      luz.addColorStop(1, '#ff8b0000');
      c.globalAlpha = a;
      c.fillStyle = luz;
      c.fillRect(-42, -42, 84, 84);
      const tam = 0.72 + 0.56 * Math.sin(f * Math.PI) - 0.23 * f ** 5;
      c.scale(tam, tam);
      c.rotate(-0.16 * Math.sin(f * 2 * Math.PI));
      for (let j = 0; j < 13; j++) {
        c.fillStyle = '#ffae18';
        c.fillRect(-j - 2, -14 + j, j + 1, 1);
        c.fillStyle = '#fff4a8';
        c.fillRect(1, -14 + j, j + 1, 1);
      }
      c.fillStyle = '#fff8c3';
      c.fillRect(-1, -16, 1, 16);
      c.fillStyle = '#ff5931';
      c.fillRect(0, -16, 7, 3);
      for (let j = -18; j <= 18; j++) {
        const borde = Math.round(4 - Math.abs(j) * 0.25);
        c.fillStyle = j < 0 ? '#ffcd42' : '#ffa623';
        c.fillRect(j, borde, 1, 1 + Math.round((18 - Math.abs(j)) * 0.36));
        c.fillStyle = '#fff6ab';
        c.fillRect(j, borde - 1, 1, 2);
      }
      c.restore();
      raf = requestAnimationFrame(dibujar);
    }
    raf = requestAnimationFrame(dibujar);
  }
  for (const evento of ['pointerdown', 'keydown', 'resize', 'wheel', 'pagehide']) window.addEventListener(evento, saltar, { signal, capture: true });
  document.addEventListener('visibilitychange', saltar, { signal });
  movimiento.addEventListener('change', saltar, { signal });
  raf = requestAnimationFrame(empezar);
  return parar;
}
