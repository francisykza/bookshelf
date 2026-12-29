// El tiempo restante se calcula al pulsar, sin depender de la frecuencia de refresco.
export function restante(t, ahora) {
  return t.running ? Math.min(t.left, Math.max(0, t.endAt - ahora)) : t.left;
}
export function disponible(t) {
  return t.phase === 'focus' && !t.running && !t.endAt && !t.custom && !t.guide;
}
export function iniciarRato(t, detalle, ahora) {
  if (!disponible(t) || ![10, 20, 30, 45].includes(detalle.time)) return t;
  const ms = detalle.time * 60000;
  return { phase: 'focus', running: true, endAt: ahora + ms, left: ms, custom: ms, guide: { ...detalle, started: ahora } };
}
export function terminarRato(t, ahora) {
  if (!t.guide || t.guide.finished) return t;
  const left = restante(t, ahora);
  const minutes = Math.floor((t.custom - left) / 60000);
  return { ...t, running: false, left, guide: { ...t.guide, finished: true, minutes } };
}
