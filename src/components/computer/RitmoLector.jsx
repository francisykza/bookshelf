import { useMemo, useState } from 'react';
import { Moon, Sun, BookOpen, CalendarCheck, Clock } from 'lucide-react';
import { dayKey, parseDay } from '../../domain/dates';
import { estacionDelMes, sesionesTexto } from '../../domain/calendario';
import { ritmoLector } from '../../domain/ritmoLector';
import { formatPP, describeEntry } from '../../domain/reading';
import { Cover } from '../shelf/BookItem';
import { useLuzBarrio } from '../book/useLuzBarrio';
import './ritmoLector.css';

const names = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const metrics = { pages: 'Páginas', minutes: 'Minutos', sessions: 'Sesiones' };
const date = (key, year = false) => parseDay(key).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: year ? 'numeric' : undefined });
const duration = (n) => (!n ? '—' : n < 60 ? n + ' min' : Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + (n % 60) + ' min' : ''));
function amount(e) {
  if (e.unit === 'percent' && e.delta > 0) return '+' + formatPP(e.delta) + ' pp';
  if (e.pages > 0) return '+' + e.pages + ' pág.';
  return describeEntry(e, { compact: true }).position || 'Sin avance medido';
}

function Lecturas({ group, byId, title }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="rl-detail">
      <div className="rl-row">
        <h3>{title}</h3>
        <small>
          {group.known ? group.pages + ' pág.' : 'Sin páginas'} · {group.minutes ? duration(group.minutes) : 'Sin tiempo'}
        </small>
      </div>
      {group.entries.slice(0, expanded ? undefined : 3).map((e, i) => {
        const book = byId.get(e.bookId);
        return (
          <article key={e.id ?? i}>
            <span aria-hidden="true" className="rl-cover">
              <Cover book={book} />
            </span>
            <div>
              <strong>{book.title}</strong>
              <small>{date(e.date)}</small>
            </div>
            <span className="rl-amount">
              {amount(e)}
              <span className="rl-minor">{e.minutes > 0 ? duration(e.minutes) : 'Sin tiempo'}</span>
            </span>
          </article>
        );
      })}
      {group.sessions > 3 && (
        <button className="rl-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Ver menos' : 'Ver las ' + group.sessions + ' sesiones'}
        </button>
      )}
      {group.entries.some((e) => e.unit === 'percent' && e.delta > 0) && <span className="rl-minor">pp = puntos porcentuales de avance.</span>}
    </div>
  );
}

