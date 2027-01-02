// BookShelf — "Mediterranean Cozy Reading Sanctuary" (SPEC.md). Interfaz diegética: tu piso del edificio del puerto es
// el menú. Este componente coordina tu piso, la librería, los paneles, el sonido y el temporizador. Desde la 1.157 la
// habitación ilustrada de antes está archivada (archivo/habitacion-ilustrada/), fuera de la app.
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { modalRoot } from './components/panels/modalRoot';
import { setTimeOfDay } from './audio/ambientAudio';
import { adoptSettings, connectSettings, resumeSound, setBackgroundSound, soundStarted } from './audio/audioController';
import { playUiSound } from './audio/uiSounds';
import { SoundPanel } from './components/panels/SoundPanel';
import { timeOfDayByClock } from './domain/dates';
import { BookDetailModal } from './components/book/BookDetailModal';
import { AccountPanel } from './components/panels/AccountPanel';
import { LibrarianPanel } from './components/panels/LibrarianPanel';
import { LaptopPanel } from './components/panels/LaptopPanel';
import { PomodoroTray } from './components/panels/PomodoroTray';
import { currentBook } from './domain/books';
import { LogUndoToast, ReadingLogSheet, UNDO_MS } from './components/panels/ReadingLogSheet';
import { describeEntry } from './domain/reading';
import { ReviewSheet } from './components/panels/ReviewSheet';
import { dayKey } from './domain/dates';
import { SagaMapModal } from './components/panels/SagaMapModal';
import { FigureDetail } from './components/figures/FigureDetail';
import { FIGURES_ENABLED } from './domain/figures';
import { FiguresVaultModal } from './components/figures/FiguresVaultModal';
import { RadioPanel } from './features/radio/RadioPanel';
import { HOME_PISO } from './features/pisoLab/inicio';
import { esProduccion } from './domain/direcciones';
import { AvisoDireccion } from './features/direccion/AvisoDireccion';
import { PantallaCarga, useHayPantallaCarga } from './ui/PantallaCarga';
import { mensajeLlegada } from './features/edificio/llegada';
import { AddBookCard } from './components/shelf/AddBookCard';
import { ShelfView } from './components/shelf/ShelfView';
import { PerfProfiler } from './perf/PerfProfiler';
import { useReadingTimer } from './hooks/useReadingTimer';
import { useAppNavigation } from './hooks/useAppNavigation';
import { ViajeProvider } from './features/mapa/viaje';
import { SenalLibo } from './features/libo/SenalLibo';
import { useViajeRaiz } from './features/mapa/viajeEstado';
import { LUGARES } from './features/mapa/lugares';
import { useReducedMotion } from './hooks/useReducedMotion';
import { ENTERING, SHELF, useShelfTransition } from './hooks/useShelfTransition';
import { CloudProvider } from './state/cloudSync';
import { CommunityProvider } from './features/social/hooks/useCommunity';
import { GuardianCard } from './features/social/components/GuardianCard';
import { InviteHandler } from './features/social/components/InviteHandler';
import { LlaveHandler } from './features/edificio/LlaveHandler';
import { MudanzaHandler } from './features/edificio/MudanzaHandler';
import { AmigoHandler } from './features/social/amigos/AmigoHandler';
import { AmigosSync } from './features/social/amigos/AmigosSync';
import { MisionesSync } from './features/edificio/MisionesSync';
import { AvisoCelestino } from './features/celestino/AvisoCelestino';
import { BalanceLectura } from './components/panels/BalanceLectura';
import { LibraryProvider, useLibrary, lecturaIntacta } from './state/useLibrary';

// La comunidad se descarga solo al abrirla (SPEC §25.13)
const SocialHub = lazy(() => import('./features/social/components/SocialHub').then((m) => ({ default: m.SocialHub })));
const GoodreadsImportPanel = lazy(() => import('./features/imports/GoodreadsImportPanel').then((m) => ({ default: m.GoodreadsImportPanel })));
// «Visitar» abre directamente el piso del lector; se carga solo al abrirlo
const VisitaLector = lazy(() => import('./features/pisoLab/VisitaLector'));
const TablonPanel = lazy(() => import('./features/tablon/TablonPanel'));
import { PanelShell } from './components/panels/PanelShell';
import { BuscadorSemanal } from './features/portadas/BuscadorSemanal';
import { unirseAlAlmacen } from './features/edificio/invitaciones';
// Piloto del piso en primera persona (solo laboratorio): se abre con /?piloto=piso; el inicio no cambia
const PISO_MESA = { on: 'Está sobre la mesa', off: 'Dejar sobre la mesa' };
const BaldaLecturas = lazy(() => import('./features/pisoLab/BaldaLecturas'));
const PisoLabPanel = lazy(() => import('./features/pisoLab/PisoLabPanel').then((m) => ({ default: m.PisoLabPanel })));
const PisoDesktop = lazy(() => import('./features/pisoLab/PisoDesktop').then((m) => ({ default: m.PisoDesktop })));
const EdificioPanel = lazy(() => import('./features/edificio/EdificioPanel').then((m) => ({ default: m.EdificioPanel })));
const ReaderProfile = lazy(() => import('./features/social/components/ReaderProfile').then((m) => ({ default: m.ReaderProfile })));

