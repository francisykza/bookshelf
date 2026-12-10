// 1.173 · Decorar en 3D (Francisco, 29-11-2026: «cuando le das a decorar te abre la versión antigua de app», la isométrica, «y
// confunde»). El editor de siempre (piso.js: la balda, elegir, arrastrar, girar, color, guardar y sus reglas) dibuja sobre la
// habitación 3D vista desde arriba en vez de sobre el dibujo isométrico. Esto le da lo mismo que le daba render.js (qué hay
// bajo el dedo, el suelo y la pared bajo el dedo, dónde se ve cada cosa), en px de su elemento.
//
// La escena 3D es estática: lo que cambia mientras decoras se enseña sobre ella (el mueble de verdad se esconde y su copia va
// donde está ahora; decorEscena.js) y, poco después de cada cambio, la escena se vuelve a montar por detrás con el piso nuevo
// y se cambia por la de antes cuando está lista, sin pantallazo.
//
// 1.174 (Francisco: «que se aprecien mejor los muebles y sea más dinámico y fácil de usar»): la cámara se mueve. Arrastrar
// por un hueco (sin mueble) gira la habitación (1.175: la vuelta entera) y la inclina; pellizcar (o la rueda) acerca y aleja, y con dos dedos se va
// de un lado a otro. Al elegir un mueble la cámara se le acerca un poco; al cogerlo se aleja para que se vea la habitación
// entera donde dejarlo, y al soltarlo vuelve a acercarse. Los muebles se siguen eligiendo y arrastrando como siempre.
import { ROOM, itemsOn, medidas } from '../edificio/room';

/** Lo que se espera tras el último cambio para volver a montar la escena. */
const ESPERA_MS = 350;
/** Desde dónde se mira al entrar (ver vistaArriba en interior3d.js) y hasta dónde se puede girar, inclinar y acercar. */
const INICIO = { giro: 0.62, pitch: 0.76, zoom: 1, foco: { x: ROOM.w / 2, y: ROOM.d / 2 } };
const PITCH = [0.5, 1.2];
const ZOOM = [1, 2.6];
/** Lo que se acerca al elegir un mueble, y lo que tarda la cámara en ir de una vista a otra. */
const ENFOQUE = 1.35;
const VUELO_MS = 420;
/** Lo que gira (rad) y se inclina por px de dedo, y lo que hay que moverlo para que sea girar y no un toque. */
const GIRO_PX = 0.009;
const PITCH_PX = 0.005;
const TOQUE_PX = 8;
const entre = ([a, b], v) => Math.max(a, Math.min(b, v));
const reducido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// 1.175 · La cámara da la vuelta entera (las paredes que tapan se quitan solas): el giro va por el camino corto
const vuelta = (g) => Math.atan2(Math.sin(g), Math.cos(g));
const mezcla = (a, b, t) => ({
  giro: a.giro + vuelta(b.giro - a.giro) * t,
  pitch: a.pitch + (b.pitch - a.pitch) * t,
  zoom: a.zoom + (b.zoom - a.zoom) * t,
  foco: { x: a.foco.x + (b.foco.x - a.foco.x) * t, y: a.foco.y + (b.foco.y - a.foco.y) * t },
});

const igual = (a, b) =>
  a.id === b.id && a.x === b.x && a.y === b.y && (a.rot ?? 0) === (b.rot ?? 0) && a.pared === b.pared && a.a === b.a && a.tono === b.tono && (a.acabado ?? null) === (b.acabado ?? null);

/**
 * `el`: el elemento del piso (piso.js le pone los gestos); `montar(host, room)`: monta la habitación 3D desde arriba en `host`
 * y devuelve su vista (interior3d.js); `alListo()`: la primera vez que se ve; `alFallo()`: si no se ha podido montar.
 */
