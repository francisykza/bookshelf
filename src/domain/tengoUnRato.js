import { repartoPlan } from './planLectura';
import { prevision, ritmoLibro } from './tiempoLectura';

export function metasPendientes(books, log, today) {
  const metas = [];
  const porLibro = new Map();
  for (const book of books) {
    if (book.status !== 'reading' || book.pausedAt || !book.readingPlan) continue;
    const { rows, current, percent } = repartoPlan(book, book.readingPlan, today);
    if (rows[0]?.date !== today) continue;
    metas.push({ book, current, percent, goal: rows[0].target });
    porLibro.set(book.id, []);
  }
  for (const e of log) porLibro.get(e.bookId)?.push(e);
  return metas.map((m) => ({ ...m, ritmo: ritmoLibro(m.book, porLibro.get(m.book.id), today) }));
}

// Entre las que caben gana la que mejor aprovecha el rato. Si ninguna cabe, la más cercana.
// A igualdad de tiempo mantenemos el orden de Mis lecturas.
export function opcionesRato(metas, time) {
  return metas
    .filter((m) => m.ritmo)
    .map((m) => {
      const { target, goalTime } = prevision(m.ritmo, m.current, m.goal, m.goal, time);
      return { ...m, target, goalTime, fits: goalTime <= time };
    })
    .sort((a, b) => (a.fits !== b.fits ? Number(b.fits) - Number(a.fits) : a.fits ? b.goalTime - a.goalTime : a.goalTime - b.goalTime));
}
