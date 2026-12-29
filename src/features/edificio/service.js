// Servicio de «El edificio del puerto» (1.63, SPEC §63): todo pasa por el cliente de Supabase de la app y lo protegen
// las políticas de supabase/migrations/20261101120000_edificio_puerto.sql. El reparto en edificios lo hace el servidor
// (`asignar_edificio`), y el portal llega en una sola consulta (`edificio_portal`). Los pisos que llegan se vuelven a
// validar aquí antes de dibujarlos; el que se guarda va siempre limpio (`validateRoom`).
import { acabadoOf } from './acabados';
import { calendarioDe } from './calendario';
import { PLANTAS, huertoDe } from './huerto';
import { client, fail } from '../social/services/community';
import { DEFAULT_AVATAR, PRENDAS, ROPA_CASINO, ROPA_CHISTERAS, ROPA_ESTIBA, ROPA_RULETA, ROPA_TIENDA, validateAvatar } from './actor';
import { FIRMAS, catalogItem, companeroVisible } from './catalog';
import { rarezaOf } from './economy';
import { normalizeInventory } from './inventory';
import { CAMBIO, esMiniatura, miniaturaActual, miniaturaAlDia, miniaturasDe, MINIATURAS, montandoDe, PIEZAS_MINIATURA, PIEZAS_TOTALES, plumasDe, recordarMiniatura } from './miniatura';
import { cumplirMision, fijarDiarias } from './misionesDia';
import { alOlvidarSaldo, publicarSaldo, sesionSaldo, turnoSaldo } from './saldo';
import { empaquetar, leerPiso } from './retirados';
import { recordarUnicas, verGaleriaDe, galeriaALaVista } from './galeriaMuseo';
import { verVitrinaDe, vitrinaALaVista } from './vitrinaMiniaturas';
export { enlaceLlave, llaveBonita, llaveLimpia, mudarse, verLlave } from './llave';

/**
 * 1.152 (bloque 2): cuántas plantas tiene el edificio, de 3 a 5. Las dice el servidor; sin su migración, las que hagan falta
 * para el vecino más alto.
 */
export const plantasDe = (vecinos, plantas = null) => Math.max(3, Math.min(5, plantas ?? Math.max(0, ...vecinos.map((v) => Number(v.puerta?.[0]) || 0))));
export const doorLabel = (p) => `${p[0]}.º ${p[1]}`;

// Los normalizadores comparten el turno de la petición, también para los datos
// anidados. No se modifica la respuesta ni se retiene al soltarla la pantalla.
const turnos = new WeakMap();
// Las peticiones del edificio no deben actualizar las cachés de una sesión posterior.
async function rpcDeCuenta(fn, args) {
  const turno = turnoSaldo();
  const comprobar = () => {
    if (turno.sesion !== sesionSaldo()) throw new Error('La cuenta ha cambiado.');
  };
  const sb = await client();
  comprobar();
  const respuesta = args === undefined ? await sb.rpc(fn) : await sb.rpc(fn, args);
  comprobar();
  const { data } = respuesta;
  for (const parte of [data, data?.inventario, data?.hucha]) {
    if (parte && typeof parte === 'object') turnos.set(parte, turno);
  }
  return respuesta;
}

let ultimoAplicado = 0;
let ultimoInventario = null;
alOlvidarSaldo(() => {
  ultimoInventario = null;
  ultimoAplicado = 0;
  recordarMiniatura([]);
  recordarUnicas(null);
  verGaleriaDe(null);
  galeriaALaVista(null);
  verVitrinaDe(null);
  vitrinaALaVista(null);
});

export function inventario(data, turno = turnos.get(data) ?? turnoSaldo()) {
  if (turno.sesion !== sesionSaldo()) return null;
  if (turno.orden < ultimoAplicado) return ultimoInventario;
  const inv = normalizeInventory(data);
  if (inv) {
    ultimoAplicado = turno.orden;
    ultimoInventario = inv;
    if (inv.tienda) publicarSaldo(inv.tickets, turno);
  }
  // 1.171: la fase de la librería en miniatura que tienes (savePiso pone al día la que recuerde el piso)
  if (inv) recordarMiniatura(miniaturasDe(inv));
  // 1.206: y las únicas, para su peana de la galería (galeriaMuseo.js)
  if (inv) recordarUnicas(inv);
  return inv;
}

let available = null;

/**
 * ¿Está aplicada la migración del edificio en este servidor? Se recuerda solo un «sí» o un «no» claros; un fallo de
 * red no se recuerda (y mientras tanto la tablet hace lo de siempre: abrir la comunidad).
 */
export async function edificioAvailable() {
  if (available !== null) return available;
  try {
    const sb = await client();
    const { error } = await sb.from('pisos').select('user_id').limit(1);
    fail(error);
    available = true;
  } catch (e) {
    if (e.code === 'unavailable' || e.code === 'off') available = false;
    return false;
  }
  return available;
}

/** Mi puerta (me la asigna el servidor la primera vez) y mis vecinos, con sus pisos ya validados. */
export async function loadEdificio() {
  const sb = await client();
  const assigned = await sb.rpc('asignar_edificio');
  fail(assigned.error);
  const { data, error } = await sb.rpc('edificio_portal');
  fail(error);
  if (!data) throw Object.assign(new Error('No se ha podido encontrar tu edificio.'), { code: 'edificio' });
  const vecinos = (data.vecinos ?? []).map((v) => ({ ...v, room: v.layout ? leerPiso(v.layout) : null, personaje: validateAvatar(v.personaje) }));
  // 1.151: `libres`, las puertas que quedan (sin la migración del edificio de amigos, se cuentan aquí)
  // 1.152: `plantas`, de 3 a 5 (el edificio crece al llenarse)
  return { edificio: data.edificio, puerta: data.puerta, vecinos, plantas: plantasDe(vecinos, data.plantas), libres: data.libres ?? Math.max(0, 6 - vecinos.length) };
}

/**
 * El piso de un lector para visitarlo desde la Comunidad, o null si no se puede ver (lo decide el servidor). Sin la migración de
 * `piso_visita` se sigue pudiendo visitar a los vecinos de tu edificio.
 */
export async function loadPisoVisita(userId) {
  const sb = await client();
  const leer = (v) => (v?.layout ? { ...v, room: leerPiso(v.layout), personaje: validateAvatar(v.personaje) } : null);
  const { data, error } = await sb.rpc('piso_visita', { lector: userId });
  try {
    fail(error);
  } catch (e) {
    if (e.code !== 'unavailable') throw e;
    const portal = await sb.rpc('edificio_portal');
    fail(portal.error);
    return leer(portal.data?.vecinos?.find((v) => v.user_id === userId && !v.yo));
  }
  return leer(data);
}

// ── 1.151 · La llave de tu edificio (docs/qa/amigos-vecinos.md, migración 20261230120000_edificio_amigos.sql) ──────────────
// Cada cuenta estrena su edificio; para vivir con amigos, uno da una llave y el otro decide mudarse con su piso.

/** Una llave nueva de tu edificio: `{ codigo, caduca }` (un solo uso, 7 días; como mucho 3 sin usar). */
export async function darLlave() {
  const sb = await client();
  const { data, error } = await sb.rpc('edificio_dar_llave');
  fail(error);
  return data;
}

/** Tus llaves sin usar. Sin la migración, ninguna. */
export async function misLlaves() {
  const sb = await client();
  const { data, error } = await sb.rpc('edificio_mis_llaves');
  try {
    fail(error);
  } catch (e) {
    if (e.code === 'unavailable') return [];
    throw e;
  }
  return data ?? [];
}

export async function retirarLlave(codigo) {
  const sb = await client();
  const { error } = await sb.rpc('edificio_retirar_llave', { cod: codigo });
  fail(error);
}

/** Irte a un edificio propio, con la misma puerta. */
export async function irseDelEdificio() {
  const sb = await client();
  const { data, error } = await sb.rpc('edificio_irse');
  fail(error);
  return data;
}

