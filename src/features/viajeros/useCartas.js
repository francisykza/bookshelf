import { useEffect, useState, useRef, useCallback } from 'react';
import { useCloud } from '../../state/cloudSync';
import { useLibrary } from '../../state/useLibrary';
import { client, fail } from '../social/services/community';
const empty = [];
const listeners = new Set();
export function useCartas(enabled = true) {
  const cloud = useCloud(),
    { actions } = useLibrary();
  const uid = enabled && !cloud.conflict && !['loading', 'conflict', 'signed-out'].includes(cloud.status) ? cloud.user?.id : null;
  const [result, set] = useState(null),
    [busy, wait] = useState(false),
    [error, warn] = useState('');
  const control = useRef({ seq: 0, locked: false });
  const run = useCallback(
    async (accion = 'lista', carta = null, datos = {}) => {
      const gate = control.current;
      if (!uid || gate.locked) return false;
      const write = accion !== 'lista';
      if (write) {
        gate.locked = true;
        wait(true);
      }
      const seq = ++gate.seq;
      try {
        const sb = await client();
        if (seq !== gate.seq) return false;
        const { data, error } = await sb.rpc('viajeros_cartas', { accion, carta, datos });
        if (seq !== gate.seq) return false;
        fail(error);
        if (data?.uid !== uid || !Array.isArray(data.cartas)) throw Error();
        if (data.cartas.length) actions.conciliarCartas(data.cartas);
        for (const listener of listeners) listener(data);
        warn('');
        return true;
      } catch {
        if (gate.seq === seq) warn(write ? 'No se pudo confirmar. Actualiza las cartas antes de repetir.' : 'No se han podido consultar las cartas.');
        return false;
      } finally {
        if (write && gate.seq === seq) {
          gate.locked = false;
          wait(false);
        }
      }
    },
    [uid, actions],
  );
  useEffect(() => {
    if (!uid) return;
    const gate = control.current;
    const update = (e) => {
      if (e.uid !== uid) return;
      if (!gate.locked) gate.seq++;
      set(e);
      warn('');
    };
    const refresh = () => {
      if (!document.hidden) run();
    };
    listeners.add(update);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    const timer = setInterval(refresh, 90000);
    const first = setTimeout(refresh, 0);
    return () => {
      clearTimeout(first);
      gate.seq++;
      gate.locked = false;
      wait(false);
      warn('');
      clearInterval(timer);
      listeners.delete(update);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [uid, run, actions]);
  return { uid, rows: uid && result?.uid === uid ? result.cartas : empty, ready: !!uid && result?.uid === uid, run, busy, error };
}
