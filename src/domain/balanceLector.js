import { dayKey, lastDays } from './dates';
import { cycles, finishDay, pagesOf } from './monthSummary';
import { readingStreak, sesionesVigentes } from './reading';

// Cada finalización ocupa una posición en la torre. No se duplica la ficha de la biblioteca.
export function balanceLector(books, log, today = new Date()) {
  const hoy = dayKey(today);
  const year = hoy.slice(0, 4);
  const byId = new Map(books.map((b) => [b.id, b]));
  const readYear = [];
  for (const book of books) {
    cycles(book).forEach((value, i) => {
      const finishedAt = finishDay(value);
      if (finishedAt && finishedAt.slice(0, 4) === year && finishedAt <= hoy) {
        readYear.push({ ...book, finishedAt, ciclo: i + 1 });
      }
    });
  }
  const lecturas = sesionesVigentes(books, log, hoy);
  const porMes = new Map();
  const fechas = lastDays(14, today);
  const porDia = new Map(fechas.map((d) => [d, []]));
  for (const e of lecturas) {
    const mes = e.date.slice(0, 7);
    if (!porMes.has(mes)) porMes.set(mes, []);
    porMes.get(mes).push(e);
    porDia.get(e.date)?.push(e);
  }
  let totalPages = 0;
  const months = Array(12).fill(0);
  for (const [mes, entries] of porMes) {
    const { pages } = pagesOf(entries, byId);
    totalPages += pages;
    if (mes.startsWith(year)) months[Number(mes.slice(5)) - 1] = pages;
  }
  const days = fechas.map((date) => ({ date, pages: pagesOf(porDia.get(date), byId).pages, active: porDia.get(date).length > 0 }));
  const semana = fechas.slice(-7).flatMap((d) => porDia.get(d));
  const weekPercent = new Set(semana.filter((e) => e.unit === 'percent').map((e) => e.bookId)).size;
  return {
    days,
    readYear,
    months,
    streak: readingStreak(lecturas, today),
    totalPages,
    weekPages: pagesOf(semana, byId).pages,
    weekPercent,
    pagesYear: months.reduce((a, b) => a + b, 0),
  };
}