/** Las puertas del edificio en orden (de arriba abajo, la A antes que la B), con quien viva en cada una o null si está libre. */
export function doorsOf(vecinos, plantas = 3) {
  const out = [];
  for (let f = plantasDe(vecinos, plantas); f >= 1; f -= 1) for (const l of ['A', 'B']) out.push(`${f}${l}`);
  return out.map((puerta) => ({ puerta, vecino: vecinos.find((v) => v.puerta === puerta) ?? null }));
}

export async function savePiso(userId, room, { mision = true } = {}) {
  // `empaquetar` devuelve también lo retirado: guardar nunca borra lo que no se dibuja
  // 1.171: si el piso recordado tiene una fase vieja de la miniatura (el servidor ya la cambió), se guarda la de ahora
  const layout = empaquetar(miniaturaAlDia(room, miniaturaActual()));
  if (!layout) throw Object.assign(new Error('Ese piso no es válido.'), { code: 'invalid' });
  const sb = await client();
  const { error } = await sb.from('pisos').upsert({ user_id: userId, layout }, { onConflict: 'user_id' });
  if (error && (layout.expositores || layout.giros)) {
    // 1.192 · Sin la migración de los expositores, el servidor no admite el reparto: el piso se guarda sin él y el reparto se
    // queda en este dispositivo (lo recupera adoptMyPiso). 1.226: igual con los giros de la galería, sin su migración
    const { expositores: _, giros: _g, ...sin } = layout;
    const otra = await sb.from('pisos').upsert({ user_id: userId, layout: sin }, { onConflict: 'user_id' });
    fail(otra.error);
  } else fail(error);
  recordarReparto(userId, layout.expositores ?? null);
  // 1.171: misión del día (no el piso de partida que se guarda solo la primera vez)
  if (mision) cumplirMision('decorar');
}

// 1.192 · A qué expositor va cada miniatura, recordado también en el dispositivo (por si el servidor aún no lo guarda)
const REPARTO_KEY = (userId) => `bookshelf:expositores:${userId}`;
function recordarReparto(userId, reparto) {
  try {
    if (reparto) localStorage.setItem(REPARTO_KEY(userId), JSON.stringify(reparto));
    else localStorage.removeItem(REPARTO_KEY(userId));
  } catch {
    // Sin almacenamiento: solo el del servidor
  }
}
export function repartoLocal(userId) {
  try {
    return JSON.parse(localStorage.getItem(REPARTO_KEY(userId)) ?? 'null');
  } catch {
    return null;
  }
}

// El personaje (§69) se recuerda también en el dispositivo: así no se pierde si la migración aún no está aplicada
const AVATAR_KEY = (userId) => `bookshelf:edificio:personaje:${userId}`;
export function localAvatar(userId) {
  try {
    return validateAvatar(JSON.parse(localStorage.getItem(AVATAR_KEY(userId)) ?? 'null'));
  } catch {
    return null;
  }
}

/**
 * El aspecto de quien lee en la sala del hotel: { [user_id]: { personaje, companero } }. Sin la migración de la 1.83
 * se conforma con lo que `pisos` deja ver: tú y tus vecinos.
 */
export async function salaPersonajes(ids) {
  const sb = await client();
  const { data, error } = await sb.rpc('sala_lectura_personajes', { ids });
  let filas = data;
  if (error) {
    const { data: pisos, error: fallo } = await sb.from('pisos').select('user_id, personaje, companero').in('user_id', ids);
    if (fallo) throw fail(fallo);
    filas = pisos;
  }
  return Object.fromEntries((filas ?? []).map((f) => [f.user_id, { personaje: validateAvatar(f.personaje), companero: companeroVisible(f.companero) }]));
}

// ── La Lonja del Gran Hotel (1.84, supabase/migrations/20261114120000_hotel_lonja.sql) ──
const normalizeLonja = (d) => {
  publicarSaldo(d.tickets, turnos.get(d));
  return lonjaDe(d);
};
const lonjaDe = (d) => ({
  personaje: validateAvatar(d.personaje),
  tickets: d.tickets ?? 0,
  sellos: d.sellos ?? 0,
  cambios: d.cambios ?? { hechos: 0, tope: 3 },
  cobro: d.cobro ?? { hecho: 0, tope: 100 },
  nueva: Boolean(d.nueva),
  toldo: d.toldo ?? null,
  toldos: d.toldos ?? [],
  sinComision: d.sinComision ?? 0,
  huecoHasta: d.huecoHasta ?? null,
  talleres: d.talleres ?? [],
  buscas: d.buscas ?? [],
  tablon: d.tablon ?? [],
  estiba: { w: 8, h: 5, total: 0, bloqueadas: [], piezas: [], niveles: [], hecha: null, pared: [], acabados: {}, ...d.estiba },
  retenidas: d.retenidas ?? 0,
  topeOfertas: d.topeOfertas ?? 3,
  horquilla: d.horquilla ?? {},
  horquillaAcabado: d.horquillaAcabado ?? {},
  libres: d.libres ?? {},
  libresAcabado: d.libresAcabado ?? [],
  mias: d.mias ?? [],
  cerradas: d.cerradas ?? [],
  puestos: (d.puestos ?? []).map((o) => ({ ...o, personaje: validateAvatar(o.personaje) })),
});
async function lonjaRpc(fn, args) {
  const { data, error } = await rpcDeCuenta(fn, args);
  if (error) throw fail(error);
  return normalizeLonja(data);
}
export const cargarLonja = () => lonjaRpc('piso_lonja');
export const ponerLonja = (doy, pido, precio, clase, acabado = null) => lonjaRpc('piso_lonja_poner', { doy, pido, precio, clase, ...(acabado ? { acabado } : null) });
export const retirarLonja = (cual) => lonjaRpc('piso_lonja_retirar', { cual });
export const aceptarLonja = (cual, pago = null) => lonjaRpc('piso_lonja_aceptar', { cual, pago });
export const zarparEstiba = (carga) => lonjaRpc('piso_estiba_zarpar', { carga });
export const buscarLonja = (cual, quiere) => lonjaRpc('piso_lonja_buscar', { cual, quiere });
export const recogerTaller = (cual) => lonjaRpc('piso_taller_recoger', { cual });
export const canjearLonja = (que) => lonjaRpc('piso_lonja_canjear', { que });
export const toldoLonja = (cual) => lonjaRpc('piso_lonja_toldo', { cual });

async function salaRpc(fn, args) {
  const { data, error } = await rpcDeCuenta(fn, args);
  if (error) throw fail(error);
  return data;
}

/** La librería común de la sala: { total, lomos: [{ id, titulo, alias, mio }] }. Sin la migración, falla y no se enseña. */
export const salaLibreria = () => salaRpc('sala_libreria');
export const dejarLomo = (nuevo) => salaRpc('sala_lomo_dejar', { nuevo });
export const retirarLomo = (lomo) => salaRpc('sala_lomo_retirar', { lomo });
/** Saluda a quien lee a la vez. Devuelve si ha salido (uno cada media hora por pareja). */
export const saludarEnSala = (quien) => salaRpc('sala_saludar', { quien });
/** Los ids de quien te acaba de saludar; cada saludo llega una vez. */
export const saludosEnSala = () => salaRpc('sala_saludos_nuevos');

/** Guarda el aspecto de tu personaje (lo ven tus vecinos). Sin la columna en el servidor, solo queda en el dispositivo. */
export async function savePersonaje(userId, avatar) {
  const personaje = validateAvatar(avatar);
  if (!personaje) throw Object.assign(new Error('Ese personaje no es válido.'), { code: 'invalid' });
  try {
    localStorage.setItem(AVATAR_KEY(userId), JSON.stringify(personaje));
  } catch {
    // Sin almacenamiento: solo el servidor
  }
  const sb = await client();
  const { error } = await sb.from('pisos').update({ personaje }).eq('user_id', userId);
  if (error && (error.code === 'PGRST204' || error.code === '42703')) return { local: true };
  fail(error);
  cumplirMision('armario'); // 1.171: misión del día
  return { local: false };
}

/** El místico legendario que te acompaña (docs/qa/misticos.md), o null. El servidor comprueba que lo tienes. */
export async function saveCompanero(userId, companero) {
  const sb = await client();
  const { error } = await sb.from('pisos').update({ companero }).eq('user_id', userId);
  fail(error);
}

