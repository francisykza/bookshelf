// El tiempo restante se calcula al pulsar, sin depender de la frecuencia de refresco.
export function restante(t, ahora) {
  return t.running ? Math.min(t.left, Math.max(0, t.endAt - ahora)) : t.left;
}
export function disponible(t) {
  return t.phase === 'focus' && !t.running && !t.endAt && !t.custom && !t.guide;
}
export function duracionValida(time, extra = 0) {
  return Number.isInteger(time) && time <= 1440 && Number.isInteger(extra) && extra >= 0 && extra % 5 === 0 && [10, 20, 30, 45].includes(time - extra);
}
export function ultimoMinuto(t, queda) {
  return Boolean(t.running && t.phase === 'focus' && t.guide && !t.guide.finished && t.guide.time <= 1435 && queda > 0 && queda <= 60000);
}
export function cincoMas(t, ahora) {
  // Volver a comprobar el instante del toque, incluso si el reloj aún muestra el segundo anterior.
  const queda = restante(t, ahora);
  if (!ultimoMinuto(t, queda)) return t;
  const guide = { ...t.guide, time: t.guide.time + 5, extra: (t.guide.extra ?? 0) + 5 };
  return { ...t, guide, custom: t.custom + 300000, left: queda + 300000, endAt: t.endAt + 300000 };
}
export function iniciarRato(t, detalle, ahora) {
  if (!disponible(t) || !duracionValida(detalle.time, detalle.extra)) return t;
  const ms = detalle.time * 60000;
  return { phase: 'focus', running: true, endAt: ahora + ms, left: ms, custom: ms, guide: { ...detalle, started: ahora } };
}
export function terminarRato(t, ahora) {
  if (!t.guide || t.guide.finished) return t;
  const left = restante(t, ahora);
  const minutes = Math.floor((t.custom - left) / 60000);
  return { ...t, running: false, left, guide: { ...t.guide, finished: true, minutes } };
}
