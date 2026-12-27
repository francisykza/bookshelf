import { addDays, dayKey, parseDay } from './dates';
import { formatPercent, positionOf, trackUnit } from './books';

// La meta es acumulada. Reservamos el 100 % para la última página.
export function equivalentePagina(page, total) {
  if (!(total > 0) || !Number.isFinite(total)) return '';
  return formatPercent(page >= total ? 100 : Math.min(99.9, (page * 100) / total));
}

export const fechaPlan = (today, days) => dayKey(addDays(parseDay(today), days - 1));
export function planValido(plan) {
  return (
    typeof plan?.end === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(plan.end) &&
    dayKey(parseDay(plan.end)) === plan.end &&
    Array.isArray(plan.days) &&
    plan.days.length === 7 &&
    plan.days.every((d) => typeof d === 'boolean')
  );
}

export function nuevoPlan(book, end, days, today) {
  return { end, days, day: today, unit: trackUnit(book), start: positionOf(book) };
}

// Unidades enteras (páginas o décimas de punto porcentual) para alcanzar exactamente el final.
export function repartoPlan(book, plan, today = dayKey()) {
  const percent = trackUnit(book) === 'percent';
  const scale = percent ? 10 : 1;
  const total = percent ? 1000 : book.pageCount;
  const current = Math.round(positionOf(book) * scale);
  const base = { percent, current, total, rows: [], completed: false };
  if (book.pausedAt) return { ...base, error: 'Metas suspendidas mientras la lectura está en pausa.' };
  if (current >= total) return { ...base, error: 'Ya has llegado al final de este libro.' };
  if (!planValido(plan) || plan.end > fechaPlan(today, 365)) return { ...base, error: 'Elige una fecha dentro de los próximos 365 días.' };
  if (plan.end < today) return { ...base, error: 'La fecha ya pasó. Elige otra para continuar.' };
  const dates = [];
  for (let d = parseDay(today); dayKey(d) <= plan.end; d = addDays(d, 1)) {
    if (plan.days[(d.getDay() + 6) % 7]) dates.push(dayKey(d));
  }
  if (!dates.length) return { ...base, error: 'Selecciona algún día de lectura dentro del plazo.' };
  const rows = [];
  let from = current;
  let completed = false;
  // Mantener el destino de hoy incluso tras varios registros parciales.
  if (
    dates[0] === today &&
    plan.day === today &&
    plan.unit === trackUnit(book) &&
    Number.isFinite(plan.start) &&
    plan.start >= 0 &&
    plan.start * scale < total
  ) {
    const start = Math.round(plan.start * scale);
    const target = start + Math.ceil((total - start) / dates.length);
    dates.shift();
    if (current < target) {
      rows.push({ date: today, amount: target - current, target });
      from = target;
    } else completed = true;
  }
  const count = Math.min(dates.length, total - from);
  for (let i = 0; i < count; i++) {
    const target = from + Math.ceil(((total - from) * (i + 1)) / count);
    const previous = i ? rows.at(-1).target : from;
    rows.push({ date: dates[i], amount: target - previous, target });
  }
  return { ...base, completed, rows };
}
