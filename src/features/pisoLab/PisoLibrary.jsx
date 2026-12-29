import { AccesoViajes } from '../../features/viajeros/AccesoViajes';
import { AccesoPausa } from '../../features/pausa/AccesoPausa';
// Toda la biblioteca, desde la estantería: búsqueda y filtros sobre todos los ejemplares, resultados por bloques y solo unas
// pocas filas montadas a la vez. Las filas miden siempre lo mismo, así que saber cuáles se ven no obliga a medir nada. Una
// portada solo se pide si su fila sigue montada un momento: pasar de largo no descarga nada.
import { coincideFiltro } from '../../domain/filtrosLectura';
import { FiltrosLectura } from './FiltrosLectura';
import { Filter, LayoutGrid, List, X } from 'lucide-react';
import { useCommunity } from '../social/hooks/useCommunity';
import { lazy, Suspense, memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLlegadaLibro } from '../../components/shelf/useLlegadaLibro';
import { useLuzBarrio } from '../../components/book/useLuzBarrio';
import { Cover, coverLoaded } from '../../components/shelf/BookItem';
import { FilterBar, ModalCabecera } from '../../components/ui';
import { STATUS } from '../../domain/books';
import { normalize } from '../../domain/bookPicker';
import { LIBRARY_STATUSES, filterLibrary, sugerenciasBiblioteca, prepararBusqueda } from '../../domain/library';
import { uniqueBooks } from '../../domain/roomShelf';
import { chosenIds } from './roomSelection';
import { poseUrl } from '../libo/poses';

const Proximas = lazy(() => import('./Proximas'));
const QueLeo = lazy(() => import('./QueLeo'));
export const ROW_H = 76;
export const BLOCK = 40;
/** Filas montadas de más por encima y por debajo de lo que se ve. */
const OVERSCAN = 4;
/** Lo que una fila tiene que seguir montada para pedir su portada. */
const COVER_DELAY = 160;
/** Desplazándose más rápido que esto (px/ms) nadie llega a ver la portada: se espera, y no se descarga. */
const FAST_SCROLL = 1;
/** Hasta cuándo se considera que la lista sigue yendo rápido. Hay una sola lista a la vez. */
const motion = { until: 0 };
/** Cada estado con su tono: el color nunca es la única señal, también van nombre e icono. */
const FILTERS = [
  { id: 'all', label: 'Todos', tone: 'sage' },
  { id: 'reading', label: 'Leyendo', tone: 'blue' },
  { id: 'want', label: 'Pendientes', tone: 'mustard' },
  { id: 'read', label: 'Leídos', tone: 'terracotta' },
  { id: 'abandoned', label: 'Abandonados', tone: 'mauve' },
].filter((f) => f.id === 'all' || LIBRARY_STATUSES.includes(f.id));
const ORDERS = [
  { id: 'title', label: 'Título' },
  { id: 'author', label: 'Autoría' },
  { id: 'added', label: 'Añadidos recientemente' },
  { id: 'finished', label: 'Terminados recientemente' },
];
// De la biblioteca de otra persona solo se conoce lo que comparte: sin fechas ni estados por los que ordenar
const VISIT_ORDERS = [{ id: 'shared', label: 'Como lo comparte' }, ORDERS[0], ORDERS[1]];
const byDate = (field) => (a, b) => String(b[1][field] ?? '').localeCompare(String(a[1][field] ?? '')) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
const SORTERS = {
  title: (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0),
  author: (a, b) => a[2].localeCompare(b[2]) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0),
  added: byDate('addedAt'),
  finished: byDate('finishedAt'),
  shared: () => 0,
};
/** Portadas por fila según el ancho: 3 en el móvil y 2 si no caben cómodas; en pantallas grandes, las que quepan con unos 130 px. */
const columnsFor = (width) => (width < 360 ? 2 : width < 600 ? 3 : Math.min(8, Math.floor((width - 12) / 142)));
const coverRowHeight = (width) => {
  const cols = columnsFor(width);
  return Math.round((((width - 24 - (cols - 1) * 12) / cols) * 3) / 2) + 35;
};

