import { lastDays, parseDay } from './dates';
import { sesionesVigentes } from './reading';
import { pageComponents, pagesOf } from './monthSummary';

export function ritmoLector(books, log, weeks, today = new Date()) {
  const dates = lastDays(weeks * 7, today);
  const byId = new Map(books.map((b) => [b.id, b]));
  const entries = sesionesVigentes(books, log, dates.at(-1))
    .filter((e) => e.date >= dates[0])
    .sort((a, b) => b.date.localeCompare(a.date));
  const groups = Array.from({ length: 7 }, () => []);
  for (const e of entries) groups[(parseDay(e.date).getDay() + 6) % 7].push(e);
  const summarize = (list) => ({
    days: new Set(list.map((e) => e.date)).size,
    sessions: list.length,
    minutes: list.reduce((n, e) => n + (Number.isFinite(e.minutes) && e.minutes > 0 ? e.minutes : 0), 0),
  });
  const total = { ...summarize(entries), ...pagesOf(entries, byId) };
  const days = groups.map((list) => {
    const { exact, converted } = pageComponents(list, byId);
    return { ...summarize(list), entries: list, known: exact + converted > 0, pages: exact + Math.floor(converted), fraction: converted % 1 };
  });
  // Repartir el redondeo del periodo entre las mayores fracciones de página.
  const rest = total.pages - days.reduce((n, g) => n + g.pages, 0);
  for (const group of [...days].sort((a, b) => b.fraction - a.fraction).slice(0, rest)) group.pages++;
  return { byId, dates, days, total, timed: entries.filter((e) => Number.isFinite(e.minutes) && e.minutes > 0).length };
}
