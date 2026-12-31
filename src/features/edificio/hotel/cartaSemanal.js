import { currentBook, formatPercent, percentRead, trackUnit } from '../../../domain/books';
import { semanaLectora } from '../../../domain/semanaLectora';
import { siguienteMeta } from '../../../domain/miDiaLector';

// Las sugerencias solo ordenan los cinco encargos. El progreso siempre procede de missionStatus.
export function cartaSemanal(state, fecha, encargos, enSesion) {
  const { books, settings, progress } = state;
  const actual = currentBook(books, settings);
  const metas = semanaLectora(books, fecha).days[0].items;
  const meta = siguienteMeta(
    metas.filter((m) => !m.percent && (!enSesion || m.book.id === actual?.id)),
    progress.readingLog,
    fecha,
  );
  const activos = books.filter(
    (b) => b.status === 'reading' && !b.pausedAt && b.readingPlan?.restDate !== fecha && !metas.some((m) => m.book.id === b.id && m.done),
  );
  const primero = activos.find((b) => b.id === actual?.id) ?? activos[0];
  const papel = meta?.book ?? [primero, ...activos].find((b) => b && trackUnit(b) === 'pages' && (!enSesion || b.id === actual?.id));
  const final = activos.reduce((a, b) => (!a || percentRead(b) > percentRead(a) ? b : a), null);
  const resena = books
    .filter((b) => b.status === 'read' && !b.review?.trim())
    .sort((a, b) => String(b.finishedAt ?? '').localeCompare(String(a.finishedAt ?? '')))[0];
  const ideas = {};
  if (final && percentRead(final) >= 85)
    ideas.finish = {
      book: final,
      texto: 'Llevas el ' + formatPercent(percentRead(final)) + '. ¿Te apetece terminarlo?',
      accion: 'Registrar lectura',
      destino: 'log',
    };
  if (papel)
    ideas.pages = {
      book: papel,
      texto: meta
        ? 'Te ' + (meta.amount === 1 ? 'falta 1 página' : 'faltan ' + meta.amount + ' páginas') + ' para tu meta de hoy.'
        : '¿Seguimos desde la página ' + (papel.currentPage || 1) + '?',
      accion: enSesion ? 'Volver al café' : 'Leer en el café',
      destino: 'cafe',
    };
  if (resena)
    ideas.review = { book: resena, texto: '¿Qué te llevas de este libro? Guarda tu reseña esta semana.', accion: 'Escribir reseña', destino: 'review' };
  if (primero)
    ideas.quotes = {
      book: primero,
      texto: encargos.find((m) => m.id === 'quotes')?.value === 1 ? 'Una cita más y completas el encargo.' : 'Guarda una frase que quieras recordar.',
      accion: 'Abrir notas y citas',
      destino: 'notes',
    };
  if (primero || enSesion)
    ideas.pomodoro = {
      book: enSesion ? actual : primero,
      texto: enSesion ? 'Tu sesión te espera en el café.' : 'Siéntate en el café y completa una sesión de lectura.',
      accion: enSesion ? 'Volver al café' : 'Ir al café',
      destino: 'cafe',
    };
  if (final && !ideas.finish)
    ideas.finish = {
      book: final,
      texto: 'Tu lectura más avanzada está al ' + formatPercent(percentRead(final)) + '. Continúa a tu ritmo.',
      accion: 'Registrar lectura',
      destino: 'log',
    };
  const pendientes = encargos.filter((m) => !m.done);
  const destacada = Object.keys(ideas)
    .map((id) => pendientes.find((m) => m.id === id))
    .find(Boolean);
  return { ideas, destacada, actual };
}
