// 1.170 · Los sonidos de Lumina SFX (https://github.com/LuminaBench/lumina-sfx; Francisco, 27-11-2026, tras escuchar las
// muestras: «Ponlos todos menos el de la lluvia»). Son la excepción aprobada a «sonidos propios y sintetizados», solo para
// estos 14: renderizados una vez a MP3 pequeños en `public/media/sonido/lumina/` (con su LICENSE y sus créditos al lado),
// cada uno con el volumen del sonido de la app al que sustituye. Nunca se mete aquí su motor ni su catálogo.
// Se piden solo con el sonido encendido y se decodifican una vez; mientras no han llegado (o si fallan), quien los usa
// suena como antes (lo sintetizado), así que nada se queda mudo ni se bloquea. Siguen las reglas de efectos de siempre: van
// por el bus que les pase quien llama (el de «Sonidos táctiles», con su volumen) y nunca suenan sin un toque antes.

const RUTA = '/media/sonido/lumina/';
export const LUMINA = ['pagina', 'libro-cierra', 'taza-mesa', 'cucharilla', 'molinillo', 'tetera', 'cobrar', 'bolsita', 'cajon', 'paso', 'toque', 'libo', 'cartas', 'chimenea'];

const listos = new Map();
const pidiendo = new Map();
let decodificador = null;

function contexto() {
  if (decodificador) return decodificador;
  const OAC = typeof window !== 'undefined' ? window.OfflineAudioContext || window.webkitOfflineAudioContext : null;
  decodificador = OAC ? new OAC(1, 1, 44100) : null;
  return decodificador;
}

function decodificar(datos) {
  const ctx = contexto();
  if (!ctx) return Promise.reject(new Error('sin Web Audio'));
  // Safari antiguo solo acepta la forma con funciones
  return new Promise((ok, mal) => {
    const p = ctx.decodeAudioData(datos, ok, mal);
    if (p && typeof p.then === 'function') p.then(ok, mal);
  });
}

/** El tramo que suena (sin el silencio que el MP3 añade al principio y al final), para los bucles. */
function tramo(buf) {
  const d = buf.getChannelData(0);
  let a = 0;
  let z = d.length - 1;
  while (a < z && Math.abs(d[a]) < 1e-4) a += 1;
  while (z > a && Math.abs(d[z]) < 1e-4) z -= 1;
  return { desde: a / buf.sampleRate, dura: (z - a + 1) / buf.sampleRate };
}

/** Pedir y decodificar los sonidos (una vez cada uno). Devuelve una promesa que nunca falla. */
export function precargarLumina(nombres = LUMINA) {
  if (typeof fetch !== 'function') return Promise.resolve();
  return Promise.all(
    nombres.map((n) => {
      if (listos.has(n)) return null;
      if (!pidiendo.has(n)) {
        const p = fetch(`${RUTA}${n}.mp3`)
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
          .then(decodificar)
          .then((buf) => listos.set(n, { buf, ...tramo(buf) }))
          .catch(() => {})
          .finally(() => pidiendo.delete(n));
        pidiendo.set(n, p);
      }
      return pidiendo.get(n);
    }),
  ).then(() => undefined);
}

export const luminaLista = (nombre) => listos.has(nombre);
// Para las pruebas: qué sonidos ya están decodificados
if (import.meta.env?.DEV && typeof window !== 'undefined') window.__luminaListos = () => [...listos.keys()];

/** El sonido decodificado (para medirlo o grabarlo), o null si aún no está. */
export const bufferLumina = (nombre) => listos.get(nombre)?.buf ?? null;

const ultimo = new Map();
/** Para las pruebas: qué ha sonado de Lumina, en orden (los bucles, con «:bucle»). */
const apuntar = (nombre) => {
  if (import.meta.env?.DEV && typeof window !== 'undefined') (window.__lumina ??= []).push(nombre);
};

/**
 * Sonar uno sobre `out` (de `ctx`). Devuelve false si aún no ha llegado: quien llama suena como antes. `cadaMs`: si ya sonó
 * hace menos, no se repite (el molinillo y la cucharilla, que se mueven a golpes, suenan seguidos y no amontonados) y
 * devuelve true igualmente, para que tampoco suene lo de antes.
 */
export function sonarLumina(ctx, out, nombre, { ganancia = 1, velocidad = 1, retraso = 0, cadaMs = 0 } = {}) {
  const s = listos.get(nombre);
  if (!s) {
    precargarLumina([nombre]);
    return false;
  }
  try {
    if (cadaMs) {
      const ahora = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (ahora - (ultimo.get(nombre) ?? -Infinity) < cadaMs) return true;
      ultimo.set(nombre, ahora);
    }
    const src = ctx.createBufferSource();
    src.buffer = s.buf;
    src.playbackRate.value = velocidad;
    let destino = out;
    if (ganancia !== 1) {
      const g = ctx.createGain();
      g.gain.value = ganancia;
      g.connect(out);
      destino = g;
    }
    src.connect(destino);
    src.start(ctx.currentTime + 0.005 + retraso);
    apuntar(nombre);
    return true;
  } catch {
    return false;
  }
}

/**
 * Un bucle (la chimenea): copias que se solapan con un fundido, para que no se note dónde empieza. Arranca con un fundido
 * suave. Devuelve { parar() }; si aún no ha llegado, arranca en cuanto llegue (salvo que se pare antes).
 */
export function bucleLumina(ctx, out, nombre, { ganancia = 1, fundido = 1.2 } = {}) {
  let parado = false;
  let timer = null;
  const fuentes = new Set();
  const g = ctx.createGain();
  g.gain.value = 0.0001;
  g.connect(out);
  const programar = (s, t) => {
    if (parado) return;
    const dura = Math.max(fundido * 2 + 0.5, s.dura);
    const src = ctx.createBufferSource();
    src.buffer = s.buf;
    const f = ctx.createGain();
    f.gain.setValueAtTime(0.0001, t);
    f.gain.linearRampToValueAtTime(1, t + fundido);
    f.gain.setValueAtTime(1, t + dura - fundido);
    f.gain.linearRampToValueAtTime(0.0001, t + dura);
    src.connect(f).connect(g);
    src.start(t, s.desde, dura);
    fuentes.add(src);
    src.onended = () => fuentes.delete(src);
    const siguiente = t + dura - fundido;
    timer = setTimeout(() => programar(s, siguiente), Math.max(50, (siguiente - ctx.currentTime - 0.5) * 1000));
  };
  const arrancar = () => {
    const s = listos.get(nombre);
    if (!s || parado) return;
    const t = ctx.currentTime + 0.05;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(ganancia, t + 1.5);
    programar(s, t);
    apuntar(`${nombre}:bucle`);
  };
  if (listos.has(nombre)) arrancar();
  else precargarLumina([nombre]).then(arrancar);
  return {
    parar() {
      if (parado) return;
      parado = true;
      clearTimeout(timer);
      try {
        const t = ctx.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
        g.gain.linearRampToValueAtTime(0.0001, t + 0.4);
        for (const src of fuentes) src.stop(t + 0.45);
        setTimeout(() => g.disconnect(), 600);
      } catch {
        /* nada */
      }
    },
  };
}