/**
 * Mi inventario de muebles (1.66, §66): { inicioElegido, copias }. Si la migración del inventario no está aplicada,
 * null (y la balda ofrece todo como antes).
 */
export async function loadInventario() {
  const sesion = sesionSaldo();
  const turno = turnoSaldo();
  const sb = await client();
  if (sesion !== sesionSaldo()) return null;
  const { data, error } = await sb.rpc('piso_mi_inventario');
  if (sesion !== sesionSaldo()) return null;
  if (turno.orden < ultimoAplicado) return ultimoInventario;
  // Función que no existe: la migración aún no está aplicada en este servidor
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  return inventario(data, turno);
}

// Armario del personaje y misiones del día (1.70, §70): { prendas: [«clave:valor»], hechas: [misiones del día], nueva,
// tickets } (`tickets`, desde la 1.79: los ganados al completar las tres con todo el armario ya tuyo)
/** Lo que se puede tener en el armario: lo ganado (misiones, casino, estiba) y lo comprado en la planta de ropa (1.105). */
const deArmario = (lista) => (Array.isArray(lista) ? lista.filter((p) => PRENDAS.includes(p) || ROPA_CASINO.includes(p) || ROPA_ESTIBA.includes(p) || ROPA_RULETA.includes(p) || ROPA_CHISTERAS.includes(p) || ROPA_TIENDA[p] != null) : []);
// 1.171: también tus Plumas (null si el servidor aún no las cuenta), tus piezas de la miniatura y, al contar una misión, la
// pieza que acaba de llegar (su fase) con el inventario nuevo
const normalizeArmario = (d) => ({
  prendas: deArmario(d?.prendas),
  hechas: Array.isArray(d?.hechas) ? d.hechas : [],
  nueva: PRENDAS.includes(d?.nueva) ? d.nueva : null,
  tickets: Number.isInteger(d?.tickets) && d.tickets > 0 ? d.tickets : 0,
  plumas: Number.isInteger(d?.plumas) && d.plumas >= 0 ? d.plumas : null,
  piezas: Number.isInteger(d?.piezas) ? Math.max(0, Math.min(PIEZAS_TOTALES, d.piezas)) : 0,
  pieza: esMiniatura(d?.pieza) ? d.pieza : null,
  // 1.214 · Con los tres encargos, el sobre de don Celestino trae una semilla de esta planta para tu huerto
  sobre: PLANTAS[d?.sobre] ? d.sobre : null,
  inventario: d?.inventario ? inventario(d.inventario) : null,
  // 1.217 · Tus tres de hoy, con el encargo que cambiaste (null con un servidor de antes: los de todo el mundo) y si aún puedes
  // pedir otro hoy
  diarias: Array.isArray(d?.diarias) && d.diarias.length === 3 && d.diarias.every((id) => typeof id === 'string') ? d.diarias : null,
  otra: d?.otra === true,
  ...miniaturasDelArmario(d),
});

// 1.195 · Lo de las miniaturas: las piezas de cada una (`series`), la que montas (`montando`, null con todas acabadas), lo que
// cuesta su pieza (`precio`) y las Plumas cambiadas esta semana (`cambiadas`). Con un servidor de antes (sin `series`), lo que se
// deduce del total en cola; `elegir: false` dice que aún no se puede elegir ni cambiar.
function miniaturasDelArmario(d) {
  const conSeries = d?.series && typeof d.series === 'object' && !Array.isArray(d.series);
  const series = {};
  if (conSeries) {
    for (const c of MINIATURAS) if (Number.isInteger(d.series[c.serie]) && d.series[c.serie] > 0) series[c.serie] = Math.min(PIEZAS_MINIATURA, d.series[c.serie]);
  } else {
    const n = Number.isInteger(d?.piezas) ? d.piezas : 0;
    MINIATURAS.slice(0, 5).forEach((c, k) => {
      const f = Math.max(0, Math.min(PIEZAS_MINIATURA, n - k * PIEZAS_MINIATURA));
      if (f > 0) series[c.serie] = f;
    });
  }
  const montando = conSeries ? (MINIATURAS.some((c) => c.serie === d.montando) ? d.montando : null) : (MINIATURAS.slice(0, 5).every((c) => (series[c.serie] ?? 0) >= PIEZAS_MINIATURA) ? null : montandoDe(series));
  return {
    series,
    montando,
    precio: montando ? (Number.isInteger(d?.precio) && d.precio > 0 ? d.precio : plumasDe(montando)) : null,
    cambiadas: Number.isInteger(d?.cambiadas) ? Math.max(0, Math.min(CAMBIO.semana, d.cambiadas)) : 0,
    elegir: Boolean(conSeries),
  };
}

/** 1.193 · Mi id de usuario (para lo que se recuerda por cuenta en este dispositivo, como los pedidos del almacén), o null. */
export async function miUid() {
  const sb = await client();
  const { data } = await sb.auth.getSession();
  return data.session?.user?.id ?? null;
}

/**
 * 1.102 · Quién soy y cómo voy, para el probador del almacén: { uid, personaje }. El personaje, el del servidor; sin él
 * (o sin la migración de la 1.69), el del dispositivo; y si no, el de serie.
 */
export async function loadMiPersonaje() {
  const sb = await client();
  const { data } = await sb.auth.getSession();
  const uid = data.session?.user?.id;
  if (!uid) throw Object.assign(new Error('Inicia sesión para cambiarte de ropa.'), { code: 'sin-sesion' });
  const { data: fila, error } = await sb.from('pisos').select('personaje').eq('user_id', uid).maybeSingle();
  const delServidor = error ? null : validateAvatar(fila?.personaje ?? null);
  return { uid, personaje: delServidor ?? localAvatar(uid) ?? DEFAULT_AVATAR };
}

/**
 * 1.239 · Tu perfil: quién soy, cómo voy y quién me acompaña: { uid, personaje, companero }. Como `loadMiPersonaje`, con el
 * compañero guardado en tu piso (null si no hay o sin la migración).
 */
export async function loadMiAspecto() {
  const sb = await client();
  const { data } = await sb.auth.getSession();
  const uid = data.session?.user?.id;
  if (!uid) throw Object.assign(new Error('Inicia sesión para cambiar tu aspecto.'), { code: 'sin-sesion' });
  const { data: fila, error } = await sb.from('pisos').select('personaje, companero').eq('user_id', uid).maybeSingle();
  const delServidor = error ? null : validateAvatar(fila?.personaje ?? null);
  return { uid, personaje: delServidor ?? localAvatar(uid) ?? DEFAULT_AVATAR, companero: error ? null : (fila?.companero ?? null), tienePiso: !error && Boolean(fila) };
}

/** Mi armario y lo hecho hoy (`dia`: «AAAA-MM-DD» del dispositivo). Sin la migración de las misiones, null. */
export async function loadArmario(dia) {
  const { data, error } = await rpcDeCuenta('piso_mi_armario', { dia });
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  return conDiarias(dia, normalizeArmario(data));
}

/** 1.217 · Lo que se sabe de tus tres de hoy se apunta para quien cuenta los encargos (misionesDia.js). */
function conDiarias(dia, armario) {
  if (armario?.diarias) fijarDiarias(dia, armario.diarias);
  return armario;
}

/**
 * 1.217 · «Otro encargo» (piso_diaria_otra): cambia uno de los que rotan, sin hacer, por otro; una vez al día. Devuelve el armario
 * con tus tres nuevas, `cambiada` y `nueva`.
 */
export async function pedirOtroEncargo(mision, dia) {
  const { data, error } = await rpcDeCuenta('piso_diaria_otra', { mision, dia });
  if (error && (error.code === 'PGRST202' || error.code === '42883')) throw new Error('Don Celestino aún no puede cambiar encargos.');
  fail(error);
  return { ...conDiarias(dia, normalizeArmario(data)), cambiada: data?.cambiada ?? null, nuevaMision: data?.nueva ?? null };
}

