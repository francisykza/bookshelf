// Tu piso del edificio (1.88): el mismo para la habitación de inicio (primera persona, vista de siempre y Decorar) y para
// el edificio. Se lee y se guarda con el servicio de siempre (`loadEdificio`, `savePiso`), con sus permisos: solo el tuyo
// se escribe y el servidor lo valida. Lo último que esta pestaña sabe de él se recuerda en memoria, separado por usuario,
// para que pasar de una vista a otra no enseñe una versión anterior mientras llega la del servidor. Al cambiar de cuenta
// o cerrar sesión se olvida (`forgetMyPiso`, desde CommunityProvider). Nada de esto va a localStorage.
import { pisoDeEstreno } from './demo';
import { cachedMyPiso, rememberMyPiso } from './myPisoCache';
import { loadEdificio, repartoLocal, savePiso } from './service';
import { limpiarReparto } from './expositores';

export { cachedMyPiso, rememberMyPiso };

let queue = Promise.resolve();

/** Guarda tu piso, en orden: un guardado no adelanta al anterior aunque vengan de vistas distintas. */
export function saveMyPiso(userId, room, opciones) {
  rememberMyPiso(userId, { room });
  const job = queue.then(() => savePiso(userId, room, opciones));
  queue = job.catch(() => {});
  return job;
}

/**
 * Del portal que acaba de llegar, tu piso tal como lo tiene esta pestaña: si lo has cambiado aquí, esa versión (su
 * guardado puede ir aún de camino); si es la primera vez y no tienes piso, el de partida, guardado ya (como siempre en el
 * edificio). Devuelve el portal con tu `room` puesto.
 */
export function adoptMyPiso(userId, data) {
  const me = data.vecinos.find((v) => v.yo);
  if (!me) return data;
  const known = cachedMyPiso(userId)?.room;
  if (known) me.room = known;
  else if (me.room && !me.room.expositores) {
    // 1.192 · El reparto de los expositores que solo se quedó en este dispositivo (sin la migración del servidor)
    const reparto = limpiarReparto(repartoLocal(userId), me.room);
    if (reparto) me.room = { ...me.room, expositores: reparto };
  }
  else if (!me.room && me.layout) {
    // 1.250 · Tu piso está guardado, pero esta versión de la app no sabe leerlo (la caché de una versión anterior, por ejemplo).
    // Antes se trataba como «no tienes piso» y el de estreno se guardaba ENCIMA: tus muebles colocados se perdían. Nunca se escribe
    throw Object.assign(new Error('No se ha podido abrir tu piso, pero sigue guardado con todos tus muebles. Cierra la app del todo y vuelve a abrirla para actualizarla.'), { code: 'piso-ilegible' });
  } else if (!me.room) {
    me.room = pisoDeEstreno();
    saveMyPiso(userId, me.room, { mision: false }).catch(() => {});
  }
  rememberMyPiso(userId, { edificio: data.edificio, puerta: data.puerta, room: me.room });
  return data;
}

/** Tu piso para la habitación de inicio: de memoria si ya está; si no, del servidor. */
export async function loadMyPiso(userId) {
  const known = cachedMyPiso(userId);
  if (known?.room && known.puerta) return known;
  const data = await loadEdificio();
  adoptMyPiso(userId, data);
  return cachedMyPiso(userId);
}
