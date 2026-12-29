import { useEffect, useState, useCallback, useRef } from 'react';
import { client } from '../social/services/community';
import { publicarSaldo, turnoSaldo } from '../edificio/saldo';
import { useCloud } from '../../state/cloudSync';

export function useSellos() {
  const uid = useCloud()?.user?.id;
  const [wallet, set] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState('');
  const control = useRef({ seq: 0, locked: false });
  const request = useCallback(
    async (id = null, price = 0) => {
      const gate = control.current;
      if (!uid || gate.locked) return;
      gate.locked = true;
      const n = ++gate.seq;
      const turno = turnoSaldo();
      wait(true);
      fail('');
      try {
        const sb = await client();
        if (n !== gate.seq) return;
        const { data, error } = await sb.rpc('viajeros_monedero', { sello: id, esperado: price });
        if (n !== gate.seq) return;
        if (error || !Number.isInteger(data?.tickets) || !Array.isArray(data.propios)) throw Error();
        set({ ...data, uid });
        publicarSaldo(data.tickets, turno);
        return true;
      } catch {
        if (n === gate.seq)
          fail(
            id ? 'No se pudo confirmar la operación. Actualiza el saldo antes de repetir.' : 'Tienda sin conexión. Puedes seguir usando los préstamos.',
          );
      } finally {
        if (n === gate.seq) {
          gate.locked = false;
          wait(false);
        }
      }
    },
    [uid],
  );
  useEffect(() => {
    const gate = control.current;
    const timer = setTimeout(() => {
      if (uid) request();
    }, 0);
    return () => {
      clearTimeout(timer);
      gate.seq++;
      gate.locked = false;
    };
  }, [uid, request]);
  return { wallet: wallet?.uid === uid ? wallet : null, busy, error: uid ? error : 'Inicia sesión para consultar tus sellos.', request, uid };
}
