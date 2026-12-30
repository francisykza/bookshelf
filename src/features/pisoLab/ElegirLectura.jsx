import { useLayoutEffect, useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Cover } from '../../components/shelf/BookItem';
import { modales } from '../../components/ui/modalesAbiertos';
import { withStatus } from '../../domain/books';
import { useLibrary } from '../../state/useLibrary';
import './elegirLectura.css';

const puesto = ['Primero', 'Segundo', 'Tercero'];

export function ElegirLectura({ queue, close, all, started }) {
  const { state, actions } = useLibrary();
  const [id, select] = useState(queue[0]?.id);
  const [error, fail] = useState('');
  const ref = useRef(null);
  const lock = useRef(false);
  const index = queue.findIndex((b) => b.id === id);
  const book = queue[index];
  useLayoutEffect(() => {
    const dialog = ref.current,
      release = modales.abrir();
    dialog.showModal();
    dialog.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      release();
    };
  }, []);
  function start() {
    if (lock.current || !book) return;
    const to = withStatus(book, 'reading');
    const ids = queue.filter((b) => b !== book).map((b) => b.id);
    lock.current = true;
    try {
      if (!actions.guardarProximas({ previous: state.settings.nextReadingIds, ids, from: book, to, current: id })) {
        fail('La lista ha cambiado. Vuelve a elegir.');
        lock.current = false;
        return;
      }
    } catch {
      lock.current = false;
      fail('No se pudo guardar. Vuelve a intentarlo.');
      return;
    }
    started({ previous: ids, ids: queue.map((b) => b.id), from: to, to: book, current: state.settings.currentBookId });
  }
  return createPortal(
    <dialog
      className="elegir324"
      aria-labelledby="titulo324"
      data-escape-local="open"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      }}
    >
      <header>
        <span>Mis próximas lecturas</span>
        <h1 id="titulo324">¿Cuál empiezas?</h1>
        <button className="cerrar" aria-label="Cerrar" onClick={close}>
          ×
        </button>
      </header>
      {!!queue.length && (
        <div className="libros">
          {queue.map((b) => (
            <button
              type="button"
              className="libro"
              key={b.id}
              aria-label={[b.title, b.author].filter(Boolean).join(' · ')}
              aria-pressed={id === b.id}
              onClick={() => {
                select(b.id);
                fail('');
              }}
            >
              <span className="tapa">
                <Cover book={b} steady />
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="detalle" aria-live="polite">
        {book ? (
          <>
            <span>{puesto[index]} en tu lista</span>
            <h2>{book.title}</h2>
            <p>{[book.author, book.pageCount ? book.pageCount + ' pág.' : book.trackBy === 'percent' ? 'Por porcentaje' : null].filter(Boolean).join(' · ')}</p>
          </>
        ) : (
          <p>{queue.length ? 'Elige una portada' : 'Ya no quedan libros en tu lista.'}</p>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {book && (
        <button className="empezar" onClick={start}>
          Empezar a leer
        </button>
      )}
      <button className="todos" onClick={all}>
        Ver todos mis pendientes ›
      </button>
    </dialog>,
    document.body,
  );
}

export function DeshacerInicio({ undo, clear }) {
  const { actions } = useLibrary();
  const [error, fail] = useState(false);
  const [focused, focus] = useState(false);
  useEffect(() => {
    if (error || focused) return;
    const timer = setTimeout(() => clear(null), 10000);
    return () => clearTimeout(timer);
  }, [error, focused, clear]);
  function revert() {
    try {
      if (!actions.guardarProximas(undo)) {
        clear(null);
        return;
      }
    } catch {
      fail(true);
      return;
    }
    clear(null);
  }
  return (
    <div className="aviso324" role="status" data-error={error || undefined}>
      <span>{error ? 'No se pudo guardar. Reintenta.' : 'En curso · ' + undo.from.title}</span>
      <button onFocus={() => focus(true)} onBlur={() => focus(false)} onClick={revert}>
        Deshacer
      </button>
    </div>
  );
}
