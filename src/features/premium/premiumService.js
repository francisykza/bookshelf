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
import { fijarSuscripcion, planSocio } from '../../domain/suscripcion';
import { clearRetratos } from '../social/retratos';
import { inventario as inventarioDelServidor } from '../edificio/service';
import { todayKey } from '../edificio/dailyMissions';
import { publicarSaldo } from '../edificio/saldo';
import { client, fail } from '../social/services/community';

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

const leerMes = (m) => (m && Number.isInteger(m.pagado) && m.pagado > 0 && /^\d{4}-\d{2}-\d{2}$/.test(m.siguiente ?? '') ? { pagado: m.pagado, siguiente: m.siguiente } : null);
const cifra = (n) => (Number.isInteger(n) && n > 0 ? n : 0);

function aplicar(data) {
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
  if (Number.isInteger(data?.tickets)) publicarSaldo(data.tickets);
  return { ...e, cobrado: { mes: cifra(data?.cobrado?.mes), dia: cifra(data?.cobrado?.dia) } };
}

/**
 * Al entrar con cuenta: lo que sabe el servidor de ella ({ probador, plan, cobrado: { mes, dia } }) y, si es socia, sus Libocoins
 * de hoy. Sin la migración del bloque 3, solo el estado; sin la del 2, solo si prueba; sin red, nada.
 */
export async function estadoSocio(dia = todayKey()) {
  try {
    const sb = await client();
    const r = await sb.rpc('socio_al_dia', { dia });
    if (!r.error) return aplicar(r.data);
    const { data, error } = await sb.rpc('socio_mi_estado');
    if (error) return aplicar({ probador: await soyProbadorSocio(), plan: null });
    return aplicar(data);
  } catch {
    return aplicar(NINGUNO);
  }
}

/** Activa un plan para probarlo (o cambia al otro). Devuelve el estado nuevo; si el servidor dice que no, lanza. */
export async function probarPlan(plan) {
  const sb = await client();
  const { data, error } = await sb.rpc('socio_probar', { plan });
  fail(error);
  return aplicar(data);
}

/** Deja de probarlo. */
export async function dejarDeProbar() {
  const sb = await client();
  const { data, error } = await sb.rpc('socio_dejar_de_probar');
  fail(error);
  return aplicar(data);
}

/**
 * Recoge el regalo de bienvenida: `mueble` (cualquier plan) y/o `miniatura` (solo LiboPremium+). Devuelve el estado y lo recibido,
 * { mueble, pieza, inventario }, para que llegue a tu piso en su caja. Si el servidor dice que no, lanza (con su motivo).
 */
export async function recogerRegalo({ mueble = null, miniatura = null } = {}) {
  const sb = await client();
  const { data, error } = await sb.rpc('socio_recoger', { mueble, miniatura });
  fail(error);
  const e = aplicar(data);
  const rec = data?.recibido ?? {};
  return { ...e, recibido: { mueble: texto(rec.mueble), pieza: texto(rec.pieza), inventario: inventarioDelServidor(data?.inventario) } };
}

/** Volver a empezar la prueba: se puede volver a elegir el regalo (lo recibido se queda). Solo cuentas de prueba. */
export async function volverAEmpezar() {
  const sb = await client();
  const { data, error } = await sb.rpc('socio_volver_a_empezar');
  fail(error);
  return aplicar(data);
}

/** Al salir de la cuenta, nadie es socio. */
export const olvidarSocio = () => aplicar(NINGUNO);
