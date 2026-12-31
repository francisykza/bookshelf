import { dayKey } from '../../domain/dates';

const memoria = new Map();
export function primeraVuelta(uid, estado, hoy = dayKey()) {
  if (!uid || estado !== 'barco') return false;
  const clave = 'libotown:vuelta339:' + uid;
  if (memoria.get(uid) === hoy) return false;
  try {
    if (localStorage.getItem(clave) === hoy) return false;
    localStorage.setItem(clave, hoy);
  } catch {
    /* En modo privado, una vez durante esta ejecución. */
  }
  memoria.set(uid, hoy);
  return true;
}

export function entrarEnCasa(root, stage, el, entrada, abrir) {
  const movimiento = matchMedia('(prefers-reduced-motion: reduce)');
  const dia = dayKey();
  const especial = entrada.hoy === dia && primeraVuelta(entrada.uid, entrada.balcon, dia);
  if (movimiento.matches || !stage.animate) {
    abrir();
    return;
  }
  const ms = especial ? 1220 : 620;
  const marco = stage.getBoundingClientRect(),
    ventana = el.getBoundingClientRect();
  const x = ventana.left + ventana.width * 0.45 - marco.left;
  const y = ventana.top + ventana.height * 0.35 - marco.top;
  const escala = Math.min(4.5, Math.max(1.7, (marco.width * 0.92) / Math.max(1, ventana.width)));
  root.classList.add('is-peeking');
  root.dataset.vuelta = especial ? 'barco' : 'normal';
  stage.style.transformOrigin = x + 'px ' + y + 'px';
  const anim = stage.animate(
    [
      { transform: 'translate(0,0) scale(1)' },
      { transform: 'translate(' + (marco.width / 2 - x) + 'px,' + (marco.height / 2 - y) + 'px) scale(' + escala + ')' },
    ],
    { duration: ms, easing: 'cubic-bezier(.27,.1,.23,1)', fill: 'forwards' },
  );
  const control = new AbortController();
  const signal = control.signal;
  let raf,
    ultimo = -Infinity;
  const inicio = performance.now();
  function terminar(saltar) {
    if (signal.aborted) return;
    control.abort();
    cancelAnimationFrame(raf);
    if (!root.isConnected) return;
    if (saltar) anim.finish();
    abrir(especial && !saltar ? { uid: entrada.uid, dia, inicio: Date.now() } : null);
  }
  function paso(ahora) {
    if (!root.isConnected) {
      cancelar();
      return;
    }
    const f = Math.min(1, Math.max(0, (ahora - inicio) / ms));
    entrada.fase = f;
    entrada.especial = especial;
    if (ahora - ultimo >= 40 || f === 1) {
      entrada.pintar?.();
      ultimo = ahora;
    }
    if (f < 1) raf = requestAnimationFrame(paso);
    else terminar(false);
  }
  function cancelar() {
    control.abort();
    cancelAnimationFrame(raf);
    anim.cancel();
  }
  entrada.cancelar = cancelar;
  movimiento.addEventListener('change', () => terminar(true), { signal });
  root.addEventListener(
    'click',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      terminar(true);
    },
    { capture: true, signal },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (['Escape', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        terminar(true);
      }
    },
    { capture: true, signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) terminar(true);
    },
    { signal },
  );
  raf = requestAnimationFrame(paso);
}

// Dos hojas de madera giran sobre sus bisagras. La capa del libro y Lúa queda delante.
export function abrirVentana(c, x, z, f) {
  const a = Math.min(1, Math.max(0, (f - 0.12) / 0.58));
  if (!a) return;
  const r = (u, v, w, h, color) => c.rect(x + u / 40, z + v / 40, w, h, color);
  const ancho = Math.round(32 * Math.sin((a * Math.PI) / 2));
  r(45 - ancho, 25, ancho * 2, 42, '#361d24');
  for (let i = 0; i < ancho * 2; i++) {
    const j = 45 - ancho + i;
    if (j < 42) {
      r(j, 32, 1, 29, '#67352b');
      for (const k of [33, 44, 55]) {
        r(j, k, 1, 2, '#ac6540');
        if (j % 5) r(j, k + 2, 1, 5 + (j % 4), ['#ba5641', '#317570', '#e09d55'][Math.floor(j / 5) % 3]);
      }
    } else {
      r(j, 33, 1, 30, '#965438');
      if (j >= 59 && j <= 61) r(j, 30, 1, 18, '#652f28');
      if (j >= 52 && j <= 68) {
        const d = Math.floor(Math.abs(60 - j) / 2);
        r(j, 44, 1, 12 - d, '#582421');
        r(j, 45, 1, 10 - d, '#ffe6a1');
        r(j, 45, 1, 2, '#fff8c4');
      }
    }
  }
  c.halo(x + 1.4, z + 1.16, 30, 0.58 * a);
  for (const lado of [-1, 1]) {
    const bisagra = 45 + lado * 32;
    const w = Math.round(32 * Math.cos(a * 2.01));
    for (let i = 0; i <= Math.abs(w); i++) {
      const u = bisagra - lado * Math.sign(w) * i;
      const extra = Math.round((i / Math.max(1, Math.abs(w))) * 6 * Math.sin(a * 1.93));
      const marco = i < 3 || i > Math.abs(w) - 3;
      r(u, 25 - extra, 1, 43 + extra * 2, '#552927');
      if (!marco) {
        r(u, 28 - extra, 1, 36 + extra * 2, '#f8c977');
        r(u, 45, 1, 3, '#86442c');
        r(u, 61 + extra, 1, 2, '#fff2b0');
      } else r(u, 28 - extra, 1, 36 + extra * 2, '#a66038');
    }
  }
}
