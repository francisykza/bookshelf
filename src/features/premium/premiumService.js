// 1.231 · LiboPremium, fase 1 (docs/qa/libopremium.md §4): ¿prueba LiboPremium esta cuenta? Lo dice el servidor
// (`socio_soy_probador()`, migración 20270207120000_socio_probadores.sql); sin la migración, sin red o sin cuenta, que no: la ficha
// no sale y nada se rompe.
import { client } from '../social/services/community';

export async function soyProbadorSocio() {
  try {
    const sb = await client();
    const { data, error } = await sb.rpc('socio_soy_probador');
    return !error && data === true;
  } catch {
    return false;
  }
}
