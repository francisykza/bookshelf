import { validarCopia } from './validarCopia';
// Sincronización con la cuenta (SPEC §9ter, 1.16.0). El localStorage sigue siendo la fuente inmediata y la
// app funciona sin conexión; esto sube cada cambio a Supabase unos segundos después, baja lo que otro
// dispositivo haya guardado al volver a la app y, si hay dos versiones distintas, pregunta cuál quedarse.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { comparar, iguales, proteger, resumen } from './copias';
import { serializeState } from './serialize';
import { cloudEnabled, fetchLibrary, fetchLibraryStamp, getClient, saveLibrary, signOut as cloudSignOut } from '../services/cloud';
import { DEVICE_SETTINGS, hydrate, useLibrary } from './useLibrary';
import { demoLibraryActive } from '../features/pisoLab/sampleLibrary';
import { estadoSocio, olvidarSocio } from '../features/premium/premiumService';

// Con una biblioteca de demostración del piloto en este navegador, la nube queda apagada: ni baja ni sube nada. Se mira al
// montar, no al cargar el módulo: la biblioteca de prueba se siembra justo antes (main.jsx)
const syncAllowed = () => cloudEnabled && !demoLibraryActive();

// Revisar la respuesta antes de compararla o reemplazar la biblioteca local.
async function descargarBiblioteca(id) {
  const fila = await fetchLibrary(id);
  if (fila) validarCopia(fila.data);
  return fila;
}

const META_KEY = 'bookshelf:sync';
const PUSH_DELAY = 3000;
const EMPTY_META = { userId: null, syncedAt: null, dirty: false, at: null };

function readMeta() {
  try {
    return { ...EMPTY_META, ...JSON.parse(localStorage.getItem(META_KEY) ?? 'null') };
  } catch {
    return { ...EMPTY_META };
  }
}

function writeMeta(meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // Sin almacenamiento: la sincronización sigue en memoria durante la sesión.
  }
}

/** Lo que se sincroniza: todo menos los ajustes propios del dispositivo. */
function datosCompartidos(state) {
  const settings = { ...state.settings };
  for (const key of DEVICE_SETTINGS) delete settings[key];
  return { ...state, settings };
}

function snapshot(state) {
  return serializeState(datosCompartidos(state));
}

/** La referencia con la que comparar: se calcula al hacer falta, porque sin sesión de nube no se usa nunca. */
function baseSnapshot(snapRef, initialRef) {
  if (snapRef.current === null) snapRef.current = snapshot(initialRef.current);
  return snapRef.current;
}

/** Resumen para elegir entre dos versiones. */
function summarize(data, updatedAt) {
  return { ...resumen(data), updatedAt };
}

const errorText = (error) => {
  const msg = String(error?.message ?? error ?? '');
  if (/fetch|network/i.test(msg)) return 'No hay conexión con la nube.';
  if (/rate limit|security purposes/i.test(msg)) return 'Demasiados intentos seguidos. Espera un poco y vuelve a probar.';
  if (/jwt|session/i.test(msg)) return 'Tu sesión ha caducado. Vuelve a entrar.';
  return msg || 'Algo ha fallado al sincronizar.';
};

const CloudContext = createContext(null);