// 1.233 · Más lo de LiboPremium: lo del día (`socio`) y lo del mes, el día que llega (`socio_mes`)
const LINEAS_HOY = ['calendario', 'leer', 'libros', 'encargos', 'semana', 'cafe', 'huerto', 'hucha', 'socio', 'socio_mes'];
/**
 * 1.217 · El tique del día (piso_hoy): { lineas: { calendario, leer, libros, encargos, semana, cafe, huerto, hucha }, plumas,
 * encargos, tickets, hucha, meta }, lo ganado hoy en cada sitio. Sin la migración o sin red, null (Libo no lo enseña).
 */
export async function cargarHoy(dia) {
  const { data, error } = await rpcDeCuenta('piso_hoy', { dia });
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  if (!data || typeof data.lineas !== 'object') return null;
  const lineas = Object.fromEntries(LINEAS_HOY.map((k) => [k, Number.isInteger(data.lineas[k]) && data.lineas[k] > 0 ? data.lineas[k] : 0]));
  const meta = data.meta && ['obra', 'reforma'].includes(data.meta.tipo) ? { tipo: data.meta.tipo, n: data.meta.n, precio: data.meta.precio } : null;
  if (Number.isInteger(data.tickets)) publicarSaldo(data.tickets, turnos.get(data));
  return {
    lineas,
    plumas: Number.isInteger(data.plumas) ? data.plumas : 0,
    encargos: Number.isInteger(data.encargos) ? data.encargos : 0,
    hucha: Number.isInteger(data.hucha) ? data.hucha : 0,
    tickets: Number.isInteger(data.tickets) ? data.tickets : 0,
    meta,
  };
}

/** Cuenta una misión del día. Si con ella están las tres, `nueva` trae la prenda ganada (o `tickets`, sin ropa por ganar). */
export async function contarDiaria(mision, dia) {
  const { data, error } = await rpcDeCuenta('piso_mision_diaria', { mision, dia });
  fail(error);
  return conDiarias(dia, normalizeArmario(data));
}

/**
 * 1.195 · Elige qué miniatura montas (`serie`: 'libreria'…'banos'). Si ya tienes Plumas para ella, sus piezas llegan ya: el
 * armario trae `pieza` e `inventario`.
 */
export async function elegirMiniatura(serie, dia) {
  const { data, error } = await rpcDeCuenta('piso_miniatura_elegir', { serie, dia });
  fail(error);
  return normalizeArmario(data);
}

/**
 * 1.197 · La siguiente obra de tu piso (`piso_obra`): si tienes sus miniaturas acabadas y sus Libocoins, el piso pasa a su lado.
 * Devuelve { obras, layout (tu piso con `tam`), inventario (con el saldo nuevo) }.
 */
export async function hacerObra() {
  const { data, error } = await rpcDeCuenta('piso_obra');
  // Sin la migración de las obras (20270112120000_obras.sql), un aviso que se entiende
  if (error && (error.code === 'PGRST202' || error.code === '42883')) throw new Error('Las obras aún no están abiertas. Prueba más adelante.');
  fail(error);
  // 1.201: `premio`, la miniatura única que trae la obra (o null)
  return { obras: data.obras, layout: data.layout, inventario: inventario(data.inventario), premio: data.premio ?? null };
}

/**
 * 1.204 · La siguiente reforma de tu casa (`piso_reforma`, docs/qa/casa-crece.md): la terracita o la galería. Devuelve
 * { reformas, sala, layout (tu casa con la sala nueva en `salas`), quitados (lo colgado donde va el paso, de vuelta a tu
 * balda), inventario (con el saldo nuevo) }.
 */
export async function hacerReforma() {
  const { data, error } = await rpcDeCuenta('piso_reforma');
  // Sin la migración de las reformas (20270117120000_casa_crece.sql), un aviso que se entiende
  if (error && (error.code === 'PGRST202' || error.code === '42883')) throw new Error('Las reformas aún no están abiertas. Prueba más adelante.');
  fail(error);
  return { reformas: data.reformas, sala: data.sala, layout: data.layout, quitados: data.quitados ?? 0, inventario: inventario(data.inventario) };
}

// ── 1.208 · La hucha de las obras (20270120120000_hucha.sql) ──
const sinHucha = (error) => error && (error.code === 'PGRST202' || error.code === '42883');
function huchaDe(data) {
  if (!data) return null;
  publicarSaldo(data.tickets, turnos.get(data));
  const meta = data.meta && ['obra', 'reforma'].includes(data.meta.tipo) ? { tipo: data.meta.tipo, n: data.meta.n, precio: data.meta.precio, acabadas: data.meta.acabadas } : null;
  // 1.217 · `engorde`: lo que Libo echó este lunes (la hucha engorda); 0 si nada
  return { hucha: Number.isInteger(data.hucha) ? data.hucha : 0, tickets: Number.isInteger(data.tickets) ? data.tickets : 0, meta, echados: data.echados ?? 0, engorde: Number.isInteger(data.engorde) && data.engorde > 0 ? data.engorde : 0 };
}

/** Lo que hay en tu hucha, tu saldo y la siguiente obra o reforma ({ hucha, tickets, meta }); sin la migración, null. */
export async function cargarHucha() {
  const { data, error } = await rpcDeCuenta('piso_hucha');
  if (sinHucha(error)) return null;
  fail(error);
  return huchaDe(data);
}

/** Echa hasta `cuantos` Libocoins en la hucha (nunca más que el precio de la meta): { hucha, tickets, meta, echados }. */
export async function echarEnHucha(cuantos) {
  const { data, error } = await rpcDeCuenta('piso_hucha_echar', { cuantos });
  if (sinHucha(error)) throw new Error('La hucha aún no está abierta. Prueba más adelante.');
  fail(error);
  return huchaDe(data);
}

/**
 * Rompe la hucha: con ella y tu saldo llegando al precio, el servidor hace la obra o la reforma. Devuelve lo mismo que
 * `hacerObra` o `hacerReforma`, con `tipo` y la hucha nueva (`hucha`, ya para la siguiente meta).
 */
export async function romperHucha() {
  const { data, error } = await rpcDeCuenta('piso_hucha_romper');
  if (sinHucha(error)) throw new Error('La hucha aún no está abierta. Prueba más adelante.');
  fail(error);
  const hucha = huchaDe(data.hucha);
  const base = { tipo: data.tipo, layout: data.layout, inventario: inventario(data.inventario), hucha };
  return data.tipo === 'reforma' ? { ...base, reformas: data.reformas, sala: data.sala, quitados: data.quitados ?? 0 } : { ...base, obras: data.obras, premio: data.premio ?? null };
}

// ── 1.218 · Las paredes (20270128120000_paredes.sql): revestimientos y colores que se compran en el almacén, y los regalos de la
// hucha, que esperan envueltos junto a la puerta ──
const sinParedes = (error) => error && (error.code === 'PGRST202' || error.code === '42883');
function paredesDe(data) {
  if (!data) return null;
  if (Number.isInteger(data.tickets)) publicarSaldo(data.tickets, turnos.get(data));
  const lista = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  return { paredes: lista(data.paredes), envueltas: lista(data.envueltas), tickets: Number.isInteger(data.tickets) ? data.tickets : null };
}

/** Tus paredes: { paredes (abiertas), envueltas (regalos en la puerta), tickets }; sin la migración, null (nadie tiene ninguna). */
export async function cargarParedes() {
  const { data, error } = await rpcDeCuenta('piso_mis_paredes');
  if (sinParedes(error)) return null;
  fail(error);
  return paredesDe(data);
}

/** Compra una pared en el almacén (una vez, con tu saldo): lo mismo que `cargarParedes`, ya con ella. */
export async function comprarPared(cual) {
  const { data, error } = await rpcDeCuenta('piso_comprar_pared', { cual });
  if (sinParedes(error)) throw new Error('Las paredes aún no están a la venta. Prueba más adelante.');
  fail(error);
  return paredesDe(data);
}

/** Abre un regalo de la puerta: desde ese momento se puede poner en Decorar. */
export async function abrirPared(cual) {
  const { data, error } = await rpcDeCuenta('piso_abrir_pared', { cual });
  fail(error);
  return paredesDe(data);
}

