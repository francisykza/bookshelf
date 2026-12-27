import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLibrary } from '../../state/useLibrary';
import { dayKey, parseDay } from '../../domain/dates';
import { normalize } from '../../domain/bookPicker';
import { estrellas, preguntas, librosDelCielo, mapaPrivado, recuerdo, asignarEstrella } from '../../domain/constelacion';
import { useAtras } from '../../hooks/useAtras';
import { modales } from '../../components/ui/modalesAbiertos';
import { Cover } from '../../components/shelf/BookItem';
import { useConfirmedSave } from '../../components/book/Annotations';
import './constelacion.css';

const xy = [
  [54, 121],
  [93, 41],
  [153, 131],
  [204, 65],
  [245, 159],
  [296, 45],
];
function Ventana({ children, back, label, main = false }) {
  const ref = useRef(null);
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
      className={'constelacion ' + (main ? 'ce-main' : 'ce-detail')}
      aria-label={label}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <button className="ce-close" aria-label={main ? 'Cerrar constelación' : 'Volver'} onClick={back}>
        ×
      </button>
      {children}
    </dialog>,
    document.body,
  );
}
function Mini({ book }) {
  return (
    <span aria-hidden="true" className="ce-cover">
      <Cover book={book} steady />
    </span>
  );
}
function Info({ item, k }) {
  const { book, date } = item;
  return (
    <div className="ce-row">
      <Mini book={book} />
      <div>
        <div className="stamp">✦ {estrellas[k]}</div>
        <h2>{book.title}</h2>
        <p className="sub">{book.author}</p>
        <div className="ce-meta">
          {date ? 'Terminado el ' + parseDay(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Libro terminado'}
        </div>
      </div>
    </div>
  );
}
function Cielo({ slots, k, select, fiesta }) {
  const points = xy
    .filter((_, i) => slots[i] != null)
    .map((p) => p.join(','))
    .join(' ');
  return (
    <div className="sky">
      <div className="kicker">Libotown · Edición 1.300</div>
      <h1>Mi constelación lectora</h1>
      <p>Toca una estrella para recordar un libro.</p>
      <div className="ce-map">
        <svg viewBox="0 0 340 211" aria-hidden="true">
          <polyline points={xy.map((p) => p.join(',')).join(' ')} fill="none" stroke="#ffe0a877" strokeDasharray="2 5" />
          <polyline key={points} pathLength="1" className="trail" points={points} />
        </svg>
        {estrellas.map((name, i) => (
          <button
            type="button"
            className={'ce-node' + (slots[i] == null ? ' empty' : '')}
            key={i}
            style={{ left: xy[i][0] / 3.4 + '%', top: xy[i][1] / 2.11 + '%', '--delay': i * 85 + 'ms' }}
            aria-pressed={i === k}
            aria-label={name + (slots[i] == null ? ', sin libro' : ', encendida')}
            onClick={() => select(i)}
          >
            <i key={slots[i] ?? 'empty'} aria-hidden="true">
              <span>{slots[i] == null ? '+' : '✦'}</span>
            </i>
            {name}
          </button>
        ))}
      </div>
      {fiesta && (
        <div className="fiesta" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <i key={i} style={{ '--angulo': i * 20 + 'deg', '--radio': (i % 2 ? 78 : 121) + 'px' }}>
              ✦
            </i>
          ))}
        </div>
      )}
    </div>
  );
}
export default function Constelacion({ cerrar, abrir, sugerido }) {
  const { state, actions } = useLibrary();
  const today = dayKey(),
    saved = state.settings.constellation;
  const eligible = useMemo(() => librosDelCielo(state.books, today), [state.books, today]);
  const slots = mapaPrivado(saved, eligible);
  const sugerencia = eligible.get(sugerido) && !slots.includes(sugerido);
  const [k, setK] = useState(() => {
    if (sugerido != null && slots.includes(sugerido)) return slots.indexOf(sugerido);
    if (sugerencia && slots.includes(null)) return slots.indexOf(null);
    return Math.max(0, slots.findIndex((id) => id != null));
  });
  const [view, setView] = useState(''),
    [query, search] = useState(''),
    [limit, more] = useState(15),
    [draft, setDraft] = useState(null),
    [fiesta, celebrate] = useState(false);
  const { save, status, setStatus, retry } = useConfirmedSave((value) => state.settings.constellation === value);
  const count = slots.filter((id) => id != null).length;
  const item = eligible.get(slots[k]),
    edited = eligible.get(draft?.id);
  const note = recuerdo(saved, slots[k]);
  const busy = status === 'saving';
  const results = useMemo(() => {
    if (view !== 'pick') return [];
    const q = normalize(query);
    const assigned = mapaPrivado(saved, eligible);
    return [...eligible.values()].filter(({ book }) => !assigned.includes(book.id) && normalize(book.title + ' ' + (book.author || '')).includes(q));
  }, [view, query, eligible, saved]);
  function select(index) {
    setK(index);
    setView('');
    setDraft(null);
    celebrate(false);
    setStatus('idle');
  }
  function pick() {
    search('');
    more(15);
    setView('pick');
  }
  function edit(id) {
    setDraft({ id, text: recuerdo(saved, id), original: saved });
    setView('edit');
  }
  const dirty = draft && draft.text !== recuerdo(draft.original, draft.id);
  function back() {
    if (busy) return;
    if (view === 'discard' || view === 'remove') return setView('edit');
    if (view === 'edit' && dirty) return setView('discard');
    if (view === 'pick' && draft) return setView('edit');
    select(k);
  }
  function persist(remove = false) {
    const next = asignarEstrella(saved, slots, k, remove ? null : draft.id, draft.text);
    const complete = !remove && count === 5 && !item;
    save(
      () => actions.setSettings({ constellation: next }),
      next,
      () => {
        setDraft(null);
        setView('');
        celebrate(complete);
      },
    );
  }
  const conflict = Boolean(draft && (draft.original !== saved || !edited));
  return (
    <>
      <Ventana main label="Mi constelación lectora" back={cerrar}>
        <Cielo slots={slots} k={k} select={select} fiesta={fiesta} />
        <div aria-live="polite">
          {fiesta && <p className="ce-success">✦ ¡Has encendido las seis estrellas! ✦</p>}
          <section className="ce-panel" key={k + '-' + (slots[k] ?? 'empty')}>
            {item ? (
              <>
                <Info item={item} k={k} />
                <p className="note">{note ? '«' + note + '»' : preguntas[k]}</p>
                <div className="ce-actions">
                  <button onClick={() => edit(slots[k])}>Editar recuerdo</button>
                  <button
                    onClick={() => {
                      cerrar();
                      setTimeout(() => abrir(item.book.id), 30);
                    }}
                  >
                    Abrir ficha
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="empty-card">
                  <img alt="" src="/assets/libo/poses/abraza.webp" />
                  <span className="stamp">{estrellas[k]}</span>
                  <h2>{preguntas[k]}</h2>
                  <p className="sub">
                    {!eligible.size
                      ? 'Tu primer libro terminado podrá encender esta estrella.'
                      : eligible.size === count
                        ? 'Todos tus libros terminados ya tienen estrella.'
                        : 'Elige un libro terminado y guarda un recuerdo solo para ti.'}
                  </p>
                </div>
                {eligible.size > count && (
                  <button className="ce-primary" onClick={sugerencia ? () => edit(sugerido) : pick}>
                    {sugerencia ? "Elegir " + eligible.get(sugerido).book.title : "Elegir un libro"}
                  </button>
                )}
              </>
            )}
          </section>
        </div>
        <div className="bottom">
          <span>{count} de 6 estrellas encendidas</span>
          <button onClick={() => setView('list')}>Ver mi lista ›</button>
        </div>
      </Ventana>
      {view && (
        <Ventana key={view} label="Estrellas y recuerdos" back={back}>
          {status === 'error' ? (
            <div role="alert">
              No se pudo guardar en el dispositivo.
              <button className="ce-primary" onClick={retry}>
                Reintentar
              </button>
            </div>
          ) : busy ? (
            <p role="status">Guardando…</p>
          ) : conflict ? (
            <>
              <p>La biblioteca ha cambiado. Vuelve a abrir la estrella antes de guardar.</p>
              <button className="secondary" onClick={() => select(k)}>
                Volver a la constelación
              </button>
            </>
          ) : view === 'list' ? (
            <>
              <div className="stamp">Mi constelación</div>
              <h2>Mis seis estrellas</h2>
              <div className="ce-list">
                {estrellas.map((name, i) => {
                  const b = eligible.get(slots[i])?.book;
                  return (
                    <button key={i} onClick={() => select(i)}>
                      {b ? <Mini book={b} /> : '＋'}
                      <span>
                        {name}
                        <span className="sub">{b ? b.title : 'Sin libro'}</span>
                      </span>
                      ›
                    </button>
                  );
                })}
              </div>
            </>
          ) : view === 'pick' ? (
            <>
              <div className="stamp">{estrellas[k]}</div>
              <h2>{preguntas[k]}</h2>
              <input
                type="search"
                aria-label="Buscar entre libros terminados"
                placeholder="Buscar título o autor"
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  more(15);
                }}
              />
              <div className="ce-list">
                {results.slice(0, limit).map(({ book }) => (
                  <button key={book.id} onClick={() => edit(book.id)}>
                    <Mini book={book} />
                    <span>
                      {book.title}
                      <span className="sub">{book.author}</span>
                    </span>
                    ›
                  </button>
                ))}
              </div>
              {!results.length && <p>Sin coincidencias entre los libros disponibles.</p>}
              {results.length > limit && (
                <button className="secondary" onClick={() => more(limit + 15)}>
                  Ver más
                </button>
              )}
            </>
          ) : view === 'edit' ? (
            <>
              <Info item={edited} k={k} />
              <label htmlFor="ce-memo">{preguntas[k]}</label>
              <textarea
                id="ce-memo"
                maxLength={240}
                placeholder="Escribe aquí tu recuerdo (opcional)…"
                value={draft.text}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              />
              <div className="counter">{draft.text.length} / 240</div>
              <button className="ce-primary" onClick={() => persist()}>
                Guardar recuerdo
              </button>
              {item && draft.id === slots[k] && !dirty && (
                <>
                  {eligible.size > count && (
                    <button className="secondary" onClick={pick}>
                      Elegir otro libro
                    </button>
                  )}
                  <button className="secondary" onClick={() => setView('remove')}>
                    Quitar de la constelación
                  </button>
                </>
              )}
            </>
          ) : view === 'discard' ? (
            <>
              <h2>¿Descartar los cambios?</h2>
              <button className="ce-primary" onClick={back}>
                Seguir escribiendo
              </button>
              <button className="secondary" onClick={() => select(k)}>
                Descartar
              </button>
            </>
          ) : (
            <>
              <h2>¿Quitar esta estrella?</h2>
              <p>El libro seguirá en la biblioteca. Recuperarás el recuerdo si vuelves a elegirlo.</p>
              <button className="ce-primary wide" onClick={() => persist(true)}>
                Quitar estrella
              </button>
              <button className="secondary" onClick={back}>
                Cancelar
              </button>
            </>
          )}
        </Ventana>
      )}
    </>
  );
}
