import { dayKey, parseDay, addDays } from './dates';
import { finishDay } from './monthSummary';
import { planValido, repartoPlan } from './planLectura';

export function semanaLectora(books, today = dayKey()) {
  const start = parseDay(today);
  const days = Array.from({ length: 7 }, (_, i) => ({ date: dayKey(addDays(start, i)), items: [] }));
  const byDate = new Map(days.map((d) => [d.date, d.items]));
  let planned = 0,
    expired = 0;
  for (const book of books) {
    const plan = book.readingPlan;
    if (book.pausedAt || !planValido(plan)) continue;
    const finished =
      book.status === 'read' && plan.restDate !== today && plan.day === today && finishDay(book.finishedAt) === today && plan.days[(start.getDay() + 6) % 7] && plan.end >= today;
    if (book.status !== 'reading' && !finished) continue;
    const { rows, completed, current, total, percent, error } = repartoPlan(book, plan, today);
    const base = { book, percent, current, total, color: planned++ };
    if (finished || completed) days[0].items.push({ ...base, done: true, target: current, amount: 0 });
    if (error && !finished) expired++;
    for (const row of rows) {
      if (row.date > days[6].date) break;
      byDate.get(row.date)?.push({ ...base, ...row, done: false });
    }
  }
  return { days, planned, expired };
}
