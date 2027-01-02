// «Registrar lectura» desde el libro de la cama (SPEC §38.4, §45, §46): una vista enfocada con un selector de lectura
// visible al principio, la fecha y el MISMO formulario de registro de siempre (`ReadingEntryForm`: tres modos, un
// único campo, vista previa, validación, correcciones y guardado sin duplicados). Salvo en Mi semana, al guardar el último borrador se cierra y la
// habitación ofrece «Deshacer». Cerrar con algo escrito pide confirmación: nunca se descarta en silencio.
//
// Selector (1.289): empieza en el libro con el que se abrió (el de la cama) o en «Elige una lectura»; nunca escoge uno
// por su cuenta. Muestra primero las lecturas en curso y, con «Otros libros», el resto (pendientes y
// abandonados). Cada libro visitado conserva su propio formulario montado (y su borrador) mientras la vista está
// abierta, así que cambiar de libro no arrastra ni pierde lo escrito; el guardado usa siempre el libro de su
// formulario. Elegir aquí no cambia el libro de la cama ni el estado de ninguno.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSesionPendiente } from '../../hooks/useSesionPendiente';
import { RetomarRato } from './RetomarRato';
import { PrepararLibo, detalleLibo } from './PrepararLibo';
import { RelojLibo } from './RelojLibo';
import { MiRato, ResumenRato } from './MiRato';
import { useCuentaOpcional } from '../../state/cloudSync';
import { MarcaLectura } from '../book/MarcaLectura';
import { useLuzBarrio } from '../book/useLuzBarrio';
import { playUiSound } from '../../audio/uiSounds';
import './aquiLoDejamos.css';
import { newId, formatPercent, percentRead, progressLabel } from '../../domain/books';
import { PortIcon } from '../../ui/PortIcon';
import { dayKey, parseDay } from '../../domain/dates';
import { useAtras } from '../../hooks/useAtras';
import { AccesosLectura } from './AccesosLectura';
import { repartoPlan } from '../../domain/planLectura';
import { paisajeDia } from '../../domain/miDiaLector';
import { MisLecturas } from './MisLecturas';
import { lecturaIntacta, useLibrary } from '../../state/useLibrary';
import { Cover } from '../shelf/BookItem';
import { PanelShell } from './PanelShell';
import { ReadingEntryForm } from './ReadingEntryForm';

