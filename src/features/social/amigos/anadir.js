// 1.183 · Amigos en un sitio y con un verbo (docs/qa/app-intuitiva.md §5; Francisco, 30-11-2026, «Sí, así»). Reglas puras, sin
// React: qué es cada persona para ti (amiga, esperando a que te añada, quiere ser tu amiga o nadie aún), quién te ha añadido y aún
// no le has contestado («Ahora no» se guarda en este dispositivo, sin tocar el servidor) y el enlace `#amigo=` para añadirte con un
// toque. Por dentro, ser amigos sigue siendo seguirse los dos: «Añadir» es seguir. Va también en el arranque de la app (el enlace):
// aquí no se importa nada.

/** Un código de amigo: ocho letras y cifras sin las que se confunden (como las llaves). */
export const CODIGO_AMIGO = /^[A-HJ-NP-Z2-9]{8}$/;
/** Lo que alguien escribe, limpio: mayúsculas, sin espacios ni guiones. */
export const codigoLimpio = (texto) =>
  String(texto ?? '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();
/** Cómo se lee y se comparte un código: «ABCD-EFGH». */
export const codigoBonito = (codigo) => (codigo ? `${codigo.slice(0, 4)}-${codigo.slice(4)}` : '');

/** El enlace que te añade con un toque (`#amigo=`, como `#llave=`: el código no llega al servidor de la web). */
export const enlaceAmigo = (codigo, origen = globalThis.location?.origin ?? 'https://libotown.es') => `${origen}/#amigo=${codigo}`;
/** El código de un enlace (`#amigo=ABCDEFGH`), o null. */
export const amigoDeHash = (hash) => {
  const c = /^#amigo=([A-Za-z0-9-]{8,9})$/.exec(hash ?? '')?.[1];
  const limpio = codigoLimpio(c);
  return CODIGO_AMIGO.test(limpio) ? limpio : null;
};
/** Lo que se comparte: una frase y el enlace. */
export const textoEnlace = (codigo) => `Añádeme en Libotown (mi código es ${codigoBonito(codigo)}):`;

/**
 * Qué es alguien para ti, con lo que dice `loadAmigos`: 'yo', 'amigo' (os seguís los dos), 'esperando' (le has añadido y aún no
 * te ha añadido), 'quiere' (te ha añadido y tú aún no) o 'nuevo'.
 */
export function relacionCon(d, id, yo = null) {
  if (!id) return 'nuevo';
  if (id === yo) return 'yo';
  const esta = (lista) => (lista ?? []).some((p) => p.user_id === id);
  if (esta(d?.amigos)) return 'amigo';
  if (esta(d?.esperando)) return 'esperando';
  if (esta(d?.solicitudes)) return 'quiere';
  return 'nuevo';
}

// «Ahora no»: quien te ha añadido deja de salir en «Quiere ser tu amigo», en tus avisos y en el Menú (solo en este dispositivo;
// te sigue pudiendo añadir desde el buscador). Por cuenta.
const clave = (uid) => `bookshelf:amigos-ahora-no:${uid}`;

export function ahoraNo(uid, storage = globalThis.localStorage) {
  if (!uid) return new Set();
  try {
    const v = JSON.parse(storage?.getItem(clave(uid)) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function decirAhoraNo(uid, id, storage = globalThis.localStorage) {
  if (!uid || !id) return;
  const ya = ahoraNo(uid, storage);
  ya.add(id);
  try {
    // Las últimas cien, de sobra
    storage?.setItem(clave(uid), JSON.stringify([...ya].slice(-100)));
  } catch {
    // Sin almacenamiento, vale mientras la app siga abierta
  }
}

/** Quien te ha añadido y aún no le has contestado (sin los «Ahora no»). */
export const quierenSer = (solicitudes, uid, storage = globalThis.localStorage) => {
  const no = ahoraNo(uid, storage);
  return (solicitudes ?? []).filter((p) => p?.user_id && !no.has(p.user_id));
};

// El enlace se guarda en el dispositivo hasta que puedes usarlo (quien llega sin cuenta, primero la crea), 7 días
export const AMIGO_KEY = 'bookshelf:amigo';
const SIETE_DIAS = 7 * 24 * 3600 * 1000;

export function guardarAmigoPendiente(codigo, storage = globalThis.localStorage, ahora = Date.now()) {
  try {
    storage?.setItem(AMIGO_KEY, JSON.stringify({ codigo, en: ahora }));
  } catch {
    // Sin almacenamiento, vale mientras la app siga abierta
  }
}
export function amigoPendiente(storage = globalThis.localStorage, ahora = Date.now()) {
  try {
    const v = JSON.parse(storage?.getItem(AMIGO_KEY) ?? 'null');
    if (!v || !CODIGO_AMIGO.test(v.codigo ?? '') || !(ahora - v.en < SIETE_DIAS)) {
      if (v) storage?.removeItem(AMIGO_KEY);
      return null;
    }
    return v.codigo;
  } catch {
    return null;
  }
}
export function olvidarAmigoPendiente(storage = globalThis.localStorage) {
  try {
    storage?.removeItem(AMIGO_KEY);
  } catch {
    // Nada que olvidar
  }
}
