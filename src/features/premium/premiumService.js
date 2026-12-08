// 1.231 · LiboPremium, fase 1 (docs/qa/libopremium.md §4): ¿prueba LiboPremium esta cuenta? Lo dice el servidor
// (`socio_soy_probador()`, migración 20270207120000_socio_probadores.sql); sin la migración, sin red o sin cuenta, que no: la ficha
// no sale y nada se rompe.
// 1.232 · Y su plan (`socio_mi_estado()`, `socio_probar(plan)` y `socio_dejar_de_probar()`, migración 20270208120000_socio_estado.sql):
// cada respuesta se apunta en src/domain/suscripcion.js, que es lo que miran los precios de lo premium y Olmo en el café.
import { fijarSuscripcion } from '../../domain/suscripcion';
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

function aplicar(data) {
  const e = { probador: data?.probador === true, plan: data?.plan === 'plus' || data?.plan === 'premium' ? data.plan : null };
  fijarSuscripcion(Boolean(e.plan), e.plan);
  return e;
}

/** Lo que sabe el servidor de esta cuenta: { probador, plan }. Sin la migración del bloque 2, solo si prueba; sin red, nada. */
export async function estadoSocio() {
  try {
    const sb = await client();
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

/** Al salir de la cuenta, nadie es socio. */
export const olvidarSocio = () => aplicar(NINGUNO);