// ── 1.219 · Los regalos de las obras (20270129120000_variantes_lectura.sql): una mesita o una estantería que no se vende, envuelta
// junto a la puerta al hacer la obra (o la galería) que la trae ──
const regalosObraDe = (data) => {
  const lista = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  return { envueltos: lista(data?.envueltos), abiertos: lista(data?.abiertos) };
};

/** Los que te esperan y los que ya has abierto: { envueltos, abiertos }; sin la migración, null. */
export async function cargarRegalosObra() {
  const { data, error } = await rpcDeCuenta('piso_mis_regalos_obra');
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  return regalosObraDe(data);
}

/** Abre uno: desde ese momento está en tu inventario. Lo mismo que `cargarRegalosObra`, con `inventario`. */
export async function abrirRegaloObra(cual) {
  const { data, error } = await rpcDeCuenta('piso_abrir_regalo_obra', { cual });
  fail(error);
  return { ...regalosObraDe(data), inventario: inventario(data.inventario) };
}

// 1.209 · El calendario de visitas (calendario.js; 20270121120000_calendario_visitas.sql). Sin la migración, null.
const sinCalendario = (error) => error && (error.code === 'PGRST202' || error.code === '42883');

/** El calendario: { visitas, marcadas, vuelta, puede, tickets } (`dia`: hoy en tu aparato, AAAA-MM-DD); sin la migración, null. */
export async function cargarCalendario(dia) {
  const { data, error } = await rpcDeCuenta('piso_calendario', { dia });
  if (sinCalendario(error)) return null;
  fail(error);
  if (Number.isInteger(data?.tickets)) publicarSaldo(data.tickets, turnos.get(data));
  return calendarioDe(data);
}

/** Marca la visita de hoy: { ...calendario, casilla, premio: { tickets, mueble }, inventario }. */
export async function marcarVisita(dia) {
  const { data, error } = await rpcDeCuenta('piso_calendario_marcar', { dia });
  if (sinCalendario(error)) throw new Error('El calendario aún no está abierto. Prueba más adelante.');
  fail(error);
  const inv = inventario(data.inventario);
  return { ...calendarioDe(data), casilla: data.casilla, premio: { tickets: data.premio?.tickets ?? 0, mueble: data.premio?.mueble ?? null }, inventario: inv };
}

// 1.210 · Tu huertecito (huerto.js; 20270122120000_huerto.sql). Sin la migración, null (la app no enseña el huerto).
const sinHuerto = (error) => error && (error.code === 'PGRST202' || error.code === '42883');
const huertoCerrado = () => new Error('El huerto aún no está abierto. Prueba más adelante.');
const conSaldo = (data) => {
  if (Number.isInteger(data?.tickets)) publicarSaldo(data.tickets, turnos.get(data));
  return huertoDe(data);
};

/** El huerto de tu terracita (`dia`: hoy en tu aparato, AAAA-MM-DD); sin la migración, null. */
export async function cargarHuerto(dia) {
  const { data, error } = await rpcDeCuenta('piso_huerto', { dia });
  if (sinHuerto(error)) return null;
  fail(error);
  return conSaldo(data);
}

/** Planta una semilla en una maceta vacía, con su primer riego (`punto`, 1 a 3): el huerto nuevo. */
export async function plantarEnHuerto(maceta, planta, dia, punto) {
  const { data, error } = await rpcDeCuenta('piso_huerto_plantar', { maceta, planta, dia, punto });
  if (sinHuerto(error)) throw huertoCerrado();
  fail(error);
  return conSaldo(data);
}

/** Riega una maceta (una vez al día; `punto`, 1 a 3): el huerto nuevo. */
export async function regarHuerto(maceta, dia, punto) {
  const { data, error } = await rpcDeCuenta('piso_huerto_regar', { maceta, dia, punto });
  if (sinHuerto(error)) throw huertoCerrado();
  fail(error);
  return conSaldo(data);
}

/** Recoge el fruto de una maceta madura: { ...huerto, ganados, valen, estrellas, conSol }. */
export async function recogerHuerto(maceta, dia) {
  const { data, error } = await rpcDeCuenta('piso_huerto_recoger', { maceta, dia });
  if (sinHuerto(error)) throw huertoCerrado();
  fail(error);
  const h = conSaldo(data);
  return { ...h, ganados: data?.ganados ?? 0, valen: data?.valen ?? 0, estrellas: data?.estrellas ?? 1, conSol: Boolean(data?.con_sol), perfecta: Boolean(data?.perfecta) };
}

// 1.212 · La planta perfecta y lo que ve quien te visita (20270123120000_huerto_perfecta_y_visitas.sql)
const sinPerfecta = (error) => error && (error.code === 'PGRST202' || error.code === '42883');

/** Lleva la planta perfecta de una maceta a tu piso: { ...huerto, llevada, mueble, extra, inventario }. */
export async function llevarPerfecta(maceta, dia) {
  const { data, error } = await rpcDeCuenta('piso_huerto_llevar', { maceta, dia });
  if (sinPerfecta(error)) throw new Error('Aún no se pueden llevar plantas a tu piso. Prueba más adelante.');
  fail(error);
  const h = conSaldo(data);
  return { ...h, llevada: data?.llevada ?? null, mueble: data?.mueble ?? null, extra: data?.extra ?? 0, laminaNueva: Boolean(data?.lamina_nueva), inventario: inventario(data?.inventario) };
}

// 1.214 · El ramito del huerto (20270125120000_huerto_sobres_ramitos.sql)
/** Le deja a un amigo o a un vecino un ramito de `planta` (uno al día; le llega envuelto): el huerto nuevo, con `regalado`. */
export async function regalarRamito(para, planta, dia) {
  const { data, error } = await rpcDeCuenta('piso_huerto_regalar_ramito', { para, planta, dia });
  if (sinHuerto(error)) throw new Error('Aún no se pueden regalar ramitos. Prueba más adelante.');
  fail(error);
  return { ...conSaldo(data), regalado: data?.regalado ?? null };
}

// 1.213 · Cosechar entera y el herbario (20270124120000_huerto_cosecha_herbario.sql)
/** Cosecha entera la planta madura de una maceta: { ...huerto, cosechada, semillasVuelven, estrellas, laminaNueva }. */
export async function cosecharHuerto(maceta, dia) {
  const { data, error } = await rpcDeCuenta('piso_huerto_cosechar', { maceta, dia });
  if (sinPerfecta(error)) throw new Error('Aún no se pueden cosechar enteras. Prueba más adelante.');
  fail(error);
  const h = conSaldo(data);
  return { ...h, cosechada: data?.cosechada ?? null, semillasVuelven: data?.semillas_vuelven ?? 0, estrellas: data?.estrellas ?? 1, laminaNueva: Boolean(data?.lamina_nueva), ramito: PLANTAS[data?.ramito] ? data.ramito : null };
}

/**
 * Lo que ve quien visita el piso de `lector`: { hucha (lo llena que está, de 0 a 1), huerto (como `huertoDe`, solo para mirar) };
 * sin la migración o sin permiso, null (y la visita sigue como antes).
 */
export async function cargarVisitaCasa(lector) {
  const { data, error } = await rpcDeCuenta('piso_visita_casa', { lector });
  if (sinPerfecta(error)) return null;
  fail(error);
  if (!data || typeof data !== 'object') return null;
  const hucha = Number(data.hucha);
  return { hucha: Number.isFinite(hucha) ? Math.max(0, Math.min(1, hucha)) : 0, huerto: huertoDe(data.huerto) };
}

/** Lo ya cobrado leyendo: { leerHoy, librosSemana } (sin la migración, null). */
export async function cargarGanadoLeyendo(dia, semana) {
  const { data, error } = await rpcDeCuenta('piso_ganado_leyendo', { dia, semana });
  if (sinCalendario(error)) return null;
  fail(error);
  if (Number.isInteger(data?.tickets)) publicarSaldo(data.tickets, turnos.get(data));
  return { leerHoy: Boolean(data?.leer_hoy), librosSemana: Number.isInteger(data?.libros_semana) ? data.libros_semana : 0 };
}

