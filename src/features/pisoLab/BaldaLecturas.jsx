import { useEffect, useRef, useState } from 'react';
import { Cover } from '../../components/shelf/BookItem';
import { currentBook, formatPercent, percentRead, trackUnit, progressLabel, isComplete, completesReading } from '../../domain/books';
import { dayKey } from '../../domain/dates';
import { buildEntry } from '../../domain/reading';
import { initialReadingOrder, readingChoices } from '../../domain/bookPicker';
import { useLibrary } from '../../state/useLibrary';
import { playUiSound } from '../../audio/uiSounds';
import './baldaLecturas.css';

function posicion(b) {
  return trackUnit(b) === 'pages' ? 'Pág. ' + b.currentPage : formatPercent(percentRead(b));
}

export default function BaldaLecturas({ close, review }) {
  const { state, actions } = useLibrary();
  const { books, settings, progress } = state;
  const current = currentBook(books, settings);
  const [order] = useState(() => initialReadingOrder(books, current?.id));
  const active = readingChoices(books, order);
  const [confirm, setConfirm] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const lock = useRef(false);
  const alive = useRef(false);
  const timer = useRef();
  const cancel = () => {
    if (lock.current) return;
    if (confirm) {
      setConfirm(null);
      setError('');
    } else close();
  };
  useEffect(() => {
    const el = dialog.current;
    alive.current = true;
    el.showModal();
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      el.close();
    };
  }, []);
  useEffect(() => {
    dialog.current.querySelector(confirm ? '.cancelar' : '[aria-pressed=true]')?.focus({ preventScroll: true });
  }, [confirm]);
  const select = (b) => {
    if (lock.current) return;
    lock.current = true;
    setChosen(b.id);
    actions.setSettings({ currentBookId: b.id });
    playUiSound('select');
    timer.current = setTimeout(close, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320);
  };
  // Una confirmación solo sirve para el ciclo y la posición que se mostraron.
  const changed =
    confirm &&
    (current?.id !== confirm.id ||
      current.startedAt !== confirm.startedAt ||
      current.pageCount !== confirm.pageCount ||
      current.title !== confirm.title ||
      trackUnit(current) !== trackUnit(confirm) ||
      percentRead(current) !== percentRead(confirm));
  const finish = () => {
    if (!confirm || changed || lock.current) return;
    const b = current;
    const pages = trackUnit(b) === 'pages';
    const last = isComplete(b);
    const draft = last
      ? null
      : buildEntry(b, progress.readingLog, {
          date: dayKey(),
          mode: pages ? 'page' : 'percent',
          text: String(pages ? b.pageCount : 100),
          declared: true,
          source: 'room',
        });
    if (!last && (!draft.entry || draft.conflict || draft.correction || !completesReading(b, draft.position))) {
      setError(draft.error || 'Revisa el historial de este libro antes de terminarlo.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    // Si la posición ya era la final, guardar solo el cambio de estado antes de abrir la reseña.
    if (last) {
      try {
        if (!actions.guardarHistorial(b, progress.readingLog, { type: 'updateBook', id: b.id, patch: { status: 'read' } })) {
          throw new Error('La lectura ha cambiado');
        }
      } catch {
        lock.current = false;
        setBusy(false);
        setError('No se pudo guardar. Vuelve a intentarlo.');
        return;
      }
      playUiSound('save-success');
      review(b.id);
      return;
    }
    actions.logReading(draft.entry, draft.position, draft.ajuste);
    // Igual que en ReadingEntryForm, esperar a que el estado incluya el cambio antes de escribir.
    setTimeout(() => {
      if (!actions.persistNow()) {
        actions.revertLog(draft.entry.id, b, progress.figures, draft.original, settings.currentBookId);
        lock.current = false;
        setBusy(false);
        setError('No se pudo guardar. Vuelve a intentarlo.');
        return;
      }
      playUiSound('save-success');
      if (alive.current) review(b.id);
    }, 0);
  };
  return (
    <dialog
      ref={dialog}
      className="balda323"
      aria-labelledby="titulo323"
      data-escape-local="open"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          cancel();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) cancel();
      }}
    >
      <div className="papel">
        <header>
          <span>{confirm ? 'REGISTRO DE HOY' : active.length + ' EN CURSO'}</span>
          <h2 id="titulo323">{confirm ? '¿Terminar libro?' : 'Cambiar de libro'}</h2>
          <button className="cerrar" aria-label="Cerrar" disabled={busy} onClick={busy ? undefined : () => close()}>
            ×
          </button>
        </header>
        {confirm ? (
          <div className="confirmar">
            <div className="resumen">
              <div className="tapa">
                <Cover book={confirm} steady />
              </div>
              <div>
                <h3>{confirm.title}</h3>
                {confirm.author}
                <p>{progressLabel(confirm)}</p>
              </div>
            </div>
            <p>
              {isComplete(confirm)
                ? 'Se marcará como leído sin añadir otra sesión.'
                : trackUnit(confirm) === 'pages'
                  ? 'Se registrará hoy el avance hasta la página ' + confirm.pageCount + ' y se marcará como leído.'
                  : 'Se registrará hoy el avance hasta el 100 % y se marcará como leído.'}
            </p>
            {!busy && (changed || error) && <p role="alert">{changed ? 'Esta lectura ha cambiado. Vuelve a elegir el libro.' : error}</p>}
            <div className="acciones">
              <button className="cancelar" disabled={busy} onClick={cancel}>
                Cancelar
              </button>
              <button className="fin" disabled={busy || changed} onClick={finish}>
                {busy ? 'Guardando…' : 'Sí, terminar'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="libros">
              {active.map((b) => (
                <button
                  key={b.id}
                  className="libro"
                  aria-label={b.title + ' · ' + (b.author || '') + ' · ' + posicion(b)}
                  aria-pressed={b.id === (chosen ?? current?.id)}
                  data-elegido={chosen === b.id || undefined}
                  onClick={() => select(b)}
                >
                  <span className="hueco">
                    <span className="tapa">
                      <Cover book={b} steady />
                    </span>
                  </span>
                  <b>{b.title}</b>
                  <strong>{posicion(b)}</strong>
                  <i>
                    <span style={{ width: percentRead(b) + '%' }} />
                  </i>
                </button>
              ))}
            </div>
            {current ? (
              <footer>
                <div>
                  Lectura actual<b>{current.title}</b>
                </div>
                <button
                  className="fin"
                  onClick={() => {
                    if (!lock.current) setConfirm(current);
                  }}
                >
                  Terminar libro
                </button>
              </footer>
            ) : (
              <p>No hay lecturas en curso.</p>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
