import { trackUnit } from './books';
import { bookLog, lecturaActual, sesionesVigentes } from './reading';

// La ruta usa páginas enteras o décimas de punto porcentual, igual que repartoPlan.
export function ritmoLibro(book, log, today) {
  const unit = trackUnit(book);
  const sessions = bookLog(sesionesVigentes([book], log, today), book.id)
    .filter((e) => (e.unit ?? 'pages') === unit && Number.isFinite(e.minutes) && e.minutes > 0 && lecturaActual(book, e))
    .map((e) => ({ minutes: e.minutes, amount: unit === 'percent' ? Math.round(e.delta * 10) : e.pages }))
    .filter((e) => Number.isFinite(e.amount) && e.amount > 0)
    .slice(-4);
  if (sessions.length < 2) return null;
  const minutes = sessions.reduce((sum, e) => sum + e.minutes, 0);
  const amount = sessions.reduce((sum, e) => sum + e.amount, 0);
  return { count: sessions.length, amount, minutes };
}

export function prevision(ritmo, current, total, goal, time) {
  const { amount, minutes } = ritmo;
  const duration = (distance) => Math.ceil((distance * minutes) / amount);
  const target = Math.min(total, current + Math.floor((time * amount) / minutes));
  return { target, remaining: duration(total - current), goalTime: goal == null ? null : duration(goal - current) };
}