/** Cobra la lectura del día (una vez por día): los Libocoins ganados (0 si ya estaba). */
export async function cobrarLectura(dia) {
  const { data, error } = await rpcDeCuenta('piso_cobrar_lectura', { dia });
  if (sinCalendario(error)) {
    const e = new Error('unavailable');
    e.code = 'unavailable';
    throw e;
  }
  fail(error);
  inventario(data.inventario);
  return data.ganados ?? 0;
}

/** Cobra un libro terminado (una vez por libro, hasta 3 por semana): los Libocoins ganados (0 si no tocaba). */
export async function cobrarLibro(libro, semana) {
  const { data, error } = await rpcDeCuenta('piso_cobrar_libro', { libro, semana });
  if (sinCalendario(error)) {
    const e = new Error('unavailable');
    e.code = 'unavailable';
    throw e;
  }
  fail(error);
  inventario(data.inventario);
  return data.ganados ?? 0;
}

/** 1.195 · Cambia Libocoins por Plumas (`cuantas`: 10, 20 o 30; 2 Libocoins cada una, hasta 30 por semana). Con `inventario` (tu saldo). */
export async function cambiarPlumas(cuantas, dia) {
  const { data, error } = await rpcDeCuenta('piso_plumas_cambiar', { cuantas, dia });
  fail(error);
  return normalizeArmario(data);
}

/** Los seis muebles comunes de inicio (una sola vez). Devuelve el inventario nuevo. */
export async function elegirInicio(ids) {
  const { data, error } = await rpcDeCuenta('piso_elegir_inicio', { muebles: ids });
  fail(error);
  return inventario(data);
}

/** 1.67 (§67): cobra los tickets de una misión cumplida (una vez por semana; `semana`: el lunes, AAAA-MM-DD). */
export async function reclamarMision(mision, semana) {
  const { data, error } = await rpcDeCuenta('piso_reclamar_mision', { mision, semana });
  fail(error);
  return inventario(data);
}

/** Compra un mueble en la tienda del bajo. Devuelve el inventario nuevo. */
export async function comprar(mueble) {
  const { data, error } = await rpcDeCuenta('piso_comprar', { mueble });
  fail(error);
  return inventario(data);
}

/** Abre un sobre de la pared, de 1 o de 5 (sorteo en el servidor): { premios: [{ mueble, rareza, nuevo }], inventario }. */
export async function abrirSobre(sobre, cuantos) {
  const { data, error } = await rpcDeCuenta('piso_abrir_sobre', { sobre, cuantos });
  fail(error);
  const premios = (Array.isArray(data?.premios) ? data.premios : [])
    .filter((p) => catalogItem(p?.mueble))
    .map((p) => ({ mueble: p.mueble, rareza: rarezaOf(catalogItem(p.mueble)), nuevo: p.nuevo === true, acabado: acabadoOf(p.acabado)?.id ?? null }));
  return { premios, inventario: inventario(data?.inventario) };
}

/** Recicla una copia libre (no colocada) a cambio de tickets. */
export async function reciclar(mueble) {
  const { data, error } = await rpcDeCuenta('piso_reciclar', { mueble });
  fail(error);
  return inventario(data);
}

/** Deja (o cambia) mi sello en el buzón de un vecino; `sello` null lo quita. */
export async function setSello(userId, para, sello) {
  const sb = await client();
  if (!sello) {
    const { error } = await sb.from('piso_sellos').delete().eq('de', userId).eq('para', para);
    fail(error);
    return;
  }
  const { error } = await sb.from('piso_sellos').upsert({ de: userId, para, sello }, { onConflict: 'de,para' });
  fail(error);
}

// ── Vecinos (1.71, §71): regalos, libro de visitas y «me gusta» por mueble ──
const normalizeSocial = (d) => ({
  visitas: Array.isArray(d?.visitas) ? d.visitas.filter((v) => FIRMAS.some((f) => f.id === v.frase)) : [],
  megusta: d?.megusta && typeof d.megusta === 'object' ? d.megusta : {},
  mios: Array.isArray(d?.mios) ? d.mios.map(Number) : [],
  regalos: Array.isArray(d?.regalos) ? d.regalos.filter((r) => catalogItem(r.mueble)) : [],
});

/** Lo social de un piso (el tuyo o el de un vecino). Sin la migración de los vecinos, null. */
export async function loadSocial(piso) {
  const sb = await client();
  const { data, error } = await sb.rpc('piso_social', { piso });
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  return normalizeSocial(data);
}

/** Firma el libro de visitas de un vecino con una frase cerrada. */
export async function firmar(piso, frase) {
  const sb = await client();
  const { data, error } = await sb.rpc('piso_firmar', { piso, frase });
  fail(error);
  return normalizeSocial(data);
}

/** «Me gusta» (o quitarlo) a un mueble del piso de un vecino. */
export async function meGusta(piso, uid, si) {
  const sb = await client();
  const { data, error } = await sb.rpc('piso_megusta', { piso, uid, si });
  fail(error);
  return normalizeSocial(data);
}

// ── 1.166 · Regalos a amigos y regalos envueltos (migración 20270103120000_regalos_amigos.sql) ──
const sinFuncion = (error) => error && (error.code === 'PGRST202' || error.code === '42883');
const normalizaEnvuelto = (r) => ({ id: r.id, de: r.de, alias: r.alias ?? 'Alguien', avatar_id: r.avatar_id ?? null, mueble: r.mueble, acabado: r.acabado ?? null, creado: r.creado });

/** Si a esa persona (amigo o vecino) se le puede regalar; null sin la migración. */
export async function puedoRegalar(para) {
  const sb = await client();
  const { data, error } = await sb.rpc('piso_puedo_regalar', { para });
  if (sinFuncion(error)) return null;
  fail(error);
  return Boolean(data);
}

/** Tus regalos aún envueltos, los más antiguos primero ([] sin la migración). */
export async function regalosPorAbrir() {
  const sb = await client();
  const { data, error } = await sb.rpc('piso_regalos_por_abrir');
  if (sinFuncion(error)) return [];
  fail(error);
  return (Array.isArray(data) ? data : []).map(normalizaEnvuelto);
}

/** Abre (desenvuelve) uno de tus regalos. Devuelve los que quedan por abrir. */
export async function abrirRegalo(id) {
  const { data, error } = await rpcDeCuenta('piso_regalo_abrir', { regalo: id });
  fail(error);
  return (Array.isArray(data) ? data : []).map(normalizaEnvuelto);
}

/** Regala una copia libre de un mueble a un vecino o, desde la 1.166, a un amigo. Devuelve tu inventario nuevo. */
export async function regalar(para, mueble, acabado = null) {
  const { data, error } = await rpcDeCuenta('piso_regalar', acabado ? { para, mueble, acabado } : { para, mueble });
  fail(error);
  return inventario(data);
}

// ── El casino del sótano del Gran Hotel (1.80, supabase/migrations/20261110120000_hotel_casino.sql) ──
const normalizeCasino = (d) => ({
  dia: d.dia,
  fichas: d.fichas ?? 0,
  semana: d.semana ?? 0,
  tope: d.tope ?? 150,
  manos: (d.manos ?? []).map((m) => ({ ...m, tuyas: m.tuyas ?? [], crupier: m.crupier ?? [] })),
  quedan: d.quedan ?? 0,
  jugando: Boolean(d.jugando),
  garbanzos: d.garbanzos ?? 0,
  tickets: d.tickets ?? 0,
  quedanGarbanzos: d.quedanGarbanzos ?? 0,
  // La mesa para dos: las invitaciones y las mesas (las cartas del amigo, solo al resolverse) y los amigos con quien jugar
  mesas: (d.mesas ?? []).map((m) => ({ ...m, crupier: m.crupier ?? [], mia: m.mia ? { ...m.mia, tuyas: m.mia.tuyas ?? [] } : null })),
  amigos: d.amigos ?? [],
  // La caja: [{ id, tipo, precio, tienes }]; al cambiar el sobre, sus premios
  caja: d.caja ?? [],
  // La lata de los garbanzos: [{ id, precio, tienes }], y los tickets cambiados esta semana en cada sentido
  lata: d.lata ?? [],
  cambio: { aTickets: d.cambio?.aTickets ?? 0, aGarbanzos: d.cambio?.aGarbanzos ?? 0 },
  ...(d.premios ? { premios: d.premios } : {}),
});

