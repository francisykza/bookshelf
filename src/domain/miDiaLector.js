import { groupByDay, sesionesVigentes } from './reading';
import { estacionDelMes } from './calendario';
import { addDays, dayKey, parseDay } from './dates';
import { ritmoLibro, prevision } from './tiempoLectura';

export const paisajeDia = (today, luz) => '/assets/library/calendario-266/' + estacionDelMes(parseDay(today).getMonth()) + '-' + luz + '.webp';
export const minutosSesion = (e) => (Number.isFinite(e.minutes) && e.minutes > 0 ? e.minutes : 0);

export function diaLector(books, log, today) {
  const validas = sesionesVigentes(
    books,
    log.filter((e) => e.date === today),
    today,
  );
  return resumenDia(groupByDay(validas, books)[today] ?? []);
}

// Siete fechas locales, incluso cuando cambia la hora. Agrupar una sola vez para toda la semana.
export function ultimosSieteDias(books, log, today) {
  const inicio = addDays(parseDay(today), -6);
  const desde = dayKey(inicio);
  const validas = sesionesVigentes(books, log.filter(e => e.date >= desde && e.date <= today), today);
  const grupos = groupByDay(validas, books);
  return Array.from({ length: 7 }, (_, i) => {
    const date = dayKey(addDays(inicio, i));
    return { date, ...resumenDia(grupos[date] ?? []) };
  });
}

function resumenDia(grupos) {
  let minutos = 0,
    sinTiempo = 0;
  for (const g of grupos) {
    g.minutos = 0;
    g.puntos = 0;
    for (const e of g.entries) {
      const t = minutosSesion(e);
      if (!t) sinTiempo++;
      minutos += t;
      g.minutos += t;
      if (e.unit === 'percent' && e.delta > 0) g.puntos += Math.round(e.delta * 10);
    }
  }
  return { grupos, minutos, sinTiempo, sesiones: grupos.reduce((n, g) => n + g.entries.length, 0) };
}

export function progresoMeta(meta, today) {
  if (meta.done) return 100;
  const p = meta.book.readingPlan;
  if (p.day !== today || p.unit !== (meta.percent ? 'percent' : 'pages') || !Number.isFinite(p.start)) return 0;
  const start = Math.round(p.start * (meta.percent ? 10 : 1));
  return start < meta.current ? (100 * (meta.current - start)) / (meta.target - start) : 0;
}

export function siguienteMeta(items, log, today) {
  const pendientes = items.filter((m) => !m.done);
  if (!pendientes.length) return null;
  const sesiones = new Map(pendientes.map((m) => [m.book.id, []]));
  for (const e of log) sesiones.get(e.bookId)?.push(e);
  let elegida = null;
  for (const m of pendientes) {
    const ritmo = ritmoLibro(m.book, sesiones.get(m.book.id), today);
    if (!ritmo) continue;
    const minutos = prevision(ritmo, m.current, m.target, m.target, 0).goalTime;
    if (!elegida || minutos < elegida.minutos) elegida = { ...m, minutos };
  }
  return elegida ?? pendientes[0];
}