export function crearDecorar3d(el, { montar, alListo = () => {}, alFallo = () => {} }) {
  let actual = null; // { vista, decor, room, host }
  let deseado = null; // el piso como está ahora (el último que llegó con bake)
  let opciones = {}; // lo último que se pidió dibujar
  let montando = false;
  let timer = 0;
  let destruido = false;
  let rehechas = 0;
  // 1.241 · La cuadrícula del suelo, encendida o no (se vuelve a poner en cada escena que se monta)
  let rejilla = false;
  // 1.197 · Las medidas del piso que se decora (con obras, más grande)
  const M = () => medidas(actual?.room ?? deseado);

  // ── La cámara (1.174) ──
  let usuario = { ...INICIO }; // la vista que deja el que decora (girada, inclinada, acercada)
  let enfoque = null; // { uid, x, y }: el mueble elegido, al que se acerca
  let camara = { ...INICIO }; // la que se ve ahora (de camino a la que toca)
  let vuelo = 0;
  let enManoAntes = false;
  let alMover = () => {};
  /** La vista que toca: la del que decora; con un mueble elegido, algo más cerca de él; con algo en la mano, toda la habitación. */
  function objetivo() {
    if (enManoAntes) return { ...usuario, zoom: 1 };
    if (enfoque && !enfoque.suelto) return { ...usuario, zoom: Math.max(usuario.zoom, ENFOQUE), foco: { x: enfoque.x, y: enfoque.y } };
    return usuario;
  }
  function aplicar(v) {
    camara = v;
    actual?.vista.vistaDecor?.(v);
    alMover();
  }
  function volar(ms = VUELO_MS) {
    cancelAnimationFrame(vuelo);
    vuelo = 0;
    const hasta = objetivo();
    if (!actual || reducido() || !ms) return aplicar(hasta);
    const desde = camara;
    const t0 = performance.now();
    const paso = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      aplicar(mezcla(desde, hasta, 1 - (1 - t) ** 3));
      vuelo = t < 1 && !destruido ? requestAnimationFrame(paso) : 0;
    };
    vuelo = requestAnimationFrame(paso);
    return undefined;
  }
  /** El que decora toma la cámara (gira, acerca, se mueve): lo que se veía pasa a ser suyo y ya no se acerca solo. */
  function tomar() {
    cancelAnimationFrame(vuelo);
    vuelo = 0;
    usuario = { ...camara };
    enfoque = enfoque && { ...enfoque, suelto: true };
  }
  /** Al elegir, coger o soltar un mueble, la cámara va a donde toca. */
  function seguirEleccion(room, selected, enMano) {
    const uid = selected?.uid ?? null;
    const cambia = enMano !== enManoAntes || uid !== (enfoque?.uid ?? null);
    enManoAntes = enMano;
    if (!cambia) return;
    const c = uid && !enMano ? actual.decor.centro?.(room, uid) : null;
    // Si el que decora ha movido la cámara con este mueble elegido, no se le acerca otra vez solo por soltarlo
    enfoque = c ? (enfoque?.uid === uid && enfoque.suelto ? enfoque : { uid, ...c }) : uid && enfoque?.uid === uid ? enfoque : null;
    volar();
  }

  // Los gestos de la cámara, sobre el mismo elemento que los del editor: girar desde un hueco, pellizcar, rueda
  const punteros = new Map(); // pointerId → { x, y }
  let giroDedo = null; // { id, x0, y0, x, y, activo }
  let pellizco = null; // { d, mx, my }
  const local = (e) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const dosDedos = () => {
    const [a, b] = [...punteros.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };
  function onDown(e) {
    if (!actual || (e.button !== undefined && e.button !== 0)) return;
    const p = local(e);
    punteros.set(e.pointerId, p);
    if (punteros.size === 1) {
      // Solo desde un hueco: sobre un mueble, el dedo es para elegirlo o moverlo
      giroDedo = actual.decor.pick(p.x, p.y) || enManoAntes ? null : { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, activo: false };
    } else if (punteros.size === 2) {
      giroDedo = null;
      pellizco = dosDedos();
    }
  }
  function onMove(e) {
    if (!punteros.has(e.pointerId) || !actual) return;
    const p = local(e);
    punteros.set(e.pointerId, p);
    if (pellizco && punteros.size >= 2) {
      const ahora = dosDedos();
      tomar();
      // De un lado a otro: el suelo que había bajo los dedos sigue bajo los dedos (lo que se pueda)
      const g0 = actual.decor.groundAt(pellizco.mx, pellizco.my);
      const g1 = actual.decor.groundAt(ahora.mx, ahora.my);
      const z = entre(ZOOM, usuario.zoom * (ahora.d / Math.max(1, pellizco.d)));
      const k = 1 / Math.max(0.3, 1 - 1 / Math.max(z, 1.001));
      usuario = { ...usuario, zoom: z, foco: { x: entre([0.5, M().w - 0.5], usuario.foco.x + (g0.x - g1.x) * k), y: entre([0.5, M().d - 0.5], usuario.foco.y + (g0.y - g1.y) * k) } };
      pellizco = ahora;
      aplicar(usuario);
      return;
    }
    if (!giroDedo || giroDedo.id !== e.pointerId) return;
    if (!giroDedo.activo && Math.hypot(p.x - giroDedo.x0, p.y - giroDedo.y0) < TOQUE_PX) return;
    // Girar no se queda con lo acercado: al soltar el mueble, la cámara vuelve a como la tenía el que decora
    if (!giroDedo.activo) {
      cancelAnimationFrame(vuelo);
      vuelo = 0;
    }
    giroDedo.activo = true;
    // Como si se cogiera la habitación: el dedo a la derecha la gira hacia la derecha; hacia abajo, se ve más desde arriba
    usuario = { ...usuario, giro: vuelta(usuario.giro - (p.x - giroDedo.x) * GIRO_PX), pitch: entre(PITCH, usuario.pitch + (p.y - giroDedo.y) * PITCH_PX) };
    giroDedo.x = p.x;
    giroDedo.y = p.y;
    aplicar({ ...camara, giro: usuario.giro, pitch: usuario.pitch });
  }
  function onUp(e) {
    punteros.delete(e.pointerId);
    if (giroDedo?.id === e.pointerId) giroDedo = null;
    if (punteros.size < 2) pellizco = null;
  }
  function onWheel(e) {
    if (!actual) return;
    e.preventDefault();
    tomar();
    usuario = { ...usuario, zoom: entre(ZOOM, usuario.zoom * Math.exp(-e.deltaY * 0.0015)) };
    // Con la rueda se acerca hacia donde está el ratón
    if (e.deltaY < 0) {
      const p = local(e);
      const g = actual.decor.groundAt(p.x, p.y);
      usuario.foco = { x: entre([0.5, M().w - 0.5], usuario.foco.x + (g.x - usuario.foco.x) * 0.15), y: entre([0.5, M().d - 0.5], usuario.foco.y + (g.y - usuario.foco.y) * 0.15) };
    }
    aplicar(usuario);
  }
  const fuera = new AbortController();
  el.addEventListener('pointerdown', onDown, { signal: fuera.signal });
  el.addEventListener('pointermove', onMove, { signal: fuera.signal });
  el.addEventListener('pointerup', onUp, { signal: fuera.signal });
  el.addEventListener('pointercancel', onUp, { signal: fuera.signal });
  el.addEventListener('wheel', onWheel, { signal: fuera.signal, passive: false });

  function diferencias(room) {
    const antes = new Map(actual.room.items.map((i) => [i.uid, i]));
    const ahora = new Set(room.items.map((i) => i.uid));
    return {
      cambiados: room.items.filter((i) => !antes.has(i.uid) || !igual(antes.get(i.uid), i)),
      quitados: actual.room.items.filter((i) => !ahora.has(i.uid)).map((i) => i.uid),
    };
  }
  function hayQueRehacer(room) {
    if (!actual) return true;
    // 1.218 · Y el revestimiento de las paredes
    if (room.pared !== actual.room.pared || room.suelo !== actual.room.suelo || room.sueloTono !== actual.room.sueloTono || room.revest !== actual.room.revest) return true;
    const d = diferencias(room);
    return d.cambiados.length > 0 || d.quitados.length > 0;
  }

  function pintar() {
    if (!actual) return;
    const { held = null, selected = null, ok = true } = opciones;
    const room = held?.room ?? deseado ?? actual.room;
    const { cambiados, quitados } = diferencias(room);
    // Con algo elegido piso.js siempre lo pasa «en la mano»; solo va levantado si es otro piso (el de dónde caería)
    const enMano = Boolean(held) && held.room !== deseado;
    const elegidos = selected && room.items.some((i) => i.uid === selected.uid) ? [selected.uid, ...itemsOn(room, selected.uid).map((i) => i.uid)] : [];
    actual.decor.pintar({ room, cambiados, quitados, enMano, ok: enMano ? ok : true, elegidos });
    seguirEleccion(room, elegidos.length ? selected : null, enMano);
  }

  async function rehacer() {
    timer = 0;
    if (montando || destruido || !deseado || !hayQueRehacer(deseado)) return;
    montando = true;
    const room = deseado;
    const host = document.createElement('div');
    host.className = 'ep-3d';
    if (actual) host.style.visibility = 'hidden';
    el.prepend(host);
    let vista = null;
    try {
      vista = await montar(host, room);
    } catch (error) {
      console.error('Decorar: no se ha podido montar la habitación 3D', error);
    }
    montando = false;
    if (destruido) {
      vista?.destroy();
      host.remove();
      return;
    }
    const decor = vista?.decor?.();
    if (!decor) {
      vista?.destroy();
      host.remove();
      if (!actual) alFallo();
      return;
    }
    const antes = actual;
    actual = { vista, decor, room, host };
    // La escena nueva, mirada desde donde se miraba la de antes
    vista.vistaDecor?.(camara, true);
    decor.cuadricula?.(rejilla);
    host.style.visibility = '';
    rehechas += 1;
    pintar();
    if (antes) {
      antes.vista.destroy();
      antes.host.remove();
    } else alListo();
    if (hayQueRehacer(deseado)) programar();
  }
  function programar(ms = ESPERA_MS) {
    clearTimeout(timer);
    timer = setTimeout(rehacer, ms);
  }
  /** 1.175 · Si lo único que ha cambiado es el color, la escena se rehace ya (lo que no se repinta al momento, como la estantería). */
  function soloColor(room) {
    if (!actual || room.pared !== actual.room.pared || room.suelo !== actual.room.suelo || room.sueloTono !== actual.room.sueloTono || room.revest !== actual.room.revest) return false;
    const { cambiados, quitados } = diferencias(room);
    const antes = new Map(actual.room.items.map((i) => [i.uid, i]));
    return !quitados.length && cambiados.every((i) => antes.has(i.uid) && igual(antes.get(i.uid), { ...i, tono: antes.get(i.uid).tono, acabado: antes.get(i.uid).acabado }));
  }

  return {
    /** Si la escena ya se ve. */
    get listo() {
      return Boolean(actual);
    },
    /** Para las pruebas: cuántas veces se ha montado y si está esperando a montarse otra vez. */
    estado: () => ({ montajes: rehechas, pendiente: Boolean(timer) || montando, vista: actual?.vista ?? null, camara, quieta: !vuelo && !actual?.decor.moviendo?.() }),
    /** 1.174 · Avisa cada vez que la cámara se mueve (piso.js recoloca sus herramientas y lo que va en la mano). */
    alMover(fn) {
      alMover = fn ?? (() => {});
    },
    /** 1.241 · Enseña o esconde la cuadrícula del suelo. */
    cuadricula(on) {
      rejilla = Boolean(on);
      actual?.decor.cuadricula?.(rejilla);
    },
    pick: (x, y) => actual?.decor.pick(x, y) ?? 0,
    /** Lo de debajo: sin contar `fuera` (lo ya elegido de esa pila). */
    pickUnder: (x, y, fuera) => actual?.decor.pick(x, y, fuera) ?? 0,
    /** Dónde toca el dedo al mueble `uid`: { x, y, h } o null. */
    hitAt: (x, y, uid) => actual?.decor.puntoEn(x, y, uid) ?? null,
    groundAt: (x, y, h = 0) => actual?.decor.groundAt(x, y, h) ?? { x: M().w / 2, y: M().d / 2 },
    wallAt: (x, y) => actual?.decor.wallAt(x, y) ?? null,
    project: (x, y, z = 0) => actual?.decor.project(x, y, z) ?? { sx: 0, sy: 0 },
    boxOf: (uids) => actual?.decor.boxOf(uids) ?? null,
    /** El piso de ahora (tras cada cambio): se enseña ya encima de la escena y la escena se rehace poco después. */
    bake(room) {
      // 1.197 · Al llegar el piso por primera vez, la vista mira a su centro (con obras, más allá del de un 9 × 9)
      if (!deseado && usuario.foco === INICIO.foco) usuario = { ...usuario, foco: { x: medidas(room).w / 2, y: medidas(room).d / 2 } };
      deseado = room;
      if (!actual) {
        if (!montando) rehacer();
        return;
      }
      pintar();
      if (hayQueRehacer(room)) programar(soloColor(room) ? 0 : ESPERA_MS);
    },
    /** Lo de ahora: el mueble en la mano (`held`, con `ok`) o el elegido (`selected`). El resto de opciones son del dibujo isométrico. */
    draw(_ctx, _image, opts = {}) {
      opciones = opts;
      pintar();
    },
    destroy() {
      destruido = true;
      clearTimeout(timer);
      cancelAnimationFrame(vuelo);
      fuera.abort();
      actual?.vista.destroy();
      actual?.host.remove();
      actual = null;
    },
  };
}