/** Las fichas y las manos del día `dia` (AAAA-MM-DD). Sin la migración del casino, null. */
export async function loadCasino(dia) {
  const { data, error } = await rpcDeCuenta('piso_casino', { dia });
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  return normalizeCasino(data);
}

/** Reparte la siguiente mano del día. */
export async function repartirCasino(dia) {
  const { data, error } = await rpcDeCuenta('piso_casino_repartir', { dia });
  fail(error);
  cumplirMision('casino'); // 1.171: misión del día
  return normalizeCasino(data);
}

/** Juega la mano abierta a solas: 'pedir' o 'plantarse'. */
export async function jugarCasino(dia, accion) {
  const { data, error } = await rpcDeCuenta('piso_casino_jugar', { dia, accion });
  fail(error);
  return normalizeCasino(data);
}

/** Cambia fichas en la caja por `articulo` (un id de CAJA). Con el sobre, trae `premios`. */
export async function canjearCaja(dia, articulo) {
  const { data, error } = await rpcDeCuenta('piso_casino_canjear', { dia, articulo });
  fail(error);
  return normalizeCasino(data);
}

/** Invita a un amigo a la mesa para dos del día, con lo que se apuesta (0 si nada). */
export async function invitarMesa(dia, amigo, fichas, garbanzos) {
  const { data, error } = await rpcDeCuenta('piso_casino_invitar', { dia, amigo, fichas, garbanzos });
  fail(error);
  return normalizeCasino(data);
}

/** Invita a un amigo a una mesa de garbanzos: no gasta manos del día ni da fichas. */
export async function invitarMesaGarbanzos(dia, amigo, garbanzos) {
  const { data, error } = await rpcDeCuenta('piso_casino_invitar_garbanzos', { dia, amigo, garbanzos });
  fail(error);
  return normalizeCasino(data);
}

// ── La ruleta de premios (1.109, supabase/migrations/20261201120000_casino_ruleta.sql) ──
const normalizeRuleta = (d) => ({
  semana: d.semana,
  casillas: d.casillas ?? [],
  repetido: d.repetido ?? 40,
  giro: d.giro ?? null,
  fichas: d.fichas ?? 0,
  garbanzos: d.garbanzos ?? 0,
});

/** La ruleta de la semana de `dia` (AAAA-MM-DD): las casillas y el giro, si ya lo has hecho. Sin la migración, null. */
export async function loadRuleta(dia) {
  const { data, error } = await rpcDeCuenta('piso_casino_ruleta', { dia });
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  return normalizeRuleta(data);
}

/** Gira la ruleta de la semana: el premio lo decide y lo da el servidor; vuelve la ruleta con el giro hecho. */
export async function girarRuleta(dia) {
  const { data, error } = await rpcDeCuenta('piso_casino_ruleta_girar', { dia });
  fail(error);
  return normalizeRuleta(data);
}

// ── «Las tres chisteras» (1.110, supabase/migrations/20261202120000_casino_chisteras.sql) ──
const normalizeChisteras = (d) => ({
  dia: d.dia,
  estado: d.estado ?? null,
  ronda: d.ronda ?? 1,
  rondas: d.rondas ?? [],
  aciertos: d.aciertos ?? 0,
  fichas: d.fichas ?? 0,
  perfectas: d.perfectas ?? 0,
  semana: d.semana ?? 0,
  tope: d.tope ?? 150,
  fichasCuenta: d.fichasCuenta ?? 0,
  // Solo al mirar una ronda: dónde empieza el conejo y los cambios
  inicio: d.inicio ?? null,
  cambios: d.cambios ?? null,
  // Solo al elegir: la elegida, dónde estaba y si has acertado
  elegida: d.elegida ?? null,
  conejo: d.conejo ?? null,
  acierto: d.acierto ?? null,
  // 1.112 · Los sellos (uno por partida perfecta) y sus premios; sin la migración de los premios nuevos, null
  tienda: d.tienda
    ? { sellos: d.tienda.sellos ?? 0, premios: d.tienda.premios ?? [], acabables: d.tienda.acabables ?? [] }
    : null,
});

/** La partida de las chisteras de `dia` (sin empezarla). Sin la migración, null. */
export async function loadChisteras(dia) {
  const { data, error } = await rpcDeCuenta('piso_casino_chisteras', { dia });
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  return normalizeChisteras(data);
}

/** Mira la ronda que toca: el servidor la baraja (de nuevo cada vez) y dice dónde empieza el conejo y los cambios. */
export async function verChisteras(dia) {
  const { data, error } = await rpcDeCuenta('piso_casino_chisteras_ver', { dia });
  fail(error);
  return normalizeChisteras(data);
}

/** Elige una chistera (0 izquierda, 1 medio, 2 derecha): lo comprueba el servidor. */
export async function elegirChistera(dia, chistera) {
  const { data, error } = await rpcDeCuenta('piso_casino_chisteras_elegir', { dia, chistera });
  fail(error);
  return normalizeChisteras(data);
}

/** 1.112 · Cambia sellos de las chisteras por un premio (el acabado, en `mueble`, una copia lisa tuya). */
export async function canjearChisteras(dia, premio, mueble = null) {
  const { data, error } = await rpcDeCuenta('piso_casino_chisteras_canjear', { dia, premio, mueble });
  fail(error);
  return normalizeChisteras(data);
}

// ── La vitrina de premios (1.111, supabase/migrations/20261203120000_casino_vitrina.sql) ──
const normalizeVitrina = (d) => ({
  uid: d.uid ?? null,
  alias: d.alias ?? null,
  tienes: d.tienes ?? [],
  fichas: d.fichas ?? 0,
  garbanzos: d.garbanzos ?? 0,
  hitos: d.hitos ?? [],
});

/** La vitrina: la tuya o, con `otro`, la de un amigo (os seguís los dos). Sin la migración, null. */
export async function loadVitrina(otro = null) {
  const { data, error } = await rpcDeCuenta('piso_casino_vitrina', { otro });
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  return normalizeVitrina(data);
}

/** Cambia garbanzos por un premio de la lata (un id de LATA). */
export async function canjearLata(dia, articulo) {
  const { data, error } = await rpcDeCuenta('piso_casino_lata_canjear', { dia, articulo });
  fail(error);
  return normalizeCasino(data);
}

/** El cambio de la lata: 'a-tickets' o 'a-garbanzos', con el tope semanal del servidor. */
export async function cambiarGarbanzos(dia, sentido) {
  const { data, error } = await rpcDeCuenta('piso_casino_cambiar', { dia, sentido });
  fail(error);
  return normalizeCasino(data);
}

// Los toques de la mesa para dos (1.82): un aviso sin datos al canal del amigo, para que mire su casino al momento. No
// lleva nada: lo que hay en la mesa lo sigue diciendo el servidor. Si falla, queda la consulta periódica
const oyentesMesa = new Set();
let canalMesa = null;
let clienteMesa = null;

/** Llama a `fn` cuando un amigo toca tu mesa. Devuelve cómo dejar de escuchar. */
export function escucharMesas(fn) {
  oyentesMesa.add(fn);
  if (oyentesMesa.size === 1) {
    (async () => {
      try {
        const sb = await client();
        const { data } = await sb.auth.getSession();
        const uid = data.session?.user?.id;
        if (!uid || !oyentesMesa.size || canalMesa) return;
        clienteMesa = sb;
        canalMesa = sb
          .channel(`casino-${uid}`)
          .on('broadcast', { event: 'mesa' }, () => oyentesMesa.forEach((f) => f()))
          .subscribe();
      } catch {
        // Sin canal: la consulta periódica sigue avisando
      }
    })();
  }
  return () => {
    oyentesMesa.delete(fn);
    if (!oyentesMesa.size && canalMesa) {
      clienteMesa.removeChannel(canalMesa);
      canalMesa = null;
    }
  };
}

