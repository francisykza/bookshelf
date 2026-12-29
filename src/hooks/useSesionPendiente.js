import { useEffect, useState } from 'react';
import { recuperar, persistir } from '../domain/sesionPendiente';
import { restante } from '../domain/ratoCronometrado';

export function useSesionPendiente(timer, owner, state, enabled) {
  const [pending, setPending] = useState(() => (enabled ? recuperar(owner, state.books, state.progress.readingLog) : null));
  const [visible, show] = useState(!pending?.later);
  const [error, setError] = useState(false);
  const { guide, running, left, endAt } = timer ?? {};
  useEffect(() => {
    if (!guide || guide.owner !== owner) return;
    const save = () => setError(!persistir({ ...guide, left: restante({ running, left, endAt }, Date.now()) }));
    save();
    if (!running) return;
    const hidden = () => {
      if (document.hidden) save();
    };
    const tick = setInterval(() => {
      if (!document.hidden) save();
    }, 3000);
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', save);
    return () => {
      clearInterval(tick);
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', save);
    };
  }, [owner, guide, running, left, endAt]);
  function later() {
    const data = { ...pending, later: true };
    setError(!persistir(data));
    setPending(data);
    show(false);
  }
  function discard(data) {
    setError(!persistir(data, true));
    setPending(null);
  }
  return {
    pending,
    visible,
    show,
    error,
    later,
    discard,
    restore(finish) {
      timer.restoreGuided(pending, finish);
      setPending(null);
    },
  };
}
