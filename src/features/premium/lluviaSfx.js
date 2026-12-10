// 1.238 · Los sonidos de la fiesta de los Libocoins de LiboPremium (LluviaSocio.jsx). Sintetizados (nunca una grabación), por el
// bus de «Sonidos táctiles»: respetan el silencio y su volumen, y solo suenan si el audio ya existe (tras un toque). Un fallo de
// audio no bloquea nada.
import { uiSfxBus } from '../../audio/uiSounds';
import { dibujarTintineo } from '../libo/tintineo';

function nota(ctx, out, t, freq, { tipo = 'triangle', pico = 0.12, dura = 0.32, ataque = 0.008 } = {}) {
  const osc = ctx.createOscillator();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, t);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(pico, t + ataque);
  env.gain.exponentialRampToValueAtTime(0.0001, t + ataque + dura);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + ataque + dura + 0.03);
}

/** El golpe sordo de algo que cae en la madera (el cofre). */
function golpe(ctx, out, t) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(55, t + 0.16);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.3, t + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + 0.25);
}

function sonar(fn) {
  try {
    const bus = uiSfxBus();
    if (!bus) return false;
    fn(bus.ctx, bus.out, bus.ctx.currentTime + 0.01);
    if (import.meta.env?.DEV && typeof window !== 'undefined') (window.__uiSoundLog ??= []).push({ event: 'lluvia-socio', at: Math.round(performance.now()) });
    return true;
  } catch {
    return false;
  }
}

/**
 * El mes: el cofre cae (golpe), la corona se posa (tin), una fanfarria corta (do-mi-sol-do, y el acorde) y la cascada de monedas.
 * Los tiempos, en segundos desde ahora, van con la animación.
 */
export const sonarMes = ({ cae = 0.55, corona = 1.05, fanfarria = 1.3, monedas = 1.35, cuantas = 10 } = {}) =>
  sonar((ctx, out, t) => {
    golpe(ctx, out, t + cae);
    dibujarTintineo(ctx, out, t + corona, 4);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => nota(ctx, out, t + fanfarria + i * 0.09, f, { pico: 0.09, dura: 0.22 }));
    for (const f of [523.25, 659.25, 783.99]) nota(ctx, out, t + fanfarria + 0.4, f, { pico: 0.06, dura: 0.7 });
    for (let i = 0; i < cuantas; i += 1) dibujarTintineo(ctx, out, t + monedas + 0.1 * i + (i % 3) * 0.02, i);
  });

/** El día: dos notas de campanilla al llegar la corona y las monedas que vierte, una a una. */
export const sonarDia = ({ llega = 0.45, vierte = 0.85, cuantas = 5 } = {}) =>
  sonar((ctx, out, t) => {
    nota(ctx, out, t + llega, 1567.98, { tipo: 'sine', pico: 0.08, dura: 0.25 });
    nota(ctx, out, t + llega + 0.12, 2093, { tipo: 'sine', pico: 0.07, dura: 0.35 });
    for (let i = 0; i < cuantas; i += 1) dibujarTintineo(ctx, out, t + vierte + i * 0.13, i);
  });

/** Con movimiento reducido: una sola campanilla. */
export const sonarQuieto = () => sonar((ctx, out, t) => nota(ctx, out, t, 1567.98, { tipo: 'sine', pico: 0.08, dura: 0.4 }));
