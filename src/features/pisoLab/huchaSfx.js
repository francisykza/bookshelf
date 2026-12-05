// 1.208 · Los sonidos de la hucha (cerdoHucha.js) y, desde la 1.209, los del calendario de la puerta (calendarioPuerta.js): propios y sintetizados con Web Audio, breves y bajitos. La moneda que entra por la
// ranura (un tintineo metálico que cae en el montón de dentro, más grave cuanto más llena), el cristal que se asienta, los golpecitos
// de la hucha llena (vidrio que canta, cada vez más agudo), el temblor de antes de romperse, el cristal que se rompe, la lluvia de
// monedas y la hucha nueva que llega. Van por el bus de
// efectos de la app (uiSfxBus): respetan «Sonidos táctiles» y su volumen, y nada suena antes de que la persona toque algo.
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
function tono(b, { f, a = f, tipo = 'sine', pico = 0.05, ataque = 0.003, caida = 0.12, d = 0 }) {
  const t = b.ctx.currentTime + 0.005 + d;
  const o = b.ctx.createOscillator();
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  if (a !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + ataque + caida);
  o.connect(env(b.ctx, t, pico, ataque, caida)).connect(b.out);
  o.start(t);
  o.stop(t + ataque + caida + 0.03);
}
function ruido(b, { f, q = 1, tipo = 'bandpass', pico = 0.2, ataque = 0.003, caida = 0.06, barrido = 1, d = 0 }) {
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

/** Una moneda: dos parciales metálicos que no son armónicos (suena a metal, no a campanita). */
const tin = (b, f, pico, d = 0) => {
  tono(b, { f, pico, caida: 0.18, d });
  tono(b, { f: f * 2.76, pico: pico * 0.45, caida: 0.09, d });
  tono(b, { f: f * 5.4, pico: pico * 0.2, caida: 0.04, d });
};

const SONIDOS = {
  /** Las monedas que salen de la mano. */
  echa: (b) => ruido(b, { f: 5200, q: 1.4, pico: 0.05, ataque: 0.01, caida: 0.08, barrido: 0.7 }),
  /** Una moneda que entra por la ranura y cae dentro (cada una un poco distinta). */
  moneda: (b, k = 0) => {
    tin(b, 2350 + ((k * 137) % 400), 0.045);
    ruido(b, { f: 3400, q: 3, pico: 0.06, ataque: 0.001, caida: 0.02, d: 0.01 });
    tin(b, 1650 + ((k * 211) % 300), 0.03, 0.08);
    tono(b, { f: 420, a: 380, pico: 0.035, caida: 0.07, d: 0.09 });
  },
  /** El cerdito que se asienta en la balda: cristal sobre madera, con su nota limpia. */
  asienta: (b) => {
    tono(b, { f: 1760, pico: 0.022, ataque: 0.002, caida: 0.3 });
    tono(b, { f: 1760 * 2.32, pico: 0.008, ataque: 0.002, caida: 0.16 });
    ruido(b, { tipo: 'lowpass', f: 600, q: 0.7, pico: 0.12, ataque: 0.003, caida: 0.07 });
  },
  /** Un golpecito con el nudillo en la hucha llena: el vidrio canta (parciales no armónicos que se apagan despacio) y suenan las
   * monedas de dentro; cada uno, más agudo. */
  golpe: (b, k = 1) => {
    const f = 1320 + k * 180;
    tono(b, { f, pico: 0.045, ataque: 0.002, caida: 0.42 });
    tono(b, { f: f * 2.32, pico: 0.018, ataque: 0.002, caida: 0.24 });
    tono(b, { f: f * 4.25, pico: 0.008, ataque: 0.001, caida: 0.1 });
    ruido(b, { f: 3800, q: 2, pico: 0.05, ataque: 0.001, caida: 0.02 });
    for (let i = 0; i < 2 + k; i += 1) tin(b, 1900 + Math.random() * 900, 0.014, 0.03 + i * 0.035);
  },
  /** Antes de romperse: el cristal que tiembla sobre la madera y las monedas de dentro. */
  tiembla: (b) => {
    for (let i = 0; i < 8; i += 1) {
      ruido(b, { tipo: 'lowpass', f: 700, q: 0.9, pico: 0.05 + i * 0.008, ataque: 0.002, caida: 0.03, d: i * 0.08 });
      tin(b, 2000 + Math.random() * 900, 0.012, i * 0.08 + 0.02);
    }
  },
  /** El cristal que se rompe: un chasquido brillante, las esquirlas que tintinean al caer y un golpe sordo. */
  rompe: (b) => {
    ruido(b, { f: 6200, q: 0.7, pico: 0.22, ataque: 0.001, caida: 0.12, barrido: 0.55 });
    ruido(b, { tipo: 'lowpass', f: 420, q: 0.8, pico: 0.22, ataque: 0.004, caida: 0.14, d: 0.01 });
    for (let i = 0; i < 12; i += 1) {
      const f = 2600 + Math.random() * 3200;
      const d = 0.05 + i * 0.045 + Math.random() * 0.04;
      tono(b, { f, pico: 0.018, ataque: 0.001, caida: 0.14, d });
      tono(b, { f: f * 2.4, pico: 0.006, ataque: 0.001, caida: 0.06, d });
    }
  },
  /** La lluvia de monedas sobre la madera. */
  lluvia: (b) => {
    for (let i = 0; i < 16; i += 1) tin(b, 1900 + Math.random() * 1400, 0.02 + Math.random() * 0.015, i * 0.045 + Math.random() * 0.03);
  },
  // 1.209 · Los del calendario de la puerta (calendarioPuerta.js)
  /** Coger el sello de goma: un roce de madera. */
  coge: (b) => ruido(b, { f: 1400, q: 0.9, pico: 0.05, ataque: 0.01, caida: 0.07, barrido: 0.6 }),
  /** El sello que estampa en el papel contra la puerta: un golpe sordo y el papel. */
  sello: (b) => {
    ruido(b, { tipo: 'lowpass', f: 420, q: 0.8, pico: 0.28, ataque: 0.002, caida: 0.09 });
    tono(b, { f: 180, a: 120, tipo: 'triangle', pico: 0.06, ataque: 0.002, caida: 0.08 });
    ruido(b, { f: 2600, q: 0.7, pico: 0.05, ataque: 0.004, caida: 0.06, d: 0.02 });
  },
  /** El premio: las monedas que saltan y tres notas que suben (con la miniatura, una más y más larga). */
  premio: (b, k = 1) => {
    for (let i = 0; i < 6; i += 1) tin(b, 2000 + Math.random() * 1200, 0.02, 0.04 + i * 0.05);
    const notas = k > 1 ? [523.25, 659.25, 784, 1046.5] : [587.33, 739.99, 880];
    for (const [i, f] of notas.entries()) tono(b, { f, pico: 0.028, ataque: 0.006, caida: i === notas.length - 1 ? 0.5 : 0.18, d: 0.12 + i * 0.1 });
  },
  // 1.210 · Los del huertecito (huertoTerraza.js)
  /** El agua de la regadera sobre la tierra: un chorrito suave que se oye más lleno cuanto más has regado. */
  agua: (b, f = 0) => {
    ruido(b, { tipo: 'lowpass', f: 900 + f * 500, q: 0.8, pico: 0.05, ataque: 0.02, caida: 0.14 });
    ruido(b, { f: 2400 + Math.random() * 900, q: 4, pico: 0.018, ataque: 0.002, caida: 0.03, d: 0.05 });
    if (Math.random() < 0.35) tono(b, { f: 700 + Math.random() * 300, a: 1100, pico: 0.012, ataque: 0.002, caida: 0.05, d: 0.08 });
  },
  /** El sobre de semillas que se sacude: papel y semillitas que caen en la tierra. */
  semillas: (b) => {
    for (let i = 0; i < 5; i += 1) ruido(b, { f: 3800, q: 1.2, pico: 0.04, ataque: 0.004, caida: 0.05, barrido: 0.7, d: i * 0.13 });
    for (let i = 0; i < 6; i += 1) ruido(b, { tipo: 'lowpass', f: 900, q: 1, pico: 0.035, ataque: 0.001, caida: 0.02, d: 0.25 + i * 0.09 });
  },
  /** Crecer: un brote que asoma, con dos notas de madera. */
  brota: (b) => {
    tono(b, { f: 392, a: 520, tipo: 'triangle', pico: 0.035, ataque: 0.004, caida: 0.12 });
    tono(b, { f: 784, tipo: 'sine', pico: 0.02, ataque: 0.004, caida: 0.3, d: 0.1 });
  },
  /** Recoger: el chasquido de la tijera de podar y las hojas. */
  cosecha: (b) => {
    ruido(b, { f: 5200, q: 2.5, pico: 0.08, ataque: 0.001, caida: 0.025 });
    tono(b, { f: 2900, a: 2400, pico: 0.02, ataque: 0.001, caida: 0.04 });
    ruido(b, { f: 2600, q: 0.8, pico: 0.05, ataque: 0.01, caida: 0.12, barrido: 0.6, d: 0.04 });
  },
  /** La hucha nueva que llega: un golpecito y dos notas de cajita de música. */
  nueva: (b) => {
    tono(b, { f: 660, a: 620, tipo: 'triangle', pico: 0.03, caida: 0.1, d: 0.42 });
    for (const [k, f] of [784, 1046.5].entries()) tono(b, { f, pico: 0.025, ataque: 0.006, caida: 0.4, d: 0.5 + k * 0.12 });
  },
};

/** Suena un momento de la hucha (con «Sonidos táctiles»; un fallo de audio nunca bloquea nada). */
export function sonarHucha(nombre, dato) {
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window.__huchaSonidos ??= []).push(nombre);
  try {
    const b = uiSfxBus();
    if (b && SONIDOS[nombre]) SONIDOS[nombre](b, dato);
  } catch {
    /* nada */
  }
}
