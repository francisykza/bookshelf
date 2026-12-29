// 1.231 · LiboPremium, fase 1 (docs/qa/libopremium.md §4): ¿prueba LiboPremium esta cuenta? Lo dice el servidor
// (`socio_soy_probador()`, migración 20270207120000_socio_probadores.sql); sin la migración, sin red o sin cuenta, que no: la ficha
// no sale y nada se rompe.
// 1.232 · Y su plan (`socio_mi_estado()`, `socio_probar(plan)` y `socio_dejar_de_probar()`, migración 20270208120000_socio_estado.sql):
// cada respuesta se apunta en src/domain/suscripcion.js, que es lo que miran los precios de lo premium y Olmo en el café.
// 1.233 · Los Libocoins de cada plan (`socio_al_dia(dia)`, migración 20270209120000_socio_monedas.sql): al entrar con cuenta, el
// servidor da lo del día y, si toca, lo del mes; el saldo nuevo se publica y Libo lo celebra con sus monedas. Lo del mes (cuánto y
// cuándo llega lo siguiente) queda en `mesSocio()` para la ficha.
// 1.235 · El regalo de bienvenida (`socio_recoger`, `socio_volver_a_empezar`, migración 20270210120000_socio_bienvenida.sql): lo
// recogido y las miniaturas de + que ya tienes acabadas quedan en `regaloSocio()` para la ficha.
// 1.244 · La serie de socio (migración 20270212120000_socio_serie.sql): con LiboPremium+, una pieza de «El puente de los jinetes» al
// unirte y otra cada mes. Llega en `serie` ({ pieza, desde }) de `socio_al_dia` y `socio_probar`; espera en su caja junto a tu
// puerta (paquetesMiniatura.js) y tu piso la anuncia como las de Olmo (el canal de las misiones, misionesDia.js).
import { fijarSuscripcion, planSocio } from '../../domain/suscripcion';
import { clearRetratos } from '../social/retratos';
import { inventario as inventarioDelServidor } from '../edificio/service';
import { todayKey } from '../edificio/dailyMissions';
import { asegurarGanado, publicarSaldo, retenerGanado, turnoSaldo, sesionSaldo } from '../edificio/saldo';
import { client, fail } from '../social/services/community';
import { esDeSocio, esMiniatura, faseDe, serieDe } from '../edificio/miniatura';
import { llegaPieza } from '../edificio/paquetesMiniatura';
import { publicarMision } from '../edificio/misionesDia';

// La cuenta con la que se ha entrado (para dejar en su caja la pieza de la serie de socio, aunque no estés en tu piso)
let cuenta = null;
/** 1.244 · Ha llegado una pieza de la serie de socio: a su caja y, si tu piso está a la vista, su aviso. */
function llegaDeSerie(serie, inventario, turno) {
  const pieza = serie?.pieza;
  if (!esMiniatura(pieza) || !esDeSocio(serieDe(pieza))) return;
  const desde = Number.isInteger(serie.desde) && serie.desde >= 0 && serie.desde < faseDe(pieza) ? serie.desde : faseDe(pieza) - 1;
  if (cuenta) llegaPieza(cuenta, pieza, desde);
  const anuncio = { mision: 'socio', dia: todayKey(), armario: { pieza, inventario: inventario ? inventarioDelServidor(inventario, turno) : null, serieSocio: true } };
  // 1.245 · Si a la vez llegan los Libocoins del mes, primero su fiesta y luego Libo con la pieza (su albarán espera a que la abras,
  // y la fiesta espera a que Libo se calle: al revés, el cofre salía tarde)
  if (porCelebrar) anunciosEnEspera.push(anuncio);
  else publicarMision(anuncio);
}
// Los avisos de la serie que esperan a que acabe la fiesta de los Libocoins
let anunciosEnEspera = [];
function soltarAnuncios() {
  if (porCelebrar || !anunciosEnEspera.length) return;
  const van = anunciosEnEspera;
  anunciosEnEspera = [];
  van.forEach(publicarMision);
}

export async function soyProbadorSocio() {
  try {
    const sb = await client();
    const { data, error } = await sb.rpc('socio_soy_probador');
    return !error && data === true;
  } catch {
    return false;
  }
}

const NINGUNO = Object.freeze({ probador: false, plan: null });

