// 1.172 · Los sonidos de la caja de cartón de una pieza de miniatura (CajaMiniatura.jsx): propios y sintetizados con Web Audio,
// breves y bajitos, uno por gesto y por material (la cinta de embalar, el cartón, la viruta, el papel de seda, la madera de la
// pieza y el clic al encajar). Van por el bus de efectos de la app (uiSfxBus): respetan «Sonidos táctiles» y su volumen, y nada
// suena antes de que la persona toque algo.
import { uiSfxBus } from '../../audio/uiSounds';

let ruidoBuf = null;
function ruidoDe(ctx) {
  if (!ruidoBuf || ruidoBuf.sampleRate !== ctx.sampleRate) {
    const n = Math.floor(ctx.sampleRate * 0.8);
    ruidoBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1;
  }
  return ruidoBuf;
}
function env(ctx, t, pico, ataque, caida) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
  return g;
}
function tono(b, { f, a = f, tipo = 'sine', pico = 0.05, ataque = 0.004, caida = 0.12, d = 0 }) {
  const t = b.ctx.currentTime + 0.005 + d;
  const o = b.ctx.createOscillator();
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  if (a !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + ataque + caida);
  o.connect(env(b.ctx, t, pico, ataque, caida)).connect(b.out);
  o.start(t);
  o.stop(t + ataque + caida + 0.03);
}
function ruido(b, { f, q = 1, tipo = 'bandpass', pico = 0.2, ataque = 0.004, caida = 0.06, barrido = 1, d = 0 }) {
  const t = b.ctx.currentTime + 0.005 + d;
  const s = b.ctx.createBufferSource();
  s.buffer = ruidoDe(b.ctx);
  const fl = b.ctx.createBiquadFilter();
  fl.type = tipo;
  fl.frequency.setValueAtTime(f, t);
  if (barrido !== 1) fl.frequency.exponentialRampToValueAtTime(f * barrido, t + ataque + caida);
  fl.Q.value = q;
  s.connect(fl)
    .connect(env(b.ctx, t, pico, ataque, caida))
    .connect(b.out);
  s.start(t, Math.random() * 0.4);
  s.stop(t + ataque + caida + 0.03);
}

const SONIDOS = {
  /** El cúter que avanza por la cinta: un chasquido corto y pegajoso por cada tramo (más agudo cuanto más corre el dedo). */
  rasga: (b, k = 0) => ruido(b, { f: 2600 + k * 900 + Math.random() * 500, q: 2.2, pico: 0.12, ataque: 0.002, caida: 0.028 }),
  /** La cinta que se suelta del todo: el último tirón y el cartón que respira. */
  cinta: (b) => {
    ruido(b, { f: 3800, q: 1.6, pico: 0.16, ataque: 0.002, caida: 0.06, barrido: 0.45 });
    ruido(b, { tipo: 'lowpass', f: 700, q: 0.7, pico: 0.12, ataque: 0.01, caida: 0.12, d: 0.05 });
  },
  /** Una solapa que se abre: el cartón que se dobla por su pliegue y cae, con su golpe blando. */
  solapa: (b) => {
    ruido(b, { f: 1500, q: 0.9, pico: 0.1, ataque: 0.02, caida: 0.08, barrido: 0.5 });
    ruido(b, { tipo: 'lowpass', f: 520, q: 0.8, pico: 0.22, ataque: 0.004, caida: 0.11, d: 0.09 });
    tono(b, { f: 150, a: 96, pico: 0.07, caida: 0.1, d: 0.09 });
  },
  /** La viruta que se aparta: un roce seco y crujiente. */
  viruta: (b) => ruido(b, { f: 4800 + Math.random() * 1600, q: 0.8, pico: 0.07, ataque: 0.006, caida: 0.05 + Math.random() * 0.03, barrido: 0.7 }),
  /** El papel de seda que se abre al sacar la pieza. */
  seda: (b) => {
    for (let i = 0; i < 3; i += 1) ruido(b, { f: 6200 - i * 700, q: 0.7, pico: 0.06 - i * 0.012, ataque: 0.01, caida: 0.07, barrido: 0.6, d: i * 0.06 });
  },
  /** La pieza en la mano: un toque de madera y una notita de cajita de música. */
  pieza: (b) => {
    tono(b, { f: 520, a: 505, pico: 0.06, ataque: 0.003, caida: 0.16 });
    tono(b, { f: 2030, pico: 0.01, ataque: 0.002, caida: 0.04 });
    for (const [k, f] of [523.25, 659.25, 784].entries()) tono(b, { f, pico: 0.028, ataque: 0.008, caida: 0.5, d: 0.12 + k * 0.11 });
  },
  /** Al encajar en su sitio: el clic de la madera, el golpecito y un brillo pequeño. */
  encaja: (b) => {
    tono(b, { f: 1900, a: 1500, tipo: 'triangle', pico: 0.04, ataque: 0.001, caida: 0.025 });
    ruido(b, { f: 2400, q: 3, pico: 0.12, ataque: 0.001, caida: 0.02 });
    tono(b, { f: 330, a: 290, pico: 0.08, ataque: 0.003, caida: 0.12, d: 0.02 });
    for (const [k, f] of [1046.5, 1318.5, 1568].entries()) tono(b, { f, pico: 0.018, ataque: 0.004, caida: 0.35, d: 0.14 + k * 0.07 });
  },
};

/** Suena un gesto de la caja (con «Sonidos táctiles»; un fallo de audio nunca bloquea nada). */
export function sonarCaja(nombre, dato) {
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window.__cajaSonidos ??= []).push(nombre);
  try {
    const b = uiSfxBus();
    if (b && SONIDOS[nombre]) SONIDOS[nombre](b, dato);
  } catch {
    /* nada */
  }
}
