// Navegación con historial real (SPEC §13.3, 1.19.0). Cada ubicación es un estado serializable
// `{ view: 'room' | 'shelf', panel: null | { type, id?, tab?, section?, select?, from? } }`. La lógica es pura y recibe el
// objeto `history`, así que se prueba sin navegador: la entrada inicial se registra con replaceState, cada
// destino interno añade una entrada, `popstate` restaura sin volver a apilar, y Atrás desde la raíz es del
// navegador (no hay entradas trampa).

export const ROOT = Object.freeze({ view: 'room', panel: null });
const KEY = 'bookshelf';

// `from` (1.62): de dónde se abrió una visita («salon» o «lectores»), para volver allí
const PANEL_FIELDS = ['type', 'id', 'tab', 'section', 'select', 'from'];

/** Solo los campos serializables y conocidos (nada de objetos de libros ni funciones). */
export function normalizeLocation(loc) {
  const view = loc?.view === 'shelf' ? 'shelf' : 'room';
  const p = loc?.panel;
  if (!p || typeof p.type !== 'string') return { view, panel: null };
  const panel = {};
  for (const k of PANEL_FIELDS) if (p[k] != null && (typeof p[k] === 'string' || typeof p[k] === 'number')) panel[k] = p[k];
  return { view, panel };
}

export const sameLocation = (a, b) => JSON.stringify(normalizeLocation(a)) === JSON.stringify(normalizeLocation(b));

/** Destino seguro al cerrar algo abierto sin padre conocido (recarga, URL directa). */
export function safeParent(loc) {
  const l = normalizeLocation(loc);
  if (l.panel?.type === 'vault' && l.panel.section === 'unbox') return { view: l.view, panel: { type: 'vault', id: l.panel.id } };
  // Visita al piso de un lector: sin padre conocido (recarga), se vuelve al salón o a «Lectores» según desde dónde se entró
  if (l.panel?.type === 'visit' && l.panel.from === 'salon') return { view: l.view, panel: null };
  if (l.panel?.type === 'visit') return { view: l.view, panel: { type: 'social', tab: 'lectores' } };
  // 1.63 (SPEC §63): un piso del edificio vuelve al portal
  if (l.panel?.type === 'edificio' && l.panel.id) return { view: l.view, panel: { type: 'edificio' } };
  if (l.panel) return { view: l.view, panel: null };
  if (l.view === 'shelf') return ROOT;
  return null;
}

const readEntry = (state) => (state && state[KEY]?.loc ? state[KEY] : null);
// Libo, bloque 4 (hooks/useAtras.js): las capas abiertas dentro de una escena apilan entradas encima de la del panel; volver al
// panel anterior las salta todas de una vez
const atras = (history) => {
  const capas = Array.isArray(history.state?.capas) ? history.state.capas.length : 0;
  if (capas) history.go(-1 - capas);
  else history.back();
};
// 1.157 · Capas que salen del historial (hooks/useAtras.js): su `history.go(-n)` es asíncrono. Si mientras tanto la app navega
// (en WebKit, tocar un botón cierra el bocadillo de Libo en el pointerdown y el click abre la biblioteca), lo navegado caería en
// la entrada que está a punto de quitarse y el popstate lo desharía. Hasta que llega ese popstate, la navegación espera.
const enVuelo = new Set();
/** Lo llama useAtras justo antes de su `history.go(-n)`: los navegadores esperan a su popstate para seguir navegando. */
export function retirandoCapas() {
  for (const avisar of enVuelo) avisar();
}
const entry = (loc, depth, parent) => ({ [KEY]: { loc: normalizeLocation(loc), depth, parent: parent ? normalizeLocation(parent) : null } });

/**
 * Crea el navegador sobre `history`. `onChange(loc)` se llama cada vez que cambia la ubicación (también en
 * `pop`). Devuelve { current, go, back, pop }.
 */
