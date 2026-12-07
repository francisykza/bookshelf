// Ficha del libro (SPEC §27.6–27.8, §28.5–28.8): un cuaderno de una página con tres pestañas. Ficha: ex-libris compacto,
// portada y título, estado, progreso, «Registrar lectura», valoración y favorito, y los detalles de la edición
// plegados. Diario (1.53, SPEC §51): «Mi diario» con tres secciones independientes —Reseña (valoración y opinión, con
// guardado explícito y borrador por libro), Notas (las anotaciones) e Historial (las sesiones del registro)—.
// Lectores: las opiniones de la comunidad. Solo presentación: los datos y operaciones son los de siempre.
import { BookMarked, ChevronDown, ChevronRight, Heart, Lock, Minus, MoreHorizontal, PenLine, Plus, Trash2, X } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { pageRustle } from '../../audio/ambientAudio';
import { playUiSound } from '../../audio/uiSounds';
import { EDGE_NAMES, FORMATS, STATUS, atLastPage, currentBook, visualEdition, audioHours, formatHours, formatPercent, hoursLeft, percentRead, progress, sprayedEdge, trackUnit } from '../../domain/books';
import { dayKey } from '../../domain/dates';
import { describeEntry, isActive } from '../../domain/reading';
import { chosenIds, roomLimit, toggleExhibit } from '../../features/pisoLab/roomSelection';
import { ReadingEntryForm } from '../panels/ReadingEntryForm';
import { LogUndoToast, UNDO_MS } from '../panels/ReadingLogSheet';
import { PixelChevron, PixelControl } from '../../ui/PixelIcon';
import { RatingInput } from './Rating';
import { Journal, useConfirmedSave } from './Annotations';
import { WaxSeal } from '../primitives';
import { draftDiffers } from '../../features/reviews/opinion';
import { useLibrary } from '../../state/useLibrary';
import { modalRoot } from '../panels/modalRoot';
import { PanelShell } from '../panels/PanelShell';
import { FilterBar, ModalCabecera, ToastNotification } from '../ui';

const ReviewExport = lazy(() => import('../../features/reviews/ReviewExport').then((m) => ({ default: m.ReviewExport })));
import { Cover, PhysicalBook, useCoverStatus } from '../shelf/BookItem';
import { ICONO_LUPA, PortadaHoja } from '../../features/portadas/PortadaHoja';
import { useCuentaOpcional } from '../../state/cloudSync';
import { EdgePicker } from './EditionPicker';
import { ElegantQuoteCard } from '../quotes/ElegantQuoteCard';
import { PublishControls } from '../../features/reviews/PublishControls';
import { EpubSection } from '../../features/epub/EpubSection';

// Las opiniones de la comunidad se cargan solo al abrirlas
const ReadersPanel = lazy(() => import('../../features/reviews/ReadersPanel').then((m) => ({ default: m.ReadersPanel })));

/** Sello del ex-libris (velero sobre las olas de la bahía), 48 px. */
function ExLibrisStamp() {
  const id = useId();
  return (
    <svg className="ex-libris__stamp" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <path id={`${id}-arc`} d="M18 60 A42 42 0 0 1 102 60" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="60" cy="60" r="49" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 3" />
      <text className="ex-libris__arc">
        <textPath href={`#${id}-arc`} startOffset="50%" textAnchor="middle">
          EX · LIBRIS
        </textPath>
      </text>
      <path d="M60 44 L60 74 M60 46 L76 70 L60 70 Z M58 50 L46 70 L58 70 Z" fill="currentColor" opacity="0.85" />
      <path d="M40 76 L80 76 L74 82 L46 82 Z" fill="currentColor" />
      <path d="M30 90 q7 -5 14 0 t14 0 t14 0 t14 0 t14 0" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function ExLibris({ owner, onRename }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(owner);
  return (
    <div className="ex-libris">
      <ExLibrisStamp />
      <p>
        De la biblioteca junto al mar de{' '}
        {editing ? (
          <input
            className="ex-libris__input"
            value={name}
            autoFocus
            maxLength={28}
            aria-label="Tu nombre en el ex-libris"
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              setEditing(false);
              onRename(name.trim() || owner);
            }}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        ) : (
          <button type="button" className="ex-libris__name" onClick={() => setEditing(true)} aria-label={`Cambiar el nombre del ex-libris: ${owner}`}>
            {owner}
            <PenLine aria-hidden="true" />
          </button>
        )}
      </p>
    </div>
  );
}

/** Progreso: posición y barra; por páginas, con el ajuste rápido de la página actual (la estimación vive en los detalles). */
function ProgressBlock({ book, onPage, pixel = false }) {
  const unit = trackUnit(book);
  const pct = percentRead(book);
  if (unit === 'percent') {
    return (
      <div className="sheet-progress">
        <p className="sheet-progress__line">
          <strong>{formatPercent(pct)} leído</strong>
          {!book.pageCount && <span>Sin paginación: el avance se registra en porcentaje.</span>}
        </p>
        <span className="page-controls__bar" style={{ '--p': `${pct}%` }} aria-hidden="true" />
      </div>
    );
  }
  const left = Math.max(0, (book.pageCount || 0) - book.currentPage);
  // Terminado: la posición solo se mira. Moverla lo devolvería a «Leyendo» sin querer; la relectura se empieza aparte
  if (book.status === 'read') {
    return (
      <div className="sheet-progress">
        <h3 className="sheet-progress__title">Tu lugar en esta historia</h3>
        <p className="sheet-progress__line">
          <strong>
            Pág. {book.currentPage.toLocaleString('es-ES')} de {book.pageCount.toLocaleString('es-ES')} · {formatPercent(pct)} leído
          </strong>
        </p>
        <span className="page-controls__bar" style={{ '--p': `${pct}%` }} aria-hidden="true" />
        <p className="sheet-progress__left">¡Terminado!</p>
      </div>
    );
  }
  return (
    <div className="sheet-progress">
      <h3 className="sheet-progress__title">Tu lugar en esta historia</h3>
      {/* Valor actual / total en su propia línea; los ajustes rápidos, en una fila equilibrada aparte */}
      <div className="sheet-progress__pages">
        <label className="sheet-progress__current">
          <span className="sheet-progress__label">Página</span>
          <input
            type="number"
            className="ink-input ink-input--num"
            min="0"
            max={book.pageCount}
            value={book.currentPage}
            onChange={(e) => onPage(Number(e.target.value))}
            aria-label="Página actual"
          />
        </label>
        <span className="sheet-progress__of">de {book.pageCount}</span>
      </div>
      <div className="sheet-progress__steps">
        <button type="button" className="round-btn craft craft--paper" onClick={() => onPage(book.currentPage - 10)} aria-label="Retroceder 10 páginas">
          −10
        </button>
        <button type="button" className="round-btn craft craft--paper" onClick={() => onPage(book.currentPage - 1)} aria-label="Retroceder una página">
          {pixel ? <PixelControl name="minus" /> : <Minus aria-hidden="true" />}
        </button>
        <button type="button" className="round-btn craft craft--paper" onClick={() => onPage(book.currentPage + 1)} aria-label="Avanzar una página">
          {pixel ? <PixelControl name="plus" /> : <Plus aria-hidden="true" />}
        </button>
        <button type="button" className="round-btn craft craft--paper" onClick={() => onPage(book.currentPage + 10)} aria-label="Avanzar 10 páginas">
          +10
        </button>
      </div>
      <input
        type="range"
        className="page-range"
        min="0"
        max={book.pageCount}
        value={book.currentPage}
        onChange={(e) => onPage(Number(e.target.value))}
        style={{ '--p': `${progress(book)}%` }}
        aria-label="Progreso de lectura"
      />
      <p className="sheet-progress__line">
        <strong>{formatPercent(pct)} leído</strong>
      </p>
      {/* Lo que queda, con los datos reales; terminado, sin cuentas negativas */}
      <p className="sheet-progress__left">{left > 0 ? `Te quedan ${left.toLocaleString('es-ES')} ${left === 1 ? 'página' : 'páginas'}` : '¡Terminado!'}</p>
    </div>
  );
}

