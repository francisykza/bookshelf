// 1.250 · Vivir en el edificio de un amigo (SPEC §250; docs/qa/amigos-vecinos.md): lo que no necesita el resto del edificio. El
// servicio (migración 20270217120000_vivir_con_un_amigo.sql) y la hoja que está abierta, para poder abrirla desde Amigos, desde su
// piso, desde los avisos o sola al llegar. La pinta MudanzaHandler.jsx, que va en el arranque: aquí no se importa nada pesado.
import { client, fail } from '../social/services/community';
import { cachedMyPiso, rememberMyPiso } from './myPisoCache';

const rpc = async (nombre, args) => {
  const sb = await client();
  const { data, error } = await sb.rpc(nombre, args);
  fail(error);
  return data;
};

/** `{ recibidas, enviada, hecha }`, o null si el servidor aún no tiene la migración. */
export async function misPeticiones() {
  try {
    const d = await rpc('edificio_mis_peticiones');
    return d ? { recibidas: Array.isArray(d.recibidas) ? d.recibidas : [], enviada: d.enviada ?? null, hecha: d.hecha ?? null } : null;
  } catch (e) {
    if (e.code === 'unavailable') return null;
    throw e;
  }
}

/** Las puertas del edificio de un amigo: `{ motivo, invitado, dejas, pedida, puertas: [{ puerta, libre, alias }] }`. */
export const puertasDeAmigo = (amigo) => rpc('edificio_puertas', { amigo });
/** Pedírselo o, si ya te había invitado, mudarte: `{ mudado, puerta }`. */
export const vivirCon = (amigo, puerta) => rpc('edificio_vivir_con', { amigo, quiere: puerta });
export const responderPeticion = (peticion, acepta) => rpc('edificio_responder', { peticion, acepta });
/** Retira lo que has pedido, o da por visto «Ya vives con…». */
export const quitarPeticion = (peticion) => rpc('edificio_peticion_quitar', { peticion });

export const MOTIVOS_PUERTAS = {
  amigo: 'Para vivir en su edificio tenéis que ser amigos: añadíos los dos.',
  sin_edificio: 'Aún no tiene edificio: lo estrena la primera vez que entra en su piso.',
  ya_vives: 'Ya vivís en el mismo edificio.',
  lleno: 'Su edificio está lleno: no queda ninguna puerta libre.',
  no_se_puede: 'Ahora mismo no te puedes mudar a ese edificio.',
};

// ── La hoja abierta ────────────────────────────────────────────────────────────────────────────────────────────────────
// { tipo: 'pedir', amigo: { user_id, alias } } | { tipo: 'responder', peticion, entra? } | { tipo: 'hecho', alias, puerta }
let hoja = null;
const oyentes = new Set();
export const hojaAbierta = () => hoja;
export function abrirHoja(h) {
  hoja = h;
  for (const f of oyentes) f();
}
export const cerrarHoja = () => abrirHoja(null);
export function escucharHoja(f) {
  oyentes.add(f);
  return () => oyentes.delete(f);
}

// Algo ha cambiado (una mudanza, una petición): la fachada, Amigos y los avisos vuelven a preguntar
const CAMBIO = 'bookshelf:mudanza';
export const avisarMudanza = () => window.dispatchEvent(new Event(CAMBIO));
export function escucharMudanza(f) {
  window.addEventListener(CAMBIO, f);
  return () => window.removeEventListener(CAMBIO, f);
}

/** Tu puerta nueva, en lo que esta pestaña recuerda de tu piso (los muebles no se tocan). */
export function recordarPuerta(userId, puerta) {
  if (puerta && cachedMyPiso(userId)) rememberMyPiso(userId, { puerta });
}
