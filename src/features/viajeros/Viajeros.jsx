import { Persona } from './Persona';
import { useLayoutEffect, useState, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Moon, Sun, X } from 'lucide-react';
import { useLibrary } from '../../state/useLibrary';
import { useAtras } from '../../hooks/useAtras';
import { modales } from '../../components/ui/modalesAbiertos';
import { useLuzBarrio } from '../../components/book/useLuzBarrio';
import { useConfirmedSave } from '../../components/book/Annotations';
import { Cover } from '../../components/shelf/BookItem';
import { dayKey, parseDay } from '../../domain/dates';
import { formatPercent, progressLabel, newId } from '../../domain/books';
import { normalize } from '../../domain/bookPicker';
import { equivalentePagina } from '../../domain/planLectura';
import { avisosViajes, avisoViaje, planViaje, validarViaje } from '../../domain/viajeros';
import { useSellos } from './useSellos';
import { Sello, Tienda } from './Sellos';
import './viajeros.css';
import { Recorrido } from './Recorrido';
import { cerrarViaje } from '../../domain/viajeros';

const fecha = (d) => parseDay(d).toLocaleDateString('es-ES', { dateStyle: 'medium' });
const empty = [];
function Tapa({ book }) {
  return (
    <span className="cover" aria-hidden="true">
      <Cover book={book} steady />
    </span>
  );
}
function aviso(v, hoy) {
  const when = avisoViaje(v, hoy);
  if (!when) return v.due ? 'Devolución · ' + fecha(v.due) : 'Sin fecha acordada';
  return when === 'pendiente' ? 'Devolución pendiente' : (v.side === 'in' ? 'Devolver ' : 'Vuelve ') + when;
}
function borrador(book, side, hoy) {
  return { bookId: book?.id ?? '', side, who: '', from: hoy, due: '' };
}
export default function Viajeros({ initial, close, mail }) {
  const { state, actions } = useLibrary(),
    store = useSellos(),
    luz = useLuzBarrio();
  const [today] = useState(() => dayKey());
  const { books, settings } = state,
    loans = settings.viajes ?? empty,
    archive = settings.viajesCerrados ?? empty;
  const [memory, setMemory] = useState(''),
    [keep, setKeep] = useState(false);
  const archivedIds = useMemo(() => [...new Set(archive.map((v) => v.bookId))], [archive]);
  const byId = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);
  const available = useMemo(() => loans.filter((v) => byId.has(v.bookId)), [loans, byId]);
  const alerts = avisosViajes(available, today);
  const first = initial ? available.find((v) => v.bookId === initial.id) : null;
  const [side, tab] = useState(first?.side ?? (mail ? alerts[0]?.side : null) ?? 'out');
  const [night, toggle] = useState(luz === 'noche'),
    [view, setView] = useState(initial ? (!first && archivedIds.includes(initial.id) ? 'history' : 'edit') : 'list');
  const [draft, fill] = useState(() => first ?? borrador(initial, side, today)),
    [base, setup] = useState(loans);
  const [undo, setUndo] = useState(null),
    [note, notify] = useState(''),
    [selected, select] = useState(1);
  const [query, search] = useState(''),
    [limit, more] = useState(15),
    [discard, warn] = useState(false);
  const [origin, remember] = useState(draft);
  const el = useRef(null);
  const historyFrom = useRef(null),
    receiveFrom = useRef('edit');
  const book = byId.get(draft.bookId);
  const { save, status, setStatus, retry } = useConfirmedSave((x) => (x.plan ? byId.get(x.id)?.readingPlan === x.plan : settings.viajes === x));
  const busy = status === 'saving' || (store.busy && view === 'shop');
  const list = available.filter((v) => v.side === side).sort((a, b) => (a.due || 'z').localeCompare(b.due || 'z'));
  const blocked = useMemo(() => new Set(loans.map((v) => v.bookId)), [loans]);
  const results = useMemo(
    () =>
      view === 'edit' && !book ? books.filter((b) => !blocked.has(b.id) && normalize(b.title + ' ' + (b.author ?? '')).includes(normalize(query))) : [],
    [books, blocked, view, query, book],
  );
  const dirty = (view === 'receive' && (!!memory || keep)) || (view === 'edit' && Object.keys(draft).some((k) => draft[k] !== origin[k]));
  const preview = planViaje(book, draft, today);
  const conflict = base !== loans;
  const returnList = (message = '') => {
    setView('list');
    notify(message);
    setStatus('idle');
    warn(false);
    search('');
    more(15);
  };
  function back(exit = false) {
    if (busy) return;
    if (discard) {
      warn(false);
      return;
    }
    if (dirty) {
      warn(true);
      return;
    }
    if (exit || view === 'list') close();
    else if (view === 'receive') setView(receiveFrom.current);
    else if (view === 'history') {
      if (historyFrom.current) setView(historyFrom.current);
      else close();
    } else returnList();
  }
  useAtras(true, () => back());
  useLayoutEffect(() => {
    const dialog = el.current,
      release = modales.abrir();
    dialog.showModal();
    return () => {
      dialog.close();
      release();
    };
  }, []);
  useLayoutEffect(() => {
    el.current.scrollTop = 0;
    el.current.querySelector('h1')?.focus({ preventScroll: true });
  }, [view, discard]);
  function open(v, mode = 'edit') {
    if (mode === 'history') historyFrom.current = view;
    setup(loans);
    remember(v);
    fill(v);
    setView(mode);
    setStatus('idle');
    setUndo(null);
    notify('');
    search('');
    more(15);
  }
  function receive() {
    receiveFrom.current = view;
    setMemory('');
    setKeep(false);
    setView('receive');
  }
  function finish(record) {
    if (conflict || !book || draft.from > today) return;
    const entry = record ? cerrarViaje(draft, today, store.wallet?.equipado, memory, keep) : null;
    persist(
      loans.filter((v) => v.id !== draft.id),
      draft.side,
      '✓ Devuelto · ' + book.title,
      draft,
      entry ? [entry, ...archive] : archive,
      entry,
    );
  }
  function persist(next, side, message, removed, history = archive, entry) {
    if (busy) return;
    save(
      () => actions.setSettings({ viajes: next, viajesCerrados: history }),
      next,
      () => {
        tab(side);
        setUndo(removed ? { removed, after: next, previous: archive, history, entry } : null);
        returnList(message);
      },
    );
  }
  function submit(e) {
    e.preventDefault();
    const why = validarViaje(draft, loans, today);
    if (why || !book || conflict) {
      notify(why || 'La biblioteca ha cambiado. Vuelve a abrir la ficha.');
      return;
    }
    const v = { ...draft, who: draft.who.trim(), id: draft.id || newId('v') };
    persist(draft.id ? loans.map((l) => (l.id === v.id ? v : l)) : [...loans, v], v.side, 'Préstamo guardado');
  }
  const change = (patch) => {
    notify('');
    fill({ ...draft, ...patch });
  };
  function abrirPlan(v) {
    open(v, 'plan');
  }
  const candidate = list.find((v) => {
    const b = byId.get(v.bookId),
      p = planViaje(b, v, today);
    return p && b.readingPlan?.end !== p.plan.end;
  });
  const count = (dir) => available.filter((v) => v.side === dir).length;
  const tabs = (form) =>
    ['out', 'in'].map((dir) => (
      <button
        key={dir}
        type="button"
        aria-pressed={(form ? draft.side : side) === dir}
        onClick={() => {
          if (form) change({ side: dir });
          else {
            tab(dir);
            notify('');
            setUndo(null);
          }
        }}
      >
        {dir === 'out' ? 'He prestado' : 'Me han prestado'}
        {!form && ' · ' + count(dir)}
      </button>
    ));
  const title = discard
    ? '¿Salir sin guardar?'
    : view === 'receive'
      ? 'De vuelta en casa'
      : view === 'archive'
        ? 'Historial de viajes'
        : view === 'history'
          ? 'El viaje de este libro'
          : view === 'edit'
            ? draft.id
              ? 'Ficha de préstamo'
              : 'Nuevo préstamo'
            : view === 'plan'
              ? 'Leer a tiempo'
              : view === 'shop'
                ? 'Sellos de Lúa'
                : 'Libros viajeros';
  const row = preview?.rows[0];
  return createPortal(
    <dialog
      className="viajeros303"
      data-escape-local="open"
      aria-label="Libros viajeros"
      ref={el}
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className={night ? 'night' : 'day'}>
        <header className={view === 'history' || view === 'receive' ? 'viaje304' : ''}>
          <span>{view === 'history' || view === 'receive' ? 'Libros viajeros' : 'Mi biblioteca'}</span>
          <h1 tabIndex={-1}>{title}</h1>
          <button aria-label={night ? 'Ver de día' : 'Ver de noche'} onClick={() => toggle(!night)}>
            {night ? <Sun /> : <Moon />}
          </button>
          <button disabled={busy} aria-label="Cerrar libros viajeros" onClick={() => back(true)}>
            <X />
          </button>
          {store.wallet && (
            <div className="balance" aria-label={store.wallet.tickets + ' Libocoins'}>
              <i className="coin" />
              {store.wallet.tickets}
            </div>
          )}
        </header>
        {discard ? (
          <article className="hero">
            <p>Hay cambios pendientes en esta ficha.</p>
            <button className="go" onClick={() => warn(false)}>
              Seguir editando
            </button>
            <button className="back" onClick={() => returnList()}>
              Descartar cambios
            </button>
          </article>
        ) : status === 'error' ? (
          <article className="hero" role="alert">
            No se pudo guardar en el dispositivo.
            <button className="go" onClick={retry}>
              Reintentar
            </button>
          </article>
        ) : status === 'saving' ? (
          <article className="hero">Guardando…</article>
        ) : view === 'archive' ? (
          <div className="archivo304">
            {archivedIds
              .filter((id) => byId.has(id))
              .map((id) => {
                const b = byId.get(id);
                return (
                  <button key={id} onClick={() => open(available.find((v) => v.bookId === id) ?? borrador(b, side, today), 'history')}>
                    <section>
                      <Tapa book={b} />
                      <div>
                        {b.title}
                        <small>{b.author}</small>
                      </div>
                      ›
                    </section>
                  </button>
                );
              })}
            <button className="back" onClick={() => returnList()}>
              Volver
            </button>
          </div>
        ) : view === 'receive' || view === 'history' ? (
          !book || conflict || draft.from > today ? (
            <article>
              Revisa la fecha o vuelve a abrir la ficha.
              <button className="back" onClick={() => returnList()}>
                Volver
              </button>
            </article>
          ) : (
            <Recorrido
              book={book}
              loan={draft}
              rows={archive}
              receive={view === 'receive'}
              today={today}
              memory={memory}
              keep={keep}
              setMemory={setMemory}
              setKeep={setKeep}
              finish={finish}
              back={() => back()}
              action={draft.id ? receive : () => setView('edit')}
            >
              <Tapa book={book} />
            </Recorrido>
          )
        ) : view === 'shop' ? (
          <Tienda store={store} selected={selected} select={select} back={() => returnList()} />
        ) : view === 'list' ? (
          <>
            <nav>{tabs(false)}</nav>
            {note && (
              <output>
                {undo?.entry ? (
                  <span className="marca304">
                    <Sello mini id={undo.entry.seal} />
                  </span>
                ) : (
                  undo &&
                  byId.has(undo.removed.bookId) && (
                    <span className="regreso">
                      <Tapa book={byId.get(undo.removed.bookId)} />
                    </span>
                  )
                )}
                {note}
                {undo && loans === undo.after && archive === undo.history && byId.has(undo.removed.bookId) && (
                  <button onClick={() => persist([...loans, undo.removed], side, 'Préstamo recuperado', null, undo.previous)}>Deshacer</button>
                )}
              </output>
            )}
            {alerts
              .filter((v) => v.side === side)
              .slice(0, 1)
              .map((v) => (
                <button key={v.id} className="banner lua" onClick={() => open(v)}>
                  <span>
                    <b>Lúa · Correo del barrio</b>
                    {byId.get(v.bookId).title} · {aviso(v, today)}
                  </span>
                </button>
              ))}
            {candidate && (
              <button className="banner libo" onClick={() => abrirPlan(candidate)}>
                <span>
                  <b>Libo · Leer a tiempo</b>
                  {byId.get(candidate.bookId).title} se devuelve el {fecha(candidate.due)}. ¿Preparamos un plan?
                </span>
              </button>
            )}
            {!list.length && (
              <article>
                <p>{side === 'in' ? 'Aquí verás los libros que te han prestado.' : 'Aquí verás los libros que has dejado a otras personas.'}</p>
              </article>
            )}
            {list.map((v) => {
              const b = byId.get(v.bookId);
              return (
                <article key={v.id} className="loan">
                  <section>
                    <Tapa book={b} />
                    <div>
                      <h2>{b.title}</h2>
                      <small>{side === 'in' ? 'Me lo prestó' : 'Lo tiene'}</small>
                      <strong>{v.who}</strong>
                      <small>Desde el {fecha(v.from)}</small>
                    </div>
                    <Sello mini id={store.wallet?.equipado ?? 'clasico'} />
                  </section>
                  <footer>
                    <time className={avisoViaje(v, today) ? 'due' : ''}>{aviso(v, today)}</time>
                    <button onClick={() => open(v)}>Ver préstamo ›</button>
                  </footer>
                </article>
              );
            })}
            <div className="pair">
              <button className="go" onClick={() => open(borrador(null, side, today))}>
                ＋ Nuevo préstamo
              </button>
              <button
                className="shop"
                onClick={() => {
                  setView('shop');
                  setUndo(null);
                }}
              >
                ✦ Sellos de Lúa
              </button>
            </div>
            {archivedIds.length > 0 && (
              <button className="back" onClick={() => setView('archive')}>
                Historial de viajes ›
              </button>
            )}
            <div className="lock">Solo tú ves los nombres y las fechas</div>
          </>
        ) : view === 'plan' ? (
          <article className="hero">
            {row && !conflict ? (
              <>
                <section>
                  <Tapa book={book} />
                  <div>
                    <h2>{book.title}</h2>
                    <small>{progressLabel(book)}</small>
                    <strong>Devolver el {fecha(draft.due)}</strong>
                  </div>
                </section>
                <div className="plate">
                  <small>
                    {row.date === today ? 'HOY' : 'PRÓXIMA META'} · {fecha(row.date)}
                  </small>
                  <strong>{preview.percent ? 'Hasta el ' + formatPercent(row.target / 10) : 'Hasta la página ' + row.target}</strong>
                  {!preview.percent && equivalentePagina(row.target, preview.total) + ' · '}
                  {preview.percent ? (row.amount / 10).toLocaleString('es-ES') + ' puntos más' : row.amount + ' pág. más'}
                  <div className="line" style={{ '--pos': (row.target * 100) / preview.total + '%' }}>
                    <i
                      style={{
                        width: (row.target * 100) / preview.total + '%',
                        background: 'linear-gradient(to right,#377569 ' + (preview.current * 100) / row.target + '%,#e09a47 0)',
                      }}
                    />
                  </div>
                  <small>
                    {preview.rows.length} {preview.rows.length === 1 ? 'día' : 'días'} de lectura · Fin el {fecha(preview.rows.at(-1).date)}
                  </small>
                </div>
                <p>
                  {book.status === 'want' ? 'Pasará a Leyendo. ' : ''}
                  {book.readingPlan ? 'Sustituirá el plan actual y mantendrá tus días de lectura.' : 'Libo propone terminar antes de la devolución.'}
                </p>
                <div className="reward">
                  <i className="coin" />
                  <div>
                    Lectura · +10 al día<small>+40 por libro terminado, hasta 3 por semana. Son los premios habituales.</small>
                  </div>
                </div>
                <button
                  className="go"
                  onClick={() =>
                    save(
                      () => actions.updateBook(book.id, { readingPlan: preview.plan, ...(book.status === 'want' ? { status: 'reading' } : {}) }),
                      { id: book.id, plan: preview.plan },
                      () => returnList('Plan añadido a Mi semana'),
                    )
                  }
                >
                  {book.readingPlan ? 'Sustituir mi plan' : 'Añadir a Mi semana'}
                </button>
              </>
            ) : (
              <p>Revisa las fechas del préstamo y la lectura.</p>
            )}
            <button className="back" onClick={() => returnList()}>
              Volver
            </button>
          </article>
        ) : (
          <form onSubmit={submit}>
            <article>
              <fieldset>{tabs(true)}</fieldset>
              {book && !dirty && archivedIds.includes(book.id) && (
                <button
                  type="button"
                  className="back"
                  onClick={() => {
                    historyFrom.current = view;
                    setView('history');
                  }}
                >
                  El viaje de este libro ›
                </button>
              )}
              {book ? (
                <section>
                  <Tapa book={book} />
                  <div>
                    <h2>{book.title}</h2>
                    <small>{book.author}</small>
                    {!draft.id && !initial && (
                      <button type="button" onClick={() => change({ bookId: '' })}>
                        Cambiar libro
                      </button>
                    )}
                  </div>
                </section>
              ) : (
                <>
                  <label>
                    Buscar en mi biblioteca
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => {
                        search(e.target.value);
                        more(15);
                      }}
                      placeholder="Título o autor"
                    />
                  </label>
                  <div className="results">
                    {results.slice(0, limit).map((b) => (
                      <button key={b.id} type="button" onClick={() => change({ bookId: b.id })}>
                        {b.title} · {b.author}
                      </button>
                    ))}
                    {!results.length && <p>No hay ejemplares disponibles para esta búsqueda.</p>}
                    {results.length > limit && (
                      <button type="button" onClick={() => more(limit + 15)}>
                        Ver más
                      </button>
                    )}
                  </div>
                </>
              )}
              <Persona draft={draft} change={change} uid={store.uid} />
              <label>
                Fecha de préstamo
                <input type="date" required max={today} value={draft.from} onChange={(e) => change({ from: e.target.value })} />
              </label>
              <label>
                Devolución (opcional)
                <input type="date" min={draft.from} value={draft.due} onChange={(e) => change({ due: e.target.value })} />
              </label>
              {draft.id && preview && !dirty && (
                <button type="button" className="back" onClick={() => abrirPlan(draft)}>
                  Leer a tiempo con Libo ›
                </button>
              )}
              {(conflict || note) && <p role="alert">{conflict ? 'La biblioteca ha cambiado. Vuelve a abrir la ficha.' : note}</p>}
              <button type="submit" className="go" disabled={!book || conflict || (!!draft.source && draft.source !== 'outside' && !draft.personId)}>
                {draft.id ? 'Guardar cambios' : 'Guardar préstamo'}
              </button>
              {draft.id && (
                <button className="back" disabled={dirty || conflict} type="button" onClick={receive}>
                  Marcar como devuelto
                </button>
              )}
              <button type="button" className="back" onClick={() => back()}>
                Cancelar
              </button>
            </article>
          </form>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
