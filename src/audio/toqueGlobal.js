// 1.180 · Todo lo que se toca suena (Francisco, 30-11-2026: «quiero que todo cuando lo toques suene, incluso si es un sonido
// global para no sobrecargar de tantos sonidos diferentes la app»). Cada control que se toca da un sonido: si ya tiene uno
// propio (la barra del café, el ordenador, Libo, la caja…), ese; si no, el mismo toque de madera para todo (`toque` en
// uiSounds.js, el que eligió Francisco). Un toque, un solo sonido: el de madera solo suena si, desde que el dedo bajó, no ha
// sonado nada más en la app. Respeta «Sonidos táctiles» y su volumen (va por playUiSound) y nunca suena sin un toque.
//
// Para saber si ya ha sonado algo, se apunta la hora de cada fuente de audio que arranca en la app, venga del módulo que venga
// (hay varios motores: uiSounds, el ambiente, la tienda, el albarán, el café, el edificio…): así un sonido nuevo cuenta solo,
// sin tener que acordarse de avisar. Un control que no deba sonar lleva `data-sin-toque` (él o un antepasado).

/** Lo que se toca y suena: botones, enlaces y controles con rol (no los campos de texto). */
export const TOCABLE =
  'button, a[href], summary, select, label, input[type="checkbox"], input[type="radio"], input[type="button"], input[type="submit"], ' +
  '[role="button"], [role="tab"], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], [role="link"]';

/** El control que se ha tocado (o null si no es nada que suene, está desactivado o pide silencio). */
export function tocado(objetivo) {
  const el = objetivo?.closest?.(TOCABLE);
  if (!el || el.closest('[data-sin-toque]')) return null;
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
  return el;
}

/**
 * ¿Suena el toque global? Solo si nada ha sonado desde que empezó el toque (`desde`, en ms de performance.now()). Un pequeño
 * margen hacia atrás cubre el redondeo de los relojes.
 */
export const debeSonarToque = ({ desde, ultimo }) => !(ultimo >= desde - 5);

let ultimo = -Infinity;
/** Hora (performance.now) del último sonido que arrancó en la app. */
export const ultimoSonido = () => ultimo;
/** Para quien suena sin fuentes de Web Audio (nadie, de momento) o para las pruebas. */
export function marcarSonido(t = performance.now()) {
  ultimo = Math.max(ultimo, t);
}

let instalado = false;

/** Apunta cada fuente de audio que arranca y pone el toque global. Una sola vez; nunca lanza. */
export function instalarToqueGlobal(sonar) {
  if (instalado || typeof window === 'undefined') return;
  instalado = true;
  // Para las pruebas (solo en desarrollo): cuándo sonó lo último
  if (import.meta.env?.DEV) window.__toque = { ultimo: () => ultimo };
  try {
    const Fuente = window.AudioScheduledSourceNode;
    if (Fuente?.prototype?.start) {
      const start = Fuente.prototype.start;
      Fuente.prototype.start = function (...args) {
        marcarSonido();
        return start.apply(this, args);
      };
    }
    // <audio> y <video> con sonido (la radio, por ejemplo)
    document.addEventListener('play', () => marcarSonido(), true);
  } catch {
    // Sin poder apuntar los sonidos, el toque global puede coincidir con otro: no pasa nada grave
  }
  // El toque empieza al bajar el dedo (hay sonidos que salen ahí, antes del clic)
  let bajada = { t: -Infinity, el: null };
  document.addEventListener(
    'pointerdown',
    (e) => {
      bajada = { t: performance.now(), el: tocado(e.target) };
    },
    true,
  );
  document.addEventListener(
    'click',
    (e) => {
      const el = tocado(e.target);
      if (!el) return;
      const ahora = performance.now();
      const desde = bajada.el === el && ahora - bajada.t < 1500 ? bajada.t : ahora;
      // Después de que la app responda al toque (React resuelve el clic y sus efectos antes de esto)
      window.setTimeout(() => {
        if (debeSonarToque({ desde, ultimo })) sonar();
      }, 0);
    },
    true,
  );
}