export function RitmoLector({ books, log }) {
  const [weeks, setWeeks] = useState(4);
  const [metric, setMetric] = useState('pages');
  const [selected, select] = useState(null);
  const [theme, setTheme] = useState(null);
  const luz = useLuzBarrio();
  const dark = (theme ?? luz) === 'noche';
  const today = dayKey();
  const { days, total, dates, byId, timed } = useMemo(() => ritmoLector(books, log, weeks, parseDay(today)), [books, log, weeks, today]);
  const values = days.map((g) => g[metric]);
  const max = Math.max(...values);
  const index = selected ?? (max ? values.indexOf(max) : days.findIndex((g) => g.sessions));
  const group = days[index];
  const plural = names[index] + (weeks > 1 && index > 4 ? 's' : '');
  const season = estacionDelMes(parseDay(today).getMonth());
  return (
    <div
      className={'pc-ritmo' + (dark ? ' dark' : '')}
      style={{ '--vista': 'url(/assets/library/calendario-266/' + season + '-' + (dark ? 'noche' : 'dia') + '.webp)' }}
    >
      <header>
        <div className="rl-cap">Estadísticas</div>
        <button aria-label={dark ? 'Cambiar al modo diurno' : 'Cambiar al modo nocturno'} onClick={() => setTheme(dark ? 'dia' : 'noche')}>
          {dark ? <Sun /> : <Moon />}
        </button>
        <h2 className="ritmo-title">Mi ritmo lector</h2>
        <time>
          {date(dates[0], dates[0].slice(0, 4) !== today.slice(0, 4))} – {date(today, true)}
        </time>
      </header>
      <section aria-label="Hábitos de lectura">
        <div className="rl-tabs" role="group" aria-label="Periodo">
          {[1, 4, 12].map((n) => (
            <button
              key={n}
              aria-pressed={n === weeks}
              onClick={() => {
                setWeeks(n);
                select(null);
              }}
            >
              {n === 1 ? '7 días' : n + ' semanas'}
            </button>
          ))}
        </div>
        <div className="rl-kpis">
          {[
            [CalendarCheck, total.days + ' / ' + dates.length, 'Días leídos'],
            [BookOpen, total.sessions && !days.some((d) => d.known) ? '—' : total.pages.toLocaleString('es-ES'), 'Páginas'],
            [Clock, duration(total.minutes), 'Tiempo anotado'],
          ].map(([Icon, value, label]) => (
            <div key={label}>
              <Icon aria-hidden="true" />
              <strong>{value}</strong>
              <small>{label}</small>
            </div>
          ))}
        </div>
        {total.sessions > 0 ? (
          <>
            <div className="rl-sky">
              <h2>
                Por día de la semana <span aria-hidden="true">✦ · ✧</span>
              </h2>
              <div className="rl-switch" role="group" aria-label="Qué medir">
                {Object.entries(metrics).map(([key, label]) => (
                  <button
                    key={key}
                    aria-pressed={key === metric}
                    onClick={() => {
                      setMetric(key);
                      select(null);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="rl-chart" role="group" aria-label="Totales por día de la semana">
                {values.map((v, k) => {
                  const unknown = days[k].sessions > 0 && ((metric === 'minutes' && !v) || (metric === 'pages' && !days[k].known));
                  return (
                    <button
                      key={k}
                      aria-label={names[k] + ', ' + (unknown ? 'sin datos' : v + ' ' + metrics[metric].toLowerCase())}
                      aria-pressed={index === k}
                      onClick={() => select(k)}
                    >
                      <b>{unknown ? '—' : v}</b>
                      <i key={weeks + metric} className={v ? '' : 'rl-empty'} style={{ '--n': k, height: v ? Math.max(4, (v * 88) / max) : 0 }} />
                      <span>{'LMXJVSD'[k]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="rl-note" aria-live="polite">
                {!group?.sessions
                  ? 'Sin lecturas registradas el ' + names[index] + '.'
                  : weeks === 1
                    ? 'El ' + names[index] + ' registraste ' + sesionesTexto(group.sessions) + '.'
                    : 'Leíste ' + group.days + ' de ' + weeks + ' ' + plural + ' · ' + sesionesTexto(group.sessions)}
              </p>
            </div>
            <p className="rl-hint">Toca un día para ver sus lecturas.</p>
            {group?.sessions > 0 && <Lecturas key={weeks + metric + index} group={group} byId={byId} title={plural[0].toUpperCase() + plural.slice(1)} />}
          </>
        ) : (
          <p className="rl-note">Aún no hay lecturas en este periodo. Prueba otro intervalo o registra una lectura.</p>
        )}
        <details>
          <summary>¿Cómo se calcula?</summary>
          {total.sessions > 0 && (
            <p>
              Hay tiempo anotado en {timed} de {sesionesTexto(total.sessions)}. Cada edificio suma un día de la semana en todo el periodo. El guion indica que
              hubo lectura sin datos para esa medida.
            </p>
          )}
          <p>
            Cada fecha cuenta una vez, aunque leas varios libros. Los porcentajes solo se convierten en páginas si conocemos el total del libro. Las sesiones
            sin duración no suman minutos.
          </p>
          {total.converted > 0 && (
            <p>
              El total incluye {total.converted} {total.converted === 1 ? 'página estimada' : 'páginas estimadas'}.
            </p>
          )}
        </details>
      </section>
    </div>
  );
}
