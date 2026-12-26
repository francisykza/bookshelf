import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Bookmark, CalendarDays, ChevronRight, Moon, Sun, X } from 'lucide-react';
import { useAtras } from '../../hooks/useAtras';
import { modales } from '../ui/modalesAbiertos';
import { Cover } from '../shelf/BookItem';
import { dayKey, parseDay } from '../../domain/dates';
import { fmtNum, formatPercent, percentRead } from '../../domain/books';
import { equivalentePagina, planValido, repartoPlan, nuevoPlan, fechaPlan } from '../../domain/planLectura';
import './planLectura.css';
import { TiempoLectura } from './TiempoLectura';

const names = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const label = (key) => parseDay(key).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
const targetText = (value, pct) => (pct ? 'Hasta el ' + formatPercent(value / 10) : 'Hasta la página ' + value);
const amountText = (value, pct) => (pct ? fmtNum(value / 10) + ' pp' : value + ' pág.');

export function Velero() {
  return (
    <svg className="pl-boat" aria-hidden="true" viewBox="0 0 100 90">
      <g fill="#ffda82">
        <path d="M47 6L17 54 47 49Z" />
        <path d="M51 15L86 53 51 49Z" fill="#fff3cd" />
        <path d="M4 54L92 58 73 72H23Z" fill="#e9a14b" />
        <path d="M4 54L63 57 23 72Z" fill="#fff1ba" />
        <path d="M48 4L24 0 29 6 22 10 48 9Z" fill="#ef754e" />
        <path d="M14 76H86L69 78H23ZM37 82H72L63 84H43Z" />
      </g>
    </svg>
  );
}