/** Lo que tiene de especial cada edición, escrito como en la ficha de una librería anticuaria. */
const EDITION_NOTES = {
  hardcover: 'Tapas rígidas, bisagra marcada y sobrecubierta satinada.',
  paperback: 'Bolsillo de papel crema tostado, ya con marcas de lectura.',
  sprayed_edges: 'Cantos pintados a mano con el diseño que elijas.',
  leatherbound: 'Piel envejecida, cuatro nervios en el lomo y cantoneras de latón.',
  clothbound: 'Lino tejido con marco de foil dorado y cinta de seda.',
  annotated: 'Llena de post-its de colores y con su faja «Edición Anotada».',
  audiobook: 'Estuche acrílico de colección con sus cascos.',
};

/** «Detalles de mi edición»: total de páginas, unidad de seguimiento, velocidad y edición (plegado). */
function EditionDetails({ book, pagesPerHour, onUpdate, onTracking, onSpeed, title = 'Detalles de mi edición', detailsRef = null, icon = null }) {
  const unit = trackUnit(book);
  const left = unit === 'pages' ? hoursLeft(book, pagesPerHour) : 0;
  const edge = sprayedEdge(book);
  return (
    <details className="sheet-details" ref={detailsRef}>
      <summary>
        {icon}
        {icon ? <span>{title}</span> : title}
        {icon ? <PixelChevron next /> : <ChevronDown aria-hidden="true" />}
      </summary>
      <div className="sheet-details__body">
        <label className="sheet-field">
          <span>Total de páginas</span>
          <input
            type="number"
            className="ink-input ink-input--num"
            min="1"
            value={book.pageCount ?? ''}
            disabled={!book.pageCount}
            onChange={(e) => onUpdate({ pageCount: Math.max(1, Number(e.target.value) || 1) })}
            aria-label="Total de páginas"
          />
        </label>
        <label className="sheet-check">
          <input type="checkbox" checked={!book.pageCount} onChange={(e) => onUpdate({ pageCount: e.target.checked ? null : 300 })} />
          <span>Total de páginas desconocido</span>
        </label>
        <div className="tracking__unit" role="radiogroup" aria-label="Seguir el progreso por">
          <span>Seguir por</span>
          <button type="button" role="radio" aria-checked={unit === 'pages'} disabled={!book.pageCount} onClick={() => onTracking('pages')}>
            Páginas
          </button>
          <button type="button" role="radio" aria-checked={unit === 'percent'} onClick={() => onTracking('percent')}>
            Porcentaje
          </button>
        </div>
        <label className="sheet-field">
          <span>Velocidad</span>
          <input
            type="number"
            className="ink-input ink-input--num"
            min="5"
            max="300"
            value={pagesPerHour}
            onChange={(e) => onSpeed(Math.max(5, Math.min(300, Number(e.target.value) || 40)))}
            aria-label="Velocidad de lectura en páginas por hora"
          />
          <span>págs./h</span>
        </label>
        {left > 0 && <p className="edition-note">A este ritmo: ≈ {formatHours(left)} restantes</p>}
        <label className="sheet-field">
          <span>Edición</span>
          {/* Un libro con la edición retirada (e-reader) se ve y aparece aquí como bolsillo; su dato no cambia hasta
              que se elige una edición */}
          <select value={visualEdition(book)} onChange={(e) => onUpdate({ editionType: e.target.value })}>
            {Object.entries(FORMATS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        {visualEdition(book) === 'sprayed_edges' && <EdgePicker value={book.sprayedEdgeStyle} onChange={(sprayedEdgeStyle) => onUpdate({ sprayedEdgeStyle })} />}
        {visualEdition(book) === 'audiobook' && (
          <label className="sheet-field">
            <span>Duración</span>
            <input
              type="number"
              className="ink-input ink-input--num"
              min="1"
              max="99"
              value={audioHours(book)}
              onChange={(e) => onUpdate({ audioHours: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })}
              aria-label="Duración del audiolibro en horas"
            />
            <span>horas</span>
          </label>
        )}
        <p className="edition-note">
          {EDITION_NOTES[visualEdition(book)]}
          {book.editionType === 'kindle' ? ' Libro digital: sigues registrándolo como siempre.' : ''}
          {edge === 'gilded' ? ` · cantos en ${EDGE_NAMES.gilded.toLowerCase()}` : ''}
        </p>
      </div>
    </details>
  );
}

// Las tres pestañas de la ficha del piso. Las rutas antiguas (`left`, `right`, `notes`, `history`, `readers`…) caen en la suya
const LIT_TABS = [
  { id: 'lectura', label: 'Mi lectura', tone: 'sage' },
  { id: 'notas', label: 'Notas y citas', tone: 'blue' },
  { id: 'resena', label: 'Reseña', tone: 'terracotta' },
];
/** 1.223 · De dónde salió la portada, si no es la de siempre (la de su edición no lleva etiqueta). */
const ETIQUETA_PORTADA = { foto: 'Tu foto', otra: 'Otra edición' };
const LIT_ENTRY = { notes: 'notas', right: 'resena', review: 'resena', readers: 'resena' };
const longDate = (day) => new Date(`${day}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

/** «Mi recorrido»: solo hechos que constan en el registro y en el libro. */
function Recorrido({ book, log }) {
  const entries = log.filter((e) => e.bookId === book.id && isActive(e) && typeof e.date === 'string').sort((a, b) => a.date.localeCompare(b.date));
  const first = entries[0];
  const last = entries.at(-1);
  const today = dayKey();
  const items = [];
  if (first) items.push(`Comenzado el ${longDate(first.date)}`);
  if (last) items.push(`Última lectura · ${last.date === today ? 'Hoy' : longDate(last.date)}`);
  if (last?.pages > 0) items.push(`${last.pages.toLocaleString('es-ES')} ${last.pages === 1 ? 'página' : 'páginas'} en tu última sesión`);
  if (book.status === 'read' && book.finishedAt) items.push(`Terminado el ${new Date(book.finishedAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}`);
  return (
    <section className="lit-recorrido" aria-label="Mi recorrido">
      <h3>Mi recorrido</h3>
      {items.length ? (
        <ol>
          {items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      ) : (
        <p className="sheet-log__note">Aún no hay lecturas registradas de este libro.</p>
      )}
    </section>
  );
}

const TABS = [
  { id: 'left', label: 'Ficha' },
  { id: 'right', label: 'Diario' },
  { id: 'readers', label: 'Lectores' },
];

/** Secciones de «Mi diario». Los accesos directos abren la suya: `tab` «notes» o «history»; «right» abre la reseña. */
const SECTIONS = [
  { id: 'review', label: 'Reseña' },
  { id: 'notes', label: 'Notas' },
  { id: 'history', label: 'Historial' },
];
const DIARY_ENTRY = { right: 'review', review: 'review', notes: 'notes', history: 'history' };

export function BookDetailModal({ bookId, initialPage, onClose, onSwitch, onOpenProfile, onOpenReader, onComplete, timer, soundOn, onToggleSound, mainPlace = null }) {
  const { state, actions } = useLibrary();
  const book = state.books.find((b) => b.id === bookId);
  const [page, setPage] = useState(() => (DIARY_ENTRY[initialPage] ? 'right' : TABS.some((t) => t.id === initialPage) ? initialPage : 'left'));
  const [section, setSection] = useState(() => DIARY_ENTRY[initialPage] ?? 'review');
  const [litTab, setLitTab] = useState(() => LIT_ENTRY[initialPage] ?? 'lectura');
  const [menuOpen, setMenuOpen] = useState(false);
  // 1.223 · Buscar portada / foto de la portada
  const [portadaAbierta, setPortadaAbierta] = useState(false);
  const [portadaGuardada, setPortadaGuardada] = useState(false);
  const estadoPortada = useCoverStatus(book?.cover || '');
  const cuenta = useCuentaOpcional();
  const [readersOpen, setReadersOpen] = useState(initialPage === 'readers');
  const [exhibitNote, setExhibitNote] = useState('');
  const editionRef = useRef(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [shownQuote, setShownQuote] = useState(null);
  const [logging, setLogging] = useState(false);
  // Tras guardar, el formulario se cierra y queda «Lectura registrada» con «Deshacer» (los mismos 8 s que en la habitación)
  const [undo, setUndo] = useState(null);
  const [undone, setUndone] = useState(false);
  const logButton = useRef(null);
  useEffect(() => {
    if (!undo) return undefined;
    const id = setTimeout(() => setUndo((u) => (u === undo ? null : u)), Math.max(0, undo.at + UNDO_MS - Date.now()));
    return () => clearTimeout(id);
  }, [undo]);
  const [othersOpen, setOthersOpen] = useState(false);
  const scrollRef = useRef(null);
  const uid = useId();

  useEffect(() => {
    playUiSound('bookOpen');
  }, []);

  // Teclado del móvil: la hoja se ajusta a la parte visible del visor (el visor visual encoge; el de diseño, no), así
  // el campo activo y «Guardar reseña» no quedan debajo del teclado
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const root = document.documentElement.style;
    const fit = () => {
      const covered = window.innerHeight - vv.height > 80;
      if (covered) {
        root.setProperty('--sheet-vv-h', `${Math.round(vv.height)}px`);
        root.setProperty('--sheet-vv-top', `${Math.round(vv.offsetTop)}px`);
      } else {
        root.removeProperty('--sheet-vv-h');
        root.removeProperty('--sheet-vv-top');
      }
      const el = document.activeElement;
      // También cuando el teclado encoge la ventana entera (Android), no solo la parte visible (iPhone)
      if (el instanceof HTMLElement && el.matches('.book-sheet textarea, .book-sheet input, .lit-ficha textarea, .lit-ficha input')) requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' }));
    };
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    return () => {
      vv.removeEventListener('resize', fit);
      vv.removeEventListener('scroll', fit);
      root.removeProperty('--sheet-vv-h');
      root.removeProperty('--sheet-vv-top');
    };
  }, []);

  if (!book) return null;
  const { settings } = state;
  // `mainPlace`: el piloto del piso lo deja sobre la mesa, donde ya hay un libro aunque nadie lo haya elegido
  const isMain = mainPlace ? currentBook(state.books, settings)?.id === book.id : settings.currentBookId === book.id;
  const readingNow = state.books.filter((b) => b.status === 'reading');
  const update = (patch) => actions.updateBook(book.id, patch);
  const goTo = (id) => {
    if (id !== page) playUiSound('diaryTab');
    setPage(id);
    scrollRef.current?.scrollTo({ top: 0 });
  };
  const goSection = (id) => {
    if (id !== section) playUiSound('diaryTab');
    setSection(id);
    scrollRef.current?.scrollTo({ top: 0 });
  };
  const reviewPublished = book.publicReview?.status === 'published';
  const logBlock = (
            <div className="sheet-log">
              {atLastPage(book) && (
                <div className="sheet-log__finish">
                  <p>Ya vas por la última página y el libro sigue en «Leyendo».</p>
                  <button
                    type="button"
                    className="sheet-btn sheet-btn--primary craft craft--terra"
                    onClick={() => {
                      setUndo(null);
                      update({ status: 'read' });
                      setTimeout(() => actions.persistNow(), 0);
                      onComplete?.(book.id);
                    }}
                  >
                    Marcar como terminado
                  </button>
                </div>
              )}
              {book.status === 'read' ? (
                <>
                  <button
                    type="button"
                    className="sheet-btn sheet-btn--primary craft craft--terra"
                    onClick={() => {
                      setUndo(null);
                      setUndone(false);
                      actions.startReread(book.id);
                      setTimeout(() => actions.persistNow(), 0);
                    }}
                  >
                    <Plus aria-hidden="true" />
                    Empezar relectura
                  </button>
                  <p className="sheet-log__note">Vuelves a la página 0. La lectura anterior y sus sesiones se quedan en tu historial.</p>
                </>
              ) : (
                <button
                  ref={logButton}
                  type="button"
                  className="sheet-btn sheet-btn--primary craft craft--terra"
                  aria-expanded={logging}
                  onClick={() => {
                    setUndone(false);
                    setLogging((v) => !v);
                  }}
                >
                  {mainPlace ? <PixelControl name="plus" /> : <Plus aria-hidden="true" />}
                  Registrar lectura
                </button>
              )}
              {logging && book.status !== 'read' && (
                <ReadingEntryForm
                  date={dayKey()}
                  bookId={book.id}
                  onCancel={() => setLogging(false)}
                  onDone={(entry, meta) => {
                    // Si termina el libro, su reseña sustituye a la ficha (onComplete): aquí no se cierra nada
                    if (meta.completes) return;
                    const d = describeEntry(entry);
                    setLogging(false);
                    setUndone(false);
                    setUndo({ entry, before: meta.before, figuresBefore: meta.figuresBefore, text: d.advance ?? d.position ?? 'guardada', at: Date.now() });
                    // El botón que tenía el foco se ha ido con el formulario: vuelve a «Registrar lectura»
                    requestAnimationFrame(() => logButton.current?.focus({ preventScroll: true }));
                  }}
                  onComplete={(id) => onComplete?.(id)}
                />
              )}
              <LogUndoToast
                className="log-toast--inline"
                item={undo}
                onUndo={() => {
                  if (!undo) return;
                  actions.revertLog(undo.entry.id, undo.before, undo.figuresBefore);
                  setTimeout(() => actions.persistNow(), 0);
                  setUndo(null);
                  setUndone(true);
                  logButton.current?.focus({ preventScroll: true });
                }}
              />
              {undone && (
                <p className="sheet-log__note" role="status">
                  Registro deshecho: el progreso vuelve a como estaba.
                </p>
              )}
              {book.pastReads?.length > 0 && (
                <p className="sheet-log__note">
                  {book.pastReads.length === 1 ? 'Ya lo leíste una vez' : `Ya lo leíste ${book.pastReads.length} veces`}
                  {book.pastReads.at(-1)?.finishedAt ? `; la última terminó el ${new Date(book.pastReads.at(-1).finishedAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}.
                </p>
              )}
            </div>
  );
  const progressBlock = (
    <ProgressBlock
      book={book}
      pixel={Boolean(mainPlace)}
      onPage={(p) => {
        actions.setPage(book.id, p);
        if (p > book.currentPage) pageRustle(0.6);
      }}
    />
  );
  const epubBlock = (
    <EpubSection book={book} autoRead={initialPage === 'epub'} onOpenBook={(id) => onSwitch?.(id, 'epub')} onComplete={onComplete} timer={timer} soundOn={soundOn} onToggleSound={onToggleSound} />
  );
  const othersBlock = book.status === 'reading' && readingNow.length > 1 && onSwitch && (
    <nav className="reading-switch" aria-label="Libros que estás leyendo">
      <span className="reading-switch__label">Otras lecturas abiertas</span>
      {readingNow.map((b) => (
        <button
          key={b.id}
          type="button"
          className="reading-switch__book"
          aria-current={b.id === book.id ? 'true' : undefined}
          onClick={() => {
            if (b.id === book.id) return;
            actions.setSettings({ currentBookId: b.id });
            onSwitch(b.id);
          }}
          title={`${b.title} · ${formatPercent(percentRead(b))}`}
        >
          <span className="reading-switch__cover">
            <Cover book={b} />
          </span>
          <span className="reading-switch__text">
            <b>{b.title}</b>
            <em>{formatPercent(percentRead(b))}</em>
          </span>
        </button>
      ))}
    </nav>
  );

  // La ficha del piso: portada, progreso y acciones arriba, y tres pestañas de colores. Los datos y operaciones son los de siempre
  if (mainPlace) {
    const pct = percentRead(book);
    const sinPortada = estadoPortada === 'none' || estadoPortada === 'failed';
    const tituloLargo = book.title.length > 60;
    const abrirEdicion = () => {
      // Los datos de la edición viven en «Mi lectura»: desde otra pestaña hay que volver a ella
      setLitTab('lectura');
      if (editionRef.current) editionRef.current.open = true;
      requestAnimationFrame(() => editionRef.current?.scrollIntoView({ block: 'nearest' }));
    };
    const unit = trackUnit(book);
    const limit = roomLimit(window.location.search);
    const exhibited = chosenIds(settings).includes(book.id);
    const toggleExhibited = () => {
      const patch = toggleExhibit(settings, book.id, limit);
      if (patch) actions.setSettings(patch);
      setExhibitNote(patch ? '' : `Ya hay ${limit - 1} elegidos: retira alguno para exponer otro`);
    };
    const goLit = (id) => {
      if (id !== litTab) playUiSound('diaryTab');
      setLitTab(id);
      scrollRef.current?.scrollTo({ top: 0 });
    };
    return (
      <PanelShell onClose={onClose} label={`${book.title}, de ${book.author}`} variant="sheet">
        <div className="lit-ficha bs-literary" data-edition={visualEdition(book)}>
          {/* Design System, Fase 3: la cabecera verde con el título del libro, «Más acciones» y la «×» (vuelve a tu piso) */}
          <ModalCabecera
            className="lit-ficha__cabecera"
            titulo={book.title}
            claseTitulo="lt-modal__titulo--libro"
            onCerrar={onClose}
            etiquetaCerrar="Volver"
            despues={
              <button type="button" className="lt-modal__accion" aria-label="Más acciones" aria-haspopup="true" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
                <MoreHorizontal aria-hidden="true" width="20" height="20" />
              </button>
            }
          />
          {menuOpen && (
            <div className="lit-menu">
              <button
                type="button"
                className="lit-boton"
                onClick={() => {
                  setMenuOpen(false);
                  abrirEdicion();
                }}
              >
                Editar datos de la edición
              </button>
              <button
                type="button"
                className="lit-boton"
                onClick={() => {
                  setMenuOpen(false);
                  setPortadaAbierta(true);
                }}
              >
                {sinPortada ? 'Buscar portada' : 'Cambiar portada'}
              </button>
              {confirmDelete ? (
                <span className="confirm-inline">
                  ¿Sacarlo de tu librería?
                  <button
                    type="button"
                    className="link-btn link-btn--danger"
                    onClick={() => {
                      actions.removeBook(book.id);
                      onClose();
                    }}
                  >
                    Sí, quitar
                  </button>
                  <button type="button" className="link-btn" onClick={() => setConfirmDelete(false)}>
                    Cancelar
                  </button>
                </span>
              ) : (
                <button type="button" className="lit-boton" onClick={() => setConfirmDelete(true)}>
                  <Trash2 aria-hidden="true" width="18" height="18" /> Quitar de la librería
                </button>
              )}
            </div>
          )}
          <div ref={scrollRef} className="lit-ficha__cuerpo">
            <header className="lit-cab" data-largo={tituloLargo || undefined}>
              <span className="lit-cab__portada" style={{ background: 'var(--field)' }}>
                <Cover book={book} eager />
                {sinPortada ? (
                  <button type="button" className="por-boton" onClick={() => setPortadaAbierta(true)}>
                    {ICONO_LUPA}
                    <span>Buscar portada</span>
                  </button>
                ) : estadoPortada === 'loaded' && ETIQUETA_PORTADA[book.coverOrigen] ? (
                  <span className="por-etiqueta">{ETIQUETA_PORTADA[book.coverOrigen]}</span>
                ) : null}
              </span>
              <div>
                {!tituloLargo && <h2>{book.title}</h2>}
                <p>
                  {book.author}
                  {book.publishedDate && <span> · {book.publishedDate.slice(0, 4)}</span>}
                </p>
                <label>
                  <select value={book.status} aria-label="Estado de lectura" onChange={(e) => update({ status: e.target.value })}>
                    {Object.entries(STATUS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="lit-cab__edicion" onClick={abrirEdicion}>
                  Tu edición
                </button>
              </div>
              {tituloLargo && <h2>{book.title}</h2>}
              <img className="lit-cab__marca" src="/assets/puerto/acabado/bookmark.svg" alt="" />
            </header>
            <div className="lit-adorno" aria-hidden="true">
              <img src="/assets/puerto/acabado/laurel.svg" alt="" />
            </div>
            <div className="lit-progreso">
              <p className="lit-progreso__linea">
                <span>{unit === 'pages' && book.pageCount ? `${book.currentPage.toLocaleString('es-ES')} de ${book.pageCount.toLocaleString('es-ES')} páginas` : 'Progreso en porcentaje'}</span>
                <span>{formatPercent(pct)}</span>
              </p>
              <span className="lit-progreso__barra" style={{ '--p': `${pct}%` }} aria-hidden="true" />
            </div>
            {logBlock}
            {book.status === 'reading' ? (
              <button type="button" className="lit-expuesto" aria-pressed={isMain} onClick={() => actions.setSettings({ currentBookId: book.id })}>
                <img src="/assets/puerto/acabado/book.svg" alt="" />
                <span>{isMain ? mainPlace.on : mainPlace.off}</span>
                <ChevronRight aria-hidden="true" width="18" height="18" />
              </button>
            ) : (
              <button type="button" className="lit-expuesto" aria-pressed={exhibited} onClick={toggleExhibited}>
                <img src="/assets/puerto/acabado/book.svg" alt="" />
                <span>{exhibited ? 'Expuesto en tu habitación · retirar' : 'Exponer en tu habitación'}</span>
                <ChevronRight aria-hidden="true" width="18" height="18" />
              </button>
            )}
            {exhibitNote && (
              <p className="sheet-log__note" role="status">
                {exhibitNote}
              </p>
            )}
            <FilterBar
              className="lit-secciones"
              rol="pestanas"
              reparto
              etiqueta="Secciones de la ficha"
              opciones={LIT_TABS.map((t) => ({ id: t.id, etiqueta: t.label, props: { id: `${uid}-lit-${t.id}`, 'aria-controls': `${uid}-litp-${t.id}` } }))}
              valor={litTab}
              onCambiar={goLit}
            />
            {/* Las tres siguen montadas: un borrador de reseña o de nota no se pierde al cambiar de pestaña */}
            <div role="tabpanel" id={`${uid}-litp-lectura`} aria-labelledby={`${uid}-lit-lectura`} hidden={litTab !== 'lectura'} className="diary-panel">
              <Recorrido book={book} log={state.progress.readingLog} />
              <Journal book={book} log={state.progress.readingLog} meanings={settings.quoteMeanings} mode="history" pageSize={5} />
              {othersBlock}
              {/* Herramientas secundarias, plegadas: lo importante de esta pestaña es el recorrido */}
              <div className="lit-herramientas" role="group" aria-label="Herramientas del libro">
                <details>
                  <summary>
                    <img src="/assets/puerto/acabado/bookmark.svg" alt="" />
                    <span>Ajustar posición</span>
                    <PixelChevron next />
                  </summary>
                  {progressBlock}
                </details>
                {/* Si se llega directamente al lector del EPUB, el apartado ya está abierto */}
                <details open={initialPage === 'epub' || undefined}>
                  <summary>
                    <img src="/assets/puerto/acabado/archivo.svg" alt="" />
                    <span>Archivo EPUB</span>
                    {book.epub && <small>Vinculado</small>}
                    <PixelChevron next />
                  </summary>
                  {epubBlock}
                </details>
                <details>
                  <summary>
                    <img src="/assets/puerto/acabado/book.svg" alt="" />
                    <span>Sobre el libro</span>
                    <PixelChevron next />
                  </summary>
                  <div>
                    <p className="sheet-synopsis">{book.synopsis || 'Sin sinopsis todavía.'}</p>
                    {!!book.categories.length && (
                      <ul className="chips">
                        {book.categories.slice(0, 3).map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    )}
                    <ExLibris owner={settings.owner} onRename={(owner) => actions.setSettings({ owner })} />
                  </div>
                </details>
                <EditionDetails title="Datos de la edición" icon={<img src="/assets/puerto/acabado/libros.svg" alt="" />} detailsRef={editionRef} book={book} pagesPerHour={settings.pagesPerHour} onUpdate={update} onTracking={(u) => actions.setTracking(book.id, u)} onSpeed={(pagesPerHour) => actions.setSettings({ pagesPerHour })} />
              </div>
            </div>
            <div role="tabpanel" id={`${uid}-litp-notas`} aria-labelledby={`${uid}-lit-notas`} hidden={litTab !== 'notas'} className="diary-panel">
              <Journal book={book} log={state.progress.readingLog} meanings={settings.quoteMeanings} onShow={setShownQuote} mode="notes" />
            </div>
            <div role="tabpanel" id={`${uid}-litp-resena`} aria-labelledby={`${uid}-lit-resena`} hidden={litTab !== 'resena'} className="diary-panel">
              <MyReview book={book} owner={settings.owner} onUpdate={update} onOpenProfile={onOpenProfile} onBack={() => goLit('lectura')} />
              <button type="button" className="fav-btn" aria-pressed={book.favorite} onClick={() => update({ favorite: !book.favorite })} title={book.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'}>
                <Heart aria-hidden="true" />
                <span>Favorito</span>
              </button>
              <details open={readersOpen} onToggle={(e) => setReadersOpen(e.currentTarget.open)}>
                <summary>
                  <span>Voces de lectores</span>
                  <PixelChevron next />
                </summary>
                {readersOpen && (
                  <Suspense fallback={<p className="social-note">Abriendo…</p>}>
                    <ReadersPanel book={book} onUpdate={update} onOpenReader={onOpenReader} />
                  </Suspense>
                )}
              </details>
            </div>
          </div>
        </div>
        {shownQuote && (
          <QuoteViewer
            quote={shownQuote}
            book={book}
            pinned={settings.pinnedQuote?.text === shownQuote.text}
            onPin={() =>
              actions.setSettings({
                pinnedQuote: settings.pinnedQuote?.text === shownQuote.text ? null : { text: shownQuote.text, author: book.author, work: book.title },
              })
            }
            onClose={() => setShownQuote(null)}
          />
        )}
        {portadaAbierta && (
          <PortadaHoja
            book={book}
            userId={cuenta?.id ?? null}
            onCerrar={() => setPortadaAbierta(false)}
            onGuardar={(patch) => {
              update({ ...patch, coverBuscadaEn: new Date().toISOString() });
              setPortadaAbierta(false);
              setPortadaGuardada(true);
            }}
          />
        )}
        <ToastNotification className="por-aviso" abierto={portadaGuardada} onCerrar={() => setPortadaGuardada(false)}>
          Portada guardada
        </ToastNotification>
      </PanelShell>
    );
  }

  return (
    <PanelShell onClose={onClose} label={`${book.title}, de ${book.author}`} variant="sheet">
      {/* Design System, Fase 3: sin el cuaderno de anillas; la cabecera verde con el título y las páginas como filtros */}
      <div className="book-sheet lt-modal--hoja" data-page={page} data-edition={visualEdition(book)}>
        <ModalCabecera className="book-sheet__cabecera" titulo={book.title} claseTitulo="lt-modal__titulo--libro" onCerrar={onClose} />
        <div className="lt-modal__filtros book-sheet__bar">
          <FilterBar
            rol="pestanas"
            reparto
            etiqueta="Páginas del libro"
            opciones={TABS.map((t) => ({ id: t.id, etiqueta: t.label, props: t.id === 'readers' ? { 'data-readers': true } : undefined }))}
            valor={page}
            onCambiar={goTo}
          />
        </div>

        <div ref={scrollRef} className="book-sheet__scroll">
          <section className="sheet-page sheet-page--ficha" aria-label="Ficha del libro" hidden={page !== 'left'}>
            <ExLibris owner={settings.owner} onRename={(owner) => actions.setSettings({ owner })} />
            <header className="sheet-head">
              <span className="sheet-head__cover" aria-hidden="true">
                <PhysicalBook book={book} variant="sheet" />
              </span>
              <div className="sheet-head__text">
                <h2>{book.title}</h2>
                <p>
                  {book.author}
                  {book.publishedDate && <span> · {book.publishedDate.slice(0, 4)}</span>}
                </p>
                {!!book.categories.length && (
                  <ul className="chips">
                    {book.categories.slice(0, 3).map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                )}
              </div>
            </header>

            <div className="sheet-status" role="radiogroup" aria-label="Balda">
              {Object.entries(STATUS).map(([k, v]) => (
                <button key={k} type="button" role="radio" aria-checked={book.status === k} className="paper-chip craft craft--choice" onClick={() => update({ status: k })}>
                  {v}
                </button>
              ))}
            </div>
            {book.status === 'reading' && (
              <button type="button" className="link-btn sheet-main" aria-pressed={isMain} onClick={() => actions.setSettings({ currentBookId: book.id })}>
                <BookMarked aria-hidden="true" />
                {isMain ? (mainPlace?.on ?? 'Es el libro abierto sobre tu cama') : (mainPlace?.off ?? 'Dejarlo abierto sobre la cama')}
              </button>
            )}
            {/* Otras lecturas abiertas: una línea con «Ver», que despliega el selector de siempre (toca otro para
                abrirlo en la cama); sin otras lecturas, no se pinta */}
            {book.status === 'reading' && readingNow.length > 1 && onSwitch && (
              <div className="reading-others">
                <span className="reading-others__label">Otras lecturas abiertas</span>
                <button type="button" className="reading-others__toggle" aria-expanded={othersOpen} aria-controls="reading-switch" onClick={() => setOthersOpen((v) => !v)}>
                  {othersOpen ? 'Ocultar' : 'Ver'}
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
            )}
            {book.status === 'reading' && readingNow.length > 1 && onSwitch && othersOpen && (
              <nav id="reading-switch" className="reading-switch" aria-label="Libros que estás leyendo">
                <span className="reading-switch__label">Leyendo ahora</span>
                {readingNow.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className="reading-switch__book"
                    aria-current={b.id === book.id ? 'true' : undefined}
                    onClick={() => {
                      if (b.id === book.id) return;
                      actions.setSettings({ currentBookId: b.id });
                      onSwitch(b.id);
                    }}
                    title={`${b.title} · ${formatPercent(percentRead(b))}`}
                  >
                    <span className="reading-switch__cover">
                      <Cover book={b} />
                    </span>
                    <span className="reading-switch__text">
                      <b>{b.title}</b>
                      <em>{formatPercent(percentRead(b))}</em>
                    </span>
                  </button>
                ))}
              </nav>
            )}

            <ProgressBlock
              book={book}
              onPage={(p) => {
                actions.setPage(book.id, p);
                if (p > book.currentPage) pageRustle(0.6);
              }}
            />

            {/* 1.56 (SPEC §54.3): «Leer aquí», el EPUB vinculado a este ejemplar (solo en este dispositivo), bajo el
                progreso; `tab: 'epub'` llega con la intención de leer */}
            <EpubSection
              book={book}
              autoRead={initialPage === 'epub'}
              onOpenBook={(id) => onSwitch?.(id, 'epub')}
              onComplete={onComplete}
              timer={timer}
              soundOn={soundOn}
              onToggleSound={onToggleSound}
            />

            {/* El mismo formulario de registro del calendario; si termina el libro, abre la reseña de terminar. Al guardar
                se cierra y deja «Deshacer», como el registro de la habitación */}
            {logBlock}

            <div className="sheet-rating">
              <RatingInput value={book.rating} onChange={(rating) => update({ rating })} />
              <button
                type="button"
                className="fav-btn"
                aria-pressed={book.favorite}
                onClick={() => update({ favorite: !book.favorite })}
                title={book.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
              >
                <Heart aria-hidden="true" />
                <span>Favorito</span>
              </button>
            </div>

            <EditionDetails
              book={book}
              pagesPerHour={settings.pagesPerHour}
              onUpdate={update}
              onTracking={(unit) => actions.setTracking(book.id, unit)}
              onSpeed={(pagesPerHour) => actions.setSettings({ pagesPerHour })}
            />

            <details className="sheet-details">
              <summary>
                Sinopsis
                <ChevronDown aria-hidden="true" />
              </summary>
              <p className="sheet-details__body sheet-synopsis">{book.synopsis || 'Sin sinopsis todavía. Puedes escribir tus primeras impresiones en el diario.'}</p>
            </details>

            <div className="page__foot">
              {/* Rincón 01: el libro de frente en la estantería de la habitación (una preferencia: el id del ejemplar) */}
              <button
                type="button"
                className="link-btn sheet-feature"
                aria-pressed={settings.roomFeaturedId === book.id}
                onClick={() => actions.setSettings({ roomFeaturedId: settings.roomFeaturedId === book.id ? null : book.id })}
              >
                <BookMarked aria-hidden="true" /> {settings.roomFeaturedId === book.id ? 'Expuesto en tu estantería · dejar de exponer' : 'Exponer en tu estantería'}
              </button>
              {confirmDelete ? (
                <span className="confirm-inline">
                  ¿Sacarlo de tu librería?
                  <button
                    type="button"
                    className="link-btn link-btn--danger"
                    onClick={() => {
                      actions.removeBook(book.id);
                      onClose();
                    }}
                  >
                    Sí, quitar
                  </button>
                  <button type="button" className="link-btn" onClick={() => setConfirmDelete(false)}>
                    Cancelar
                  </button>
                </span>
              ) : (
                <button type="button" className="link-btn link-btn--danger" onClick={() => setConfirmDelete(true)}>
                  <Trash2 aria-hidden="true" /> Quitar de la librería
                </button>
              )}
            </div>
          </section>

          <section className="sheet-page sheet-page--journal" aria-label="Mi diario" hidden={page !== 'right'}>
            <header className="diary-head">
              <h3 className="sheet-title">Mi diario</h3>
              <p className="sheet-private">
                <Lock aria-hidden="true" /> {reviewPublished ? 'Solo para ti, salvo tu reseña publicada' : 'Solo para ti'}
              </p>
              <SheetSprig />
            </header>
            <div className="diary-sections" role="tablist" aria-label="Secciones del diario">
              {SECTIONS.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`${uid}-tab-${t.id}`}
                  aria-controls={`${uid}-panel-${t.id}`}
                  aria-selected={section === t.id}
                  tabIndex={section === t.id ? 0 : -1}
                  onClick={() => goSection(t.id)}
                  onKeyDown={(e) => {
                    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
                    if (!dir) return;
                    e.preventDefault();
                    const next = (i + dir + SECTIONS.length) % SECTIONS.length;
                    goSection(SECTIONS[next].id);
                    e.currentTarget.parentElement.querySelectorAll('[role="tab"]')[next]?.focus();
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {/* Las tres secciones siguen montadas: el borrador de la reseña o de una nota no se pierde al cambiar */}
            <div className="diary-panel" role="tabpanel" id={`${uid}-panel-review`} aria-labelledby={`${uid}-tab-review`} hidden={section !== 'review'}>
              <MyReview book={book} owner={settings.owner} onUpdate={update} onOpenProfile={onOpenProfile} onBack={() => goTo('left')} />
            </div>
            <div className="diary-panel" role="tabpanel" id={`${uid}-panel-notes`} aria-labelledby={`${uid}-tab-notes`} hidden={section !== 'notes'}>
              <Journal book={book} log={state.progress.readingLog} meanings={settings.quoteMeanings} onShow={setShownQuote} mode="notes" />
            </div>
            <div className="diary-panel" role="tabpanel" id={`${uid}-panel-history`} aria-labelledby={`${uid}-tab-history`} hidden={section !== 'history'}>
              <Journal book={book} log={state.progress.readingLog} meanings={settings.quoteMeanings} mode="history" />
            </div>
          </section>

          {page === 'readers' && (
            <section className="sheet-page sheet-page--readers" aria-label="Lectores">
              <h3 className="sheet-title">Voces de lectores</h3>
              <Suspense fallback={<p className="social-note">Abriendo…</p>}>
                <ReadersPanel book={book} onUpdate={update} onOpenReader={onOpenReader} />
              </Suspense>
            </section>
          )}
        </div>
      </div>
      {shownQuote && (
        <QuoteViewer
          quote={shownQuote}
          book={book}
          pinned={settings.pinnedQuote?.text === shownQuote.text}
          onPin={() =>
            actions.setSettings({
              pinnedQuote: settings.pinnedQuote?.text === shownQuote.text ? null : { text: shownQuote.text, author: book.author, work: book.title },
            })
          }
          onClose={() => setShownQuote(null)}
        />
      )}
    </PanelShell>
  );
}

/** Ramita botánica en la esquina de los títulos del cuaderno (recurso ilustrado, decoración). */
function SheetSprig() {
  return <img className="sheet-sprig" src="/assets/bookshelf/notebook/botanical-sprig.webp" alt="" width="160" height="249" aria-hidden="true" />;
}


/**
 * Estado inequívoco de la reseña (SPEC §28.8): privada, cambios sin publicar o publicada. Se deriva de los datos
 * reales (la copia pública guardada) y nunca cambia la visibilidad por sí sola.
 */
function ReviewState({ book, draft }) {
  const pub = book.publicReview;
  const published = pub?.status === 'published';
  const changed = published && draftDiffers({ ...book, review: draft });
  const label = !published ? 'Privada · solo la ves tú' : changed ? 'Publicada · con cambios sin publicar' : 'Publicada · al día';
  return (
    <p className="review-state" data-state={!published ? 'private' : changed ? 'draft' : 'published'}>
      {published && !changed ? <WaxSeal size={28} /> : <Lock aria-hidden="true" />}
      <span>{label}</span>
    </p>
  );
}

// Borrador de la reseña por libro (sessionStorage, como las notas): sobrevive a cambiar de sección, cerrar la ficha o
// recargar, y se descarta solo cuando el guardado se confirma
const reviewDraftKey = (bookId) => `bookshelf:review-draft:${bookId}`;
function readReviewDraft(bookId) {
  try {
    return sessionStorage.getItem(reviewDraftKey(bookId));
  } catch {
    return null;
  }
}
function writeReviewDraft(bookId, text) {
  try {
    if (text == null) sessionStorage.removeItem(reviewDraftKey(bookId));
    else sessionStorage.setItem(reviewDraftKey(bookId), text);
  } catch {
    // sin almacenamiento de sesión: el borrador vive mientras la ficha siga abierta
  }
}

/**
 * «Mi reseña» (SPEC §51): valoración (la misma de la Ficha; se guarda al tocarla) y opinión con «Guardar reseña».
 * Guardar escribe en el dispositivo y lo confirma; nunca publica. Si falla, el texto sigue y se puede reintentar.
 */
function MyReview({ book, owner, onUpdate, onOpenProfile, onBack }) {
  const uid = useId();
  const saved = book.review ?? '';
  const [text, setText] = useState(() => readReviewDraft(book.id) ?? saved);
  const base = useRef(saved);
  const fieldRef = useRef(null);
  const saving = useConfirmedSave((t) => (book.review ?? '') === t);
  const dirty = text !== saved;
  const [exporting, setExporting] = useState(false);
  const closeExport = useCallback(() => setExporting(false), []);

  // La reseña guardada cambia por otra vía (la nube, la reseña al terminar): si el campo no se ha tocado, se adopta;
  // si hay un borrador, se respeta
  useEffect(() => {
    if (saved === base.current) return;
    setText((t) => (t === base.current ? saved : t));
    base.current = saved;
  }, [saved]);
  useEffect(() => {
    writeReviewDraft(book.id, dirty || saving.status === 'error' ? text : null);
  }, [book.id, text, dirty, saving.status]);
  // El campo crece con el texto: un solo desplazamiento, el de la hoja
  useEffect(() => {
    const el = fieldRef.current;
    if (!el || !el.offsetParent) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  });

  const submit = () => {
    if (saving.status === 'saving') return;
    // Sin cambios: solo se confirma que lo guardado está escrito en el dispositivo (no se duplica nada)
    if (!dirty) return saving.retry();
    const value = text;
    saving.save(
      () => onUpdate({ review: value }),
      value,
      () => {
        base.current = value;
        writeReviewDraft(book.id, null);
        playUiSound('noteSave');
      },
    );
  };
  // Firma con el nombre del ex-libris; el valor de fábrica («Lectora») no es un nombre y no se firma con él
  const name = owner?.trim() && owner.trim() !== 'Lectora' ? owner.trim() : '';

  return (
    <div className="my-review-page" role="group" aria-labelledby={`${uid}-title`}>
      <h4 className="my-review-page__title" id={`${uid}-title`}>
        Mi reseña
      </h4>
      <p className="my-review-page__lead">Lo que esta historia te está dejando.</p>
      <p className="my-review-page__hint">Puedes escribirla mientras lees.</p>
      <div className="diary-sheet">
        <h5 className="diary-sheet__label" id={`${uid}-rating`}>
          Tu valoración
        </h5>
        <RatingInput variant="sheet" labelledBy={`${uid}-rating`} value={book.rating} onChange={(rating) => onUpdate({ rating })} />
        <textarea
          ref={fieldRef}
          className="diary-sheet__field"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (saving.status === 'saved') saving.setStatus('idle');
          }}
          placeholder="¿Qué te está haciendo sentir este libro?"
          aria-label="Tu reseña"
          rows={6}
        />
        <p className="diary-sheet__sign">
          {name && <span className="diary-sheet__name">— {name}</span>}
          <img className="diary-sheet__sprig" src="/assets/bookshelf/notebook/botanical-sprig.webp" alt="" width="160" height="249" aria-hidden="true" />
        </p>
      </div>
      <ReviewState book={book} draft={text} />
      <button type="button" className="sheet-btn sheet-btn--primary craft craft--terra review-save" disabled={saving.status === 'saving'} aria-busy={saving.status === 'saving' || undefined} aria-describedby={`${uid}-status`} onClick={submit}>
        {saving.status === 'saving' ? 'Guardando…' : 'Guardar reseña'}
      </button>
      <p id={`${uid}-status`} className="review-save__status" data-status={saving.status} role={saving.status === 'error' ? 'alert' : 'status'}>
        {saving.status === 'error' ? (
          <>
            No se ha podido guardar en este dispositivo. Tu texto sigue aquí.{' '}
            <button type="button" className="link-btn" onClick={saving.retry}>
              Reintentar
            </button>
          </>
        ) : saving.status === 'saved' && !dirty ? (
          'Reseña guardada en este dispositivo'
        ) : dirty ? (
          'Cambios sin guardar'
        ) : null}
      </p>
      <PublishControls book={book} onUpdate={onUpdate} onOpenProfile={onOpenProfile} unsaved={dirty} />
      {text.trim() && (
        <button type="button" className="sheet-btn craft review-image-btn" onClick={() => setExporting(true)}>
          Crear imagen de la reseña
        </button>
      )}
      {exporting && (
        <>
          {/* Con la hoja de la imagen abierta, Escape la cierra a ella y no a la ficha (lo mira PanelShell) */}
          <span hidden data-escape-local="open" />
          <Suspense fallback={null}>
            <ReviewExport book={book} texto={text} nombre={name} root={modalRoot()} onClose={closeExport} />
          </Suspense>
        </>
      )}
      <button type="button" className="link-btn review-back" onClick={onBack}>
        Volver a la ficha
      </button>
    </div>
  );
}

/** Visor de una cita de tus libros como carta de algodón y lacre (ya vive en tu diario de lectura). */
function QuoteViewer({ quote, book, pinned, onPin, onClose }) {
  useEffect(() => {
    // Escape cierra solo la carta, no el libro abierto
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  return createPortal(
    <div className="equote-viewer" role="dialog" aria-label={`Cita de ${book.title}`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="equote-viewer__inner">
        <button type="button" className="icon-btn equote-viewer__close" onClick={onClose} aria-label="Cerrar la carta">
          <X aria-hidden="true" />
        </button>
        <ElegantQuoteCard text={quote.text} author={book.author} work={`${book.title}${quote.page ? ` · pág. ${quote.page}` : ''}`} onPin={onPin} pinned={pinned} />
      </div>
    </div>,
    modalRoot(),
  );
}
