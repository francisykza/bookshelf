// Sonidos de interfaz (SPEC §17.5): un catálogo semántico de eventos por material (papel, madera, cerámica,
// latón), sintetizados con Web Audio (procedurales: no son grabaciones). Única entrada: `playUiSound(evento)`.
// Reutiliza el AudioContext del ambiente con un bus de efectos propio y volumen independiente; como máximo tres
// sonidos breves a la vez y 80 ms entre repeticiones del mismo evento. Un fallo de audio nunca bloquea nada.
import { bell, sfxEnabled, sharedAudio } from './ambientAudio';

const MIN_GAP_MS = 100;
/** Un toque, un sonido: dentro de esta ventana solo pasa lo más importante (lo confirmado, luego navegar, luego el clic). */
const ARBITER_MS = 100;
const PRIORITY = { toque: 0, save: 3, pageLeaves: 3, noteSave: 3, 'save-success': 3, 'save-error': 3, 'computer-open': 2, 'panel-open': 2, 'panel-close': 2, computerOn: 2, libraryOpen: 2, bookOpen: 2, bookClose: 2, atticOpen: 2, close: 2, visit: 2, envelope: 2 };
/** Los efectos de la 1.90 nacen a 0,08 como máximo; aquí se compensa para que los controles den un nivel que se oiga. */
const SOFT_TRIM = 2.5;
/** El ruido filtrado pierde casi toda su energía en el filtro: medido en la salida, necesita más para igualar a los tonos. */
const SOFT_NOISE_TRIM = 7.5;
const MAX_VOICES = 3;
let volume = 0.25;
let bus = null;
let busCtx = null;
let noiseBuf = null;
let soft = null;
let softNoise = null;
let target = null;
let lastPlay = { at: -Infinity, priority: 0 };

/** Volumen de los efectos de interfaz (0–1); por defecto 25 %. */
export function setUiVolume(v) {
  volume = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.25));
  if (bus) bus.gain.value = volume;
}

/**
 * Puerta de reproducción (pura, para pruebas): limita repeticiones del mismo evento y voces simultáneas.
 * `now` en ms. Devuelve `true` si se puede sonar y registra la voz durante `durationMs`.
 */
export function createSoundGate({ minGap = MIN_GAP_MS, maxVoices = MAX_VOICES } = {}) {
  const last = new Map();
  let voices = [];
  return (event, now, durationMs) => {
    voices = voices.filter((end) => end > now);
    if (now - (last.get(event) ?? -Infinity) < minGap) return false;
    if (voices.length >= maxVoices) return false;
    last.set(event, now);
    voices.push(now + durationMs);
    return true;
  };
}
const gate = createSoundGate();

/** Registro de eventos en desarrollo (para las pruebas de emisión única); no existe en producción. */
const log = (event) => {
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window.__uiSoundLog ??= []).push({ event, at: Math.round(performance.now()) });
};

function ensureBus() {
  const shared = sharedAudio();
  if (!shared) return null;
  if (!bus || busCtx !== shared.ctx) {
    busCtx = shared.ctx;
    bus = shared.ctx.createGain();
    bus.gain.value = volume;
    bus.connect(shared.master);
    soft = shared.ctx.createGain();
    soft.gain.value = SOFT_TRIM;
    soft.connect(bus);
    softNoise = shared.ctx.createGain();
    softNoise.gain.value = SOFT_NOISE_TRIM;
    softNoise.connect(bus);
    const len = Math.floor(shared.ctx.sampleRate * 0.5);
    noiseBuf = shared.ctx.createBuffer(1, len, shared.ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
  }
  return shared.ctx;
}

/**
 * El bus de efectos (con el volumen de «Sonidos táctiles») para quien sintetiza sonidos propios, como la barra del café
 * (1.121); null si los efectos están apagados o no hay audio. Nunca lanza.
 */
export function uiSfxBus() {
  try {
    if (!sfxEnabled()) return null;
    const ctx = ensureBus();
    return ctx ? { ctx, out: bus } : null;
  } catch {
    return null;
  }
}

/** Envolvente con rampas cortas (sin clics de audio). */
function envelope(ctx, t, peak, attack, release) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
  return g;
}

