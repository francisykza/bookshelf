// El sonido de Libo al tocarle (1.180). Francisco, 29-11-2026: «quites el sonido del gato, solo que suene algo cozy cuando lo
// presiones»; de tres muestras eligió la kalimba (30-11-2026): dos notas pulsadas que suben (re y la), cálidas, con un poco de
// sala. Sustituye al gato de Lumina SFX (1.170) y al maullido sintetizado de antes. Suena por el bus de «Sonidos táctiles»,
// así que respeta el silencio y su volumen, y solo tras un toque (el AudioContext no existe antes). Un fallo de audio no
// bloquea nada.
import { uiSfxBus } from '../../audio/uiSounds';

let ultimo = -Infinity;
const salas = new WeakMap();

export function sonarLibo() {
  try {
    const bus = uiSfxBus();
    if (!bus) return false;
    const { ctx, out } = bus;
    const now = performance.now();
    // Si le tocas muy seguido no se amontona
    if (now - ultimo < 350) return false;
    ultimo = now;
    dibujarSonidoLibo(ctx, out, ctx.currentTime + 0.01);
    if (import.meta.env?.DEV && typeof window !== 'undefined') (window.__uiSoundLog ??= []).push({ event: 'libo', at: Math.round(now) });
    return true;
  } catch {
    return false;
  }
}

/** Una sala pequeña y cálida para la cola de las notas (una por contexto de audio). */
function sala(ctx, out) {
  let s = salas.get(ctx);
  if (!s || s.out !== out) {
    const n = Math.round(ctx.sampleRate * 0.9);
    const ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const d = ir.getChannelData(ch);
      let x = 11 + ch;
      for (let i = 0; i < n; i += 1) {
        x = (x * 16807) % 2147483647;
        d[i] = ((x / 2147483647) * 2 - 1) * Math.pow(1 - i / n, 3.2);
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = ir;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 2400;
    const humedo = ctx.createGain();
    humedo.gain.value = 0.22;
    conv.connect(filtro).connect(humedo).connect(out);
    s = { out, entrada: conv };
    salas.set(ctx, s);
  }
  return s.entrada;
}

function nota(ctx, destinos, t, freq, peak, largo) {
  const parcial = (f, p, a, r, type = 'sine') => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(p, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
    o.connect(g);
    destinos.forEach((d) => g.connect(d));
    o.start(t);
    o.stop(t + a + r + 0.05);
  };
  // La fundamental (triángulo, cálida), un parcial alto que se apaga antes y el golpecito de la lengüeta
  parcial(freq, peak, 0.004, largo, 'triangle');
  parcial(freq * 2.01, peak * 0.18, 0.003, largo * 0.35);
  parcial(freq * 4.2, peak * 0.05, 0.002, 0.05);
  // El roce de la lengüeta al soltarla: un pellizco de ruido de 20 ms
  const len = Math.round(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let x = 7;
  for (let i = 0; i < len; i += 1) {
    x = (x * 16807) % 2147483647;
    d[i] = (x / 2147483647) * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 2200;
  f.Q.value = 1.5;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak * 0.2, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
  src.connect(f).connect(g).connect(destinos[0]);
  src.start(t);
}

/** La kalimba sobre cualquier contexto de audio (también uno sin conexión, para grabarla y enseñarla). Dura ~1,2 s con su cola. */
export function dibujarSonidoLibo(ctx, out, t) {
  const destinos = [out, sala(ctx, out)];
  nota(ctx, destinos, t, 587.33, 0.3, 0.45);
  nota(ctx, destinos, t + 0.13, 880, 0.26, 0.6);
}
