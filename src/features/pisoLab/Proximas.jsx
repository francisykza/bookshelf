import { useLayoutEffect, useState, useRef, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Moon, Sun, ArrowUp, ArrowDown, Plus, LockKeyhole, BookOpen, ChevronRight, X, Search, Undo2 } from 'lucide-react';
import { useLibrary } from '../../state/useLibrary';
import { useAtras } from '../../hooks/useAtras';
import { modales } from '../../components/ui/modalesAbiertos';
import { Cover } from '../../components/shelf/BookItem';
import { normalize } from '../../domain/bookPicker';
import { withStatus } from '../../domain/books';
import { proximas } from '../../domain/proximas';
import './proximas.css';

function Tapa({ book }) {
  return (
    <span className="pr-tapa" aria-hidden="true">
      <Cover book={book} steady />
    </span>
  );
}
function datos(book) {
  return [book.author, book.pageCount ? book.pageCount + ' pág.' : null].filter(Boolean).join(' · ');
}

function Balda({ queue, open }) {
  const ref = useRef(null),
    previous = useRef(new Map());
  useLayoutEffect(() => {
    const poses = new Map();
    for (const node of ref.current.querySelectorAll('[data-id]')) {
      const id = node.dataset.id,
        x = node.offsetLeft;
      poses.set(id, x);
      const dx = previous.current.get(id) - x;
      if (dx && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        node.animate([{ transform: 'translateX(' + dx + 'px)' }, { transform: 'translateX(0)' }], { duration: 380, easing: 'ease-out' });
    }
    previous.current = poses;
  }, [queue]);
  return (
    <section className="pr-shelf" ref={ref} aria-label="Balda de próximas lecturas">
      {[0, 1, 2].map((k) => {
        const b = queue[k];
        return b ? (
          <button key={'book-' + b.id} data-id={b.id} aria-label={'Ver ' + b.title} onClick={() => open('start', b.id)}>
            <Tapa book={b} />
            {k === 0 && <span className="tag">Primero</span>}
          </button>
        ) : (
          <button className="empty" key={'slot' + k} onClick={() => open('add')}>
            <Plus />
            Añadir
          </button>
        );
      })}
    </section>
  );
}
export default function Proximas({ light, close }) {
  const { state, actions } = useLibrary();
  const { books, settings } = state,
    ids = settings.nextReadingIds;
  const queue = useMemo(() => proximas(books, ids), [books, ids]);
  const [night, shade] = useState(light === 'noche'),
    [view, show] = useState(''),
    [query, search] = useState(''),
    [limit, more] = useState(15),
    [notice, notify] = useState(null),
    [selected, choose] = useState(null),
    [error, fail] = useState(false);
  const ref = useRef(null);
  const book = queue.find((b) => b.id === selected);
  function open(v, id) {
    choose(id);
    search('');
    more(15);
    show(v);
  }
  const back = () => (view ? open('') : close());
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
    ref.current.querySelector('h1').focus({ preventScroll: true });
  }, [view]);
  useEffect(() => {
    if (!notice || ids !== notice.after) return;
    const timer = setTimeout(() => fail(!actions.persistNow()), 0);
    return () => clearTimeout(timer);
  }, [notice, ids, actions]);
  const results = useMemo(() => {
    if (view !== 'add') return [];
    const q = normalize(query);
    return books.filter((b) => b.status === 'want' && !queue.includes(b) && normalize(b.title + ' ' + (b.author || '')).includes(q));
  }, [books, queue, view, query]);
  function change(next, msg, from, to) {
    const after = next.map((b) => b.id);
    actions.proximas({ previous: ids, ids: after, from, to, current: to?.id });
    notify({ msg, after, undo: { previous: after, ids: queue.map((b) => b.id), from: to, to: from, current: settings.currentBookId } });
    open('');
  }
  function swap(k, d) {
    const next = queue.slice();
    [next[k], next[k + d]] = [next[k + d], next[k]];
    change(next, 'Orden actualizado');
  }
  const undo = notice?.undo;
  const canUndo =
    undo &&
    ids === undo.previous &&
    queue.length === undo.previous.length &&
    (!undo.from || (books.includes(undo.from) && settings.currentBookId === undo.from.id));
  function revert() {
    actions.proximas(undo);
    notify({ msg: 'Cambio deshecho', after: undo.ids });
  }
  return createPortal(
    <dialog
      className={'proximas' + (night ? ' night' : '')}
      ref={ref}
      aria-labelledby="pr-title"
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <header>
        <span className="eyebrow">Mi biblioteca · Pendientes</span>
        <h1 tabIndex={-1} id="pr-title">
          {view === 'add' ? (
            'Elegir un libro'
          ) : view === 'start' ? (
            'Empezar a leer'
          ) : (
            <>
              Mis próximas
              <br />
              lecturas
            </>
          )}
        </h1>
        <button className="light" aria-label={night ? 'Ver de día' : 'Ver de noche'} onClick={() => shade(!night)}>
          {night ? <Sun /> : <Moon />}
        </button>
        <button aria-label="Cerrar lista" onClick={close}>
          <X />
        </button>
      </header>
      {error && (
        <div role="alert" className="notice">
          No se pudo guardar en el dispositivo.<button onClick={() => fail(!actions.persistNow())}>Reintentar</button>
        </div>
      )}
      {view ? (
        <section className="inner">
          {view === 'add' ? (
            <>
              <button className="back" onClick={() => open('')}>
                ‹ Volver a mi lista
              </button>
              <div className="search">
                <Search />
                <input
                  placeholder="Buscar título o autor"
                  aria-label="Buscar título o autor"
                  value={query}
                  onChange={(e) => {
                    search(e.target.value);
                    more(15);
                  }}
                />
              </div>
              {results.slice(0, limit).map((b) => (
                <button key={b.id} className="pr-result" onClick={() => change([...queue, b], 'Libro añadido')} disabled={queue.length === 3}>
                  <Tapa book={b} />
                  <span>
                    <b>{b.title}</b>
                    <small>{datos(b)}</small>
                  </span>
                  <Plus />
                </button>
              ))}
              {results.length > limit && (
                <button className="add" onClick={() => more(limit + 15)}>
                  Ver más
                </button>
              )}
              {!results.length && <p>{query ? 'No hay pendientes que coincidan.' : 'No quedan más libros pendientes para añadir.'}</p>}
            </>
          ) : book ? (
            <div className="confirm">
              <Tapa book={book} />
              <h2>{book.title}</h2>
              <p>{datos(book)}</p>
              <p>Pasará a «Leyendo» y aparecerá en el botón de tu piso. Las demás lecturas seguirán abiertas.</p>
              <button
                className="primary"
                onClick={() =>
                  change(
                    queue.filter((b) => b !== book),
                    'Ahora lees «' + book.title + '»',
                    book,
                    withStatus(book, 'reading'),
                  )
                }
              >
                <BookOpen />
                Confirmar lectura
              </button>
              <button className="back" onClick={() => open('')}>
                Cancelar
              </button>
            </div>
          ) : (
            <button className="back" onClick={() => open('')}>
              Volver a la lista
            </button>
          )}
        </section>
      ) : (
        <>
          <Balda queue={queue} open={open} />
          <section className="content">
            <div className="line">
              <h2>Orden de lectura</h2>
              <strong>{queue.length} / 3</strong>
            </div>
            {queue.map((b, k) => (
              <article key={b.id}>
                <button className="pr-book" onClick={() => open('start', b.id)}>
                  <em>{k + 1}</em>
                  <span>
                    <b>{b.title}</b>
                    <small>{datos(b)}</small>
                  </span>
                </button>
                <button aria-label={'Subir ' + b.title} disabled={!k} onClick={() => swap(k, -1)}>
                  <ArrowUp />
                </button>
                <button aria-label={'Bajar ' + b.title} disabled={k === queue.length - 1} onClick={() => swap(k, 1)}>
                  <ArrowDown />
                </button>
                <button
                  aria-label={'Quitar ' + b.title}
                  onClick={() =>
                    change(
                      queue.filter((x) => x !== b),
                      'Sigue en Pendientes',
                    )
                  }
                >
                  <X />
                </button>
              </article>
            ))}
            {!queue.length && <p>Elige hasta tres libros de tus pendientes.</p>}
            {queue.length < 3 && (
              <button className="add" onClick={() => open('add')}>
                <Plus />
                Añadir de Pendientes
              </button>
            )}
            {notice && ids === notice.after && (
              <div className="notice" role="status">
                <span>{notice.msg}</span>
                {canUndo && (
                  <button onClick={revert}>
                    <Undo2 />
                    Deshacer
                  </button>
                )}
              </div>
            )}
            {!!queue.length && (
              <button className="primary" onClick={() => open('start', queue[0].id)}>
                <BookOpen />
                Empezar el primero
                <ChevronRight />
              </button>
            )}
            <p className="privacy">
              <LockKeyhole />
              Lista privada · Tu perfil no cambia al ordenarla
            </p>
          </section>
        </>
      )}
    </dialog>,
    document.body,
  );
}
