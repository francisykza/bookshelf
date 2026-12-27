import { useConfirmedSave } from '../../components/book/Annotations';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sun, Moon, X } from 'lucide-react';
import { useLibrary } from '../../state/useLibrary';
import { useAtras } from '../../hooks/useAtras';
import { modales } from '../../components/ui/modalesAbiertos';
import { Cover } from '../../components/shelf/BookItem';
import { useLuzBarrio } from '../../components/book/useLuzBarrio';
import { dayKey, parseDay } from '../../domain/dates';
import { percentRead, formatPercent, trackUnit } from '../../domain/books';
import { diasPausa, planRetomado } from '../../domain/pausa';
import { planValido } from '../../domain/planLectura';
import './pausa.css';

function Titulo({ book }) {
  const percent = percentRead(book);
  return (
    <section>
      <div className="pa-cover" aria-hidden="true">
        <Cover book={book} steady />
      </div>
      <div>
        <h2>{book.title}</h2>
        <small>{book.author}</small>
        <meter min="0" max="100" value={percent} aria-label="Progreso" style={{ '--progress': percent + '%' }} />
        <strong>
          {trackUnit(book) === 'pages' ? 'Pág. ' + book.currentPage + ' de ' + book.pageCount + ' · ' : ''}
          {formatPercent(percent)}
          {trackUnit(book) === 'percent' && book.editionType === 'kindle' ? ' · Ebook' : ''}
        </strong>
      </div>
    </section>
  );
}
export default function Pausas({ initial, close, drafts = {}, onChange }) {
  const { state, actions } = useLibrary();
  const luz = useLuzBarrio();
  const [night, toggle] = useState(luz === 'noche');
  const [mode, show] = useState('list'),
    [selected, select] = useState(initial);
  const { status, save, retry } = useConfirmedSave((previous) => state.books.some((b) => b.id === previous.id && !!b.pausedAt !== !!previous.pausedAt));
  const pending = status === 'saving' || status === 'error',
    error = status === 'error';
  const ref = useRef(null);
  const today = dayKey();
  const active = state.books.filter((b) => b.status === 'reading' && !b.pausedAt);
  const paused = state.books.filter((b) => b.status === 'reading' && b.pausedAt).sort((a, b) => String(b.pausedAt).localeCompare(String(a.pausedAt)));
  const book = selected && state.books.find((b) => b.id === selected.id);
  const mark = book && state.settings.readingMarks?.[book.id];
  const plan = book?.pausedAt ? planRetomado(book, today) : book?.readingPlan;
  const back = () => {
    if (pending && !error) return;
    if (initial || pending || (!selected && mode === 'list')) return close();
    if (selected) select(null);
    else show('list');
  };
  useAtras(true, back);
  useLayoutEffect(() => {
    const el = ref.current,
      release = modales.abrir();
    el.showModal();
    return () => {
      el.close();
      release();
    };
  }, []);
  useLayoutEffect(() => {
    ref.current.scrollTop = 0;
    ref.current.querySelector('h1')?.focus({ preventScroll: true });
  }, [mode, selected]);
  const choose = (b) => (
    <article key={b.id}>
      <Titulo book={b} />
      <footer>
        <small>
          {b.pausedAt
            ? diasPausa(b, today)
              ? 'Hace ' + diasPausa(b, today) + (diasPausa(b, today) === 1 ? ' día' : ' días')
              : 'Desde hoy'
            : drafts[b.id]
              ? 'Borrador pendiente'
              : 'En curso'}
        </small>
        <button className="go" disabled={!!drafts[b.id]} onClick={() => select(b)}>
          {b.pausedAt ? 'Retomar ›' : 'Pausar'}
        </button>
      </footer>
    </article>
  );
  const resume = selected?.pausedAt;
  return createPortal(
    <dialog
      className="pa302"
      aria-label="Lecturas en pausa"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className={night ? 'night' : 'day'}>
        <header>
          <span>Mis lecturas</span>
          <h1 tabIndex={-1}>
            {selected ? (resume ? 'Retomar' : 'Pausar') : mode === 'list' ? 'Lecturas' : 'Pausar'}
            <br />
            {!selected && mode === 'list' ? 'en pausa' : 'lectura'}
          </h1>
          <button aria-label={night ? 'Ver de día' : 'Ver de noche'} onClick={() => toggle(!night)}>
            {night ? <Sun /> : <Moon />}
          </button>
          <button aria-label="Cerrar pausas" onClick={() => (!pending || error ? close() : null)}>
            <X />
          </button>
        </header>
        <div>
          {pending ? (
            <article role="status">
              {error ? (
                <>
                  No se pudo guardar en el dispositivo.
                  <button className="go" onClick={retry}>
                    Reintentar
                  </button>
                </>
              ) : (
                'Guardando…'
              )}
            </article>
          ) : selected ? (
            book !== selected ? (
              <article>El libro ha cambiado. Vuelve a abrir la lectura.</article>
            ) : (
              <article>
                <Titulo book={book} />
                {resume && mark && (
                  <aside>
                    <span>¿Por dónde iba?</span>
                    <b>{mark.chapter || mark.position}</b>
                    <em>{mark.note}</em>
                  </aside>
                )}
                <p>
                  {resume
                    ? 'Volverá a tus lecturas en curso. Tu progreso y tu historial se conservarán.'
                    : 'Conservarás tu posición, tus notas y todas tus sesiones.'}
                </p>
                {planValido(plan) && (
                  <p>
                    {resume
                      ? plan.end < today
                        ? 'El plan ya había vencido. Revisa su fecha al volver.'
                        : 'Tu plan se reanuda hasta el ' + parseDay(plan.end).toLocaleDateString('es-ES', { dateStyle: 'long' }) + '.'
                      : plan.end < today
                        ? 'El plan ya ha vencido. Podrás ajustarlo al retomar la lectura.'
                        : 'Tus metas se suspenderán y el plazo se ampliará los días que dure la pausa.'}
                  </p>
                )}
                <button
                  className="go"
                  disabled={!!drafts[book.id]}
                  onClick={() => {
                    save(
                      () => actions.pausa(book),
                      book,
                      () => {
                        onChange?.(book.id, !!book.pausedAt);
                        close();
                      },
                    );
                  }}
                >
                  {resume
                    ? 'Retomar desde ' + (trackUnit(book) === 'pages' ? 'la página ' + book.currentPage : 'el ' + formatPercent(percentRead(book)))
                    : 'Pausar lectura'}
                </button>
              </article>
            )
          ) : mode === 'list' ? (
            paused.length ? (
              paused.map(choose)
            ) : (
              <article>Cuando pauses un libro podrás retomarlo aquí.</article>
            )
          ) : active.length ? (
            active.map(choose)
          ) : (
            <article>No hay lecturas en curso.</article>
          )}
        </div>
        <nav>
          {!pending &&
            (initial || selected || mode === 'add' ? (
              <button onClick={back}>{initial ? 'Cancelar' : '← Volver'}</button>
            ) : (
              active.length > 0 && <button onClick={() => show('add')}>{paused.length ? '＋ Pausar otra lectura' : '＋ Pausar una lectura'}</button>
            ))}
        </nav>
      </div>
    </dialog>,
    document.body,
  );
}