export function createNavigator(history, onChange = () => {}) {
  let cur = readEntry(history.state);
  // Retiradas de capas en vuelo y lo que se pidió mientras tanto (se aplica, en orden, al llegar su popstate)
  let retirando = 0;
  let espera = [];
  let reloj = null;
  // Un salto del mapa en vuelo: lo que hay que apilar al llegar a la base
  let saltando = null;
  let relojSalto = null;
  const soltar = () => {
    retirando = 0;
    clearTimeout(reloj);
    const cola = espera;
    espera = [];
    for (const [k, args] of cola) api[k](...args);
  };
  enVuelo.add(() => {
    retirando += 1;
    // Por si el popstate no llega nunca: no se queda nada esperando
    clearTimeout(reloj);
    reloj = setTimeout(soltar, 600);
  });
  if (!cur) {
    const initial = entry(ROOT, 0, null);
    // Conserva lo que hubiera en el estado de la entrada (otras librerías) y registra la ubicación inicial
    history.replaceState({ ...(history.state ?? {}), ...initial }, '');
    cur = initial[KEY];
  }
  const api = {
    current: () => cur.loc,
    depth: () => cur.depth,
    /** Ir a un destino interno. Si ya es el padre de la entrada actual, equivale a Atrás. */
    go(to, { replace = false } = {}) {
      if (retirando || saltando) {
        espera.push(['go', [to, { replace }]]);
        return;
      }
      const loc = normalizeLocation(to);
      if (sameLocation(loc, cur.loc)) return;
      if (!replace && cur.depth > 0 && cur.parent && sameLocation(loc, cur.parent)) {
        atras(history);
        return;
      }
      const next = replace ? entry(loc, cur.depth, cur.parent) : entry(loc, cur.depth + 1, cur.loc);
      if (replace) history.replaceState(next, '');
      else history.pushState(next, '');
      cur = next[KEY];
      onChange(cur.loc);
    },
    /** Volver: por el historial si hay una entrada interna anterior; si no, reemplazando por el destino seguro. */
    back() {
      if (retirando || saltando) {
        espera.push(['back', []]);
        return;
      }
      if (cur.depth > 0) {
        atras(history);
        return;
      }
      const parent = safeParent(cur.loc);
      if (!parent) return;
      const next = entry(parent, 0, null);
      history.replaceState(next, '');
      cur = next[KEY];
      onChange(cur.loc);
    },
    /**
     * Mapa de Libotown (1.188, docs/qa/mapa/): ir directamente a un sitio con el historial del camino de siempre, como si se
     * hubiera ido andando. Se vuelve a la base (la entrada de profundidad 0, que pasa a ser `base`: tu piso), quitando de paso las
     * capas abiertas, y se apilan de golpe las entradas de `pasos` (de la base al destino, sin la base); solo se avisa del destino,
     * así que las escenas de en medio no se montan. Atrás y volver deshacen después ese camino paso a paso. `alApilar` se llama justo
     * antes de avisar del destino (en el mismo momento: la app cambia a la vez la llave de la escena y la ubicación).
     */
    saltar(pasos, base = ROOT, alApilar = null) {
      if (retirando || saltando) {
        espera.push(['saltar', [pasos, base, alApilar]]);
        return;
      }
      const lista = pasos.map(normalizeLocation);
      const raiz = normalizeLocation(base);
      const apilar = () => {
        // La base, sin capas encima (las de la escena que se deja se van con ella)
        const { capas: _capas, ...resto } = history.state ?? {};
        history.replaceState({ ...resto, ...entry(raiz, 0, null) }, '');
        let padre = raiz;
        lista.forEach((loc, i) => {
          history.pushState(entry(loc, i + 1, padre), '');
          padre = loc;
        });
        cur = readEntry(history.state);
        alApilar?.();
        onChange(cur.loc);
      };
      const bajar = cur.depth + (Array.isArray(history.state?.capas) ? history.state.capas.length : 0);
      if (!bajar) {
        apilar();
        return;
      }
      saltando = apilar;
      // Por si el popstate no llega nunca: se apila igualmente
      clearTimeout(relojSalto);
      relojSalto = setTimeout(() => saltando === apilar && (saltando = null, apilar(), soltar()), 800);
      history.go(-bajar);
    },
    /** `popstate`: restaura el destino de la entrada sin apilar nada. */
    pop(state) {
      if (saltando) {
        // La vuelta a la base de un salto: no se pinta (la escena de destino llega enseguida)
        const seguir = saltando;
        saltando = null;
        clearTimeout(relojSalto);
        cur = readEntry(state) ?? entry(ROOT, 0, null)[KEY];
        seguir();
        if (retirando && --retirando === 0) soltar();
        else if (!retirando && espera.length) soltar();
        return;
      }
      const antes = cur.loc;
      cur = readEntry(state) ?? entry(ROOT, 0, null)[KEY];
      // Atrás sobre una capa de la escena (hooks/useAtras.js) no cambia de sitio: no hace falta repintar la app
      if (!sameLocation(antes, cur.loc)) onChange(cur.loc);
      if (retirando && --retirando === 0) soltar();
    },
  };
  return api;
}
