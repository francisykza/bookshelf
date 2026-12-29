import { repartoPlan } from './planLectura';
import { trackUnit, positionOf } from './books';

// La meta es del día completo. La distancia de la sesión es solo la del registro.
export function metaBalance(before, entry, today) {
  const plan = before?.readingPlan;
  if (!plan || entry.date !== today || entry.kind !== 'read' || entry.unit !== trackUnit(before) || !Number.isFinite(entry.to)) return null;
  const percent = entry.unit === 'percent';
  const scale = percent ? 10 : 1;
  const start = plan.day === today && plan.unit === entry.unit && Number.isFinite(plan.start) && plan.start >= 0 ? plan.start : positionOf(before);
  const initial = { ...before, [percent ? 'currentPercent' : 'currentPage']: start };
  const row = repartoPlan(initial, plan, today).rows[0];
  const from = Math.round(start * scale);
  if (row?.date !== today || row.target <= from) return null;
  const to = Math.round(entry.to * scale);
  const left = Math.max(0, row.target - to);
  const progress = left === 0 ? 100 : Math.max(0, Math.min(99, Math.round((100 * (to - from)) / (row.target - from))));
  return { start: from / scale, target: row.target / scale, remaining: left / scale, progress };
}
