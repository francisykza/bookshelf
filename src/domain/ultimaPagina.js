import { finishDay } from './monthSummary';
import { isActive, lecturaActual } from './reading';
import { dayKey } from './dates';

export function ultimaPagina(book, log, today = dayKey()) {
  const end = finishDay(book.finishedAt);
  const start = finishDay(book.startedAt);
  if (book.status !== 'read' || (end && end > today)) return null;
  const valid = (!start || start <= (end || today)) && (!book.pastReads?.length || !!start);
  const sessions = valid
    ? log.filter(
        (e) =>
          e.bookId === book.id &&
          isActive(e) &&
          e.date &&
          finishDay(e.date) === e.date &&
          e.date <= (end || today) &&
          (!start || e.date >= start) &&
          lecturaActual(book, e),
      )
    : [];
  return {
    start: valid ? start : null,
    end,
    count: sessions.length,
    minutes: sessions.reduce((sum, e) => sum + (Number.isInteger(e.minutes) && e.minutes > 0 ? e.minutes : 0), 0),
    quotes: (book.quotes ?? []).filter((q) => typeof q?.text === 'string' && q.text.trim()),
  };
}
