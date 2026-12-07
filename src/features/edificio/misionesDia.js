// 1.171 · Las misiones del día por toda la app (dailyMissions.js; Francisco, 29-11-2026). Cada sitio avisa cuando haces lo
// suyo con `cumplirMision(id)` (servir un café, guardar el tablón, cambiarte de ropa…), sin saber nada más. Si es una de las
// tres de hoy y aún no se ha contado en esta sesión, MisionesSync.jsx la cuenta en el servidor; lo que vuelve (el armario con
// tus Plumas y, si llega, la pieza de la miniatura) se reparte a quien escuche con `oirMisiones`. Sin dependencias: lo pueden
// importar los servicios sin ciclos.

let contar = null;
const oyentes = new Set();
// La última pieza nueva que nadie ha contado aún (tu piso no estaba a la vista): se entrega al primero que escuche piezas
let piezaPendiente = null;

// Solo en desarrollo, para las pruebas: lo que avisa cada sitio (aunque no sea de hoy) y cumplir una a mano
if (import.meta.env?.DEV && typeof window !== 'undefined') window.__misiones = { vistas: [], cumplir: (id) => cumplirMision(id) };

// 1.217 · Tus tres de hoy según el servidor (con «Otro encargo», pueden no ser las de todo el mundo): { dia, ids }
let diarias = null;

/** El servidor ha dicho cuáles son tus tres de `dia` (service.js, al cargar o contar el armario). */
export function fijarDiarias(dia, ids) {
  diarias = { dia, ids: [...ids] };
}

/** Los ids de tus tres de `dia`: los que dijo el servidor o, si aún no ha dicho nada, `deTodos` (los de todo el mundo). */
export function idsDeHoy(dia, deTodos) {
  return diarias?.dia === dia ? diarias.ids : deTodos;
}

/** Avisa de que acabas de hacer algo que puede ser una misión del día. */
export function cumplirMision(id) {
  try {
    if (import.meta.env?.DEV && typeof window !== 'undefined') window.__misiones?.vistas.push(id);
    contar?.(id);
  } catch {
    // Una misión nunca rompe lo que la ha provocado
  }
}

/** MisionesSync se engancha aquí (una sola vez, con sesión y comunidad). */
export function conectarMisiones(f) {
  contar = f;
  return () => {
    if (contar === f) contar = null;
  };
}

/** Lo que ha contado el servidor: { mision, armario } (armario: hechas, plumas, piezas, pieza, inventario…). */
export function publicarMision(evento) {
  let entregada = !evento?.armario?.pieza;
  for (const f of oyentes) if (f(evento) === 'pieza') entregada = true;
  if (!entregada) piezaPendiente = evento;
}

/**
 * Escucha lo que cuenta el servidor. `f(evento)` devuelve 'pieza' si se ha hecho cargo de la pieza nueva (tu piso a la vista);
 * con `piezas: true`, al empezar a escuchar recibe la que llegó sin nadie que la contara.
 */
export function oirMisiones(f, { piezas = false } = {}) {
  oyentes.add(f);
  if (piezas && piezaPendiente) {
    const ev = piezaPendiente;
    piezaPendiente = null;
    if (f(ev) !== 'pieza') piezaPendiente = ev;
  }
  return () => oyentes.delete(f);
}