// Un icono de píxeles para cada estado: cada filtro se reconoce por su forma además de por su color
const PIXELES = {
  all: ['##.##.##.', '##.##.##.', '##.##.##.', '##.##.##.', '##.##.##.', '##.##.##.', '##.##.##.', '#########'],
  reading: ['.........', '##.....##', '#.##.##.#', '#..#.#..#', '#..#.#..#', '#..#.#..#', '###.#.###', '.########'],
  want: ['..#####..', '..#####..', '..#####..', '..#####..', '..#####..', '..##.##..', '..#...#..'],
  read: ['........#', '.......##', '......##.', '#....##..', '##..##...', '.####....', '..##.....'],
  abandoned: ['#.......#', '##.....##', '.##...##.', '..##.##..', '...###...', '..##.##..', '.##...##.', '##.....##', '#.......#'],
  add: ['...###...', '...###...', '...###...', '#########', '#########', '#########', '...###...', '...###...', '...###...'],
};

function Pixeles({ name }) {
  const d = PIXELES[name].flatMap((row, y) => [...row].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return (
    <svg viewBox="0 0 9 9" width="14" height="14" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Una memoria nueva para `memory`: lo que hay que recuperar al volver de la ficha de un libro. */
const Colecciones = lazy(() => import('./Colecciones'));
export const emptyLibraryMemory = () => ({ query: '', status: 'all', count: BLOCK, top: 0, focusId: null, view: 'covers', order: 'title', onlyChosen: false });

function RowCover({ book }) {
  // Una portada ya mostrada no espera: el retardo solo evita pedir imágenes nuevas mientras se desplaza la lista
  const [wanted, setWanted] = useState(() => coverLoaded(book.cover));
  useEffect(() => {
    if (wanted) return undefined;
    let timer = 0;
    const ask = () => {
      if (performance.now() < motion.until) timer = setTimeout(ask, COVER_DELAY);
      else setWanted(true);
    };
    timer = setTimeout(ask, COVER_DELAY);
    return () => clearTimeout(timer);
    // Solo decide al montarse
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <span className="plab-row__cover">{wanted ? <Cover book={book} eager reuse /> : <span className="cover-img cover-img--wait" aria-hidden="true" />}</span>;
}

// Al desplazar solo cambian las filas que entran y salen: las demás no se vuelven a dibujar
/** Una balda de portadas. Una sola etiqueta con todo lo que se sabe del libro: sin títulos repetidos bajo cada portada. */
const CoverRow = memo(function CoverRow({ books, first, shown, top, height, cols, chosen, onOpen }) {
  return (
    <li className="lit-fila" style={{ top, height, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {books.slice(first, Math.min(shown, first + cols)).map((book) => (
        <button key={book.id} type="button" className="lit-libro" data-book={book.id} aria-label={`${book.title}${book.author ? ` ${book.author}` : ''}. ${book.pausedAt ? 'En pausa' : book.origin ?? STATUS[book.status]}${chosen.has(book.id) ? '. Expuesto en la habitación' : ''}`} onClick={() => onOpen(book)}>
          <RowCover book={book} />
          {book.cartaLua && <span className="visita305">En préstamo</span>}
          {book.status === 'reading' && <i className="lit-libro__marca" aria-hidden="true" />}
        </button>
      ))}
    </li>
  );
});

const Row = memo(function Row({ book, index, total, placed, chosen, onOpen, onToggle }) {
  const isReading = book.status === 'reading';
  const note = placed ? 'En la estantería' : chosen ? 'Expuesto, no cabe ahora' : null;
  return (
    <li className="plab-row" style={{ top: index * ROW_H, height: ROW_H }} aria-setsize={total} aria-posinset={index + 1}>
      <button type="button" className="plab-row__open" data-book={book.id} onClick={() => onOpen(book)}>
        <RowCover book={book} />
        <span className="plab-row__text">
          <strong>{book.title}</strong>
          <span>{book.author}</span>
          <small>
            {book.cartaLua ? "En préstamo" : book.origin ?? STATUS[book.status]}
            {note ? ` · ${note}` : ''}
          </small>
        </span>
      </button>
      {/* Una lectura actual ya está en la habitación: no hay nada que elegir */}
      {!isReading && onToggle && (
        <button type="button" className="px-btn plab-row__exhibit" aria-pressed={chosen} aria-label={`${chosen ? 'Retirar de la estantería' : 'Exponer en la estantería'}: ${book.title}`} onClick={() => onToggle(book)}>
          {chosen ? 'Expuesto' : 'Exponer'}
        </button>
      )}
    </li>
  );
});

/** `visit`: la biblioteca de otra persona, solo para mirar ({ title, backLabel, searchLabel, empty, after }); sin estados, exponer ni añadir. */
export function PisoLibrary({ llegada, books, settings, placed, memory, notice, onBack, onOpen, onToggle, onAdd, onSagas = null, onImport = null, visit = null }) {
  const luz = useLuzBarrio();
  const { userId, status: cuenta } = useCommunity();
  const [lista, verLista] = useState(false);
  const eligiendoDesdePiso = useMemo(() => !visit && !books.some(b => b.status === 'reading' && !b.pausedAt) && books.some(b => b.status === 'want'), [books, visit]);
  const [eligiendo, elegir] = useState(false);
  const [abierto, mostrar] = useState(false);
  const [seleccion, seleccionar] = useState(memory.coleccion ?? null);
  const disponible = !visit && Boolean(userId) && cuenta !== 'signed-out';
  const coleccion = disponible && seleccion?.owner === userId ? seleccion : null;
  const ids = useMemo(() => coleccion && new Set(coleccion.books.map(b => b.id)), [coleccion]);
  const [query, setQuery] = useState(memory.query);
  const [status, setStatus] = useState(memory.status === 'chosen' ? 'all' : memory.status);
  const [count, setCount] = useState(memory.count);
  const [view, setView] = useState({ top: memory.top, height: 0, width: typeof window === 'undefined' ? 390 : window.innerWidth });
  const [layout, setLayout] = useState(memory.view ?? 'covers');
  const [order, setOrder] = useState(memory.order ?? 'title');
  // Una memoria antigua con «Expuestos» como estado pasa a ser el filtro adicional
  const [onlyChosen, setOnlyChosen] = useState(Boolean(memory.onlyChosen) || memory.status === 'chosen');
  const [filtros, cambiar] = useState(visit ? {} : memory.filtros ?? {});
  const activos = Object.values(filtros).filter(Boolean).length;
  const limpiar = (conservarTexto = false) => {
    seleccionar(null);
    cambiar({});
    setOnlyChosen(false);
    setStatus('all');
    if (!conservarTexto) setQuery('');
  };
  const [optionsOpen, setOptionsOpen] = useState(false);
  const root = useRef(null);
  const list = useRef(null);
  const heading = useRef(null);

  const catalogo = useMemo(() => uniqueBooks(books), [books]);
  const [preparado, marcarPreparado] = useState(null);
  // Mientras faltan claves, dar prioridad a escribir. Con el índice listo basta un render.
  const listo = catalogo.length < 500 || preparado === catalogo;
  const diferida = useDeferredValue(listo ? null : query);
  const searched = listo ? query : diferida ?? query;
  useEffect(() => {
    if (catalogo.length < 500) return;
    let indice = 0;
    let id;
    // En navegadores sin tiempo ocioso programable, ceder el hilo entre bloques.
    const idle = typeof window.requestIdleCallback === 'function';
    const programar = () => {
      id = idle ? window.requestIdleCallback(preparar, { timeout: 500 }) : window.setTimeout(preparar, 32);
    };
    const preparar = plazo => {
      const libre = plazo && !plazo.didTimeout;
      const fin = Math.min(indice + (libre ? 300 : 80), catalogo.length);
      while (indice < fin && (!libre || plazo.timeRemaining() > 1)) prepararBusqueda(catalogo[indice++]);
      if (indice < catalogo.length) programar();
      else marcarPreparado(catalogo);
    };
    programar();
    return () => idle ? window.cancelIdleCallback(id) : window.clearTimeout(id);
  }, [catalogo]);
  const sorted = useMemo(() => {
    if (order === 'shared') return catalogo;
    // Calcular las claves una vez por libro, no en cada comparación al ordenar.
    const keyed = catalogo.map(book => [normalize(book.title), book, order === 'author' ? normalize(book.author) : null]);
    keyed.sort(SORTERS[order]);
    return keyed.map(pair => pair[1]);
  }, [catalogo, order]);
  const chosen = useMemo(() => new Set(visit ? [] : chosenIds(settings)), [settings, visit]);
  const seleccionados = useMemo(() => {
    if (!ids && status === 'all' && !onlyChosen && !activos) return sorted;
    return sorted.filter(b => (!ids || ids.has(b.id)) && (status === 'all' || b.status === status) &&
      (visit || ((!onlyChosen || chosen.has(b.id)) && (!activos || coincideFiltro(b, filtros)))));
  }, [sorted, status, chosen, onlyChosen, filtros, visit, activos, ids]);
  const found = useMemo(() => filterLibrary(seleccionados, { query: searched }), [seleccionados, searched]);

  // Al cambiar la búsqueda o el filtro se empieza por arriba; al volver de una ficha, no
  const asked = `${searched}|${status}|${order}|${onlyChosen}|${layout}|${coleccion?.id}|${JSON.stringify(filtros)}`;
  const lastAsked = useRef(asked);
  useEffect(() => {
    if (lastAsked.current === asked) return;
    lastAsked.current = asked;
    setCount(BLOCK);
    list.current?.scrollTo(0, 0);
    setView(v => v.top === 0 ? v : { ...v, top: 0 });
  }, [asked]);

  const shown = Math.min(count, found.length);
  const covers = layout === 'covers';
  const cols = covers ? columnsFor(view.width) : 1;
  const rowH = covers ? coverRowHeight(view.width) : ROW_H;
  const rowRef = useRef(rowH);
  rowRef.current = rowH;
  // En portadas, una «fila» de la lista virtual es una balda
  const totalRows = Math.ceil(shown / cols);
  const firstRow = Math.max(0, Math.floor(view.top / rowH) - OVERSCAN);
  const lastRow = Math.min(totalRows, Math.ceil((view.top + view.height) / rowH) + OVERSCAN);
  const first = firstRow * cols;
  const last = Math.min(shown, lastRow * cols);

  useLlegadaLibro(visit ? null : llegada, list, (id) => {
    const indice = found.findIndex((libro) => libro.id === id);
    if (indice < 0) return false;
    const top = Math.floor(indice / cols) * rowH;
    setCount((actual) => Math.max(actual, indice + cols));
    setView((previa) => ({ ...previa, top }));
    requestAnimationFrame(() => list.current?.scrollTo({ top, behavior: 'instant' }));
    return true;
  });

  // El siguiente bloque llega antes de tocar fondo
  useEffect(() => {
    if (view.height && last >= shown - OVERSCAN && shown < found.length) setCount((c) => Math.min(found.length, c + BLOCK));
  }, [last, shown, found.length, view.height]);

  // Qué se ve, como mucho una vez por fotograma y solo si cambia la fila
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return undefined;
    el.scrollTop = memory.top;
    let frame = 0;
    let lastTop = el.scrollTop;
    let lastAt = performance.now();
    const read = () => {
      frame = 0;
      const now = performance.now();
      if (Math.abs(el.scrollTop - lastTop) > FAST_SCROLL * (now - lastAt)) motion.until = now + COVER_DELAY;
      lastTop = el.scrollTop;
      lastAt = now;
      memory.top = el.scrollTop;
      const top = Math.floor(el.scrollTop / rowRef.current) * rowRef.current;
      const height = el.clientHeight;
      const width = el.clientWidth;
      setView((v) => (v.top === top && v.height === height && v.width === width ? v : { top, height, width }));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    el.addEventListener('scroll', onScroll, { passive: true });
    const observer = new ResizeObserver(onScroll);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
    // `memory` es siempre el mismo objeto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    Object.assign(memory, { query, status, count, view: layout, order, onlyChosen, filtros, coleccion });
  }, [memory, query, status, count, layout, order, onlyChosen, filtros, coleccion]);

  // El teclado del móvil tapa parte de la pantalla: la vista se queda en lo que sigue a la vista
  useEffect(() => {
    const vv = window.visualViewport;
    const el = root.current;
    if (!vv || !el) return undefined;
    const fit = () => {
      const whole = el.parentElement?.clientHeight ?? vv.height;
      el.style.height = `${Math.min(whole, Math.round(vv.height))}px`;
      el.style.transform = vv.offsetTop ? `translateY(${Math.round(vv.offsetTop)}px)` : '';
    };
    fit();
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    return () => {
      vv.removeEventListener('resize', fit);
      vv.removeEventListener('scroll', fit);
    };
  }, []);

  // Al volver de la ficha, el foco a la fila de la que vienes; al abrir, al título: abrir el teclado sin pedirlo tapa la lista
  useEffect(() => {
    const row = memory.focusId && root.current?.querySelector(`[data-book="${CSS.escape(memory.focusId)}"]`);
    const list = root.current?.querySelector('.plab-library__list');
    const top = list?.scrollTop ?? 0;
    (row || heading.current)?.focus({ preventScroll: true });
    // WebKit mueve la lista al enfocar pese a preventScroll
    if (list) list.scrollTop = top;
    memory.focusId = null;
    // Solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlers = useRef(null);
  useLayoutEffect(() => {
    handlers.current = { onOpen, onToggle };
  });
  const open = useCallback(
    (book) => {
      memory.focusId = book.id;
      handlers.current.onOpen(book);
    },
    [memory],
  );
  const toggle = useCallback((...args) => handlers.current.onToggle(...args), []);
  const rows = [];
  if (covers) for (let r = firstRow; r < lastRow; r += 1) {
    const inicio = r * cols;
    rows.push(<CoverRow key={found[inicio].id} books={found} first={inicio} shown={shown} top={r * rowH} height={rowH} cols={cols} chosen={chosen} onOpen={open} />);
  }
  else for (let i = first; i < last; i += 1) rows.push(<Row key={found[i].id} book={found[i]} index={i} total={found.length} placed={placed.has(found[i].id)} chosen={chosen.has(found[i].id)} onOpen={open} onToggle={visit ? null : toggle} />);

  return (
    <section ref={root} className="plab-library bs-literary" data-mar={!visit || undefined} data-luz={visit ? undefined : luz} aria-labelledby="plab-library-title">
      {/* Design System, Fase 3: la cabecera verde del sistema; la «×» vuelve a la habitación */}
      <ModalCabecera className="plab-library__cabecera" titulo={visit?.title ?? 'Mi biblioteca'} tituloId="plab-library-title" tituloRef={heading} onCerrar={onBack} etiquetaCerrar={visit?.backLabel ?? 'Volver'} />
      <header className="plab-library__head">
        <div className="plab-library__buscar">
        <form
          className="plab-library__search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            e.currentTarget.querySelector('input')?.blur();
          }}
        >
          <input type="search" value={query} aria-description="Para limitar la búsqueda, empieza por autor: o título:" placeholder={visit?.searchLabel ?? 'Título, autor o ISBN'} aria-label={visit?.searchLabel ?? 'Buscar por título, autor o ISBN'} enterKeyHint="search" autoComplete="off" onChange={(e) => setQuery(e.target.value)} />
          {query && (
            <button type="button" className="plab-library__clear" aria-label="Borrar la búsqueda" onClick={() => setQuery('')}>
              <X aria-hidden="true" />
            </button>
          )}
        </form>
        {onAdd && (
          <button type="button" className="mar-btn mar-verde" onClick={onAdd} aria-label="Añadir libro">
            <Pixeles name="add" /> Añadir libro
          </button>
        )}
        </div>
        {!visit && <FilterBar className="plab-library__filtros" etiqueta="Filtrar" opciones={FILTERS.map((f) => ({ id: f.id, etiqueta: f.label, props: { 'data-filtro': f.id } }))} valor={status} onCambiar={setStatus} />}
        <div className="lit-barra">
        <p className="plab-library__count" role="status">
          {notice || (found.length ? `${found.length.toLocaleString('es-ES')} ${found.length === 1 ? 'libro' : 'libros'}${!disponible && shown < found.length ? `, ${shown.toLocaleString('es-ES')} cargados` : ''}` : sorted.length ? 'Ningún libro coincide' : (visit?.empty ?? 'Aún no hay libros'))}
        </p>
        {!visit && <AccesoViajes className="billete304">Préstamos</AccesoViajes>}
        {!visit && onSagas && <button className="pc-btn" type="button" aria-haspopup="dialog" onClick={onSagas}>Sagas</button>}
        {disponible && <button className="pc-btn" type="button" aria-haspopup="dialog" onClick={() => mostrar(true)}>Colecciones</button>}
        <span className="lit-segmento">
        <button type="button" className="lit-boton" aria-label="Ver portadas" aria-pressed={covers} onClick={() => setLayout('covers')}>
          <LayoutGrid aria-hidden="true" width="20" height="20" />
        </button>
        <button type="button" className="lit-boton" aria-label="Ver lista" aria-pressed={!covers} onClick={() => setLayout('list')}>
          <List aria-hidden="true" width="20" height="20" />
        </button>
        </span>
        <span className="lit-separa" aria-hidden="true" />
        <button type="button" className="lit-boton" aria-label="Filtros y orden" aria-description={activos ? `${activos} filtros adicionales` : undefined} aria-expanded={optionsOpen} onClick={() => setOptionsOpen((v) => !v)}>
          {activos > 0 && <b>{activos}</b>}<Filter aria-hidden="true" width="20" height="20" />
        </button>
        </div>
        {!visit && <AccesoPausa className="ql-launch"
          hidden={optionsOpen || !books.some(b => b.pausedAt) || (status !== 'reading' && books.some(b => b.status === 'reading' && !b.pausedAt))}>
          Lecturas en pausa · {books.filter(b=>b.pausedAt).length}
        </AccesoPausa>}
        {!visit && !optionsOpen && (status === 'want' || eligiendoDesdePiso) && (
          <div className="plab-proximas">
            {status === 'want' && found.length > 0 && <button type="button" className="ql-launch" aria-haspopup="dialog" onClick={() => elegir(true)}>¿Qué leo ahora?<span aria-hidden="true">›</span></button>}
            <button type="button" className="pr-launch" aria-haspopup="dialog" onClick={() => verLista(true)}>Mis próximas lecturas<span aria-hidden="true">›</span></button>
          </div>
        )}
        {coleccion && <button className="lit-boton pc-quitar" type="button" onClick={()=>seleccionar(null)} aria-label={'Quitar colección '+coleccion.title}>
          <span>{coleccion.title}</span><X aria-hidden="true" width="16" height="16" />
        </button>}
        {optionsOpen && (
          <div className="lit-opciones">
            <label>
              Ordenar por
              <select value={order} onChange={(e) => setOrder(e.target.value)}>
                {(visit ? VISIT_ORDERS : ORDERS).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            {!visit && <FiltrosLectura books={catalogo} valor={filtros} cambiar={cambiar} />}
            {!visit && (
              <label>
                <input type="checkbox" checked={onlyChosen} onChange={(e) => setOnlyChosen(e.target.checked)} /> Solo los expuestos en la habitación
              </label>
            )}
            {!visit && <button className="lit-boton" type="button" onClick={() => limpiar()}>Limpiar filtros</button>}
          </div>
        )}
        {onlyChosen && (
          <button type="button" className="lit-boton" onClick={() => setOnlyChosen(false)} aria-label="Quitar el filtro Expuestos">
            Expuestos <X aria-hidden="true" width="16" height="16" />
          </button>
        )}
      </header>
      {!visit && lista && <Suspense fallback={<p role="status">Abriendo la lista…</p>}>
        <Proximas light={luz} close={() => verLista(false)} />
      </Suspense>}
      {!visit && eligiendo && <Suspense fallback={<p role="status">Buscando lecturas…</p>}>
        <QueLeo books={books} candidates={found} custom={settings.customSagas} light={luz} close={() => elegir(false)}
          open={(book) => {
            elegir(false);
            // Dejar que useAtras retire la hoja antes de navegar a la ficha.
            setTimeout(() => open(book), 30);
          }} />
      </Suspense>}
      {abierto && disponible && <Suspense fallback={<p role="status">Abriendo colecciones…</p>}>
        <Colecciones key={userId} books={books} cerrar={()=>mostrar(false)}
          elegir={c=>{seleccionar(c); setOptionsOpen(false); mostrar(false);}}
          guardada={c=>{if(coleccion?.id===c.id) seleccionar(c);}} />
      </Suspense>}
      <div ref={list} className="plab-library__list">
        <ul style={{ height: totalRows * rowH }}>{rows}</ul>
        {/* Libo, bloque 4 (docs/qa/libo.md §3.5): la biblioteca vacía dice qué hacer, con Libo y un botón claro */}
        {!visit && !sorted.length && (onAdd || onImport) && (
          <div className="lit-vacia">
            <img src={poseUrl('abraza')} alt="" width="109" height="104" />
            <p className="lit-vacia__titulo">Tu estantería espera su primera historia</p>
            <p className="lit-vacia__texto">Busca un libro por su título, su autor o su ISBN{onImport ? ', o trae tu biblioteca de Goodreads' : ''}.</p>
            <div className="lit-vacia__botones">
              {onAdd && (
                <button type="button" className="lit-boton lit-boton--verde" onClick={onAdd}>
                  Añadir un libro
                </button>
              )}
              {onImport && (
                <button type="button" className="lit-boton" onClick={onImport}>
                  Importar de Goodreads
                </button>
              )}
            </div>
          </div>
        )}
        {!visit && sorted.length > 0 && !found.length && !optionsOpen && (
          <div className="lit-vacia">
            <p className="lit-vacia__titulo">No hay coincidencias</p>
            {query.trim() && searched === query && <Sugerencias key={query} books={seleccionados} query={query} elegir={texto => {
              setQuery(texto);
              root.current?.querySelector('input[type="search"]')?.focus({ preventScroll: true });
            }} />}
            {query.trim() && (ids || status !== 'all' || activos > 0 || onlyChosen) && (
              <button type="button" className="lit-boton" onClick={() => limpiar(true)}>Buscar sin filtros</button>
            )}
            <button type="button" className="lit-boton lit-boton--verde" onClick={() => limpiar()}>{query.trim() ? 'Mostrar toda la biblioteca' : 'Limpiar filtros'}</button>
          </div>
        )}
        {!visit && covers && found.length > 0 && shown >= found.length && (
          <p className="lit-pie">
            <img src="/assets/puerto/acabado/book.svg" alt="" />
            Tu biblioteca, a tu ritmo
          </p>
        )}
        {shown < found.length && (
          <button type="button" className="px-btn plab-library__more" onClick={() => setCount((c) => Math.min(found.length, c + BLOCK))}>
            Cargar {Math.min(BLOCK, found.length - shown)} más
          </button>
        )}
        {shown >= found.length && visit?.after}
      </div>
    </section>
  );
}

// Esperar una pausa antes de calcular alternativas. La consulta escrita nunca se sustituye automáticamente.
function Sugerencias({ books, query, elegir }) {
  const [resultado, actualizar] = useState(null);
  useEffect(() => {
    const id = setTimeout(() => actualizar({ books, opciones: sugerenciasBiblioteca(books, query) }), 180);
    return () => clearTimeout(id);
  }, [books, query]);
  if (resultado?.books !== books) return null;
  return resultado.opciones.length ? (
    <div className="lit-vacia__botones lit-sugerencias">
      <p className="lit-vacia__texto" role="status">¿Buscabas esto?</p>
      {resultado.opciones.map(({ texto, book }) => (
        <button key={texto} className="lit-boton" type="button" onClick={() => elegir(texto)}>
          <span aria-hidden="true"><RowCover book={book} /></span>
          <span>{book.title}<small>{book.author}</small><em>Buscar «{texto}»</em></span>
        </button>
      ))}
    </div>
  ) : <p className="lit-vacia__texto">Prueba con menos palabras o limita la búsqueda con «autor:» o «título:».</p>;
}
