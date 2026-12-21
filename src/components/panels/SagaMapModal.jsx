import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { X, ArrowUp, ArrowDown } from 'lucide-react';
import { newId } from '../../domain/books';
import { normalizeBib } from '../../domain/bookMatch';
import { progressParts } from '../../domain/roomSurfaces';
import { PRESET_SAGAS, customSaga, sagaList, sagaIndex, sagaRoute } from '../../domain/sagas';
import { useLibrary } from '../../state/useLibrary';
import { useAtras } from '../../hooks/useAtras';
import { modales } from '../ui/modalesAbiertos';
import { Cover } from '../shelf/BookItem';
import { AddBookCard } from '../shelf/AddBookCard';
import './misSagas.css';

function Portada({ book }) {
  return (
    <span className="sg-cover" aria-hidden="true">
      {book ? <Cover book={book} reuse /> : '+'}
    </span>
  );
}
function Tarjeta({ item, abrir, i }) {
  const { saga, route, current, reading, done, complete } = item;
  const book = current?.book;
  const progress = reading ? progressParts(book) : null;
  const tag = reading
    ? (current.read ? 'RELEYENDO' : 'LEYENDO') + (progress.fraction != null ? ' · ' + Math.round(progress.fraction * 100) + ' %' : '')
    : complete
      ? '✓ COMPLETADA'
      : current.book
        ? 'SIGUIENTE LIBRO'
        : done
          ? 'TE FALTA'
          : 'POR EMPEZAR';
  const cover = book ?? (complete ? route[0].book : { title: current.entry.title, author: saga.author, cover: '' });
  return (
    <button className={'card' + (reading ? ' featured' : '')} style={{ '--n': Math.min(i, 5) }} onClick={abrir}>
      <Portada book={cover} />
      <span className="info">
        <small>{tag}</small>
        <strong>{saga.name}</strong>
        <span className="subtitle">{current?.entry.title ?? saga.author}</span>
        <span className="bar" aria-hidden="true">
          {route.map((s, k) => (
            <i key={k} className={s.read ? 'read' : s === current && reading ? 'now' : ''} style={{ '--pct': (progress?.fraction ?? 0) * 100 + '%' }} />
          ))}
        </span>
        <small>
          {done} de {route.length} {done === 1 ? 'leído' : 'leídos'}
        </small>
      </span>
      <span className="arrow" aria-hidden="true">
        ›
      </span>
    </button>
  );
}
function Ruta({ item, editar, registrar, buscar, abrir }) {
  const { route, done, saga } = item;
  return (
    <section className="route">
      <div className="summary">
        <b>Orden de lectura</b>
        <span>
          {done} de {route.length} {done === 1 ? 'leído' : 'leídos'}
        </span>
      </div>
      {route.map(({ entry, book, read, state }, n) => {
        const reading = book?.status === 'reading';
        const active = state === 'now';
        const progress = reading ? progressParts(book) : null;
        const tag = reading ? (read ? 'RELEYENDO' : 'LEYENDO') : read ? 'LEÍDO' : !book ? 'TE FALTA' : active ? 'SIGUIENTE' : 'PENDIENTE';
        return (
          <div key={n} className={'row' + (active ? ' active' : '') + (!book ? ' missing' : '')} style={{ '--n': Math.min(n, 6) }}>
            <span className={'pin' + (read ? ' done' : '')}>{read ? '✓' : entry.label ? '✦' : entry.n}</span>
            {book ? (
              <button aria-label={'Abrir ' + entry.title} onClick={() => abrir(book)}>
                <Portada book={book} />
              </button>
            ) : (
              <Portada />
            )}
            <div className="info">
              <small>
                {entry.label?.toUpperCase() ?? 'VOL. ' + entry.n} · {tag}
              </small>
              {book ? (
                <button className="titulo" onClick={() => abrir(book)}>
                  {entry.title}
                </button>
              ) : (
                <h2>{entry.title}</h2>
              )}
              {reading && (
                <p>
                  {progress.main} {progress.secondary}
                </p>
              )}
              {!book ? (
                <button onClick={() => buscar(entry.title)}>
                  <span aria-hidden="true">＋ </span>Buscar libro
                </button>
              ) : reading || active ? (
                <button className="cta" onClick={() => registrar(book.id)}>
                  Registrar lectura
                </button>
              ) : (
                !read && <p>En tu biblioteca</p>
              )}
            </div>
          </div>
        );
      })}
      {saga.custom && (
        <button className="action" onClick={editar}>
          Editar saga
        </button>
      )}
    </section>
  );
}

