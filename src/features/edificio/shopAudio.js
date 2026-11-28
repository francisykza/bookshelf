// Sonidos de la tienda del bajo (1.67, SPEC §67): sintetizados con Web Audio, suaves y breves, uno por acción, y solo
// después de que la persona toque algo (el contexto se crea con su gesto). Respetan el sonido de la app (`setMuted`).
// Papel que cruje, la solapa que se rasga, la carta que se da la vuelta y una nota por rareza (más notas cuanto más rara).
// Desde la 1.80, también los del casino del sótano.
import { sonarLumina } from '../../audio/lumina';

export function createShopSfx({ muted = false } = {}) {
  let ctx = null;
  let off = muted;

  function ensure() {
    if (off) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  /** Ruido filtrado (papel): `from` → `to` Hz de paso de banda. */
  function paper(gain, length, from, to, delay = 0) {
    const a = ensure();
    if (!a) return;
    const t = a.currentTime + delay;
    const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * length), a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.random());
    const src = a.createBufferSource();
    src.buffer = buffer;
    const band = a.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(from, t);
    band.frequency.exponentialRampToValueAtTime(to, t + length);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(band).connect(g).connect(a.destination);
    src.start(t);
    src.stop(t + length + 0.02);
  }

  function tone(type, freq, gain, length, delay = 0) {
    const a = ensure();
    if (!a) return;
    const t = a.currentTime + delay;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(g).connect(a.destination);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  const sounds = {
    tap: () => tone('sine', 520, 0.02, 0.06),
    rustle: () => paper(0.05, 0.14, 2400, 1400),
    tear: () => {
      paper(0.07, 0.32, 5200, 900);
      paper(0.04, 0.12, 3000, 2000, 0.05);
    },
    flip: () => paper(0.045, 0.08, 3200, 1800),
    'reveal-comun': () => tone('triangle', 523.25, 0.03, 0.45),
    'reveal-poco-comun': () => {
      tone('triangle', 523.25, 0.03, 0.45);
      tone('triangle', 783.99, 0.026, 0.6, 0.1);
    },
    'reveal-raro': () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => tone('triangle', f, 0.028, 0.7, k * 0.09));
      tone('sine', 2093, 0.008, 1.1, 0.36);
    },
    // Místicos (1.73): una escalera más alta y un brillo que se queda; el legendario, además, un acorde de campana
    'reveal-mistico': () => {
      [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, k) => tone('triangle', f, 0.026, 0.8, k * 0.08));
      [2349.32, 2959.96].forEach((f, k) => tone('sine', f, 0.007, 1.4, 0.42 + k * 0.12));
    },
    'reveal-legendario': () => {
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, k) => tone('triangle', f, 0.026, 0.9, k * 0.08));
      [1046.5, 1318.51, 1567.98].forEach((f) => tone('sine', f, 0.012, 1.8, 0.55));
      [3135.96, 2637.02, 3520].forEach((f, k) => tone('sine', f, 0.006, 1.2, 0.7 + k * 0.15));
    },
    buy: () => {
      tone('sine', 880, 0.025, 0.12);
      tone('sine', 1174.66, 0.022, 0.2, 0.07);
    },
    recycle: () => {
      paper(0.04, 0.12, 1800, 900);
      tone('triangle', 440, 0.022, 0.3, 0.08);
    },
    // El casino del sótano (1.80): la carta que se reparte, las fichas que caen y cómo acaba la mano (sin fanfarrias)
    // 1.170: las cartas que se reparten sobre el tapete, de Lumina SFX (mientras no han llegado, el papel de antes)
    deal: () => {
      const a = ensure();
      if (a && sonarLumina(a, a.destination, 'cartas')) return;
      paper(0.05, 0.07, 3600, 2200);
    },
    // La balanza de la Lonja: la caja que se apoya, el latón que cede y el sello que cae
    thunk: () => tone('triangle', 150, 0.05, 0.08),
    // La estiba: la sirena del barco al zarpar, dos notas graves y bajitas
    bocina: () => [110, 82.41].forEach((f, k) => tone('sawtooth', f, 0.018, 0.55, k * 0.5)),
    creak: () => {
      paper(0.03, 0.45, 800, 320);
      tone('triangle', 96, 0.02, 0.14, 0.4);
    },
    stamp: () => {
      tone('square', 104, 0.035, 0.08);
      paper(0.06, 0.07, 1500, 700);
      [659.25, 987.77].forEach((f, k) => tone('triangle', f, 0.02, 0.2, 0.12 + k * 0.08));
    },
    chips: () => [2093, 2349.32, 1975.53].forEach((f, k) => tone('sine', f, 0.012, 0.07, k * 0.05)),
    'mano-ganada': () => [523.25, 659.25, 783.99].forEach((f, k) => tone('triangle', f, 0.026, 0.35, k * 0.08)),
    'mano-veintiuna': () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => tone('triangle', f, 0.026, 0.45, k * 0.08));
      tone('sine', 2093, 0.008, 0.9, 0.34);
    },
    'mano-empate': () => [587.33, 587.33].forEach((f, k) => tone('triangle', f, 0.022, 0.22, k * 0.14)),
    'mano-perdida': () => tone('triangle', 392, 0.02, 0.4),
  };

  return {
    play(name) {
      if (!off) sounds[name]?.();
    },
    setMuted(value) {
      off = value;
      if (off && ctx?.state === 'running') ctx.suspend().catch(() => {});
    },
    destroy() {
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}
