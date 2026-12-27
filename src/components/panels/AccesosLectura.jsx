import { useMemo } from 'react';
import { CalendarDays, BookOpen, ChevronRight } from 'lucide-react';
import { semanaLectora } from '../../domain/semanaLectora';
import { equivalentePagina, planValido, repartoPlan } from '../../domain/planLectura';
import { formatPercent } from '../../domain/books';
import { PlanLectura } from '../book/PlanLectura';
import { useLibrary } from '../../state/useLibrary';
import './accesosLectura.css';

function aviso(book, today) {
  if (!book) return 'Elegir lectura';
  if (!planValido(book.readingPlan)) return '+ Crear un plan';
  const { error, rows, completed, percent, total } = repartoPlan(book, book.readingPlan, today);
  if (completed) return '✓ Meta cumplida';
  if (error) return 'Revisar el plan';
  const first = rows[0];
  if (first?.date !== today) return 'Hoy descansas';
  return percent ? 'Hasta el ' + formatPercent(first.target / 10) : 'Pág. ' + first.target + ' · ' + equivalentePagina(first.target, total);
}

export function AccesosLectura({ book, today, luz, onWeek, onChoose, weekRef }) {
  const { state, actions } = useLibrary();
  const items = useMemo(() => semanaLectora(state.books, today).days[0].items, [state.books, today]);
  const pending = items.filter((x) => !x.done).length;
  const active = book?.status === 'reading' && !book.pausedAt ? book : null;
  const label = aviso(active, today);
  const content = (
    <>
      <span>
        <BookOpen />
        <ChevronRight />
      </span>
      <b>Mi plan de lectura</b>
      <small key={label}>{label}</small>
    </>
  );
  return (
    <div className="al-cards">
      <button ref={weekRef} type="button" className="al-week" onClick={onWeek}>
        <span>
          <CalendarDays />
          <ChevronRight />
        </span>
        <b>Mi semana</b>
        <small key={pending} aria-live="polite">
          {pending ? pending + (pending === 1 ? ' meta pendiente' : ' metas pendientes') : items.length ? 'Todo al día' : 'Ver los 7 días'}
        </small>
      </button>
      {active ? (
        <PlanLectura key={active.id} book={active} luz={luz} save={(readingPlan) => actions.updateBook(active.id, { readingPlan })} shortcut={content} />
      ) : (
        <button type="button" className="al-plan" onClick={onChoose}>
          {content}
        </button>
      )}
    </div>
  );
}
