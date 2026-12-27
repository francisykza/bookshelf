import { addDays, dayKey, parseDay } from './dates';
import { nuevoPlan, planValido, repartoPlan } from './planLectura';
import { isComplete } from './books';
export const sellos = [
  ['clasico', 'Biblioteca clásica', 0],
  ['lua', 'Lúa', 40],
  ['libo', 'Libo lector', 60],
  ['hotel', 'Gran Hotel dorado', 100],
  ['puerto', 'Puerto nocturno', 150],
];
export function fechaValida(d) {
  return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && dayKey(parseDay(d)) === d;
}
export function avisoViaje(v, hoy) {
  if (!fechaValida(v.due)) return '';
  const n = (Date.parse(v.due) - Date.parse(hoy)) / 86400000;
  return n < 0 ? 'pendiente' : n === 0 ? 'hoy' : n === 1 ? 'mañana' : n === 3 ? 'en 3 días' : '';
}
export function avisosViajes(loans, hoy) {
  return (loans ?? []).filter((v) => avisoViaje(v, hoy)).sort((a, b) => a.due.localeCompare(b.due));
}
export function validarViaje(v, lista, hoy) {
  if (!v.bookId || !['in', 'out'].includes(v.side)) return 'Elige un libro de tu biblioteca.';
  if (!v.who?.trim() || v.who.length > 60) return 'Escribe un nombre o apodo de hasta 60 caracteres.';
  if (!fechaValida(v.from) || v.from > hoy) return 'Revisa la fecha de préstamo.';
  if (v.due && (!fechaValida(v.due) || v.due < v.from)) return 'La devolución no puede preceder al préstamo.';
  return lista.some((l) => l.id !== v.id && l.bookId === v.bookId) ? 'Este ejemplar ya tiene un préstamo activo.' : '';
}
export function planViaje(book, v, hoy) {
  if (
    !book ||
    v.side !== 'in' ||
    v.bookId !== book.id ||
    !fechaValida(v.due) ||
    v.due <= hoy ||
    book.pausedAt ||
    !['reading', 'want'].includes(book.status) ||
    isComplete(book)
  )
    return null;
  const end = dayKey(addDays(parseDay(v.due), -1));
  const days = planValido(book.readingPlan) ? book.readingPlan.days : Array(7).fill(true);
  const plan = nuevoPlan(book, end, days, hoy);
  const result = repartoPlan(book, plan, hoy);
  if (result.error || !result.rows.length) return null;
  return { plan, ...result };
}
export function sinViaje(settings, id) {
  if (!settings.viajes?.some((v) => v.bookId === id)) return settings;
  return { ...settings, viajes: settings.viajes.filter((v) => v.bookId !== id) };
}

export function viajesGuardados(lista) {
  if (!Array.isArray(lista)) return [];
  const vistos = new Set();
  return lista.filter((v) => {
    if (
      !v ||
      typeof v.id !== 'string' ||
      !v.id ||
      !v.bookId ||
      vistos.has(v.bookId) ||
      !['in', 'out'].includes(v.side) ||
      typeof v.who !== 'string' ||
      !fechaValida(v.from) ||
      (v.due !== '' && !fechaValida(v.due))
    )
      return false;
    vistos.add(v.bookId);
    return true;
  });
}