export function ReadingLogSheet(props) {
  const account=useCuentaOpcional();
  return <Registro key={account?.id ?? 'local'} {...props} owner={account?.id}/>;
}
function Registro({ desdeLibo, onCompania, owner, onSummary, timer, pendingReport, bookId, initialWeek = false, initialDate, onClose, onSaved, onComplete, undo, onUndo }) {
  const { state } = useLibrary();
  const luz = useLuzBarrio();
  const guide=timer?.guide;
  const [timed,setTimed]=useState({});
  const [cancel,setCancel]=useState(false);
  const guidedBook=guide && owner===guide.owner && state.books.find(b=>b.id===guide.id && (b.startedAt ?? null)===(guide.cycle ?? null) && b.status==='reading' && !b.pausedAt);
  const [juntos, sentar] = useState(false);
  const [foco, setFoco] = useState(false);
  const conLibo = Boolean(juntos && onCompania && guidedBook && !cancel);
  const today = dayKey();
  const date = initialDate && initialDate <= today ? initialDate : today;
  const recovery=useSesionPendiente(timer,owner,state,date===today);
  const saved=recovery.pending;
  const savedBook=saved && state.books.find(b=>b.id===saved.id && (b.startedAt ?? null)===saved.cycle && b.status==='reading' && !b.pausedAt);
  const [presentar, mostrarFicha] = useState(Boolean(desdeLibo && onCompania));
  const candidato = presentar && state.books.find(b=>b.id===bookId && b.status==='reading' && !b.pausedAt);
  const idLibo = conLibo ? guidedBook.id : !guide && !savedBook && candidato ? candidato.id : null;
  useEffect(() => {
    if (!idLibo) return;
    onCompania({id: idLibo, foco});
    return () => onCompania(null);
  }, [idLibo, onCompania, foco]);
  useEffect(() => { if (!conLibo) setFoco(false); }, [conLibo]);
  useEffect(() => { if (!guide || cancel) sentar(false); }, [guide, cancel]);
  const clear=timer?.clearGuided;
  useEffect(()=>()=>clear?.(),[clear]);
  const askStop=useCallback(()=>{
    if(timer?.running)timer.pause();
    setCancel(true);
  },[timer?.running,timer?.pause]);
  const [cambio, setCambio] = useState(false);
  const recovering=Boolean(savedBook && (presentar || recovery.visible) && !guide);
  const previa = presentar && !recovering && !guide;
  const aplazar = () => { recovery.later(); if (presentar) onClose(); };
  // Libro elegido en el formulario (no el de la cama: cambiarlo aquí no toca nada fuera)
  const [selectedId, setSelectedId] = useState(() => (state.books.some((b) => b.id === bookId) ? bookId : null));
  // Formularios ya abiertos en esta vista: cada uno guarda su borrador
  const [visited, setVisited] = useState(() => (selectedId ? [selectedId] : []));
  const [dirtyMap, setDirtyMap] = useState({});
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [open, setOpen] = useState(initialWeek);
  const [dia, setDia] = useState(null);
  const [rato, setRato] = useState(false);
  const [fromWeek, setFromWeek] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [ultimo, setUltimo] = useState(null);
  const [resena, posponer] = useState(null);
  const bodyRef = useRef(null);
  const keepRef = useRef(null);
  const volver = useRef(false);
  const [directWeek, setDirectWeek] = useState(initialWeek);
  const weekRef = useRef(null);
  const triggerRef = useRef(null);

  const informe=timed[selectedId];
  const book = state.books.find((b) => b.id === selectedId && !b.pausedAt) ?? null;

  // Teclado del móvil: el campo enfocado se coloca en la parte visible del visor
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const keep = () => {
      const el = document.activeElement;
      if (!(el instanceof HTMLElement) || !bodyRef.current?.contains(el) || !el.matches('input, select, textarea')) return;
      // 1.59 (SPEC §59.8): se desplaza el panel por dentro, no la página (eso subía el título bajo la barra de iOS)
      const panel = bodyRef.current;
      if (!panel) return;
      const box = panel.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      // El pie con «Guardar» es fijo: lo que quede detrás tampoco se ve
      const foot = panel.querySelector('.reading-form__actions')?.offsetHeight ?? 0;
      if (r.top < box.top + 12 || r.bottom > box.bottom - foot - 12) panel.scrollTop += r.top - box.top - (box.height - foot - r.height) / 2;
    };
    const sheet = bodyRef.current;
    vv.addEventListener('resize', keep);
    sheet?.addEventListener('focusin', keep);
    return () => {
      vv.removeEventListener('resize', keep);
      sheet?.removeEventListener('focusin', keep);
    };
  }, []);

  useEffect(() => void playUiSound('panel-open'), []);

  const dirty = Object.values(dirtyMap).some(Boolean);
  const salir = useCallback(() => {
    if (resena && state.books.some(b => b.id === resena && b.status === 'read')) onComplete?.(resena);
    else onClose();
  }, [resena, state.books, onComplete, onClose]);
  const closeList = useCallback(() => {
    volver.current = true;
    setRato(false);
    setDia(null);
    setOpen(false);
  }, []);
  useAtras(open, closeList);
  useAtras(Boolean(dia), () => setDia(null));
  useAtras(rato, () => setRato(false));
  useAtras(Boolean(guide),askStop);
  useAtras(conLibo && foco, () => setFoco(false));
  useAtras(recovering,aplazar);
  // Todas las salidas (×, «Cancelar», Escape, tocar fuera) pasan por aquí
  const requestClose = useCallback(() => {
    if (busy) return;
    if (previa) return onClose();
    if (recovering) return aplazar();
    if (guide) return askStop();
    if (dia) return setDia(null);
    if (rato) return setRato(false);
    if (open) return closeList();
    if (dirty) setAsking(true);
    else {
      playUiSound('panel-close');
      salir();
    }
  }, [busy, dirty, salir, open, closeList, rato, dia, guide, askStop, recovering, recovery, previa, presentar, onClose]);
  useEffect(() => {
    if (asking) keepRef.current?.focus();
  }, [asking]);

  useEffect(() => {
    if (open || volver.current) bodyRef.current?.scrollTo(0, 0);
    if (!open && volver.current) {
      (directWeek ? weekRef.current : triggerRef.current)?.focus({ preventScroll: true });
      volver.current = false;
    }
  }, [open, directWeek, rato, dia, Boolean(guide), recovering]);
  const pick = (id, week = false) => {
    if (busy) return;
    setDirectWeek(false);
    setFromWeek(week);
    if (id !== selectedId) setCambio(true);
    setSelectedId(id);
    setAsking(false);
    setVisited(v => v.includes(id) ? v : [...v, id]);
    closeList();
  };
  useEffect(()=>{
    if(!guide?.finished || !guidedBook)return;
    const completar = () => {
      setTimed(prev=>({...prev,[guide.id]:{...guide, conLibo}}));
      setCancel(false);
      clear();
      pick(guide.id);
    };
    if (!conLibo || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return completar();
    const fin = setTimeout(completar, 1050);
    return () => clearTimeout(fin);
  },[guide,guidedBook,clear,conLibo]);
  const setDirtyFor = useCallback((id, value) => setDirtyMap(m => m[id] === value ? m : { ...m, [id]: value }), []);
  const pendiente = visited.find(id => id !== selectedId && dirtyMap[id]);
  const guardado = (entry, meta) => {
    if(timed[entry.bookId]) recovery.discard(timed[entry.bookId]);
    setTimed(prev=>{const next={...prev}; delete next[entry.bookId];return next;});
    const returnWeek = fromWeek && !meta.completes && !pendiente;
    if (returnWeek) {
      // Volver con el aviso de Deshacer y sin reutilizar los minutos de la sesión guardada.
      setUltimo(entry.id);
      setVisited([entry.bookId]);
      setFormVersion(v => v + 1);
      setDirtyFor(entry.bookId, false);
      setOpen(true);
      setBusy(false);
    } else if (pendiente) {
      setFromWeek(false);
      setUltimo(entry.id);
      // Retirar solo el formulario guardado. Los demás conservan fecha, minutos y los valores de cada modalidad.
      setVisited(v => v.filter(id => id !== entry.bookId));
      setDirtyFor(entry.bookId, false);
      setSelectedId(pendiente);
      setAsking(false);
      setOpen(true);
      setBusy(false);
      if (meta.completes) posponer(entry.bookId);
    }
    const marcaLibo = timed[entry.bookId]?.conLibo && !returnWeek && !pendiente && !meta.completes &&
      entry.kind === 'read' && Number.isFinite(entry.to)
      ? entry.unit === 'percent' ? formatPercent(entry.to) : String(entry.to)
      : null;
    onSaved?.(entry, { ...meta, marcaLibo, keepOpen: returnWeek || Boolean(pendiente), resena: !pendiente && state.books.some(b => b.id === resena && b.status === 'read') ? resena : null });
  };

  return (
    <PanelShell onClose={conLibo ? () => foco ? setFoco(false) : sentar(false) : requestClose} label={previa ? 'Leer con Libo' : recovering ? 'Retomar mi lectura' : guide ? 'Mi rato de lectura' : dia ? 'Mi día lector' : rato ? 'Tengo un rato' : open ? 'Mis lecturas' : book ? `Registrar lectura de ${book.title}` : 'Registrar lectura'} variant={conLibo || previa ? 'libo344' : 'log'} luz={luz}>
      {previa && <PrepararLibo book={candidato} mark={state.settings.readingMarks?.[bookId]}
        disponible={timer?.available && !pendingReport} cerrar={onClose}
        empezar={time=>{
          if (!candidato || !timer?.available || pendingReport) return;
          const detalle = detalleLibo(candidato,dayKey(),time);
          timer.startGuided({...detalle,owner,sessionId:newId('s')});
          mostrarFicha(false);
          sentar(true);
        }}/>}

      {conLibo && <RelojLibo foco={foco} cambiarFoco={() => setFoco(v=>!v)} timer={timer} book={guidedBook} volver={() => sentar(false)} />}
      <span className="log-binding" aria-hidden="true">
        <i />
        <i />
      </span>
      <div style={dia ? {'--md-vista':'url('+paisajeDia(dia,luz)+')'} : undefined} className={recovering ? 'log-sheet log-rato rr-sheet' : guide ? 'log-sheet log-rato' : dia ? 'log-sheet log-dia' : rato ? 'log-sheet log-rato' : 'log-sheet'} ref={bodyRef}>
        <button type="button" className="log-sheet__close" onClick={requestClose} aria-label={recovering ? 'Dejar para más tarde' : guide ? 'Detener la sesión' : dia ? 'Volver a Mi semana' : rato ? 'Volver a mis lecturas' : open ? 'Volver al registro' : 'Cerrar'} disabled={busy}>
          <PortIcon name="cerrar" />
        </button>
        <h2 className="log-sheet__heading"><span data-fecha={dia ? 'Mi semana · '+parseDay(dia).toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'}) : undefined}>{recovering ? '¿Retomamos la lectura?' : guide ? 'Mi rato de lectura' : dia ? 'Mi día lector' : rato ? 'Tengo un rato' : open ? 'Mis lecturas' : informe ? 'Tu sesión' : 'Mi lectura'}</span></h2>

        {recovery.error && <p role="alert">No se pudo actualizar la sesión en este dispositivo.</p>}
        {recovering && <RetomarRato book={savedBook} data={saved} later={aplazar}
          discard={()=>recovery.discard(saved)} available={timer?.available && !pendingReport} dirty={dirtyMap[saved.id]}
          restore={finish=>{if(presentar){sentar(!finish && !saved.finished);mostrarFicha(false);}setOpen(true);setRato(true);recovery.restore(finish);}}/>}
        {!recovering && savedBook && !open && !busy && !asking && <button className="rr-return" onClick={()=>{bodyRef.current?.scrollTo(0,0);recovery.show(true);}}>
          <img alt="" src="/assets/correo/lua.webp"/><span>Retomar mi rato de lectura<small>{savedBook.title}</small></span>›</button>}
        {ultimo && undo?.entry.id === ultimo && <LogUndoToast onSummary={onSummary} item={undo} onUndo={onUndo} className="log-toast--inline" />}
        {guide && <MiRato acompanar={onCompania ? () => sentar(true) : null} timer={timer} book={guidedBook} luz={luz} cancel={cancel} continuar={()=>setCancel(false)} salir={()=>{recovery.discard(guide);setCancel(false);clear();}}/>}
        {open && !guide && <MisLecturas sesion={{available:timer?.available && !pendingReport && !savedBook && !Object.keys(timed).length,start:({book,goal,percent},time)=>timer.startGuided({owner,sessionId:newId('s'),cycle:book.startedAt ?? null,id:book.id,goal,percent,time,day:today})}} dia={dia} setDia={setDia} rato={rato} setRato={setRato} books={state.books} log={state.progress.readingLog} selectedId={selectedId} drafts={dirtyMap} onPick={pick} onPause={(id, resumed) => {
          if (resumed) pick(id);
          else if (selectedId === id) setSelectedId(null);
        }} canPlan={date === today} initialWeek={directWeek || fromWeek} />}
        {!recovering && <>
        {!open && (
        <div className="log-book">
        <div className="log-pick" >
          <span className="log-pick__label" id="log-pick-label">
            Lectura
          </span>
          <button
            ref={triggerRef}
            type="button"
            className="log-pick__trigger"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-labelledby="log-pick-label log-pick-value log-pick-change"
            disabled={busy}
            onClick={() => {setDirectWeek(false);setCambio(false);setOpen(true)}}
          >
            {book ? (
              <>
                <span key={book.id} aria-hidden="true" className="log-pick__cover" data-cambio={cambio || undefined}>
                  <Cover book={book} steady />
                </span>
                <span className="log-pick__text" id="log-pick-value">
                  <b>{book.title}</b>{' '}
                  <em>{book.author}</em>{' '}
                  <small>{progressLabel(book)}{book.pageCount && book.trackBy !== 'percent' ? ' · ' + formatPercent(percentRead(book)) : ''}</small>
                </span>
              </>
            ) : (
              <span className="log-pick__text" id="log-pick-value">
                <b>Elige una lectura</b>
              </span>
            )}
            {' '}<span className="rapido-cambiar" id="log-pick-change">Cambiar de libro</span>
          </button>
        </div>
        </div>
        )}
        {!open && informe && book && <ResumenRato data={informe} book={book}/>}
        {!open && !informe && !busy && !asking && date === today && (
          <AccesosLectura book={book} today={today} luz={luz} weekRef={weekRef}
            onWeek={() => { setDirectWeek(true); setOpen(true); }}
            onChoose={() => { setDirectWeek(false); setFromWeek(false); setOpen(true); }} />
        )}
        {!open && !informe && !busy && !asking && book?.status === 'reading' && <MarcaLectura book={book} compact />}
        {!open && asking && (
          <div className="log-sheet__confirm" role="alertdialog" aria-label="Cambios sin guardar">
            <p>{Object.values(dirtyMap).filter(Boolean).length > 1 ? 'Hay varios borradores sin guardar.' : 'Tienes una lectura escrita sin guardar.'}</p>
            <div>
              <button ref={keepRef} type="button" className="link-btn" onClick={() => setAsking(false)}>
                Seguir editando
              </button>
              <button type="button" className="link-btn log-sheet__discard" onClick={()=>{Object.values(timed).forEach(recovery.discard);salir();}}>
                Descartar
              </button>
            </div>
          </div>
        )}
        {!open && !book && <p className="log-sheet__hint">Elige qué libro quieres registrar en «Lectura».</p>}
        {/* Un formulario por libro visitado: solo se ve el elegido; los demás guardan su borrador. Cambiar la fecha no
            los recrea (cada uno recalcula su vista previa con ella), así que tampoco se pierde lo escrito */}
        {!open && pendiente && <p className="ml-pending">Hay otro borrador en «Mis lecturas».</p>}
        </>}
        {visited.map((id) => (
          <div key={formVersion + '-' + id + '-' + (timed[id]?.started ?? '')} hidden={recovering || open || id !== selectedId}>
            <ReadingEntryForm
              timed={timed[id]}
              date={date}
              bookId={id}
              source="room"
              onDirtyChange={setDirtyFor}
              onBusyChange={setBusy}
              onDone={guardado}
              onComplete={pendiente ? undefined : onComplete}
            />
          </div>
        ))}
      </div>
    </PanelShell>
  );
}

/** Cuánto dura «Deshacer» desde el registro (no desde que se ve el aviso). */
export const UNDO_MS = 8000;

/**
 * Aviso tras guardar con «Deshacer» de la operación completa (registro, posición del libro y sellos). Su caducidad la
 * lleva quien lo crea (App, con la hora del registro): aquí solo se pinta, y nunca después de caducar.
 */
export function LogUndoToast({ item, onUndo, onSummary, despedida, className = '' }) {
  const { state } = useLibrary();
  if (!item || !lecturaIntacta(state, item.control) || (item.pausedAt ?? Date.now()) >= item.at + UNDO_MS) return null;
  const { before, entry } = item;
  const summary = onSummary && entry.kind === 'read' && !item.completes && item.control?.book;
  const goal = before?.readingPlan && entry.date === dayKey() && entry.unit === before.readingPlan.unit
    ? repartoPlan(before, before.readingPlan, entry.date).rows[0] : null;
  const reached = goal?.date === entry.date && entry.kind !== 'correction' && entry.to != null &&
    Math.round(entry.to * (entry.unit === 'percent' ? 10 : 1)) >= goal.target;
  if (despedida && item.marcaLibo) {
    const paginas = entry.unit === 'pages';
    const avance = entry.delta > 0 ? '+' + entry.delta.toLocaleString('es-ES') + ' ' +
      (paginas ? entry.delta === 1 ? 'página' : 'páginas' : entry.delta === 1 ? 'punto' : 'puntos') : '';
    return (
      <div className="guardado347">
        <svg viewBox="0 0 48 68" aria-hidden="true">
          <path fill="#163453" stroke="#986428" strokeWidth="2" d="M2 2H46V65L24 53 2 65Z"/>
          <path fill="none" stroke="#edc574" d="M5 5H43V59L24 49 5 59Z"/>
          <path fill="#ffda82" d="M7 32L23 36 41 32 32 41H16ZM13 32L23 18V34ZM25 18L36 31 25 34Z"/>
        </svg>
        <div role="status">
          <small>✓ {reached ? 'Meta cumplida' : 'Lectura guardada'}</small>
          <strong>{paginas ? 'Página ' + entry.to + (entry.total ? ' de ' + entry.total : '') : item.marcaLibo + ' leído'}</strong>
          <span>{[avance,entry.minutes && entry.minutes+' min'].filter(Boolean).join(' · ')}</span>
        </div>
        <footer>
          {summary && <button type="button" onClick={onSummary}>Ver resumen</button>}
          <button type="button" onClick={onUndo}>Deshacer</button>
        </footer>
      </div>
    );
  }
  return (
    <div data-meta={reached || undefined} className={`log-toast ${className}`.trim()} role="status">
      <PortIcon name="check" />
      <span>
        <strong>{reached ? '✦ Meta cumplida' : item.entry.kind === 'correction' ? 'Corrección guardada' : 'Lectura guardada'}</strong>
        <b>{item.text}{item.entry.unit === 'pages' && item.entry.delta > 0 && item.entry.to != null && item.entry.total
          ? ' · ' + formatPercent(100 * item.entry.to / item.entry.total) + ' leído' : ''}</b>
      </span>
      {summary && <button className="balance-open" type="button" onClick={onSummary}>Ver resumen</button>}
      <button type="button" onClick={onUndo}>
        Deshacer
      </button>
    </div>
  );
}
