import { useMemo, useState } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { fmtNum, formatPercent } from '../../domain/books';
import { equivalentePagina } from '../../domain/planLectura';
import { ritmoLibro, prevision } from '../../domain/tiempoLectura';
import './tiempoLectura.css';

function duration(n) {
  if (n < 60) return n + ' min';
  return Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + (n % 60) + ' min' : '');
}

export function TiempoLectura({ book, today, current, total, percent, goal, completed, preview }) {
  const { state } = useLibrary();
  const log = state.progress.readingLog;
  const ritmo = useMemo(() => ritmoLibro(book, log, today), [book, log, today]);
  const [time, setTime] = useState(20);
  if (!ritmo)
    return (
      <article className="tl-card">
        <h3>Conozcamos tu ritmo</h3>
        <p>
          Para estimar cuánto te queda, registra al menos dos sesiones con minutos y avance en esta lectura. Puedes añadir el tiempo al registrar desde la ficha
          del libro.
        </p>
      </article>
    );
  const { amount, minutes, count } = ritmo;
  const { target, remaining, goalTime } = prevision(ritmo, current, total, goal, time);
  const rate = Math.round((amount * 60 * (percent ? 1 : 10)) / minutes) / 10;
  const unit = percent ? ' pp' : ' pág.';
  const difference = goalTime - time;
  return (
    <>
      <article className="tl-card tl-hero">
        <span className="pl-cap">Para terminar el libro</span>
        <strong>≈ {duration(remaining)}</strong>
        <p>
          ≈ {rate ? fmtNum(rate) : '< 0,1'}
          {unit} por hora
        </p>
        <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="#f6cc80">
          <circle cx="50" cy="50" r="37" fill="#16293f" strokeWidth="2" />
          <circle cx="50" cy="50" r="31" strokeDasharray="1 3.87" strokeWidth="4" />
          <g className="tl-hands">
            <path d="M50 50V25M50 50L68 60" strokeWidth="3" strokeLinecap="round" />
          </g>
          <circle cx="50" cy="50" r="3" fill="#ffda91" />
          <path fill="#ffe5a0" d="M12 5l2 7 6 2-6 2-2 7-2-7-6-2 6-2zM85 69l2 8 7 2-7 2-2 8-2-8-7-2 7-2z" />
        </svg>
      </article>
      <article className="tl-card">
        <h3>Hoy tengo…</h3>
        <div role="group" aria-label="Tiempo disponible" className="tl-options">
          {[10, 20, 30, 45].map((n) => (
            <button key={n} aria-pressed={time === n} onClick={() => setTime(n)}>
              {n} min
            </button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div className="tl-row">
            <small>Podrías llegar a</small>
            <strong key={time}>{percent ? formatPercent(target / 10) : 'Pág. ' + target}</strong>
          </div>
          <div className="tl-track" aria-hidden="true">
            <b style={{ width: (target * 100) / total + '%' }} />
            <i style={{ width: (current * 100) / total + '%' }} />
          </div>
          <div className="tl-row">
            <small>Ahora · {equivalentePagina(current, total)}</small>
            <span>{percent ? '+' + fmtNum((target - current) / 10) + ' pp' : equivalentePagina(target, total)}</span>
          </div>
          <p className="tl-message">
            {target === total
              ? 'Podrías terminar el libro.'
              : completed
                ? 'Ya has cumplido la meta de hoy.'
                : goalTime == null
                  ? 'Hoy no tienes una meta programada.'
                  : difference > 0
                    ? (difference === 1 ? 'Te faltaría 1 min para la meta.' : 'Te faltarían unos ' + duration(difference) + ' para la meta.')
                    : difference === 0
                      ? 'Llegarías justo a la meta de hoy.'
                      : 'Superarías la meta de hoy.'}
          </p>
        </div>
        {goal != null && (
          <div className="tl-goal">
            <strong>
              {preview ? 'Meta prevista' : 'Tu meta de hoy'} · ≈ {duration(goalTime)}
            </strong>
            <p>{percent ? 'Hasta el ' + formatPercent(goal / 10) : 'Hasta la página ' + goal + ' · En ebook ' + equivalentePagina(goal, total)}</p>
          </div>
        )}
      </article>
      <details>
        <summary>¿Cómo se calcula esta estimación?</summary>
        <p>
          En tus últimas {count} sesiones con tiempo avanzaste {percent ? fmtNum(amount / 10) + ' puntos porcentuales' : amount + ' pág.'} en{' '}
          {duration(minutes)}. A ese ritmo, te quedan aproximadamente {duration(remaining)}.
        </p>
        <p>
          Solo cuentan sesiones con tiempo y avance de esta lectura en {percent ? 'porcentaje. pp significa puntos porcentuales.' : 'páginas.'} Probar otra
          duración no cambia el plan ni registra páginas.
        </p>
      </details>
    </>
  );
}
