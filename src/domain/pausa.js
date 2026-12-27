import { addDays, dayKey, parseDay } from './dates';
import { currentBook } from './books';
import { planValido } from './planLectura';

export function diasPausa(book, today) {
  const diff = (Date.parse(today) - Date.parse(book.pausedAt)) / 86400000;
  return Number.isInteger(diff) && diff > 0 ? diff : 0;
}

// Desplazar por días de calendario locales, incluso durante cambios de hora.
export function planRetomado(book, today) {
  const plan = book.readingPlan;
  const delay = diasPausa(book, today);
  if (!delay || !planValido(plan) || plan.end < book.pausedAt) return plan;
  let end = addDays(parseDay(plan.end), delay);
  // Un desplazamiento puede dejar el plazo sin ningún día elegido.
  if (plan.days.some(Boolean)) {
    const start = parseDay(today);
    let next = start;
    while (!plan.days[(next.getDay() + 6) % 7]) next = addDays(next, 1);
    if (end < next) end = next;
  }
  return { ...plan, end: dayKey(end) };
}

export function cambiarPausa(state, book, today = dayKey()) {
  if (book.status !== 'reading' || !state.books.includes(book)) return state;
  const next = { ...book };
  if (book.pausedAt) {
    if (book.readingPlan) next.readingPlan = planRetomado(book, today);
    delete next.pausedAt;
  } else next.pausedAt = today;
  const books = state.books.map((b) => (b === book ? next : b));
  const currentBookId = book.pausedAt ? book.id : (currentBook(books, state.settings)?.id ?? null);
  return { ...state, books, settings: { ...state.settings, currentBookId } };
}
