// 1.207 · El café que no se queda colgado al guardar (Francisco, 5-12-2026: a su pareja le salió «No se ha podido guardar» al
// servir). En el móvil, con la app en segundo plano, el temporizador que renueva la sesión se duerme y la primera llamada al
// volver puede llegar con la sesión caducada; o la red se corta un momento. Aquí: si el servidor dice que la sesión ha caducado
// (no ha hecho nada), se renueva y se repite una vez; y se reconocen los cortes de red para decirlos claro.

/** ¿El servidor rechazó la llamada por la sesión caducada? (no llegó a ejecutar nada: repetirla es seguro) */
export const esSesionCaducada = (error) =>
  Boolean(error) && (error.code === 'PGRST301' || error.code === 'PGRST303' || /jwt expired|jwt.*expir|invalid jwt/i.test(String(error.message ?? '')));

/** ¿Se cortó la red? (Chrome: «Failed to fetch»; Safari: «Load failed»; Firefox: «NetworkError…») */
export const esSinRed = (error) => /failed to fetch|load failed|networkerror|network request failed|fetch failed|network connection was lost/i.test(String(error?.message ?? error ?? ''));

async function rpcAlDia(sb, fn, args, opts) {
  const res = await sb.rpc(fn, args, opts);
  if (!esSesionCaducada(res?.error) || typeof sb.auth?.refreshSession !== 'function') return res;
  try {
    const { error } = await sb.auth.refreshSession();
    if (error) return res;
  } catch {
    return res;
  }
  return sb.rpc(fn, args, opts);
}

const envueltos = new WeakMap();
/** El mismo cliente de Supabase, con `rpc` que renueva la sesión caducada y repite una vez. */
export function conSesionAlDia(sb) {
  if (!sb || typeof sb !== 'object') return sb;
  if (!envueltos.has(sb)) {
    envueltos.set(
      sb,
      new Proxy(sb, {
        get(t, k) {
          if (k === 'rpc') return (fn, args, opts) => rpcAlDia(t, fn, args, opts);
          const v = Reflect.get(t, k, t);
          return typeof v === 'function' ? v.bind(t) : v;
        },
      }),
    );
  }
  return envueltos.get(sb);
}
