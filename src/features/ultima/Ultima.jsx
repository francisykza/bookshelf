import { lazy, Suspense, useState, useLayoutEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Moon, Sun, X, ArrowRight, RefreshCw, Sailboat } from 'lucide-react';
import { useLibrary } from '../../state/useLibrary';
import { useAtras } from '../../hooks/useAtras';
import { modales } from '../../components/ui/modalesAbiertos';
import { Cover } from '../../components/shelf/BookItem';
import { ultimaPagina } from '../../domain/ultimaPagina';
import { dayKey, parseDay } from '../../domain/dates';
import { ratingText } from '../../domain/books';
import { esEjemplo } from '../../domain/ejemplos';
import './ultima.css';

const Rumbo = lazy(() => import('./Rumbo'));
const Constelacion = lazy(() => import('../constelacion/Constelacion'));
const Proximas = lazy(() => import('../pisoLab/Proximas'));
const fecha = (d) => parseDay(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
function Hoja({ children, close }) {
  const ref = useRef(null);
  useAtras(true, close);
  useLayoutEffect(() => {
    const el = ref.current,
      release = modales.abrir();
    el.showModal();
    return () => {
      el.close();
      release();
    };
  }, []);
  return createPortal(
    <dialog
      className="ultima301"
      ref={ref}
      aria-label="Mi última página"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </dialog>,
    document.body,
  );
}
export default function Ultima({ book, luz, close, openBook }) {
  const { state } = useLibrary();
  const [night, toggle] = useState(luz === 'noche'),
    [index, select] = useState(0),
    [view, show] = useState('');
  const today = dayKey(),
    log = state.progress.readingLog;
  const info = useMemo(() => ultimaPagina(book, log, today), [book, log, today]);
  const back = () => show('');
  if (!info)
    return (
      <Hoja close={close}>
        <button onClick={close}>Lectura no disponible · Volver</button>
      </Hoja>
    );
  const { start, end, count, minutes, quotes } = info,
    q = quotes.length ? quotes[index % quotes.length] : null;
  const tiempo = minutes >= 60 ? Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + (minutes % 60) + ' min' : '') : minutes && minutes + ' min';
  const sesiones = count === 1 ? 'sesión' : 'sesiones';
  const stats = [
    [book.pageCount, 'páginas'],
    [count, sesiones],
    [tiempo, 'registrados'],
  ].filter(([value]) => value);
  if (view === 'puerto')
    return (
      <Hoja close={back}>
        <Suspense fallback={<button onClick={back}>Preparando el puerto · Volver</button>}>
          <Rumbo titulo={book.title} resumen={[count && count + ' ' + sesiones, tiempo].filter(Boolean).join(' · ')} volver={back} />
        </Suspense>
      </Hoja>
    );
  if (view === 'sky')
    return (
      <Suspense fallback={null}>
        <Constelacion
          sugerido={book.id}
          cerrar={back}
          abrir={openBook}
        />
      </Suspense>
    );
  if (view === 'next')
    return (
      <Suspense fallback={null}>
        <Proximas light={night ? 'noche' : 'dia'} close={back} />
      </Suspense>
    );
  return (
    <Hoja close={close}>
      <div className={night ? 'up-night' : 'up-day'}>
        <header>
          <span>{book.pastReads?.length ? 'Última relectura' : 'Mi diario · Libro leído'}</span>
          <h2>Mi última página</h2>
          <button aria-label={night ? 'Ver de día' : 'Ver de noche'} onClick={() => toggle(!night)}>
            {night ? <Sun /> : <Moon />}
          </button>
          <button aria-label="Cerrar última página" onClick={close}>
            <X />
          </button>
        </header>
        <article>
          <section>
            <div className="up-cover" aria-hidden="true">
              <Cover book={book} steady />
            </div>
            <div>
              <h3>{book.title}</h3>
              {book.author && <small>{book.author}</small>}
              {book.rating > 0 && (
                <div className="up-stars" role="img" aria-label={ratingText(book.rating)} style={{ '--nota': book.rating * 20 + '%' }}>
                  ★★★★★
                </div>
              )}
            </div>
          </section>
          {(start || end) && (
            <div className="up-date">
              {start && (
                <span>
                  {!end && 'Inicio · '}
                  {fecha(start)}
                </span>
              )}
              {start && end && <i />}
              {end && (
                <span>
                  {!start && 'Fin · '}
                  {fecha(end)}
                </span>
              )}
            </div>
          )}
          {!!stats.length && (
            <aside>
              {stats.map(([value, name]) => (
                <div key={name}>
                  <b>{value}</b>
                  <small>{name}</small>
                </div>
              ))}
            </aside>
          )}
          {q && (
            <blockquote>
              <div key={q.id ?? index} aria-live="polite">
                {q.text}
              </div>
              <footer>
                <small>{q.page ? 'Pág. ' + q.page : 'Cita del libro'}</small>
                {quotes.length > 1 && (
                  <button onClick={() => select((index + 1) % quotes.length)}>
                    Otra cita <RefreshCw size={14} />
                  </button>
                )}
              </footer>
            </blockquote>
          )}
          {book.pastReads?.length > 0 && <small className="up-caption">La valoración y las citas son del libro completo.</small>}
        </article>
        <nav>
          <button className="up-puerto" onClick={() => show('puerto')}>
            <Sailboat aria-hidden="true" />
            <div><small>DESPEDIDA CON LIBO Y LÚA</small>Rumbo al puerto ›</div>
          </button>
          {!esEjemplo(book) && (
            <button className="up-star" onClick={() => show('sky')}>
              <span>✦</span>
              <div>
                <small>MI CONSTELACIÓN</small>
                {state.settings.constellation?.slots?.includes(book.id)
                  ? 'Ver mi estrella'
                  : state.settings.constellation?.slots?.filter(Boolean).length === 6
                    ? 'Ver constelación'
                    : 'Elegir una estrella'}{' '}
                ›
              </div>
            </button>
          )}
          <button onClick={() => show('next')}>
            Mis próximas lecturas <ArrowRight size={18} />
          </button>
        </nav>
      </div>
    </Hoja>
  );
}
