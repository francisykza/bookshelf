// 1.165 · El retrato de quien lee (docs/qa/comunidad-visita.md, bloque 3; Francisco, 28-11-2026, «Sí, así»): el busto de su
// personaje, el mismo en la Comunidad, Amigos, la visita y el telefonillo. El aspecto lo da `comunidad_personajes` (migración
// 20270102120000), por lotes: los avatares que se piden a la vez van en una sola llamada. Sin la migración, la app sigue con los
// retratos de antes; sin personaje, Libo. El dibujo lo hace el motor del edificio, que se carga solo cuando hace falta.
// 1.236 · Y, de quien tiene LiboPremium+, su retrato de gala y su marco (`socio_aspectos`, migración 20270211120000), en el mismo
// lote. Sin esa migración, nadie tiene: el busto de siempre.
import { validateAvatar } from '../edificio/actor';
import { limpiarAspecto } from '../premium/aspecto';
import { client, fail } from './services/community';

const TAM = 96;
const personajes = new Map(); // userId → personaje validado o null (no tiene)
const esperando = new Map(); // userId → [resolve]
const bustos = new Map(); // aspecto → dataURL
const aspectos = new Map(); // userId → { retrato, marco } de socio+ o null
const oyentes = new Set();
let sinAspectos = false;
let vuelta = 0;
const avisar = () => {
  vuelta += 1;
  oyentes.forEach((f) => f());
};
/** Cambia cada vez que hay que volver a pintar los retratos. */
export const vueltaRetratos = () => vuelta;
let sinMigracion = false;
let lote = null;
// 1.237 (Francisco, 9-12-2026: «Los avatares y marcos no se ven para la otra persona correctamente»): lo sabido de los demás se
// guardaba para toda la sesión, y en el móvil la app sigue abierta días; si alguien cambiaba de retrato o de marco (o lo
// estrenaba), los demás seguían viendo el de antes. Ahora lo sabido caduca: se vuelve a preguntar al volver a la app, al abrir la
// Comunidad o una visita, y si tiene más de 2 minutos. Mientras llega la respuesta, se sigue viendo lo de antes (sin parpadeos).
const CADUCA_MS = 2 * 60 * 1000;
const sabidoEn = new Map(); // userId → cuándo se supo
const viejos = new Set(); // userIds que hay que volver a preguntar

/** Vacía lo guardado (cambio de cuenta o un bloqueo nuevo). */
export function clearRetratos() {
  sabidoEn.clear();
  viejos.clear();
  personajes.clear();
  bustos.clear();
  aspectos.clear();
  sinMigracion = false;
  sinAspectos = false;
  avisar();
}

/** El retrato de gala y el marco de un lector (o null): se sabe con su personaje. */
export const aspectoSabido = (userId) => aspectos.get(userId) ?? null;

/** Avisa cuando hay que volver a pintar los retratos (p. ej., al elegir tu marco). */
export function oirRetratos(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

/** Olvida lo sabido de un lector (para volver a preguntarlo) y avisa a sus retratos. */
export function refrescarRetrato(userId) {
  personajes.delete(userId);
  aspectos.delete(userId);
  avisar();
}

/** Da por viejo lo sabido de todos: cada retrato a la vista vuelve a preguntarlo, enseñando lo de antes mientras tanto. */
export function caducarRetratos() {
  if (!personajes.size) return;
  for (const id of personajes.keys()) viejos.add(id);
  avisar();
}
let ocultaDesde = 0;
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') ocultaDesde = Date.now();
    else if (ocultaDesde && Date.now() - ocultaDesde > 30000) caducarRetratos();
  });
}

/** ¿Ya se sabe que el servidor no tiene la migración? (entonces, los retratos de antes) */
export const retratosAntiguos = () => sinMigracion;

/** Lo que ya se sabe de un lector sin pedir nada: undefined si aún no se ha preguntado. */
export const personajeSabido = (userId) => (sinMigracion ? null : personajes.get(userId));

async function pedirLote() {
  const ids = [...esperando.keys()];
  const avisos = [...esperando.entries()];
  esperando.clear();
  lote = null;
  try {
    const sb = await client();
    for (let i = 0; i < ids.length; i += 60) {
      const trozo = ids.slice(i, i + 60);
      const { data, error } = await sb.rpc('comunidad_personajes', { ids: trozo });
      fail(error);
      const recibidos = new Map((data ?? []).map((f) => [f.user_id, validateAvatar(f.personaje)]));
      for (const id of trozo) {
        personajes.set(id, recibidos.get(id) ?? null);
        sabidoEn.set(id, Date.now());
        viejos.delete(id);
      }
      // Los de socio+, aparte: si falla, el busto de siempre
      if (!sinAspectos) {
        const a = await sb.rpc('socio_aspectos', { ids: trozo });
        if (a.error) sinAspectos = ['PGRST202', '42883'].includes(a.error.code);
        const suyos = new Map((a.error ? [] : (a.data ?? [])).map((f) => [f.user_id, limpiarAspecto(f)]));
        // 1.237: si la pregunta falla un momento (sin red), se queda lo que ya se sabía en vez de quitarle el marco
        if (!a.error || sinAspectos) for (const id of trozo) aspectos.set(id, suyos.get(id) ?? null);
      }
    }
  } catch (e) {
    // Sin la migración (o sin nube): los de antes, sin volver a preguntar en esta sesión
    if (e?.code === 'unavailable' || e?.code === 'off') sinMigracion = true;
  }
  for (const [id, resolvers] of avisos) for (const r of resolvers) r(sinMigracion ? null : (personajes.get(id) ?? null));
}

/** El personaje de un lector (o null). Se juntan en una sola llamada los que se piden a la vez. */
export function pedirPersonaje(userId) {
  if (!userId || sinMigracion) return Promise.resolve(null);
  const fresco = personajes.has(userId) && !viejos.has(userId) && Date.now() - (sabidoEn.get(userId) ?? 0) < CADUCA_MS;
  if (fresco) return Promise.resolve(personajes.get(userId));
  return new Promise((resolve) => {
    if (!esperando.has(userId)) esperando.set(userId, []);
    esperando.get(userId).push(resolve);
    lote ??= setTimeout(pedirLote, 30);
  });
}

/** El busto de un personaje como imagen (dibujado una vez por aspecto). */
export async function bustoDe(personaje) {
  const clave = JSON.stringify(personaje);
  if (bustos.has(clave)) return bustos.get(clave);
  const { renderActorThumb } = await import('../edificio/render');
  // 1.246 (Francisco, 11-12-2026: «el avatar de tu personaje mira para una dirección opuesta al resto»): el busto, en espejo, para
  // que mire hacia el mismo lado que los retratos de socio y Libo
  const dibujo = renderActorThumb(personaje, { frame: 'busto', size: TAM });
  const espejo = document.createElement('canvas');
  espejo.width = dibujo.width;
  espejo.height = dibujo.height;
  const ctx = espejo.getContext('2d');
  ctx.translate(espejo.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(dibujo, 0, 0);
  const url = espejo.toDataURL();
  bustos.set(clave, url);
  return url;
}

/** El retrato neutro de quien no tiene personaje: Libo asomándose. */
export const RETRATO_LIBO = '/assets/libo/poses/asoma.webp';
