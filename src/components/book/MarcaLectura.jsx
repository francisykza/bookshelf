import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bookmark, Lock, Moon, Sun, X, Library } from 'lucide-react';
import { useAtras } from '../../hooks/useAtras';
import { useLibrary } from '../../state/useLibrary';
import { modales } from '../ui/modalesAbiertos';
import { Cover } from '../shelf/BookItem';
import { dayKey, parseDay } from '../../domain/dates';
import { formatPercent, percentRead, progressLabel, trackUnit } from '../../domain/books';
import { useConfirmedSave } from './Annotations';
import { useLuzBarrio } from './useLuzBarrio';
import './marcaLectura.css';

function Book({ book }) {
  const pct = percentRead(book);
  return (
    <>
      <span className="cover" aria-hidden="true">
        <Cover book={book} steady />
      </span>
      <span className="meta">
        <strong>{book.title}</strong>
        <small>{book.author}</small>
        <span className="track">
          <span style={{ width: pct + '%' }} />
        </span>
        <span className="row">
          <span>{progressLabel(book)}</span>
          {trackUnit(book) !== 'percent' && formatPercent(pct)}
        </span>
      </span>
    </>
  );
}

function Marker({ initial, close, edit }) {
  const { state, actions } = useLibrary();
  const books = state.books.filter((b) => b.status === 'reading' && !b.pausedAt);
  const [id, select] = useState(initial);
  const book = books.find((b) => b.id === id);
  const marks = state.settings.readingMarks || {};
  const mark = marks[id];
  const [drafts, setDrafts] = useState(() => edit ? { [initial]: { chapter: mark?.chapter || '', note: mark?.note || '' } } : {});
  const draft = drafts[id];
  const [picker, pick] = useState(false);
  const [confirm, setConfirm] = useState('');
  const luz = useLuzBarrio();
  const [night, toggle] = useState(luz === 'noche');
  const ref = useRef(null);
  const { status, setStatus, save, retry } = useConfirmedSave((expected) => state.settings.readingMarks === expected);
  const busy = status === 'saving';
  function discard() {
    const next = { ...drafts };
    delete next[id];
    setDrafts(next);
  }
  const editing = Boolean(draft);
  function back() {
    if (busy) return;
    if (confirm) return setConfirm('');
    if (picker) return pick(false);
    if (Object.keys(drafts).length) return setConfirm('exit');
    close();
  }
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
  useLayoutEffect(() => {
    ref.current.scrollTop = 0;
    ref.current.querySelector('h1')?.focus({ preventScroll: true });
  }, [id, picker, confirm, editing]);
  function persist(remove) {
    const next = { ...marks };
    if (remove) delete next[id];
    else next[id] = { chapter: draft.chapter.trim(), note: draft.note.trim(), position: progressLabel(book), at: dayKey() };
    save(
      () => actions.setSettings({ readingMarks: next }),
      next,
      () => {
        discard();
        setConfirm('');
      },
    );
  }
  const change = (patch) => setDrafts({ ...drafts, [id]: { ...draft, ...patch } });
  return createPortal(
    <dialog
      className={'marca-lectura' + (night ? ' dark' : '')}
      ref={ref}
      aria-labelledby="marca-heading"
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <header>
        <b>Mi marcapáginas</b>
        <h1 tabIndex={-1} id="marca-heading">
          {picker ? 'Mis lecturas' : '¿Por dónde iba?'}
        </h1>
        <button className="mluz" aria-label={night ? 'Ver de día' : 'Ver de noche'} onClick={() => toggle(!night)}>
          {night ? <Sun /> : <Moon />}
        </button>
        <button className="mcerrar" aria-label="Cerrar marcapáginas" onClick={back}>
          <X />
        </button>
      </header>
      <section key={id}>
        {picker ? (
          <div className="picker">
            {books.map((b) => (
              <button
                key={b.id}
                className="book"
                onClick={() => {
                  select(b.id);
                  pick(false);
                  setStatus('idle');
                }}
              >
                <Book book={b} />
                {drafts[b.id] ? 'Borrador' : marks[b.id] ? <Bookmark /> : null}
              </button>
            ))}
            <button className="action center" onClick={back}>
              Volver
            </button>
          </div>
        ) : (
          <>
            {book && (
              <div className="book">
                <Book book={book} />
              </div>
            )}
            {status === 'error' ? (
              <div role="alert">
                No se pudo guardar en el dispositivo.
                <button className="primary" onClick={retry}>
                  Reintentar
                </button>
              </div>
            ) : confirm ? (
              <>
                <p>{confirm === 'exit' ? '¿Cerrar y descartar los borradores sin guardar?' : '¿Eliminar este marcapáginas?'}</p>
                <button className="primary" disabled={busy} onClick={() => (confirm === 'exit' ? close() : persist(true))}>
                  {confirm === 'exit' ? 'Descartar borradores' : 'Eliminar'}
                </button>
                <button className="action center" onClick={back}>
                  Volver
                </button>
              </>
            ) : !book ? (
              <p>Esta lectura ya no está activa.</p>
            ) : draft ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  persist(false);
                }}
              >
                <label>
                  Capítulo (opcional)
                  <input maxLength={60} value={draft.chapter} onChange={(e) => change({ chapter: e.target.value })} placeholder="Capítulo 8 · La llegada" />
                </label>
                <label>
                  Nota para volver (opcional)
                  <textarea
                    maxLength={280}
                    value={draft.note}
                    onChange={(e) => change({ note: e.target.value })}
                    placeholder="¿Qué quieres recordar al retomar el libro?"
                  />
                </label>
                <div className="row">
                  <small>{progressLabel(book)}</small>
                  <small>{draft.note.length} / 280</small>
                </div>
                <button className="primary" disabled={busy}>
                  <Bookmark />
                  Guardar marcapáginas
                </button>
                <button type="button" className="action center" disabled={busy} onClick={discard}>
                  Cancelar
                </button>
              </form>
            ) : (
              <>
                <article>
                  <span aria-hidden="true" className="marca-ribbon">
                    ✦
                  </span>
                  <div className="cap">Al cerrar el libro</div>
                  <h3>{mark?.chapter || mark?.position || 'Tu próxima página'}</h3>
                  <div className="lined">{mark ? mark.note : 'Guarda dónde te quedaste y deja una pista para tu próxima lectura.'}</div>
                  {mark && (
                    <div className="row pin">
                      <span>{mark.position}</span>
                      <span>
                        {mark.at === dayKey() ? 'Hoy' : parseDay(mark.at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  )}
                </article>
                <button
                  className="primary"
                  onClick={() => {
                    setStatus('idle');
                    change({ chapter: mark?.chapter || '', note: mark?.note || '' });
                  }}
                >
                  <Bookmark />
                  {mark ? 'Actualizar' : 'Crear'} marcapáginas
                </button>
                {status === 'saved' && <p role="status">{mark ? 'Marcapáginas guardado' : 'Marcapáginas eliminado'}</p>}
              </>
            )}
            <small className="under">
              <Lock />
              Solo para ti · No cambia el progreso
            </small>
            {!busy && !confirm && status !== 'error' && (
              <>
                {books.length > 1 && (
                  <button className="action center" onClick={() => pick(true)}>
                    <Library />
                    Cambiar de libro
                  </button>
                )}
                {mark && !draft && (
                  <button className="center borrar" onClick={() => setConfirm('delete')}>
                    Eliminar marcapáginas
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

export function MarcaLectura({ book, compact, children }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {children ? <button type="button" className="balance-mark" onClick={() => setOpen(true)}>{children}</button> :
      <button type="button" className={'marca-link' + (compact ? ' compact' : '')} onClick={() => setOpen(true)}>
        <Bookmark size={18} />
        ¿Por dónde iba?
      </button>}
      {open && <Marker edit={Boolean(children)} initial={book.id} close={() => setOpen(false)} />}
    </>
  );
}
