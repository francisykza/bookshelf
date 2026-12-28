import { useEffect, useState, useCallback, useRef } from 'react';
import { useCloud } from '../../state/cloudSync';
import { useLibrary } from '../../state/useLibrary';
import { client, fail } from '../social/services/community';

const empty = { rows: [], ready: false, busy: false, error: '' };
const cuentas = new Map();

// Correo y Préstamos comparten temporizador, resultado y exclusión de escrituras.
function crearCanal(uid, actions) {
  const listeners = new Set();
  let snapshot = empty, seq = 0, pending = null, first;
  function publish(patch) {
    snapshot = { ...snapshot, ...patch };
    for (const listener of listeners) listener(snapshot);
  }
  async function request(n, accion, carta, datos, loan) {
    const write = accion !== 'lista';
    try {
      const sb = await client();
      if (n !== seq) return false;
      const { data, error } = await sb.rpc('viajeros_cartas', { accion, carta, datos });
      if (n !== seq) return false;
      fail(error);
      if (data?.uid !== uid || !Array.isArray(data.cartas) || data.cartas.some(c => !c?.id || !c.estado)) throw Error();
      const rows = data.cartas;
      if (rows.length) actions.conciliarCartas(rows);
      // Solo tras una segunda lectura completa solicitada expresamente, nunca por sondeo.
      if (loan && !rows.some(c => c.id === loan.carta)) actions.desvincularCarta(loan, rows);
      publish({ rows, ready: true, error: '' });
      return true;
    } catch {
      if (n === seq) publish({error: write ? 'No se pudo confirmar. Actualiza las cartas antes de repetir.' : 'No se han podido consultar las cartas.'});
      return false;
    } finally {
      if (n === seq) {
        pending = null;
        if (snapshot.busy) publish({busy:false});
      }
    }
  }
  function run(accion = 'lista', carta = null, datos = {}, loan = null) {
    if (!listeners.size || snapshot.busy) return Promise.resolve(false);
    if (loan && (!snapshot.ready || snapshot.error || snapshot.rows.some(c => c.id === loan.carta))) return Promise.resolve(false);
    if (accion === 'lista' && !loan && pending) return pending;
    if (accion !== 'lista' || loan) publish({busy:true});
    pending = request(++seq, accion, carta, datos, loan);
    return pending;
  }
  const refresh = () => { if (!document.hidden) run(); };
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', refresh);
  const timer = setInterval(refresh, 90000);
  return {
    run,
    subscribe(listener) {
      listeners.add(listener);
      listener(snapshot);
      clearTimeout(first);
      first = setTimeout(refresh, 0);
      return () => {
        listeners.delete(listener);
        if (listeners.size) return;
        seq++;
        clearTimeout(first);
        clearInterval(timer);
        window.removeEventListener('focus', refresh);
        document.removeEventListener('visibilitychange', refresh);
        cuentas.delete(uid);
      };
    },
  };
}

export function useCartas(enabled = true) {
  const cloud = useCloud(), { actions } = useLibrary();
  const uid = enabled && !cloud.conflict && !['loading', 'conflict', 'signed-out'].includes(cloud.status) ? cloud.user?.id : null;
  const [result, set] = useState(null);
  const channel = useRef(null);
  useEffect(() => {
    if (!uid) { set(null); return; }
    const current = cuentas.get(uid) ?? crearCanal(uid, actions);
    cuentas.set(uid, current);
    channel.current = current;
    const unsubscribe = current.subscribe(s => set({uid, ...s}));
    return () => { channel.current = null; unsubscribe(); };
  }, [uid, actions]);
  const run = useCallback((...args) => uid && channel.current && channel.current === cuentas.get(uid) ? channel.current.run(...args) : Promise.resolve(false), [uid]);
  return { ...(uid && result?.uid === uid ? result : empty), uid, run };
}