/** Un día local `YYYY-MM-DD` (el `select` de la navegación del calendario). */
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Lo que hay delante (data-view del <main>): tu piso u otro panel, o la librería entrando o ya encima. */
const ROOM_VIEW = 'ROOM_VIEW';
const SHELF_VIEW = 'SHELF_VIEW';

function Sanctuary() {
  const { state, actions } = useLibrary();
  const { settings } = state;
  const reducedMotion = useReducedMotion();
  // La librería entra por encima del panorama con un fundido corto (sin el zoom de cámara de versiones anteriores)
  const { phase, toShelf, toRoom, onTransitionEnd } = useShelfTransition({ reducedMotion, mobile: true });
  const view = phase === ENTERING || phase === SHELF ? SHELF_VIEW : ROOM_VIEW;
  // Ubicación con historial real (SPEC §13.3): vista y panel salen del historial; Atrás vuelve al destino
  // interno anterior antes de abandonar BookShelf
  const { location, nav } = useAppNavigation();
  // 1.188 · El mapa de Libotown (features/mapa): el viaje directo a los seis sitios, con su telón
  const viaje = useViajeRaiz({ nav, location });
  const panel = useMemo(() => {
    const p = location.panel;
    if (!p) return null;
    // Un libro que ya no existe (recarga tras borrarlo) cae al destino seguro
    if (p.type === 'book' && !state.books.some((b) => b.id === p.id)) return null;
    // 1.67: con las figuras ocultas, una URL antigua del Ático, una figura o un Guardián no abre nada
    if (!FIGURES_ENABLED && ['vault', 'figure', 'guardian'].includes(p.type)) return null;
    return p;
  }, [location.panel, state.books]);
  const metaId = panel?.type === 'pisoLab' && panel.select?.startsWith('registro:meta:') ? panel.select.slice('registro:meta:'.length) : null;
  const locRef = useRef(location);
  useEffect(() => {
    locRef.current = location;
  }, [location]);
  // Control que abrió el panel: se guarda ANTES de abrir (al volverse inerte la habitación, el navegador le
  // quita el foco) y se le devuelve al cerrar, ya sin `inert`
  const llegadaBalda = useRef(null);
  const llegadaPiso = useRef(null);
  const recogerBalda = useCallback(() => {
    const id = llegadaBalda.current;
    llegadaBalda.current = null;
    return id;
  }, []);
  const recogerPiso = useCallback(() => {
    const id = llegadaPiso.current;
    llegadaPiso.current = null;
    return id;
  }, []);
  useEffect(() => {
    if (panel?.select !== 'toda' && panel?.select !== 'abrir:add') llegadaPiso.current = null;
  }, [panel]);
  const opener = useRef(null);
  const openPanel = useCallback(
    (p) => {
      if (!locRef.current.panel && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) opener.current = document.activeElement;
      nav.go({ view: locRef.current.view, panel: p });
    },
    [nav],
  );
  // Piloto: /?piloto=piso entra directo en el portal de prueba
  // En producción no: su portal de prueba lleva una vecina inventada, y allí no se cargan datos de demostración
  const pilot = useMemo(() => new URLSearchParams(window.location.search).get('piloto') === 'piso' && !esProduccion(window.location.hostname), []);
  // 1.157 (src/features/pisoLab/inicio.js): tu piso es siempre la pantalla de inicio y su puerta lleva al edificio. Sin
  // panel encima, se vuelve a él. La habitación ilustrada de antes está archivada, fuera de la app
  const home = !pilot;
  // 1.138: con una pantalla de carga delante (la misma escena), el fondo de arranque no repite su mensaje
  const cargando = useHayPantallaCarga();
  // Debajo ya no hay nada que ver: sin panel, tu piso (o, en el piloto, su portal de prueba)
  useEffect(() => {
    if (!location.panel && location.view === 'room') nav.replace({ view: 'room', panel: pilot ? { type: 'pisoLab' } : { type: 'pisoLab', id: HOME_PISO } });
  }, [pilot, location.panel, location.view, nav]);
  // Los pisos del piloto (lab-1A, lab-2B y su portal) solo se abren con ?piloto=piso. Una entrada del historial de la 1.87,
  // que sobrevive a recargar, lleva a tu piso: nunca un piso de prueba como tuyo
  useEffect(() => {
    const p = location.panel;
    if (pilot || p?.type !== 'pisoLab' || p.id === HOME_PISO) return;
    nav.replace({ view: location.view, panel: { ...p, id: HOME_PISO } });
  }, [pilot, location.panel, location.view, nav]);
  const hadPanel = useRef(false);
  // Tipo del último panel abierto: al cerrar un libro suena su cubierta (más suave que el resto)
  const lastPanel = useRef(null);
  useEffect(() => {
    if (panel) {
      hadPanel.current = true;
      lastPanel.current = panel.type;
      return undefined;
    }
    if (!hadPanel.current) return undefined;
    hadPanel.current = false;
    const el = opener.current;
    opener.current = null;
    // Un solo sonido al cerrar cualquier panel: la cubierta del libro o papel amortiguado
    playUiSound(lastPanel.current === 'book' ? 'bookClose' : 'close');
    const id = requestAnimationFrame(() => {
      if (el?.isConnected && !el.closest('[inert]')) el.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, [panel]);
  const switchPanel = useCallback((p) => nav.replace({ view: locRef.current.view, panel: p }), [nav]);
  // Una reseña no se restaura al recargar (sería abrirla al hidratar): vuelve al calendario de ese día
  useEffect(() => {
    if (locRef.current.panel?.type === 'review') switchPanel({ type: 'laptop', tab: 'calendar', select: locRef.current.panel.select });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [liboLibro, setLiboLibro] = useState(null);
  const [askPages, setAskPages] = useState(false);
  // Último registro hecho desde el libro de la cama: «Deshacer» lo revierte entero (registro, posición y sellos)
  const [undoLog, setUndoLog] = useState(null);
  const despedida = panel?.type === 'pisoLab' && panel.id === HOME_PISO && !panel.select &&
    undoLog?.marcaLibo && undoLog.pausedAt == null && lecturaIntacta(state, undoLog.control)
    ? { id: undoLog.entry.bookId, marca: undoLog.marcaLibo } : null;
  // Solo tras persistir. La animación acompaña al cambio de vista sin retrasar Deshacer ni la reseña.
  const [efectoLectura, setEfectoLectura] = useState(null);
  useEffect(() => {
    if (!efectoLectura) return;
    const fin = setTimeout(() => setEfectoLectura(null), 1300);
    return () => clearTimeout(fin);
  }, [efectoLectura]);
  // 1.59 (SPEC §59.7): la caducidad cuenta desde el registro (`at`), no desde que el aviso se monta: abrir y cerrar un
  // panel (que lo oculta) ya no lo hace reaparecer ni reinicia sus 8 s
  useEffect(() => {
    if (!undoLog || undoLog.pausedAt != null) return undefined;
    const id = setTimeout(() => setUndoLog((u) => (u === undoLog ? null : u)), Math.max(0, undoLog.at + UNDO_MS - Date.now()));
    return () => clearTimeout(id);
  }, [undoLog]);
  // Solo el resumen de este aviso suspende el plazo, sin regalar otros ocho segundos.
  const verResumen = () => {
    const now = Date.now();
    setUndoLog(u => u && now < u.at + UNDO_MS && u.pausedAt == null ? {...u, pausedAt:now} : u);
  };
  const cerrarResumen = () => {
    const now = Date.now();
    setUndoLog(u => u?.pausedAt != null ? {...u, at:u.at + Math.max(0, now-u.pausedAt), pausedAt:null} : u);
  };
  const undoLastLog = () => {
    if (!undoLog) return;
    actions.revertLog(undoLog.entry.id, undoLog.before, undoLog.figuresBefore, undoLog.original, undoLog.previo, undoLog.control);
    setTimeout(() => actions.persistNow(), 0);
    setUndoLog(null);
  };
  // La vista sigue a la ubicación: la máquina de transición hace el resto
  useEffect(() => {
    if (location.view === 'shelf') toShelf();
    else toRoom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.view]);

  const onFocusDone = useCallback((minutes) => {
    playUiSound('sessionEnd', { force: true });
    actions.logPomodoro(minutes ?? settings.focusMinutes, settings.drink);
    setAskPages(true);
    if (!locRef.current.panel) openPanel({ type: 'tray' });
  }, [actions, settings.focusMinutes, settings.drink, openPanel]);

  const timer = useReadingTimer({
    focusMinutes: settings.focusMinutes,
    breakMinutes: settings.breakMinutes,
    onFocusDone,
    onBreakDone: () => playUiSound('sessionEnd', { force: true }),
  });

  // El sonido solo puede arrancar tras un gesto: el AudioContext se crea al pulsar los auriculares
  const toggleSound = () => {
    // Si estaba activado pero aún no había sonado (sin gesto previo), el primer toque lo enciende
    if (settings.sound && !soundStarted()) {
      resumeSound();
      return;
    }
    setBackgroundSound(!settings.sound);
  };

  // 1.90: el controlador de sonido manda; los ajustes de siempre lo reflejan, y lo que se cambie en ellos le llega
  useEffect(() => connectSettings((mirror) => actions.setSettings(mirror)), [actions]);
  useEffect(() => adoptSettings({ sound: settings.sound !== false, sfx: settings.sfx !== false, uiVolume: settings.uiVolume ?? 0.25 }), [settings.sound, settings.sfx, settings.uiVolume]);

  // La escena sigue al reloj (mañana, atardecer, noche) mientras no la cambies a mano
  useEffect(() => {
    if (!settings.timeAuto) return undefined;
    const sync = () => {
      const byClock = timeOfDayByClock();
      if (byClock !== settings.timeOfDay) actions.setSettings({ timeOfDay: byClock });
    };
    const id = setInterval(sync, 60000);
    return () => clearInterval(id);
  }, [settings.timeAuto, settings.timeOfDay, actions]);

  // El ambiente sonoro sigue a la hora: grillos de noche, chicharras y gaviotas al atardecer
  useEffect(() => setTimeOfDay(settings.timeOfDay), [settings.timeOfDay]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !panel && (phase === SHELF || phase === ENTERING)) nav.back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, phase, nav]);

  // Cerrar y Volver usan la misma navegación que el gesto Atrás
  const close = nav.back;
  const openBook = (book) => openPanel({ type: 'book', id: book.id });

  return (
    <ViajeProvider viaje={viaje}>
    <main className="sanctuary" data-view={view} data-phase={phase} data-home-3d={home || undefined} inert={panel ? true : undefined}>
      <h1 className="sr-only-focus">Libotown, tu santuario de lectura junto al mar</h1>
      {/* Hasta que llega tu piso, solo este aviso (1.89.1; desde la 1.157 no hay nada debajo) */}
      {/* 1.162.2: el fondo se queda detrás de todo, pero el aviso solo bajo tu piso: con otro panel encima (la comunidad, un
          perfil) decía «Abriendo tu piso…» */}
      {home && !cargando && (
        <p className="home-boot" role="status">
          {!panel || (panel.type === 'pisoLab' && panel.id === HOME_PISO) ? 'Abriendo tu piso…' : ''}
        </p>
      )}
      {/* 1.157: fuera de <main>, que es `inert` con un panel abierto (y tu piso, el inicio, siempre lo es): dentro, la nota
          de la llave y la de la invitación se veían pero no se podían tocar */}
      {createPortal(
        <>
          <InviteHandler onJoined={(clubId) => openPanel({ type: 'social', tab: 'club', id: clubId })} />
          <LlaveHandler onIrAlEdificio={() => openPanel({ type: 'edificio' })} />
          {/* 1.250 · Vivir con un amigo: las hojas y las que llegan solas, solo en tu piso o en la calle */}
          <MudanzaHandler
            lugar={cargando ? null : panel?.type === 'edificio' && !panel.id ? 'calle' : panel?.type === 'pisoLab' && !panel.select ? 'casa' : null}
            onCalle={() => viaje.ir(LUGARES.find((l) => l.id === 'vecinos'))}
            onPiso={() => viaje.ir(LUGARES.find((l) => l.id === 'piso'))}
          />
          {/* 1.183 · El enlace de amigo (#amigo=): «Ana te invita a ser amigos» */}
          <AmigoHandler onAbrirAmigos={() => openPanel({ type: 'social', tab: 'amigos' })} />
        </>,
        modalRoot(),
      )}
      <AmigosSync />
      <MisionesSync />
      {/* 1.179 · Don Celestino avisa de cada misión del día, estés donde estés */}
      <AvisoCelestino />
      <PerfProfiler id="library">
      <ShelfView
        llegada={!panel && phase === SHELF ? recogerBalda : null}
        phase={phase}
        onTransitionEnd={onTransitionEnd}
        onBack={nav.back}
        onOpenBook={openBook}
        onAddBook={() => openPanel({ type: 'add' })}
        onAskLibrarian={() => openPanel({ type: 'librarian' })}
        onImport={() => openPanel({ type: 'import' })}
        onOpenVault={
          FIGURES_ENABLED
            ? (id) => {
                playUiSound('atticOpen');
                openPanel({ type: 'vault', id });
              }
            : null
        }
      />
      </PerfProfiler>

      {panel?.type === 'book' && <PerfProfiler id="book"><BookDetailModal key={panel.id} bookId={panel.id} initialPage={panel.tab} onClose={close} onSwitch={(id, tab) => switchPanel({ type: 'book', id, ...(tab ? { tab } : null) })} timer={timer} soundOn={settings.sound} onToggleSound={toggleSound} onOpenProfile={() => switchPanel({ type: 'social', tab: 'perfil' })} onOpenReader={(id) => switchPanel({ type: 'reader', id })} onComplete={(id) => switchPanel({ type: 'review', id, tab: 'book' })} /></PerfProfiler>}
      {panel?.type === 'laptop' && (
        <LaptopPanel
          onClose={close}
          initialTab={panel.tab}
          selectDay={panel.select === 'today' ? dayKey() : DAY_RE.test(panel.select ?? '') ? panel.select : null}
          // Una lectura terminada desde el calendario abre su reseña EN LUGAR del calendario (un solo panel)
          onComplete={(bookId, date) => switchPanel({ type: 'review', id: bookId, select: date })}
          onOpenLibrary={() => nav.replace({ view: 'shelf', panel: null })}
          onOpenBook={(id, tab) => switchPanel({ type: 'book', id, tab })}
          onOpenVault={
            FIGURES_ENABLED
              ? () => {
                  playUiSound('atticOpen');
                  openPanel({ type: 'vault' });
                }
              : null
          }
        />
      )}
      {(panel?.type === 'log' || (panel?.type === 'pisoLab' && panel.select?.startsWith('registro'))) && (
        <ReadingLogSheet
          desdeLibo={panel.select === 'registro:libo'}
          onCompania={panel.type === "pisoLab" && panel.id === HOME_PISO ? setLiboLibro : null}
          timer={timer}
          pendingReport={askPages}
          key={panel.type === 'log' ? panel.id : 'piso-lab'}
          bookId={panel.type === 'log' ? panel.id : metaId ? state.books.find(b => b.id === metaId && b.status === 'reading' && !b.pausedAt)?.id : currentBook(state.books, settings)?.id}
          initialWeek={panel.select === 'registro:semana'}
          initialDate={panel.type === 'pisoLab' && !metaId && panel.select !== 'registro:semana' && panel.select !== 'registro:libo' ? panel.select.split(':')[1] : undefined}
          onClose={close}
          onSummary={verResumen}
          undo={undoLog}
          onUndo={undoLastLog}
          onSaved={(entry, meta) => {
            if (meta.keepOpen) {
              const d = describeEntry(entry);
              setUndoLog({ entry, ...meta, text: d.advance ?? d.position ?? 'guardada', at: Date.now() });
              return;
            }
            if (meta.resena && !meta.completes) {
              switchPanel(panel.type === 'pisoLab' ? { type: 'review', id: meta.resena, tab: 'piso', select: panel.id } : { type: 'review', id: meta.resena, tab: 'book' });
              return;
            }
            playUiSound('pageLeaves');
            if (!reducedMotion && !meta.marcaLibo) setEfectoLectura({ id: entry.id, libroAntes: meta.before, fin: meta.completes });
            // Si termina el libro, su reseña sustituye a esta vista (onComplete): no se cierra aquí
            if (meta.completes) return;
            const d = describeEntry(entry);
            setUndoLog({ entry, ...meta, text: d.advance ?? d.position ?? 'guardada', at: Date.now() });
            close();
          }}
          // Si el registro termina el libro, su reseña sustituye a la vista de registro (como en la ficha)
          onComplete={(id) => switchPanel(panel.type === 'pisoLab' ? { type: 'review', id, tab: 'piso', select: panel.id } : { type: 'review', id, tab: 'book' })}
        />
      )}
      {efectoLectura && !reducedMotion && createPortal(
        <div key={efectoLectura.id} className={efectoLectura.tinta ? 'resena-tinta' : 'lectura-efecto'} data-fin={efectoLectura.fin || undefined} aria-hidden="true" />,
        modalRoot(),
      )}
      {undoLog?.pausedAt != null && <BalanceLectura item={undoLog} close={cerrarResumen}
        valid={lecturaIntacta(state, undoLog.control)} />}
      {!panel && <LogUndoToast onSummary={verResumen} item={undoLog} onUndo={undoLastLog} />}
      {/* 1.136 (SPEC §136.6): en la dirección de antes, el aviso de la mudanza a libotown.es, solo en tu piso */}
      <AvisoDireccion lugar={panel?.type === 'pisoLab' && panel.id === HOME_PISO && !panel.select ? 'piso' : null} />
      {/* Piloto: al volver a la habitación tras registrar, el mismo aviso, por encima del panel del piso */}
      {panel?.type === 'pisoLab' && panel.id && (!panel.select || panel.select.startsWith('ordenador')) && createPortal(<LogUndoToast despedida={despedida} onSummary={verResumen} item={undoLog} onUndo={undoLastLog} />, modalRoot())}
      {panel?.type === 'review' && <ReviewSheet openBook={(id) => switchPanel({ type: 'book', id })} key={panel.id} bookId={panel.id}
        onSaved={(id) => { if (!reducedMotion) setEfectoLectura({ id, tinta: true }); }}
        onClose={() => switchPanel(panel.tab === 'piso' ? { type: 'pisoLab', id: panel.select } : panel.tab === 'book' ? { type: 'book', id: panel.id } : { type: 'laptop', tab: 'calendar', select: panel.select })} />}
      {panel?.type === 'vault' && (
        <FiguresVaultModal
          onClose={close}
          initialId={panel.id}
          section={panel.section === 'unbox' ? 'unbox' : 'inspect'}
          // Vitrina ↔ Cámara de Unboxing es un paso de navegación: Atrás desde la cámara vuelve a la vitrina
          onSection={(section, id) => openPanel({ type: 'vault', id: id ?? panel.id, ...(section === 'unbox' ? { section } : null) })}
          onShowInRoom={(id) => switchPanel({ type: 'figure', id })}
        />
      )}
      {panel?.type === 'figure' && <FigureDetail key={panel.id} id={panel.id} onClose={close} />}
      {panel?.type === 'tray' && (
        <PomodoroTray
          onClose={() => {
            setAskPages(false);
            close();
          }}
          timer={timer}
          askPages={askPages}
          onPagesDone={() => setAskPages(false)}
          onOpenCalendar={() => {
            setAskPages(false);
            playUiSound('computerOn');
            switchPanel({ type: 'laptop', tab: 'calendar' });
          }}
        />
      )}
      {panel?.type === 'atlas' && <SagaMapModal onRegister={id => openPanel({ type: 'log', id })} onClose={close} onOpenBook={openBook} />}
      {panel?.type === 'account' && <AccountPanel onClose={close} onOpenProfile={() => switchPanel({ type: 'social', tab: 'perfil' })} />}
      {panel?.type === 'visit' && (
        <Suspense fallback={<PantallaCarga mensaje="Abriendo su piso…" />}>
          <VisitaLector key={panel.id} userId={panel.id} from={panel.from ?? null} onBack={close} onProfile={() => openPanel({ type: 'reader', id: panel.id })} />
        </Suspense>
      )}
      {panel?.type === 'reader' && (
        <Suspense fallback={<PantallaCarga mensaje="Abriendo su perfil…" />}>
          <ReaderProfile userId={panel.id} onClose={close} />
        </Suspense>
      )}
      {panel?.type === 'pisoLab' && (pilot || panel.id === HOME_PISO) && (
        <Suspense fallback={<PantallaCarga mensaje={panel.id === HOME_PISO ? 'Abriendo tu piso…' : 'Abriendo el portal…'} />}>
          <PisoLabPanel
            compania={despedida ?? (liboLibro && (timer.guide?.id === liboLibro.id || (!timer.guide && panel.select === 'registro:libo'))
              ? { ...liboLibro, ultimo: timer.canExtend, activa: timer.running, fin: timer.guide?.finished, previa: !timer.guide } : null)}
            libroAntes={efectoLectura?.libroAntes}
            llegada={recogerPiso}
            onAlta={() => openPanel({ type: 'add' })}
            onTraer={() => openPanel({ type: 'import' })}
            pisoId={panel.id ?? null}
            select={panel.select ?? null}
            onOpen={(id) => openPanel({ type: 'pisoLab', id })}
            onSelect={(select) => openPanel({ type: 'pisoLab', id: panel.id, select })}
            onBack={close}
            onClose={close}
            onOpenBook={(book, row) => openPanel({ type: 'pisoLab', id: panel.id, select: `ficha:${row}:${book.id}` })}
            onRegister={() => openPanel({ type: 'pisoLab', id: panel.id, select: 'registro' })}
            onExit={() => switchPanel({ type: 'pisoLab' })}
            // 1.157: encima de tu piso (Atrás vuelve a él), no en su lugar: reemplazado, Atrás del móvil salía de la app
            onOpenLibrary={() => nav.go({ view: 'shelf', panel: null })}
            onAddBook={() => openPanel({ type: 'pisoLab', id: panel.id, select: 'abrir:add' })}
            home={home && panel.id === HOME_PISO}
            onOpenAccount={() => openPanel({ type: 'account' })}
            onOpenProfile={() => openPanel({ type: 'social', tab: 'perfil' })}
            // La música del edificio empieza en este mismo toque (en iOS, fuera de un toque no suena)
            onEdificio={() => openPanel({ type: 'edificio' })}
            // Libo (docs/qa/libo.md, bloque 3): adónde llevan los botones de sus avisos y su sugerencia del día; Atrás vuelve aquí
            onLibo={(ir, libro) => {
              const aqui = (select) => openPanel({ type: 'pisoLab', id: panel.id, select });
              if (ir === 'almacen') aqui('ordenador:almacen');
              // 1.167: Amigos está dentro de la Comunidad
              else if (ir === 'amigos') openPanel({ type: 'social', tab: 'amigos' });
              else if (ir === 'leer-juntos') aqui('registro:libo');
              else if (ir === 'registrar') aqui('registro');
              else if (ir === 'biblioteca') aqui('toda');
              else if (ir === 'anadir') aqui('abrir:add');
              // 1.190 · «¿Cómo hago…?» de Libo: traer tu biblioteca y el ordenador (la pestaña Lectura, la de entrada)
              else if (ir === 'importar') aqui('abrir:import');
              else if (ir === 'ordenador') aqui('ordenador');
              else if (ir === 'cafe') openPanel({ type: 'edificio', id: 'tienda' });
              else if (ir === 'conserje') openPanel({ type: 'edificio', id: 'hotel', section: 'recepcion' });
              else if (ir === 'hotel') openPanel({ type: 'edificio', id: 'hotel' });
              // 1.158 · Lo de hoy: el casino del sótano del hotel y tu piso del edificio, donde están las misiones del día
              else if (ir === 'casino') openPanel({ type: 'edificio', id: 'hotel', section: 'casino' });
              else if (ir === 'misiones' && libro) openPanel({ type: 'edificio', id: libro });
              // 1.179 · El «Ir» de los encargos de don Celestino: el almacén del hotel, tu tablón, la Comunidad y Decorar
              else if (ir === 'almacen-hotel') openPanel({ type: 'edificio', id: 'hotel', section: 'lonja' });
              // 1.243 · Las invitaciones de un amigo: al almacén, unido a su sala; a la sala de lectura del hotel
              else if (ir?.startsWith('almacen-amigo:')) {
                unirseAlAlmacen(ir.slice('almacen-amigo:'.length));
                openPanel({ type: 'edificio', id: 'hotel', section: 'lonja' });
              } else if (ir === 'sala') openPanel({ type: 'edificio', id: 'hotel', section: 'cafe' });
              else if (ir === 'tablon') aqui('tablon');
              else if (ir === 'comunidad') openPanel({ type: 'social' });
              else if (ir === 'decorar') aqui('decorar');
              else if (ir === 'edificio') openPanel({ type: 'edificio' });
              else if (ir === 'resena' && libro) openPanel({ type: 'review', id: libro, tab: 'piso', select: panel.id });
              else if (ir === 'ficha' && libro) openPanel({ type: 'book', id: libro });
            }}
          />
        </Suspense>
      )}
      {panel?.type === 'pisoLab' && home && panel.id === HOME_PISO && panel.select === 'lecturas' && (
        <Suspense fallback={null}>
          <BaldaLecturas close={close} review={(id) => switchPanel({ type: 'review', id, tab: 'piso', select: panel.id })} />
        </Suspense>
      )}
      {panel?.type === 'pisoLab' && panel.select?.startsWith('ficha:') && (() => {
        const bookId = panel.select.split(':').slice(2).join(':');
        const [row, entrada] = panel.select.split(':')[1].split('-');
        return <BookDetailModal key={bookId} bookId={bookId} initialPage={entrada} mainPlace={PISO_MESA} onClose={close} onSwitch={(id, tab) => switchPanel(tab ? { type: 'book', id, tab } : { type: 'pisoLab', id: panel.id, select: `ficha:${row}:${id}` })} timer={timer} soundOn={settings.sound} onToggleSound={toggleSound} onOpenProfile={() => switchPanel({ type: 'social', tab: 'perfil' })} onOpenReader={(id) => switchPanel({ type: 'reader', id })} onComplete={(id) => switchPanel({ type: 'review', id, tab: 'book' })} />;
      })()}
      {panel?.type === 'pisoLab' && panel.select?.startsWith('ordenador') && (() => {
        // El ordenador del piso: 'ordenador' es su escritorio y 'ordenador:app:vista', una pantalla concreta
        const [, tab = null, view = 'today'] = panel.select.split(':');
        const here = (select) => switchPanel({ type: 'pisoLab', id: panel.id, select });
        // 1.134 · Un mueble del almacén: el Gran Hotel ('hotel') directamente en el almacén, delante de él; Atrás o «Al ordenador»
        // vuelven a donde se tocó (la pantalla «Almacén» o el escritorio)
        const alAlmacen = (desde) => (mueble) => {
          here(desde);
          openPanel({ type: 'edificio', id: 'hotel', section: 'lonja', select: mueble, from: 'ordenador' });
        };
        // 1.169 · Un aviso: a Recibidas de tu tablón o a la Comunidad en Amigos (Atrás vuelve a donde se tocó), o, el regalo, a tu
        // piso: es salir del ordenador, como «Salir» (el piso es de donde se entró; ir a él es volver)
        const alAviso = (destino, desde = 'ordenador') => {
          if (destino === 'piso') {
            close();
            return;
          }
          here(desde);
          if (destino === 'amigos') openPanel({ type: 'social', tab: 'amigos' });
          // 1.229: el libro que te han devuelto restaurado, en tu café (allí espera su carta)
          else if (destino === 'cafe') openPanel({ type: 'edificio', id: 'tienda' });
          // 1.229: el libro que un amigo te ha mandado: al café y, nada más entrar, a su banco del taller
          else if (destino === 'taller') openPanel({ type: 'edificio', id: 'tienda', section: 'taller' });
          else openPanel({ type: 'pisoLab', id: panel.id, select: 'tablon:recibidas' });
        };
        return (
          <Suspense fallback={null}>
            <LaptopPanel
              key={panel.select}
              onRegister={(date, app, vista) => {
                // Al volver del registro, la misma pantalla del ordenador y no su escritorio
                if (app) here(`ordenador:${app}:${vista}`);
                openPanel({ type: 'pisoLab', id: panel.id, select: date ? `registro:${date}` : 'registro' });
              }}
              onClose={close}
              initialTab={tab}
              diaryView={view}
              onComplete={(bookId) => switchPanel({ type: 'review', id: bookId, tab: 'piso', select: panel.id })}
              onOpenLibrary={() => here('toda')}
              onOpenBook={(id, pagina, vista) => {
                // Como al registrar: la ruta recuerda el Diario y la ficha se abre encima, para que volver regrese a él
                here(`ordenador:calendar:${vista ?? 'today'}`);
                openPanel({ type: 'pisoLab', id: panel.id, select: `ficha:${pagina ? `2-${pagina}` : '2'}:${id}` });
              }}
              onOpenVault={null}
              onAlmacen={alAlmacen('ordenador:almacen')}
              // 1.169 · Donde estaba Amigos, los avisos (docs/qa/comunidad-amigos.md, bloque 4): cada uno lleva a su sitio, y Atrás
              // vuelve al ordenador. El regalo, a tu piso (está envuelto en la habitación); el post-it y el dibujo, a Recibidas de tu
              // tablón; lo de amigos, a la Comunidad en Amigos
              onAviso={alAviso}
              desktop={(open) => <PisoDesktop open={open} tool={(name) => openPanel({ type: 'pisoLab', id: panel.id, select: `abrir:${name}` })} go={{ library: () => here('toda'), community: (tab) => openPanel(tab ? { type: 'social', tab } : { type: 'social' }), register: () => openPanel({ type: 'pisoLab', id: panel.id, select: 'registro' }), encargos: home && panel.id === HOME_PISO ? () => openPanel({ type: 'pisoLab', id: panel.id, select: 'encargos' }) : null, almacen: alAlmacen('ordenador'), aviso: alAviso }} />}
            />
          </Suspense>
        );
      })()}
      {panel?.type === 'pisoLab' && panel.select?.startsWith('tablon') && (
        <Suspense fallback={null}>
          <PanelShell onClose={close} label="Mi tablón" variant="visit">
            <TablonPanel recibidas={panel.select === 'tablon:recibidas'} designing={panel.select.startsWith('tablon:diseno')} routeEditing={panel.select === 'tablon:diseno:editar'} onDesign={() => openPanel({ type: 'pisoLab', id: panel.id, select: 'tablon:diseno' })} onRoute={(on) => (on ? openPanel({ type: 'pisoLab', id: panel.id, select: 'tablon:diseno:editar' }) : close())} onClose={close} />
          </PanelShell>
        </Suspense>
      )}
      {panel?.type === 'pisoLab' && panel.select?.startsWith('abrir:') && (() => {
        // Las demás herramientas, encima del piso: al cerrarlas se vuelve al ordenador
        const tool = panel.select.slice(6);
        const toBook = (book) => switchPanel({ type: 'pisoLab', id: panel.id, select: `ficha:2:${book.id}` });
        return (
          <Suspense fallback={null}>
            {tool === 'add' && <AddBookCard onClose={close} onAdded={(book) => { llegadaPiso.current = book.id; close(); }} onImport={() => openPanel({ type: 'pisoLab', id: panel.id, select: 'abrir:import' })} />}
            {tool === 'import' && <GoodreadsImportPanel onClose={close} />}
            {tool === 'librarian' && <LibrarianPanel onClose={close} onOpenBook={toBook} />}
            {tool === 'atlas' && <SagaMapModal onRegister={id => openPanel({ type: 'log', id })} onClose={close} onOpenBook={book => openPanel({ type: 'pisoLab', id: panel.id, select: 'ficha:2:' + book.id })} />}
            {tool === 'sonido' && <SoundPanel onClose={close} />}
            {tool === 'radio' && <RadioPanel onClose={close} soundOn={settings.sound} onToggleSound={toggleSound} />}
            {(tool === 'account' || tool === 'libo') && <AccountPanel onClose={close} foco={tool === 'libo' ? 'libo' : null} onOpenProfile={() => switchPanel({ type: 'social', tab: 'perfil' })} />}
            {tool === 'tray' && (
              <PomodoroTray
                onClose={() => {
                  setAskPages(false);
                  close();
                }}
                timer={timer}
                askPages={askPages}
                onPagesDone={() => setAskPages(false)}
                onOpenCalendar={() => {
                  setAskPages(false);
                  switchPanel({ type: 'pisoLab', id: panel.id, select: 'ordenador:calendar:calendar' });
                }}
              />
            )}
          </Suspense>
        );
      })()}
      {panel?.type === 'edificio' && (
        <Suspense fallback={<PantallaCarga mensaje={mensajeLlegada(panel.id ?? null, panel.section ?? null)} />}>
          <EdificioPanel
            // 1.188: cada viaje por el mapa llega a una escena nueva (sin la sala, el armario o la cámara de la de antes)
            key={viaje.saltos}
            pisoId={panel.id ?? null}
            sala={panel.section ?? null}
            mueble={panel.select ?? null}
            desde={panel.from ?? null}
            soundOn={settings.sound}
            onOpenPiso={(id) => openPanel({ type: 'edificio', id })}
            // 1.240 (punto 9 del encargo del 9-12-2026): tu ventana y el telefonillo llevan a tu piso 3D, como «Tu piso» del mapa
            onOpenMiPiso={(regreso) => viaje.ir(LUGARES.find((l) => l.id === 'piso'), regreso)}
            onClose={close}
            onOpenProfile={() => switchPanel({ type: 'social', tab: 'perfil' })}
            onOpenMissions={() => openPanel({ type: 'laptop', tab: 'missions' })}
            onEncargo={(id, tab) => openPanel(tab === 'add' ? { type: 'add' } : tab === 'log' ? { type: 'log', id } : { type: 'book', id, tab })}
            timer={timer}
            askPages={askPages}
            onPagesDone={() => setAskPages(false)}
            onOpenCalendar={() => {
              setAskPages(false);
              playUiSound('computerOn');
              switchPanel({ type: 'laptop', tab: 'calendar' });
            }}
          />
        </Suspense>
      )}
      {panel?.type === 'radio' && <RadioPanel onClose={close} soundOn={settings.sound} onToggleSound={toggleSound} />}
      {panel?.type === 'guardian' && <GuardianCard figureId={panel.id} onClose={close} />}
      {panel?.type === 'import' && (
        <Suspense fallback={null}>
          <GoodreadsImportPanel onClose={close} />
        </Suspense>
      )}
      {/* 1.162.2: mientras se descarga, la pantalla de carga (antes, nada: en un iPhone se quedaba el fondo marrón) */}
      {panel?.type === 'social' && (
        <Suspense fallback={<PantallaCarga mensaje="Abriendo la comunidad…" />}>
          <SocialHub
            onClose={close}
            initialTab={panel.tab ?? 'lectores'}
            timer={timer}
            openClubId={panel.id ?? null}
            // 1.62 (SPEC §62): la pestaña vive en la ubicación; lo tuyo (perfil, rincón) se apila para volver con Atrás
            onTab={(tab, push) => (push ? openPanel : switchPanel)({ type: 'social', tab })}
            onOpenReader={(id) => openPanel({ type: 'reader', id })}
            // 1.62 (SPEC §62.2): Atrás desde la visita vuelve a la pestaña de la que se salió (Lectores o Salón)
            // 1.167: desde Amigos (ya dentro de la Comunidad), Atrás vuelve a Amigos
            onVisit={(id) => openPanel({ type: 'visit', id, from: { sala: 'salon', amigos: 'amigos' }[panel.tab] ?? 'lectores' })}
            onSala={() => openPanel({ type: 'edificio', id: 'hotel', section: 'cafe' })}
          />
        </Suspense>
      )}
      {panel?.type === 'librarian' && <LibrarianPanel onClose={close} onOpenBook={(book) => switchPanel({ type: 'book', id: book.id })} />}
      {panel?.type === 'add' && <AddBookCard onClose={close} onImport={() => openPanel({ type: 'import' })} onAdded={(book) => {
        llegadaBalda.current = book.id;
        if (location.view === 'shelf') close();
        else nav.replace({ view: 'shelf', panel: null });
      }} />}
      {/* 1.190 · Libo te lo señala, encima de la pantalla a la que te ha llevado («¿Cómo hago…?») */}
      <SenalLibo />
    </main>
    </ViajeProvider>
  );
}

export default function App() {
  return (
    <LibraryProvider>
      <CloudProvider>
        <CommunityProvider>
          <PerfProfiler id="app">
            <Sanctuary />
          </PerfProfiler>
          {/* 1.223 · Los libros sin portada se vuelven a buscar solos una vez a la semana */}
          <BuscadorSemanal />
        </CommunityProvider>
      </CloudProvider>
    </LibraryProvider>
  );
}