export function CloudProvider({ children }) {
  const { state, actions } = useLibrary();
  const [user, setUser] = useState(null);
  const [syncEnabled] = useState(syncAllowed);
  const [status, setStatus] = useState(syncEnabled ? 'loading' : 'off');
  const [error, setError] = useState('');
  const [pendiente, cambiarConflicto] = useState(null);
  const conflictoRef = useRef(null);
  const setConflict = useCallback((valor) => {
    conflictoRef.current = valor;
    cambiarConflicto(valor);
  }, []);
  const conflict = pendiente && pendiente.owner === user?.id ? pendiente : null;
  const cuentaRef = useRef(null);
  const [lastSync, setLastSync] = useState(() => readMeta().at);

  const stateRef = useRef(state);
  const metaRef = useRef(readMeta());
  const snapRef = useRef(null);
  const busyRef = useRef(false);
  const againRef = useRef(false);
  const syncRef = useRef(null);
  const initialRef = useRef(state);

  const reintentos = useRef(0);
  const temporizador = useRef(null);

  // La identidad de la sesión cambia incluso al salir y volver a entrar con el mismo id.
  useLayoutEffect(() => {
    cuentaRef.current = user;
    busyRef.current = false;
    againRef.current = false;
    reintentos.current = 0;
    return () => {
      cuentaRef.current = null;
      clearTimeout(temporizador.current);
    };
  }, [user]);

  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);

  const saveMeta = useCallback((patch) => {
    metaRef.current = { ...metaRef.current, ...patch };
    writeMeta(metaRef.current);
  }, []);

  const markSynced = useCallback(
    (userId, syncedAt, snap) => {
      snapRef.current = snap;
      const at = new Date().toISOString();
      saveMeta({ userId, syncedAt, dirty: snapshot(stateRef.current) !== snap, at });
      setLastSync(at);
      setStatus(metaRef.current.dirty ? 'pending' : 'synced');
    },
    [saveMeta],
  );

  /** Aplica la versión de la nube en este dispositivo. */
  const applyRemote = useCallback(
    (u, remote) => {
      const next = hydrate(remote.data);
      stateRef.current = actions.reemplazarGuardado(next);
      markSynced(u.id, remote.updated_at, snapshot(next));
    },
    [actions, markSynced],
  );

  /** Sube lo de este dispositivo; si otro se adelantó, pregunta en vez de pisarlo. */
  const upload = useCallback(
    async (u, expected) => {
      if (cuentaRef.current !== u) return;
      const current = stateRef.current;
      const snap = snapshot(current);
      const syncedAt = await saveLibrary(u.id, current, expected);
      if (cuentaRef.current !== u) return;
      if (syncedAt) {
        markSynced(u.id, syncedAt, snap);
        // Incluso si se deshizo exactamente hasta la versión anterior, la nube
        // acaba de confirmar una versión intermedia. Enviar el último estado.
        if (metaRef.current.dirty) againRef.current = true;
        return;
      }
      const remote = await descargarBiblioteca(u.id);
      if (cuentaRef.current !== u) return;
      if (!remote) throw new Error('La cuenta ha cambiado. Vuelve a sincronizar.');
      setConflict({ remote, owner: u.id, reason: 'both' });
      setStatus('conflict');
    },
    [markSynced, setConflict],
  );

  const runSync = useCallback(
    async (u) => {
      // 1.59 (SPEC §59.5): con una cuenta ya sincronizada aquí, primero solo la fecha; la biblioteca entera (con más de
      // 1.000 libros, cientos de kB) se baja únicamente si otro dispositivo ha guardado algo desde entonces
      const known = metaRef.current;
      const fecha = known.userId === u.id && known.syncedAt ? await fetchLibraryStamp(u.id) : null;
      if (cuentaRef.current !== u) return;
      if (fecha && fecha === known.syncedAt) {
        if (metaRef.current.dirty || snapshot(stateRef.current) !== baseSnapshot(snapRef, initialRef)) return upload(u, known.syncedAt);
        setStatus('synced');
        return undefined;
      }
      const remote = await descargarBiblioteca(u.id);
      if (cuentaRef.current !== u) return;
      const meta = metaRef.current;
      if (meta.userId !== u.id) {
        // Primera vez de este dispositivo con esta cuenta
        if (!remote) return upload(u, null);
        setConflict({ remote, owner: u.id, reason: 'first' });
        setStatus('conflict');
        return undefined;
      }
      if (!remote) return upload(u, null);
      if (remote.updated_at !== meta.syncedAt) {
        // También es un cambio local el que se hizo MIENTRAS se descargaba (aún sin marcar): nunca se pisa en silencio
        if (meta.dirty || snapshot(stateRef.current) !== baseSnapshot(snapRef, initialRef)) {
          // Puede haberse perdido la respuesta tras una escritura correcta. Solo
          // confirmar si coinciden todos los campos compartidos, incluido el historial.
          const local = snapshot(stateRef.current);
          if (iguales(datosCompartidos(remote.data), JSON.parse(local))) {
            markSynced(u.id, remote.updated_at, local);
            return undefined;
          }
          setConflict({ remote, owner: u.id, reason: 'both' });
          setStatus('conflict');
          return undefined;
        }
        applyRemote(u, remote);
        return undefined;
      }
      if (meta.dirty || snapshot(stateRef.current) !== baseSnapshot(snapRef, initialRef)) return upload(u, meta.syncedAt);
      setStatus('synced');
      return undefined;
    },
    [applyRemote, upload, setConflict, markSynced],
  );

  const sync = useCallback(
    async (u) => {
      if (!u || conflict || conflictoRef.current || cuentaRef.current !== u) return;
      clearTimeout(temporizador.current);
      if (busyRef.current) {
        againRef.current = true;
        return;
      }
      if (!navigator.onLine) {
        setStatus('offline');
        return;
      }
      busyRef.current = true;
      setStatus('syncing');
      setError('');
      try {
        await runSync(u);
        if (cuentaRef.current === u) reintentos.current = 0;
      } catch (err) {
        if (cuentaRef.current !== u) return;
        // Si hay red pero la conexión aún no responde, volver a consultar la
        // fecha antes de cualquier reenvío. Nunca repetir un conflicto a ciegas.
        if (navigator.onLine && /fetch|network|timeout|timed out/i.test(String(err?.message ?? err))) {
          const demora = [5000, 15000, 45000][reintentos.current];
          if (demora) {
            reintentos.current++;
            temporizador.current = setTimeout(() => syncRef.current?.(u), demora);
          }
        }
        setError(errorText(err));
        setStatus(navigator.onLine ? 'error' : 'offline');
      } finally {
        if (cuentaRef.current === u) {
          busyRef.current = false;
          const repetir = againRef.current;
          againRef.current = false;
          if (repetir && !conflictoRef.current) syncRef.current?.(u);
        }
      }
    },
    [conflict, runSync],
  );

  useEffect(() => {
    syncRef.current = sync;
  }, [sync]);

  // Sesión: la que ya hubiera guardada, y los cambios (entrar, salir, renovar el token)
  useEffect(() => {
    if (!syncEnabled) return undefined;
    let sub = null;
    let alive = true;
    getClient().then(async (sb) => {
      const { data } = await sb.auth.getSession();
      if (!alive) return;
      setUser(data.session?.user ?? null);
      if (!data.session) setStatus('signed-out');
      sub = sb.auth.onAuthStateChange((_event, session) => {
        const next = session?.user ?? null;
        if (next?.id !== cuentaRef.current?.id) {
          cuentaRef.current = null;
          setConflict(null);
          setError('');
        }
        setUser((prev) => (prev?.id === next?.id ? prev : next));
        if (!next) setStatus('signed-out');
      }).data.subscription;
    });
    return () => {
      alive = false;
      sub?.unsubscribe();
    };
  }, [syncEnabled, setConflict]);

  // 1.232 · Al entrar, el plan de LiboPremium de la cuenta (los precios de lo premium y Olmo lo miran); al salir, ninguno
  useEffect(() => {
    if (user?.id) estadoSocio(undefined, user.id);
    else olvidarSocio();
  }, [user?.id]);

  // Al entrar (o al resolverse una elección), sincroniza
  useEffect(() => {
    if (user && !conflict) sync(user);
  }, [user, conflict, sync]);

  // Cada cambio local se sube unos segundos después
  useEffect(() => {
    if (!user || conflict || metaRef.current.userId !== user.id) return undefined;
    if (snapshot(state) === baseSnapshot(snapRef, initialRef)) return undefined;
    saveMeta({ dirty: true });
    setStatus(navigator.onLine ? 'pending' : 'offline');
    const id = setTimeout(() => sync(user), PUSH_DELAY);
    return () => clearTimeout(id);
  }, [state, user, conflict, sync, saveMeta]);

  // Al volver a la app o recuperar la conexión, se baja lo nuevo y se envía lo pendiente
  useEffect(() => {
    if (!user) return undefined;
    // El navegador puede recuperar el foco sin cambiar la visibilidad.
    // Agrupar las dos señales de una misma vuelta a la aplicación.
    let vuelta;
    const onVisible = () => {
      clearTimeout(vuelta);
      if (document.visibilityState === 'visible') vuelta = setTimeout(() => sync(user), 250);
    };
    const onOnline = () => {
      clearTimeout(vuelta);
      reintentos.current = 0;
      sync(user);
    };
    const onOffline = () => {
      clearTimeout(temporizador.current);
      if (!conflictoRef.current) setStatus('offline');
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      clearTimeout(vuelta);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, sync]);

  // Que el navegador no borre los datos por falta de espacio o de uso
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  // La selección caduca si cambia cualquiera de las versiones, no al empezar la petición.
  const comparison = useMemo(() => conflict && ({
    reason: conflict.reason,
    cloud: summarize(conflict.remote.data, conflict.remote.updated_at),
    device: summarize(state, null),
    diferencias: comparar(hydrate(conflict.remote.data), state, false, true),
  }), [conflict, state]);

  // Solo aplicar la decisión sobre las dos versiones que el lector acaba de comparar.
  const resolve = useCallback(
    async (choice, reviewed) => {
      if (!['device', 'cloud'].includes(choice) || reviewed !== comparison || stateRef.current !== state) return false;
      if (!user || !conflict || busyRef.current || conflict.owner !== user.id) return;
      const { remote } = conflict;
      const local = stateRef.current;
      const vigente = () => cuentaRef.current === user;
      const revisar = async () => {
        if (!vigente()) return;
        const nueva = await descargarBiblioteca(user.id);
        if (!vigente()) return;
        if (!nueva) throw new Error('La copia de la cuenta ya no está disponible. Vuelve a entrar para comprobarlo.');
        setConflict({ remote: nueva, reason: 'both', owner: user.id });
        throw new Error('La cuenta ha cambiado. Revisa las versiones antes de elegir de nuevo.');
      };
      busyRef.current = true;
      setStatus('syncing');
      setError('');
      try {
        if (!remote || await fetchLibraryStamp(user.id) !== remote.updated_at) {
          await revisar();
          return;
        }
        if (!vigente()) return;
        const nube = choice === 'cloud';
        const datos = nube ? local : remote.data;
        await proteger(user.id, nube ? 'Dispositivo' : 'Cuenta', datos);
        if (!vigente()) return;
        if (local !== stateRef.current) throw new Error('Tu biblioteca local ha cambiado. Vuelve a comparar las versiones.');
        if (nube) {
          if (await fetchLibraryStamp(user.id) !== remote.updated_at) {
            await revisar();
            return;
          }
          if (!vigente()) return;
          if (local !== stateRef.current) throw new Error('Tu biblioteca local ha cambiado. Vuelve a comparar las versiones.');
          applyRemote(user, remote);
        } else {
          const snap = snapshot(local);
          const syncedAt = await saveLibrary(user.id, local, remote.updated_at);
          if (!vigente()) return;
          if (!syncedAt) {
            await revisar();
            return;
          }
          markSynced(user.id, syncedAt, snap);
        }
        setConflict(null);
        return true;
      } catch (err) {
        if (vigente()) {
          setError(errorText(err));
          setStatus('conflict');
        }
      } finally {
        if (vigente()) busyRef.current = false;
      }
    },
    [user, conflict, applyRemote, markSynced, comparison, state, setConflict],
  );

  const restaurar = useCallback(async (datos, revisado) => {
    if (revisado && revisado !== stateRef.current) throw new Error('La biblioteca ha cambiado. Vuelve al historial para revisar la copia.');
    if (busyRef.current || conflict || status === 'loading') throw new Error('Espera a que termine la sincronización o resuelve las dos versiones.');
    const local = stateRef.current;
    const cuenta = user?.id;
    busyRef.current = true;
    try {
      await proteger(cuenta ?? 'local', revisado ? 'Antes de recuperar un libro' : 'Antes de restaurar', local);
      if (user !== cuentaRef.current || local !== stateRef.current) throw new Error('La biblioteca ha cambiado. Revisa la copia y vuelve a intentarlo.');
      const siguiente = actions.reemplazarGuardado(datos);
      stateRef.current = siguiente;
      if (cuenta) saveMeta({ dirty: true });
    } finally {
      if (user === cuentaRef.current) {
        busyRef.current = false;
        againRef.current = false;
      }
    }
  }, [actions, conflict, status, user, saveMeta]);

  const signOut = useCallback(async () => {
    await cloudSignOut();
    saveMeta({ ...EMPTY_META });
    setConflict(null);
    setUser(null);
    setStatus('signed-out');
  }, [saveMeta, setConflict]);

  const value = useMemo(
    () => ({
      enabled: syncEnabled,
      user,
      status,
      error,
      lastSync,
      conflict: comparison,
      syncNow: () => sync(user),
      resolve,
      restaurar,
      signOut,
    }),
    [syncEnabled, user, status, error, lastSync, comparison, sync, resolve, restaurar, signOut],
  );

  return <CloudContext.Provider value={value}>{children}</CloudContext.Provider>;
}

/** 1.223 · La cuenta con sesión, o null (también fuera de <CloudProvider>, p. ej. en pruebas sueltas). */
export function useCuentaOpcional() {
  return useContext(CloudContext)?.user ?? null;
}

export function useCloud() {
  const ctx = useContext(CloudContext);
  if (!ctx) throw new Error('useCloud debe usarse dentro de <CloudProvider>');
  return ctx;
}
