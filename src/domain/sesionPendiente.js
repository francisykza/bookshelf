import { duracionValida, iniciarRato, terminarRato } from './ratoCronometrado';

export const claveSesion = (owner) => 'libotown:rato:v1:' + (owner ?? 'local');

export function recuperar(owner, books, log) {
  try {
    const raw = JSON.parse(localStorage.getItem(claveSesion(owner)));
    if (!raw || raw.owner !== owner) return null;
    const { id, sessionId, cycle, time, started, left, day, goal, percent, finished, later } = raw;
    if (
      typeof id !== 'string' ||
      typeof sessionId !== 'string' ||
      !sessionId.startsWith('s') ||
      !duracionValida(time, raw.extra) ||
      !Number.isSafeInteger(left) ||
      left < 0 ||
      left > time * 60000 ||
      !Number.isSafeInteger(started) ||
      typeof day !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      (!Number.isFinite(goal) && !(goal === null && raw.libre === true)) ||
      typeof percent !== 'boolean' ||
      log?.some((e) => e.id === sessionId) ||
      !books.some((b) => b.id === id && (b.startedAt ?? null) === cycle && b.status === 'reading' && !b.pausedAt)
    )
      return null;
    return { owner, id, sessionId, cycle, time, ...(raw.extra ? { extra: raw.extra } : {}), started, left, day, goal, percent, ...(goal === null ? { libre: true } : {}), finished: !!finished || left === 0, later: !!later };
  } catch {
    return null;
  }
}

export function persistir(data, remove = false) {
  try {
    const key = claveSesion(data.owner);
    if (remove) {
      if (JSON.parse(localStorage.getItem(key))?.sessionId === data.sessionId) localStorage.removeItem(key);
    } else localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function restaurar(t, data, at, finish) {
  const { left, later, finished, ...guide } = data;
  const next = iniciarRato(t, guide, at);
  if (next === t) return t;
  const resumed = { ...next, left, endAt: at + left, guide: { ...guide, resumed: true } };
  return finish || finished ? terminarRato(resumed, at) : resumed;
}
