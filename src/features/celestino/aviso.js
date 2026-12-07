// 1.179 · Lo que dice don Celestino al contar una misión del día (AvisoCelestino.jsx). Reglas puras, sin React.
import { prendaNombre } from '../edificio/actor';
import { misionesDeHoy, plumasDe } from '../edificio/dailyMissions';
import { PLANTAS } from '../edificio/huerto';

/** Cuánto se queda a la vista (ms). */
export const AVISO_MS = 4800;

/** 1.214 · Con los tres encargos, si tienes la terracita, su sobre trae una semilla para tu huerto (lo dice el servidor). */
export const textoDelSobre = (planta) => (PLANTAS[planta] ? ` Y un sobre para tu huerto: una semilla de ${PLANTAS[planta].nombre.toLowerCase()}.` : '');

/** Lo que dice al contar una misión: la de ahora y, con las tres, el premio del día (y el sobre, si llega). */
export function textoDelAviso({ mision, dia, armario }) {
  const misiones = misionesDeHoy(dia, armario);
  const m = misiones.find((x) => x.id === mision);
  const hechas = misiones.filter((x) => armario?.hechas?.includes(x.id)).length;
  const sobre = textoDelSobre(armario?.sobre);
  if (armario?.nueva) return { titulo: '¡Los tres encargos de hoy!', texto: `Prenda nueva en tu armario: ${prendaNombre(armario.nueva)}.${sobre}`, hechas, total: misiones.length };
  if (armario?.tickets) return { titulo: '¡Los tres encargos de hoy!', texto: `Ya tienes toda la ropa: +${armario.tickets} Libocoins.${sobre}`, hechas, total: misiones.length };
  if (sobre) return { titulo: '¡Los tres encargos de hoy!', texto: sobre.trim(), hechas, total: misiones.length };
  if (!m) return null;
  return { titulo: hechas >= misiones.length ? '¡Los tres encargos de hoy!' : '¡Encargo hecho!', texto: `${m.texto} · +${plumasDe(m.id)} Plumas`, hechas, total: misiones.length };
}

// Mientras estás en tu piso, donde don Celestino se asoma (CelestinoRincon.jsx), los avisos los da él asomándose y no baja el
// papelito de arriba (AvisoCelestino.jsx). Se cuenta, por si se monta más de una vez.
let esquinas = 0;

/** Tu piso avisa de que él puede asomarse; devuelve con qué decir que ya no. */
export function celestinoEnEsquina() {
  esquinas += 1;
  let puesta = true;
  return () => {
    if (!puesta) return;
    puesta = false;
    esquinas -= 1;
  };
}

/** ¿Estás en tu piso, donde los avisos los da él asomándose? */
export const hayCelestinoEnEsquina = () => esquinas > 0;
