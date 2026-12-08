// 1.169 · Los avisos del ordenador, pedidos a lo que ya hay en el servidor (sin migración nueva): tus regalos por abrir
// (`piso_regalos_por_abrir`, 1.166), lo recibido en tu tablón (`tablon_cargar`) y lo que te ha llegado de tus amigos
// (`amigos_panel`, 1.153), y desde la 1.229 los libros que un amigo te ha devuelto restaurados (`cafe_restaurados`) y el libro de un amigo que te espera en el taller (`cafe_por_restaurar`). Todas a la vez; la que falla o no existe en el servidor se queda fuera y las demás siguen. Se guarda
// unos segundos para no pedirlo dos veces al ir y volver del ordenador, y se olvida al cambiar de cuenta o al ir a un aviso (allí
// se abrirá, se leerá o se responderá).
import { useCallback, useEffect, useState } from 'react';
import { useCommunity } from '../hooks/useCommunity';
import { avisosDe } from './avisos';
import { ahoraNo } from '../amigos/anadir';

const FRESCO_MS = 20000;
let cache = null; // { uid, t, avisos }

// 1.230 · Los avisos que has quitado de la lista (Francisco, 8-12-2026: «poder borrar las notificaciones que ya no quieras ver»;
// elegido: solo en el ordenador). Se guardan por cuenta en este aparato, por su `id`: lo que hay detrás (el regalo, el post-it,
// el libro del taller…) sigue en su sitio; solo deja de avisar.
const claveQuitados = (uid) => `bookshelf:avisos:quitados:${uid}`;

/** Los ids de los avisos que has quitado en este aparato. */
export function avisosQuitados(uid, storage = globalThis.localStorage) {
  if (!uid) return new Set();
  try {
    const v = JSON.parse(storage?.getItem(claveQuitados(uid)) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

/** Quita un aviso de la lista en este aparato (los 200 últimos, de sobra). */
export function quitarAviso(uid, id, storage = globalThis.localStorage) {
  if (!uid || !id) return;
  const ya = avisosQuitados(uid, storage);
  ya.delete(id);
  ya.add(id);
  try {
    storage?.setItem(claveQuitados(uid), JSON.stringify([...ya].slice(-200)));
  } catch {
    // Sin almacenamiento, vale mientras la app siga abierta
  }
  if (cache?.uid === uid) cache = { ...cache, avisos: cache.avisos.filter((a) => a.id !== id) };
}

/** Olvida lo guardado (al ir a un aviso, o al cambiar de cuenta). */
export function olvidarAvisos() {
  cache = null;
}

async function pedir(uid) {
  const [{ regalosPorAbrir }, { loadBoard }, { loadAmigos }, { cargarRestaurados, cargarPorRestaurar }] = await Promise.all([
    import('../../edificio/service'),
    import('../../tablon/service'),
    import('../services/amigos'),
    import('../../edificio/cafe/cafeService'),
  ]);
  const nada = () => null;
  const [regalos, tablon, amigos, restaurados, porRestaurar] = await Promise.all([
    regalosPorAbrir().catch(nada),
    loadBoard(uid).catch(nada),
    loadAmigos().catch(nada),
    cargarRestaurados().catch(nada),
    cargarPorRestaurar().catch(nada),
  ]);
  const lista = avisosDe({ regalos, recibidas: tablon && !tablon.local ? tablon.recibidas : null, amigos, ahoraNo: ahoraNo(uid), restaurados, porRestaurar, quitados: avisosQuitados(uid) });
  // Lo recibido en el tablón no trae el retrato de quien lo deja: se piden juntos los que falten (con la caché de perfiles)
  const faltan = [...new Set(lista.filter((a) => a.de && !a.avatar_id).map((a) => a.de))];
  if (!faltan.length) return lista;
  const { fetchProfiles } = await import('../services/community');
  const perfiles = await fetchProfiles(faltan).catch(() => ({}));
  return lista.map((a) => (a.de && !a.avatar_id && perfiles[a.de] ? { ...a, avatar_id: perfiles[a.de].avatar_id ?? null } : a));
}

/**
 * `estado`: 'fuera' (sin nube o sin sesión), 'apagada' (sin la comunidad activada), 'cargando', 'listo' o 'error'. `avisos`: la
 * lista (ver `avisosDe`).
 */
export function useAvisos() {
  const community = useCommunity();
  const { status, member, userId: uid, load } = community;
  const guardados = cache?.uid === uid ? cache.avisos : null;
  const [avisos, setAvisos] = useState(guardados);
  const [fallo, setFallo] = useState(false);

  // La comunidad se pide aquí si nadie lo ha hecho aún (ligero: el perfil propio)
  useEffect(() => {
    if (uid && status === 'idle') load();
  }, [uid, status, load]);

  const activo = status === 'ready' && member;
  const refrescar = useCallback(
    (forzar = false) => {
      if (!activo) return undefined;
      if (!forzar && cache?.uid === uid && Date.now() - cache.t < FRESCO_MS) {
        setAvisos(cache.avisos);
        return undefined;
      }
      let vivo = true;
      pedir(uid).then(
        (lista) => {
          cache = { uid, t: Date.now(), avisos: lista };
          if (vivo) {
            setAvisos(lista);
            setFallo(false);
          }
        },
        () => vivo && setFallo(true),
      );
      return () => {
        vivo = false;
      };
    },
    [activo, uid],
  );
  useEffect(() => refrescar(), [refrescar]);

  let estado = 'cargando';
  if (status === 'off' || status === 'signed-out') estado = 'fuera';
  else if (status === 'ready' && !member) estado = 'apagada';
  else if (status === 'unavailable' || status === 'error' || fallo) estado = avisos ? 'listo' : 'error';
  else if (activo && avisos) estado = 'listo';
  const quitar = useCallback(
    (id) => {
      quitarAviso(uid, id);
      setAvisos((v) => (v ? v.filter((a) => a.id !== id) : v));
    },
    [uid],
  );
  return { estado, avisos: avisos ?? [], refrescar: () => refrescar(true), quitar };
}