function Editor({ saga, books, guardar, borrar, cancelar }) {
  const [name, nombre] = useState(saga?.name ?? '');
  const [author, autor] = useState(saga?.author ?? '');
  const [confirm, confirmar] = useState(false);
  const [rows, setRows] = useState(() => (saga?.books ?? [{ title: '' }]).map((b, i) => ({ key: i, title: b.title, label: b.label ?? '' })));
  const next = useRef(rows.length);
  const index = useMemo(() => sagaIndex(books), [books]);
  const preview = sagaRoute({ author, books: rows }, books, index);
  const titles = rows.map((r) => normalizeBib(r.title));
  const repeated = new Set(titles.filter(Boolean)).size !== titles.filter(Boolean).length;
  function patch(i, values) {
    setRows(rows.map((r, j) => (i === j ? { ...r, ...values } : r)));
  }
  function move(i, delta) {
    const copy = [...rows];
    copy.splice(i + delta, 0, ...copy.splice(i, 1));
    setRows(copy);
  }
  function submit(e) {
    e.preventDefault();
    const s = customSaga({ name, author, titles: rows.map((r) => r.title).join('\n') }, saga?.id ?? newId('saga'));
    let volume = 0;
    s.books = s.books.map((b, i) => (rows[i].label ? { ...b, n: volume, label: rows[i].label } : { ...b, n: ++volume }));
    guardar(s);
  }
  return (
    <form onSubmit={submit}>
      <label>
        Nombre de la saga
        <input value={name} onChange={(e) => nombre(e.target.value)} required maxLength={100} />
      </label>
      <label>
        Autor (opcional)
        <input value={author} onChange={(e) => autor(e.target.value)} maxLength={100} />
      </label>
      <h2>Orden de lectura</h2>
      <p>Elige un título de tu biblioteca o escribe uno que te falte.</p>
      <datalist id="sg-titulos">
        {books.map((b) => (
          <option key={b.id} value={b.title}>
            {b.author}
          </option>
        ))}
      </datalist>
      {rows.map((r, i) => (
        <div className="linea" key={r.key}>
          <div className="sg-draft">
            <span className="pin">{i + 1}</span>
            {preview[i].book && <Portada book={preview[i].book} />}
            <input
              required
              aria-label={'Título ' + (i + 1)}
              list="sg-titulos"
              placeholder={'Título ' + (i + 1)}
              value={r.title}
              onChange={(e) => patch(i, { title: e.target.value })}
            />
          </div>
          {titles[i] && !preview[i].book && <small>Sin coincidencia en tu biblioteca</small>}
          <select aria-label={'Tipo ' + (i + 1)} value={r.label} onChange={(e) => patch(i, { label: e.target.value })}>
            <option value="">Volumen</option>
            <option>Precuela</option>
            <option>Intermedio</option>
          </select>
          <button type="button" aria-label={'Subir ' + (i + 1)} disabled={!i} onClick={() => move(i, -1)}>
            <ArrowUp />
          </button>
          <button type="button" aria-label={'Bajar ' + (i + 1)} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
            <ArrowDown />
          </button>
          <button type="button" aria-label={'Quitar ' + (i + 1)} disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x !== r))}>
            <X />
          </button>
        </div>
      ))}
      {repeated && <p role="alert">Hay títulos repetidos. Distingue los tomos por su número.</p>}
      <button type="button" className="action" onClick={() => setRows([...rows, { title: '', label: '', key: next.current++ }])}>
        ＋ Añadir tomo
      </button>
      <button className="cta" disabled={repeated || !normalizeBib(name) || titles.some((t) => !t)}>
        Guardar saga
      </button>
      <button type="button" onClick={cancelar}>
        Cancelar
      </button>
      {saga &&
        (confirm ? (
          <div>
            <p>Se quitará la saga. Los libros y las lecturas se conservarán.</p>
            <button type="button" onClick={borrar}>
              Sí, borrar saga
            </button>{' '}
            <button type="button" onClick={() => confirmar(false)}>
              Conservar
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => confirmar(true)}>
            Borrar saga
          </button>
        ))}
    </form>
  );
}
export function SagaMapModal({ onClose, onRegister, onOpenBook }) {
  const { state, actions } = useLibrary();
  const custom = state.settings.customSagas;
  const items = useMemo(() => sagaList([...(custom ?? []), ...PRESET_SAGAS], state.books), [custom, state.books]);
  const [id, select] = useState(null);
  const [editing, edit] = useState(false);
  const [filter, filtrar] = useState(0);
  const [query, search] = useState(null);
  const item = items.find((s) => s.saga.id === id);
  const ref = useRef(null);
  const back = () => {
    if (query) search(null);
    else if (editing) edit(false);
    else if (item) select(null);
    else onClose();
  };
  useAtras(!!item, () => select(null));
  useAtras(editing, () => edit(false));
  useAtras(!!query, () => search(null));
  useLayoutEffect(() => {
    if (query) return;
    const d = ref.current;
    const liberar = modales.abrir();
    d.showModal();
    return () => {
      d.close();
      liberar();
    };
  }, [query]);
  useLayoutEffect(() => {
    if (ref.current) {
      ref.current.scrollTop = 0;
      ref.current.querySelector('header button')?.focus({ preventScroll: true });
    }
  }, [editing, id, query]);
  // El Escape que cierra el buscador no debe cancelar también el diálogo nativo al reaparecer.
  if (query) return <AddBookCard initialQuery={query} onAdded={() => search(null)} onClose={() => requestAnimationFrame(() => search(null))} />;
  function actualizar(s) {
    const others = (custom ?? []).filter((c) => c.id !== id);
    actions.setSettings({ customSagas: s ? [s, ...others] : others });
    edit(false);
    select(s?.id ?? null);
    filtrar(0);
  }
  const count = items.filter((s) => s.started).length;
  const completed = items.filter((s) => s.complete).length;
  const list = items.filter((s) => (filter === 1 ? s.started : filter === 2 ? s.complete : true));
  const propias = list.filter((s) => !s.discover);
  const descubrir = list.filter((s) => s.discover);
  const tarjeta = (s, i) => <Tarjeta key={s.saga.id} item={s} i={i} abrir={() => select(s.saga.id)} />;
  const title = editing ? (item ? 'Editar saga' : 'Crear saga') : (item?.saga.name ?? 'Mis sagas');
  return (
    <dialog
      className="sg"
      aria-label={title}
      ref={ref}
      data-escape-local="open"
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
    >
      <header>
        <div className="top">
          {item || editing ? (
            <button onClick={back}>‹ {editing && item ? 'VOLVER' : 'MIS SAGAS'}</button>
          ) : (
            <>
              MI BIBLIOTECA
              <button aria-label="Cerrar sagas" onClick={back}>
                <X />
              </button>
            </>
          )}
        </div>
        <h1>{title}</h1>
        {!editing && <p>{item ? item.saga.author : count + ' en curso · ' + completed + (completed === 1 ? ' completada' : ' completadas')}</p>}
      </header>
      {editing ? (
        <Editor saga={item?.saga} books={state.books} guardar={actualizar} borrar={() => actualizar(null)} cancelar={back} />
      ) : item ? (
        <Ruta item={item} editar={() => edit(true)} registrar={onRegister} buscar={search} abrir={onOpenBook} />
      ) : (
        <>
          <nav aria-label="Filtrar sagas">
            {['Todas', 'En curso', 'Completadas'].map((t, i) => (
              <button key={t} aria-pressed={filter === i} onClick={() => filtrar(i)}>
                {t}
              </button>
            ))}
          </nav>
          <section>
            {propias.map(tarjeta)}
            <button className="action" onClick={() => edit(true)}>
              ＋ Crear saga
            </button>
            {!list.length && <p className="empty">{filter === 1 ? 'Aún no tienes sagas en curso.' : 'Aún no has completado ninguna saga.'}</p>}
            {!!descubrir.length && (
              <details open={!propias.length}>
                <summary>Descubrir sagas ({descubrir.length})</summary>
                {descubrir.map(tarjeta)}
              </details>
            )}
          </section>
        </>
      )}
    </dialog>
  );
}