/** Avisa a `uid` de que su mesa ha cambiado. Nunca falla: el aviso es solo un adelanto. */
export async function avisarMesa(uid) {
  try {
    const sb = await client();
    const canal = sb.channel(`casino-${uid}`);
    await canal.httpSend('mesa', {});
    await sb.removeChannel(canal);
  } catch {
    // La consulta periódica del amigo lo verá igual
  }
}

/** Acepta una invitación: se aparta lo apostado y se reparte. */
export async function aceptarMesa(mesa) {
  const { data, error } = await rpcDeCuenta('piso_casino_aceptar', { mesa });
  fail(error);
  return normalizeCasino(data);
}

/** No acepta una invitación (o la retira quien invitó). */
export async function rechazarMesa(mesa) {
  const { data, error } = await rpcDeCuenta('piso_casino_rechazar', { mesa });
  fail(error);
  return normalizeCasino(data);
}

/** Juega tu mano de una mesa para dos: 'pedir' o 'plantarse'. */
export async function jugarMesa(mesa, accion) {
  const { data, error } = await rpcDeCuenta('piso_casino_mesa_jugar', { mesa, accion });
  fail(error);
  return normalizeCasino(data);
}

// ── El Almacén del Puerto (1.99, §99): caja, albarán del día y visita con un amigo ──
/** Lo de la caja: { dia, ahora, vuelve (ms), tickets, descuento }. null si la migración aún no está aplicada. */
export async function loadAlmacen() {
  const { data, error } = await rpcDeCuenta('piso_almacen_estado');
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  publicarSaldo(data?.tickets, turnos.get(data));
  return data;
}
/**
 * 1.135 · Seguir (`quiere` true) o dejar de seguir el precio de un mueble del almacén. Devuelve la lista entera de lo que sigues.
 * Errores: 'almacen:deseo' (no se puede seguir) y 'almacen:deseos' (ya sigues 40).
 */
export async function almacenDesear(mueble, quiere) {
  const { data, error } = await rpcDeCuenta('piso_almacen_desear', { mueble, quiere });
  fail(error);
  return Array.isArray(data) ? data : [];
}
/** Empezar el albarán de hoy ('rapido' o 'sinprisa'): gasta el intento. */
export async function almacenEmpezar(modo) {
  const { data, error } = await rpcDeCuenta('piso_almacen_empezar', { modo });
  fail(error);
  return data;
}
/** Sellar un plano del albarán (0, 1 o 2). */
export async function almacenSellar(plano, acierto) {
  const { data, error } = await rpcDeCuenta('piso_almacen_sellar', { plano, acierto });
  fail(error);
  cumplirMision('albaran'); // 1.171: misión del día
  return data;
}
/** Comprar el carrito: la misma `compra` (clave) en cada reintento. Devuelve { total, pct, descuento, inventario… }. */
export async function almacenComprar(compra, articulos, esperado, usarDescuento) {
  const { data, error } = await rpcDeCuenta('piso_almacen_comprar', { compra, articulos, esperado, usar_descuento: usarDescuento });
  fail(error);
  return { ...data, inventario: inventario(data?.inventario) };
}
/**
 * 1.105 · Paga la ropa de la planta de ropa (todo o nada, con la clave de compra: un reintento no cobra dos veces).
 * Devuelve { compra, repetida, total, ropa, prendas } (prendas: todo tu armario).
 */
export async function almacenRopaComprar(compra, prendas, esperado) {
  const { data, error } = await rpcDeCuenta('piso_almacen_ropa_comprar', { compra, prendas, esperado });
  fail(error);
  return { ...data, prendas: deArmario(data?.prendas), ropa: deArmario(data?.ropa) };
}
/** Amigos a quien invitar, invitaciones que te esperan y tu sala. null sin la migración. */
export async function almacenAmigos() {
  const sb = await client();
  const { data, error } = await sb.rpc('piso_almacen_amigos');
  if (error && (error.code === 'PGRST202' || error.code === '42883')) return null;
  fail(error);
  return data;
}
export async function almacenInvitar(amigo) {
  const sb = await client();
  const { data, error } = await sb.rpc('piso_almacen_invitar', { amigo });
  fail(error);
  return data;
}
export async function almacenUnirse(sala) {
  const sb = await client();
  const { data, error } = await sb.rpc('piso_almacen_unirse', { sala });
  fail(error);
  return data;
}
export async function almacenSalir(sala) {
  const sb = await client();
  const { error } = await sb.rpc('piso_almacen_salir', { sala });
  fail(error);
}
/** El pulso de la visita: manda dónde estás y devuelve { estado, otros } (sin tickets ni carrito). */
export async function almacenPulso(sala, p) {
  const sb = await client();
  const { data, error } = await sb.rpc('piso_almacen_pulso', { sala, x: p.x, y: p.y, yaw: p.yaw, zona: p.zona, mira: p.mira ?? null, mira_n: p.mira_n ?? 0, sello: p.sello ?? null });
  fail(error);
  return data;
}

// ── 1.117 (§117) · La cita de lectura en la sala del hotel ──
const sinCitas = (error) => error && (error.code === 'PGRST202' || error.code === '42883');
/** Amigos, invitaciones que te esperan, tu cita y la hora del servidor; null si la migración aún no está. */
export async function salaCitas() {
  const sb = await client();
  const { data, error } = await sb.rpc('sala_citas');
  if (sinCitas(error)) return null;
  fail(error);
  return data;
}
/** Invitar a un amigo a leer: `en` 0, 15 o 30 min; `minutos` 15, 25 o 45. */
export async function salaCitaInvitar(amigo, en, minutos) {
  const sb = await client();
  const { data, error } = await sb.rpc('sala_cita_invitar', { amigo, en_min: en, minutos });
  fail(error);
  return data;
}
export async function salaCitaResponder(cita, acepta) {
  const sb = await client();
  const { data, error } = await sb.rpc('sala_cita_responder', { cita, acepta });
  fail(error);
  return data;
}
/** Un latido por minuto mientras estás en el sofá con la app a la vista; devuelve la cita (con «juntos»). */
export async function salaCitaLatido(cita) {
  const sb = await client();
  const { data, error } = await sb.rpc('sala_cita_latido', { cita });
  fail(error);
  return data;
}
export async function salaCitaDejar(cita) {
  const sb = await client();
  const { error } = await sb.rpc('sala_cita_dejar', { cita });
  fail(error);
}

// ── 1.118 (§118) · Los gestos cerrados y la placa del sofá ──
/** Un gesto a quien lee contigo (lista cerrada). Devuelve si ha salido. Sin la migración, solo «¡Hola!» (el saludo de siempre). */
export async function salaGesto(quien, gesto) {
  const sb = await client();
  const { data, error } = await sb.rpc('sala_gesto', { quien, gesto });
  if (sinCitas(error)) {
    if (gesto === 'hola') return saludarEnSala(quien);
    throw Object.assign(new Error('Ese gesto aún no está en el servidor.'), { code: 'sin_gestos' });
  }
  fail(error);
  return data;
}
/** Los gestos que te acaban de llegar: { gestos (si el servidor ya los tiene), lista: [{ de, gesto }] }. */
export async function salaGestosNuevos() {
  const sb = await client();
  const { data, error } = await sb.rpc('sala_gestos_nuevos');
  if (sinCitas(error)) {
    const ids = await saludosEnSala();
    return { gestos: false, lista: (ids ?? []).map((de) => ({ de, gesto: 'hola' })) };
  }
  fail(error);
  return { gestos: true, lista: data ?? [] };
}
/** Tus placas del sofá: [{ uid, alias, avatar_id, minutos, hito, metal, libros: [{ titulo, mio }] }]; null sin la migración. */
export async function salaPlacas() {
  const sb = await client();
  const { data, error } = await sb.rpc('sala_placas');
  if (sinCitas(error)) return null;
  fail(error);
  return data ?? [];
}
/** Apunta en la placa un libro terminado en una cita en la que habéis leído juntos. Devuelve tus placas. */
export async function salaPlacaLibro(cita, titulo) {
  const sb = await client();
  const { data, error } = await sb.rpc('sala_placa_libro', { cita, titulo });
  fail(error);
  return data ?? [];
}