// Lo del mes: { pagado, siguiente: 'AAAA-MM-DD' } o null. Con oyentes, para la ficha.
let mes = null;
const oyentes = new Set();
export const mesSocio = () => mes;
export function oirMesSocio(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

// El regalo: { mueble, miniatura } recogidos (o null) y las de + ya acabadas. Con oyentes, como lo del mes
const SIN_REGALO = Object.freeze({ mueble: null, miniatura: null, acabadas: Object.freeze([]) });
let regalo = SIN_REGALO;
export const regaloSocio = () => regalo;
const texto = (v) => (typeof v === 'string' && v ? v : null);
function fijarRegalo(data) {
  const r = data?.regalo;
  const acabadas = Array.isArray(data?.acabadas) ? data.acabadas.filter((x) => typeof x === 'string') : [];
  const n = { mueble: texto(r?.mueble), miniatura: texto(r?.miniatura), acabadas };
  if (n.mueble === regalo.mueble && n.miniatura === regalo.miniatura && n.acabadas.join() === regalo.acabadas.join()) return;
  regalo = n.mueble || n.miniatura || n.acabadas.length ? n : SIN_REGALO;
  oyentes.forEach((f) => f());
}

// 1.238 (Francisco, 9-12-2026: «Tener una animación divertida cuando recibes las monedas del premium»): lo cobrado ahora mismo
// ({ mes, dia, plan, siguiente }) espera a que `LluviaSocio.jsx` lo celebre en tu piso. Mientras tanto Libo no lo suma (lo
// retiene el saldo); si nadie lo reclama en 25 s (no estás en tu piso), Libo lo celebra a su manera y no queda nada pendiente.
let porCelebrar = null;
let reclamada = false;
let plazo = 0;
const oyentesFiesta = new Set();
const avisarFiesta = () => {
  oyentesFiesta.forEach((f) => f());
  soltarAnuncios();
};
export const celebracionSocio = () => porCelebrar;
export function oirCelebracionSocio(fn) {
  oyentesFiesta.add(fn);
  return () => oyentesFiesta.delete(fn);
}
/** La fiesta la hace quien la reclama (tu piso a la vista): Libo sigue esperando hasta `acabarCelebracion`. */
export function reclamarCelebracion() {
  if (!porCelebrar) return null;
  clearTimeout(plazo);
  reclamada = true;
  retenerGanado(true);
  return porCelebrar;
}
/** Se suelta sin haberla hecho (se desmonta tu piso): Libo ya puede sumarlo; la fiesta sigue pendiente para cuando vuelvas. */
export function soltarCelebracion() {
  reclamada = false;
  retenerGanado(false);
}
/** Hecha: Libo suma las monedas a la suya. */
export function acabarCelebracion() {
  clearTimeout(plazo);
  porCelebrar = null;
  reclamada = false;
  retenerGanado(false);
  avisarFiesta();
}
function apuntarCelebracion(c) {
  porCelebrar = c;
  if (!reclamada) {
    retenerGanado(true);
    clearTimeout(plazo);
    plazo = setTimeout(() => {
      if (reclamada) return;
      porCelebrar = null;
      retenerGanado(false);
      avisarFiesta();
    }, 25000);
  }
  avisarFiesta();
}

const leerMes = (m) => (m && Number.isInteger(m.pagado) && m.pagado > 0 && /^\d{4}-\d{2}-\d{2}$/.test(m.siguiente ?? '') ? { pagado: m.pagado, siguiente: m.siguiente } : null);
const cifra = (n) => (Number.isInteger(n) && n > 0 ? n : 0);

let generacion = 0;
let aplicado = 0;
const solicitud = () => ({ ...turnoSaldo(), generacion });
const vigente = (t) => t.generacion === generacion && t.sesion === sesionSaldo() && t.orden >= aplicado;

function aplicar(data, turno = solicitud()) {
  if (!vigente(turno)) return NINGUNO;
  aplicado = turno.orden;
  const e = { probador: data?.probador === true, plan: data?.plan === 'plus' || data?.plan === 'premium' ? data.plan : null };
  // 1.236 · Al cambiar de plan cambia tu avatar de socio (con + se ve; sin él, el busto): los retratos vuelven a preguntar
  const antes = planSocio();
  fijarSuscripcion(Boolean(e.plan), e.plan);
  if (antes !== e.plan && (antes === 'plus' || e.plan === 'plus')) clearRetratos();
  const m = e.plan ? leerMes(data?.mes) : null;
  if (m?.pagado !== mes?.pagado || m?.siguiente !== mes?.siguiente) {
    mes = m;
    oyentes.forEach((f) => f());
  }
  // Sin el bloque 4 en el servidor no llega `regalo`: se queda como estaba
  if (data && ('regalo' in data || 'acabadas' in data || !e.probador)) fijarRegalo(e.probador ? data : null);
  const cobrado = { mes: cifra(data?.cobrado?.mes), dia: cifra(data?.cobrado?.dia) };
  if (e.plan && Number.isInteger(data?.tickets) && cobrado.mes + cobrado.dia > 0) {
    // Lo que se suma a lo que ya esperaba (p. ej., el mes al activarlo y el día después, sin haberlo visto)
    const antes = porCelebrar ?? { mes: 0, dia: 0 };
    apuntarCelebracion({ mes: antes.mes + cobrado.mes, dia: antes.dia + cobrado.dia, plan: e.plan, siguiente: m?.siguiente ?? null, k: Date.now() });
  }
  if (Number.isInteger(data?.tickets)) publicarSaldo(data.tickets, turno);
  if (porCelebrar && Number.isInteger(data?.tickets)) asegurarGanado(porCelebrar.mes + porCelebrar.dia);
  if (e.plan === 'plus' && data?.serie) llegaDeSerie(data.serie, data.inventario, turno);
  return { ...e, cobrado };
}

/**
 * Al entrar con cuenta: lo que sabe el servidor de ella ({ probador, plan, cobrado: { mes, dia } }) y, si es socia, sus Libocoins
 * de hoy. Sin la migración del bloque 3, solo el estado; sin la del 2, solo si prueba; sin red, nada.
 */
export async function estadoSocio(dia = todayKey(), uid = null) {
  if (uid && cuenta && uid !== cuenta) olvidarSocio();
  if (uid) cuenta = uid;
  const turno = solicitud();
  try {
    const sb = await client();
    if (!vigente(turno)) return NINGUNO;
    const r = await sb.rpc('socio_al_dia', { dia });
    if (!vigente(turno)) return NINGUNO;
    if (!r.error) return aplicar(r.data, turno);
    const { data, error } = await sb.rpc('socio_mi_estado');
    if (error) return aplicar({ probador: await soyProbadorSocio(), plan: null }, turno);
    return aplicar(data, turno);
  } catch {
    return aplicar(NINGUNO, turno);
  }
}

/** Activa un plan para probarlo (o cambia al otro). Devuelve el estado nuevo; si el servidor dice que no, lanza. */
export async function probarPlan(plan) {
  const turno = solicitud();
  const sb = await client();
  if (!vigente(turno)) throw new Error('La cuenta ha cambiado.');
  const { data, error } = await sb.rpc('socio_probar', { plan });
  if (!vigente(turno)) throw new Error('La respuesta ya no corresponde a esta sesión.');
  fail(error);
  return aplicar(data, turno);
}

/** Deja de probarlo. */
export async function dejarDeProbar() {
  const turno = solicitud();
  const sb = await client();
  if (!vigente(turno)) throw new Error('La cuenta ha cambiado.');
  const { data, error } = await sb.rpc('socio_dejar_de_probar');
  if (!vigente(turno)) throw new Error('La respuesta ya no corresponde a esta sesión.');
  fail(error);
  return aplicar(data, turno);
}

/**
 * Recoge el regalo de bienvenida: `mueble` (cualquier plan) y/o `miniatura` (solo LiboPremium+). Devuelve el estado y lo recibido,
 * { mueble, pieza, inventario }, para que llegue a tu piso en su caja. Si el servidor dice que no, lanza (con su motivo).
 */
export async function recogerRegalo({ mueble = null, miniatura = null } = {}) {
  const turno = solicitud();
  const sb = await client();
  if (!vigente(turno)) throw new Error('La cuenta ha cambiado.');
  const { data, error } = await sb.rpc('socio_recoger', { mueble, miniatura });
  if (!vigente(turno)) throw new Error('La respuesta ya no corresponde a esta sesión.');
  fail(error);
  const e = aplicar(data, turno);
  const rec = data?.recibido ?? {};
  return { ...e, recibido: { mueble: texto(rec.mueble), pieza: texto(rec.pieza), inventario: inventarioDelServidor(data?.inventario, turno) } };
}

/** Volver a empezar la prueba: se puede volver a elegir el regalo (lo recibido se queda). Solo cuentas de prueba. */
export async function volverAEmpezar() {
  const turno = solicitud();
  const sb = await client();
  if (!vigente(turno)) throw new Error('La cuenta ha cambiado.');
  const { data, error } = await sb.rpc('socio_volver_a_empezar');
  if (!vigente(turno)) throw new Error('La respuesta ya no corresponde a esta sesión.');
  fail(error);
  return aplicar(data, turno);
}

/** Al salir de la cuenta, nadie es socio. */
export const olvidarSocio = () => {
  generacion += 1;
  cuenta = null;
  fijarRegalo(null);
  anunciosEnEspera = [];
  // Al cerrar sesión o cambiar de cuenta, ninguna fiesta pendiente de la otra cuenta
  if (porCelebrar || reclamada) acabarCelebracion();
  return aplicar(NINGUNO);
};