function Editor({ book, saved, save, today, luz, close }) {
  const ref = useRef(null);
  const [night, setNight] = useState(luz === 'noche');
  const [end, setEnd] = useState(saved?.end ?? fechaPlan(today, 14));
  const [days, setDays] = useState(saved?.days ?? [true, false, true, false, true, true, true]);
  const [confirm, setConfirm] = useState(false);
  const changed = !saved || saved.end !== end || days.some((v, i) => v !== saved.days[i]);
  const plan = changed ? nuevoPlan(book, end, days, today) : saved;
  const { rows, percent, error, total, current, completed } = repartoPlan(book, plan, today);
  const first = rows[0];
  const pct = percentRead(book);
  const [timing, setTiming] = useState(false);
  const timeButton = useRef(null);
  const scroll = useRef(null);
  useLayoutEffect(() => {
    if (timing) {
      ref.current.scrollTop = 0;
      ref.current.querySelector('h1').focus({ preventScroll: true });
    } else if (scroll.current !== null) {
      timeButton.current?.focus({ preventScroll: true });
      ref.current.scrollTop = scroll.current;
    }
  }, [timing]);
  const back = () => (timing ? setTiming(false) : confirm ? setConfirm(false) : close());
  useAtras(true, back);
  useLayoutEffect(() => {
    const d = ref.current,
      release = modales.abrir();
    d.showModal();
    return () => {
      d.close();
      release();
    };
  }, []);
  return createPortal(
    <dialog
      className={'plan-lector' + (night ? ' dark' : '') + (timing ? ' tl-view' : '')}
      ref={ref}
      aria-labelledby="plan-title"
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
    >
      <header>
        <b>{timing ? 'Mi plan de lectura' : 'Ficha del libro'}</b>
        <h1 id="plan-title" tabIndex={-1}>
          {timing ? (
            <>
              ¿Cuánto
              <br />
              me queda?
            </>
          ) : (
            <>
              Mi plan
              <br />
              de lectura
            </>
          )}
        </h1>
        <button className="pl-theme" aria-label={night ? 'Ver de día' : 'Ver de noche'} onClick={() => setNight(!night)}>
          {night ? <Sun /> : <Moon />}
        </button>
        <button className="pl-close" aria-label={timing ? 'Volver al plan' : 'Cerrar plan'} onClick={timing ? back : close}>
          <X />
        </button>
      </header>
      <section>
        <div className="pl-book">
          <div className="pl-cover" aria-hidden="true">
            <Cover book={book} />
          </div>
          <div>
            <h2>{book.title}</h2>
            <p>
              {book.author}
              {!percent && ' · ' + current + ' de ' + total + ' páginas'}
            </p>
            <div className="pl-track">
              <div style={{ width: pct + '%' }} />
            </div>
            <div className="pl-row">
              <span>Quedan {percent ? formatPercent((total - current) / 10) : amountText(total - current, false)}</span>
              <span>{formatPercent(pct)}</span>
            </div>
          </div>
        </div>
        {timing ? (
          <>
            <TiempoLectura
              book={book}
              today={today}
              current={current}
              total={total}
              percent={percent}
              goal={first?.date === today ? first.target : null}
              completed={completed}
              preview={changed}
            />
            <button className="tl-link" onClick={back}>
              Volver a mi plan
            </button>
          </>
        ) : (
          <>
            <div className="pl-when">
              <label htmlFor="plan-end">Terminar el</label>
              <input
                id="plan-end"
                className="pl-date"
                type="date"
                min={today}
                max={fechaPlan(today, 365)}
                value={end}
                required
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
            <nav aria-label="Plazo desde hoy">
              {[7, 14, 30].map((n) => (
                <button key={n} aria-pressed={end === fechaPlan(today, n)} onClick={() => setEnd(fechaPlan(today, n))}>
                  {n} días
                </button>
              ))}
            </nav>
            <div className="pl-row">
              <h3>Mis días de lectura</h3>
              <button className="pl-tools" disabled={days.every(Boolean)} onClick={() => setDays(days.map(() => true))}>
                Todos los días
              </button>
            </div>
            <div className="pl-days" role="group" aria-label="Días de lectura">
              {names.map((name, i) => (
                <button key={name} aria-label={name} aria-pressed={days[i]} onClick={() => setDays(days.map((v, k) => (k === i ? !v : v)))}>
                  {'LMXJVSD'[i]}
                </button>
              ))}
            </div>
            <div className="pl-result" aria-live="polite">
              {error ? (
                <div className="pl-info">
                  <span className="pl-cap">Ajusta tu plan</span>
                  <p>{error}</p>
                </div>
              ) : (
                <div className="pl-info" key={end + days.join('') + current}>
                  <div className="pl-cap">
                    {first.date === today ? 'Hoy' : 'Próxima lectura'} · {label(first.date)}
                  </div>
                  <strong>{targetText(first.target, percent)}</strong>
                  {!percent && <div className="pl-ebook">En ebook · {equivalentePagina(first.target, total)}</div>}
                  <p>
                    {amountText(first.amount, percent)} {first.date === today ? 'para hoy' : 'en la próxima sesión'}
                    <br />
                    {rows.length} {rows.length === 1 ? 'sesión' : 'sesiones'} · Fin el {label(rows.at(-1).date)}
                  </p>
                  <Velero />
                </div>
              )}
            </div>
            {completed && <p>Ya has cumplido la meta de hoy.</p>}
            {percent && <p>pp = puntos porcentuales de avance.</p>}
            {!error && (
              <details>
                <summary>Ver el plan por días</summary>
                <div className="pl-route" key={end + days.join('')}>
                  {rows.map((r) => (
                    <div className="pl-row" key={r.date}>
                      <span>{r.date === today ? 'Hoy' : label(r.date)}</span>
                      <span>+{amountText(r.amount, percent)}</span>
                      <b>
                        {percent ? formatPercent(r.target / 10) : 'Hasta la ' + r.target}
                        {!percent && <small>{equivalentePagina(r.target, total)}</small>}
                      </b>
                    </div>
                  ))}
                </div>
              </details>
            )}
            {!error && !confirm && (
              <button
                className="tl-link"
                ref={timeButton}
                onClick={() => {
                  scroll.current = ref.current.scrollTop;
                  setTiming(true);
                }}
              >
                <Clock />
                ¿Cuánto me queda?
              </button>
            )}
            {confirm ? (
              <div className="pl-confirm">
                <p>¿Quitar el plan? Se conservarán el progreso y el historial.</p>
                <button
                  className="pl-primary"
                  onClick={() => {
                    save(null);
                    close();
                  }}
                >
                  Sí, quitar el plan
                </button>
                <button onClick={() => setConfirm(false)}>Cancelar</button>
              </div>
            ) : (
              <>
                <button
                  className="pl-primary"
                  disabled={!!error}
                  onClick={() => {
                    if (changed) save(plan);
                    close();
                  }}
                >
                  <Bookmark />
                  {changed ? 'Guardar plan' : 'Listo'}
                </button>
                {saved && (
                  <button className="pl-remove" onClick={() => setConfirm(true)}>
                    Quitar plan
                  </button>
                )}
              </>
            )}
          </>
        )}
      </section>
    </dialog>,
    document.body,
  );
}

export function PlanLectura({ book, luz, save, shortcut }) {
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState(() => dayKey());
  useEffect(() => {
    const refresh = () => setToday(dayKey());
    const timer = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const saved = planValido(book.readingPlan) ? book.readingPlan : null;
  const route = saved && repartoPlan(book, saved, today);
  const first = route?.rows[0];
  return (
    <>
      <button
        type="button"
        className={shortcut ? 'al-plan' : 'pl-entry'}
        aria-haspopup="dialog"
        onClick={() => {
          setToday(dayKey());
          setOpen(true);
        }}
      >
        {shortcut ?? (
          <>
            <CalendarDays />
            <span>
              Mi plan de lectura
              {saved && (
                <small>
                  {route.error
                    ? 'Revisar fecha y días'
                    : (route.completed ? 'Meta de hoy cumplida · ' : '') +
                      (first.date === today ? 'Hoy' : label(first.date)) +
                      ' · ' +
                      targetText(first.target, route.percent) +
                      (route.percent ? '' : ' · ' + equivalentePagina(first.target, route.total))}
                </small>
              )}
            </span>
            <ChevronRight />
          </>
        )}
      </button>
      {open && <Editor book={book} saved={saved} save={save} today={today} luz={luz} close={() => setOpen(false)} />}
    </>
  );
}