/** Ruido filtrado: papel (agudo, con barrido), algodón (suave), madera (banda media). */
function noise(ctx, t, { type = 'bandpass', freq, q = 1, peak, attack = 0.006, release, sweep = 1 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (sweep !== 1) f.frequency.exponentialRampToValueAtTime(freq * sweep, t + attack + release);
  f.Q.value = q;
  const env = envelope(ctx, t, peak, attack, release);
  src.connect(f).connect(env).connect(target ? softNoise : bus);
  src.start(t, Math.random() * 0.3);
  src.stop(t + attack + release + 0.02);
}

/** Tono con decaimiento: golpe de madera (grave), cerámica o latón (agudos inarmónicos). */
function tone(ctx, t, { freq, peak, attack = 0.003, release, type = 'sine', glide = 1 }) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (glide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * glide, t + attack + release);
  const env = envelope(ctx, t, peak, attack, release);
  osc.connect(env).connect(target ?? bus);
  osc.start(t);
  osc.stop(t + attack + release + 0.02);
}

/** Hojas que pasan: varios golpes breves de papel, cada uno más suave (el carácter del papel, no su volumen). */
function pages(ctx, t, count, { freq = 3200, peak = 0.26, step = 0.07 } = {}) {
  for (let i = 0; i < count; i += 1) {
    noise(ctx, t + i * step + (i % 2) * 0.012, { freq: freq * (1 - i * 0.06), q: 0.8, peak: peak * (1 - i * 0.2), attack: 0.008, release: 0.06, sweep: 0.55 });
  }
}

/** Las voces suaves de «Escritorio del puerto»: pasan por su compensación de nivel. */
const softly = (draw) => (c, t) => {
  target = soft;
  try {
    draw(c, t);
  } finally {
    target = null;
  }
};

