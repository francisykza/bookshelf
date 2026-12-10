// 1.242.1 · Lo que ha fallado sin romper la pantalla (Francisco, 10-12-2026: su piso se quedaba en blanco, sin aviso ni pantalla de
// carga, y desde aquí no se podía ver su móvil). Se apuntan los últimos errores que no recoge la red de seguridad (promesas y
// efectos) y el paso en el que va tu piso, para enseñarlos en el aviso «Tu piso no termina de abrirse» y en la ficha de ?diag.
// Solo en memoria: no se guarda ni se manda a ningún sitio.

const MAX = 6;
const fallos = [];
let etapa = 'sin empezar';
const oyentes = new Set();
const avisar = () => oyentes.forEach((f) => f());

const texto = (x) => {
  if (!x) return 'desconocido';
  if (typeof x === 'string') return x;
  const msg = x.message ?? String(x);
  return x.name && x.name !== 'Error' ? `${x.name}: ${msg}` : msg;
};

/** Apunta un fallo (lo más reciente, primero). */
export function apuntarFallo(error, donde = '') {
  const t = `${donde ? `${donde}: ` : ''}${texto(error)}`.slice(0, 240);
  if (fallos[0]?.t === t) return;
  fallos.unshift({ t, hora: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) });
  fallos.length = Math.min(fallos.length, MAX);
  avisar();
}

/** El paso en el que va tu piso (código, montaje, ventanas, portadas, lista…). */
export function etapaPiso(e) {
  etapa = e;
  avisar();
}

export const fallosApuntados = () => fallos.slice();
export const etapaDelPiso = () => etapa;
export function escucharFallos(f) {
  oyentes.add(f);
  return () => oyentes.delete(f);
}

let instalado = false;
/** Escucha los errores sueltos y las promesas sin recoger, y lo que la app ya avisa con console.error. */
export function instalarRegistroFallos() {
  if (instalado || typeof window === 'undefined') return;
  instalado = true;
  window.addEventListener('error', (e) => apuntarFallo(e.error ?? e.message, 'error'));
  window.addEventListener('unhandledrejection', (e) => apuntarFallo(e.reason, 'promesa'));
  const original = console.error;
  console.error = (...args) => {
    try {
      const primero = args[0];
      const resto = args.find((a) => a instanceof Error);
      apuntarFallo(resto ?? primero, typeof primero === 'string' && resto ? primero.slice(0, 80) : '');
    } catch {
      /* el registro nunca rompe nada */
    }
    original.apply(console, args);
  };
}