/** Recetas por evento (SPEC §17.5, §35.4): material, nivel normalizado y duración objetivo (ms). */
const RECIPES = {
  // 1.180 · El toque global (toqueGlobal.js), elegido por Francisco entre tres muestras («Madera»): un golpecito seco y cálido de
  // madera para todo lo que se toca y no tiene sonido propio. Es lo menos importante: cualquier otro sonido del mismo toque gana.
  toque: {
    ms: 70,
    play: (c, t) => {
      tone(c, t, { freq: 460, peak: 0.32, attack: 0.002, release: 0.06, glide: 0.88 });
      tone(c, t, { freq: 1180, peak: 0.05, attack: 0.002, release: 0.025 });
      noise(c, t, { freq: 1300, q: 1.6, peak: 0.12, attack: 0.002, release: 0.02 });
    },
  },
  // 1.90 · Madera y papel, un golpe seco
  'ui-press': { ms: 35, play: softly((c, t) => noise(c, t, { freq: 1400, q: 1, peak: 0.07, attack: 0.003, release: 0.032 })) },
  // 1.90 · Roce leve de papel, de 900 a 2400 Hz
  'panel-open': { ms: 100, play: softly((c, t) => noise(c, t, { freq: 900, q: 0.9, peak: 0.06, attack: 0.03, release: 0.07, sweep: 2.67 })) },
  // 1.90 · El mismo papel, más corto y más bajo
  'panel-close': { ms: 70, play: softly((c, t) => noise(c, t, { freq: 2000, q: 0.9, peak: 0.04, attack: 0.02, release: 0.05, sweep: 0.6 })) },
  // 1.90 · Mi y sol, dos notas suaves de 70 ms separadas 25 ms
  'computer-open': {
    ms: 180,
    play: softly((c, t) => {
      tone(c, t, { freq: 659.25, peak: 0.08, attack: 0.008, release: 0.062 });
      tone(c, t + 0.095, { freq: 783.99, peak: 0.08, attack: 0.008, release: 0.062 });
    }),
  },
  // 1.90 · Guardado confirmado: do, mi y sol, ligados
  'save-success': {
    ms: 220,
    play: softly((c, t) => [523.25, 659.25, 783.99].forEach((freq, i) => tone(c, t + i * 0.06, { freq, peak: 0.075, attack: 0.01, release: 0.09 }))),
  },
  // 1.90 · No se ha guardado: dos pulsos graves, sin alarma
  'save-error': {
    ms: 130,
    play: softly((c, t) => [0, 0.075].forEach((at) => tone(c, t + at, { freq: 220, peak: 0.08, attack: 0.005, release: 0.05 }))),
  },
  // C · Libro que se desliza sobre la madera y se asienta (fricción grave, sin papel)
  libraryOpen: {
    ms: 340,
    play: (c, t) => {
      noise(c, t, { freq: 520, q: 1.3, peak: 0.36, attack: 0.04, release: 0.24, sweep: 0.75 });
      tone(c, t + 0.27, { freq: 150, peak: 0.2, release: 0.07, glide: 0.85 });
    },
  },
  // A · Cubierta que se abre (golpe blando) y hojas que se desplazan: el papel predomina
  bookOpen: {
    ms: 420,
    play: (c, t) => {
      tone(c, t, { freq: 95, peak: 0.16, release: 0.08, glide: 0.8 });
      noise(c, t, { type: 'lowpass', freq: 700, q: 0.6, peak: 0.12, release: 0.05 });
      pages(c, t + 0.06, 4);
      noise(c, t + 0.06, { type: 'highpass', freq: 2500, q: 0.5, peak: 0.07, attack: 0.03, release: 0.26 });
    },
  },
  // A · Cerrar el libro: cubierta suave, más baja
  bookClose: { ms: 160, play: (c, t) => (tone(c, t, { freq: 82, peak: 0.12, release: 0.09, glide: 0.85 }), noise(c, t, { type: 'lowpass', freq: 900, q: 0.6, peak: 0.1, release: 0.08 })) },
  // B · Arranque del ordenador: un clic pequeño y tres notas suaves ascendentes (sin pitidos)
  computerOn: {
    ms: 760,
    play: (c, t) => {
      noise(c, t, { freq: 3400, q: 6, peak: 0.1, attack: 0.002, release: 0.015 });
      tone(c, t, { freq: 1700, peak: 0.03, attack: 0.002, release: 0.02 });
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        tone(c, t + 0.09 + i * 0.13, { freq, peak: 0.075, attack: 0.025, release: 0.42, type: 'triangle' });
        tone(c, t + 0.09 + i * 0.13, { freq: freq / 2, peak: 0.03, attack: 0.03, release: 0.36 });
      });
    },
  },
  // B · Cambiar de app: el clic, sin el arranque
  appSwitch: { ms: 50, play: (c, t) => (noise(c, t, { freq: 2800, q: 5, peak: 0.13, attack: 0.002, release: 0.02 }), tone(c, t, { freq: 1200, peak: 0.025, attack: 0.002, release: 0.02 })) },
  // Hoja de algodón
  diaryTab: { ms: 95, play: (c, t) => noise(c, t, { type: 'lowpass', freq: 2000, q: 0.5, peak: 0.3, release: 0.085 }) },
  // Paso de página breve
  monthTurn: { ms: 90, play: (c, t) => noise(c, t, { type: 'highpass', freq: 3000, q: 0.6, peak: 0.28, release: 0.08, sweep: 0.55 }) },
  // Hojas que se asientan al confirmar una lectura (1.46): tres pasos de papel suaves, sin campana
  pageLeaves: { ms: 260, play: (c, t) => pages(c, t, 3, { freq: 2900, peak: 0.22, step: 0.06 }) },
  // Toque suave de madera
  select: { ms: 60, play: (c, t) => (tone(c, t, { freq: 420, peak: 0.3, release: 0.05, glide: 0.9 }), noise(c, t, { freq: 1300, q: 2, peak: 0.12, release: 0.03 })) },
  // Contacto de lápiz
  pencil: { ms: 55, play: (c, t) => noise(c, t, { freq: 4200, q: 3, peak: 0.22, attack: 0.004, release: 0.045 }) },
  // D · Guardar una nota: dos trazos breves de lápiz sobre papel
  noteSave: {
    ms: 230,
    play: (c, t) => {
      noise(c, t, { freq: 5000, q: 2.4, peak: 0.2, attack: 0.012, release: 0.09, sweep: 1.25 });
      noise(c, t + 0.13, { freq: 5600, q: 2.4, peak: 0.15, attack: 0.01, release: 0.06, sweep: 0.85 });
    },
  },
  // E · Rincón y comunidad: llamada cálida de dos notas, como una visita
  visit: {
    ms: 640,
    play: (c, t) => {
      tone(c, t, { freq: 392, peak: 0.085, attack: 0.015, release: 0.42, type: 'triangle' });
      tone(c, t, { freq: 784, peak: 0.018, attack: 0.015, release: 0.2 });
      tone(c, t + 0.19, { freq: 523.25, peak: 0.08, attack: 0.015, release: 0.45, type: 'triangle' });
      tone(c, t + 0.19, { freq: 1046.5, peak: 0.016, attack: 0.015, release: 0.22 });
    },
  },
  // F · Sobre que se abre: solapa de papel grueso y la hoja que sale (sin golpe de cubierta ni hojas sueltas)
  envelope: {
    ms: 320,
    play: (c, t) => {
      noise(c, t, { type: 'lowpass', freq: 1800, q: 0.7, peak: 0.22, attack: 0.02, release: 0.12, sweep: 0.6 });
      noise(c, t + 0.11, { freq: 1500, q: 0.6, peak: 0.16, attack: 0.04, release: 0.17, sweep: 1.4 });
    },
  },
  // Sello sobre papel
  save: { ms: 130, play: (c, t) => (tone(c, t, { freq: 110, peak: 0.42, release: 0.11, glide: 0.7 }), noise(c, t, { type: 'lowpass', freq: 1400, q: 0.7, peak: 0.26, release: 0.08 })) },
  // Papel amortiguado
  close: { ms: 95, play: (c, t) => noise(c, t, { type: 'lowpass', freq: 1100, q: 0.5, peak: 0.3, release: 0.085, sweep: 0.6 }) },
  // Cerámica suave
  timer: { ms: 120, play: (c, t) => (tone(c, t, { freq: 2350, peak: 0.12, release: 0.11 }), tone(c, t, { freq: 6100, peak: 0.03, release: 0.06 })) },
  // G · Entrar en la colección: una pieza de cerámica que se apoya en la madera (sin fanfarria)
  atticOpen: {
    ms: 220,
    play: (c, t) => {
      tone(c, t, { freq: 240, peak: 0.14, release: 0.05, glide: 0.9 });
      tone(c, t + 0.01, { freq: 660, peak: 0.08, release: 0.18 });
      tone(c, t + 0.01, { freq: 1650, peak: 0.025, release: 0.1 });
    },
  },
  // Contacto discreto sobre madera
  figureSelect: { ms: 70, play: (c, t) => tone(c, t, { freq: 300, peak: 0.26, release: 0.06, glide: 0.85 }) },
};

if (import.meta.env?.DEV && typeof window !== 'undefined') queueMicrotask(() => (window.__playUiSound = playUiSound));

export const UI_EVENTS = [...Object.keys(RECIPES), 'sessionEnd'];

/**
 * Reproduce un evento de interfaz. Respeta «Sonidos táctiles», la puerta de repeticiones y voces, y no lanza
 * nunca: si el navegador no permite audio todavía, simplemente no suena.
 */
export function playUiSound(event, { force = false } = {}) {
  try {
    if (!force && !sfxEnabled()) return false;
    if (event === 'sessionEnd') {
      log(event);
      bell();
      return true;
    }
    const recipe = RECIPES[event];
    if (!recipe) return false;
    const now = performance.now();
    const priority = PRIORITY[event] ?? 1;
    if (now - lastPlay.at < ARBITER_MS && lastPlay.priority >= priority) return false;
    if (!gate(event, now, recipe.ms)) return false;
    lastPlay = { at: now, priority };
    // Se registra la emisión (una por acción) aunque el navegador aún no permita reproducir audio
    log(event);
    const ctx = ensureBus();
    if (!ctx) return false;
    recipe.play(ctx, ctx.currentTime + 0.005);
    return true;
  } catch {
    return false;
  }
}
