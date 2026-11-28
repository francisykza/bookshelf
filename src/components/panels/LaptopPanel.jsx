// Ordenador (SPEC §34): un pequeño escritorio digital mediterráneo. Fondo de la bahía, barra superior con BookShelf
// y la hora, una ventana marfil con la app activa y un dock con seis apps. Cerrar la app (✕ de la ventana) vuelve
// al escritorio con el dock; «Salir» vuelve a la habitación. Las apps abiertas se conservan ocultas al cambiar de una
// a otra: un formulario a medias no se pierde, y salir con uno escrito pide confirmación.
import { LogOut, X } from 'lucide-react';
import { lazy, Suspense, useRef, useState, useLayoutEffect } from 'react';
import { playUiSound } from '../../audio/uiSounds';
import { dayKey } from '../../domain/dates';
import { FIGURES_ENABLED } from '../../domain/figures';
import { summarize } from '../../domain/reading';
import { useNow } from '../../hooks/useReducedMotion';
import { useLibrary } from '../../state/useLibrary';
import { GoalApp, MissionsApp, StatsApp } from '../computer/ComputerApps';
import { SectionIcon } from '../SectionIcon';
import { DailyQuote, dailyQuoteReady } from './DailyQuote';
import { DiaryApp, DiaryNotebook } from './DiaryApp';
import { PanelShell } from './PanelShell';
import { SessionsApp } from './ReadingCalendar';
import { ComputerShell } from '../computer/ComputerShell';
import { PortCalendar } from '../computer/PortCalendar';
import { useAtras } from '../../hooks/useAtras';

// 1.134 · La pantalla «Almacén» del ordenador del piso, solo cuando se abre (lleva el catálogo y las miniaturas del almacén)
const AlmacenApp = lazy(() => import('../../features/edificio/hotel/AlmacenOrdenador').then((m) => ({ default: m.AlmacenApp })));

// `id` se conserva (rutas y paneles guardados); `short` es el rótulo del dock y `icon` su imagen ilustrada
const TABS = [
  { id: 'calendar', label: 'Mi diario', short: 'Diario', icon: 'diario' },
  { id: 'stats', label: 'Estadísticas', short: 'Datos', icon: 'datos' },
  { id: 'sessions', label: 'Sesiones', short: 'Sesiones', icon: 'sesiones' },
  { id: 'goal', label: 'Reto anual', short: 'Reto', icon: 'reto' },
  { id: 'missions', label: FIGURES_ENABLED ? 'Misiones y Guardián' : 'Misiones de la semana', short: 'Misiones', icon: 'misiones' },
  { id: 'quote', label: 'Citas', short: 'Citas', icon: 'citas' },
];
// 1.134 · Solo en el ordenador del piso (la experiencia anterior y su dock no cambian): el almacén de muebles del Gran Hotel
// 1.169 · Y los avisos, donde estaba Amigos (docs/qa/comunidad-amigos.md, bloque 4)
const PISO_TABS = [...TABS, { id: 'almacen', label: 'Almacén' }, { id: 'avisos', label: 'Avisos' }];
const AvisosApp = lazy(() => import('../../features/social/avisos/AvisosOrdenador').then((m) => ({ default: m.AvisosApp })));

// `desktop(open)`: lo que enseña el escritorio en vez del saludo (el piloto del piso pone ahí sus accesos); con `initialTab` null
// se empieza en él. `diaryView`: con qué vista de Mi diario se abre.
/** Punto de la pantalla al salir a registrar: al volver, se sigue donde estabas. */
let alturaAlVolver = 0;

export function LaptopPanel({ onClose, initialTab = 'calendar', selectDay = null, onComplete, onOpenLibrary, onOpenVault, onOpenBook, desktop = null, diaryView = 'calendar', onRegister, onAlmacen = null, onAviso = null }) {
  const { state } = useLibrary();
  const tabs = desktop && onAlmacen ? PISO_TABS : TABS;
  const start = tabs.some((t) => t.id === initialTab) ? initialTab : desktop ? null : 'calendar';
  const [app, setApp] = useState(start);
  // «Tu mes en libros» se abre dentro del calendario: la cabecera lo nombra y su flecha es la única para volver
  const [resumenMes, setResumenMes] = useState(false);
  // Con qué vista abre Mi diario desde el escritorio del piso
  const [diary, setDiary] = useState(diaryView);
  // Apps montadas (la activa y las que guardan algo a medias)
  const [alive, setAlive] = useState(start ? [start] : []);
  const [confirmExit, setConfirmExit] = useState(false);
  // Libo, bloque 4 (hooks/useAtras.js): una app abierta desde el escritorio del piso se cierra con Atrás del móvil, como con su
  // flecha, y se vuelve al escritorio; si el ordenador se abrió ya en esa app, Atrás sale del ordenador como siempre
  const [desdeEscritorio, setDesdeEscritorio] = useState(false);
  const screenRef = useRef(null);
  // Apps con algo escrito en un formulario aún abierto
  const touched = useRef(new Set());
  const now = useNow(30000);
  const year = new Date().getFullYear();

  const pending = (id) => touched.current.has(id) && Boolean(screenRef.current?.querySelector(`[data-pc-app="${id}"] form`));
  const open = (id) => {
    // Cambiar de app: un clic breve (el arranque completo solo suena al encender el ordenador)
    if (id !== app) playUiSound(desktop ? 'panel-open' : 'appSwitch');
    setConfirmExit(false);
    setApp(id);
    setDesdeEscritorio(true);
    setAlive((list) => (list.includes(id) ? list : [...list, id]));
  };
  const closeApp = () => {
    if (desktop) playUiSound('panel-close');
    const id = app;
    setApp(null);
    setDesdeEscritorio(false);
    if (!pending(id)) {
      touched.current.delete(id);
      setAlive((list) => list.filter((x) => x !== id));
    }
  };
  const requestExit = () => {
    if (TABS.some((t) => pending(t.id))) setConfirmExit(true);
    else {
      if (desktop) playUiSound('panel-close');
      onClose();
    }
  };
  useAtras(Boolean(desktop && app && desdeEscritorio), closeApp);
  // Registrar sale del ordenador: la ruta guarda antes qué pantalla estaba abierta, y aquí se recupera su altura
  const registrar = desktop
    ? (date) => {
        alturaAlVolver = screenRef.current?.querySelector(`[data-pc-app="${app}"] .pc-win__body`)?.scrollTop ?? 0;
        onRegister(date, app, diary);
      }
    : onRegister;
  useLayoutEffect(() => {
    if (desktop && start && alturaAlVolver) {
      const cuerpo = screenRef.current?.querySelector(`[data-pc-app="${start}"] .pc-win__body`);
      if (cuerpo) cuerpo.scrollTop = alturaAlVolver;
    }
    alturaAlVolver = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const today = summarize(
    state.progress.readingLog.filter((e) => e.date === dayKey()),
    state.books,
  );

  // 1.90: en el piso, un solo marco con una sola pantalla; la experiencia anterior sigue con sus ventanas y su dock
  if (desktop) {
    const titleOf = (t) => (t.id === 'calendar' ? { calendar: 'Calendario', today: 'Mi diario', notes: 'Mi diario' }[diary] : t.label);
    const current = tabs.find((t) => t.id === app);
    return (
      <PanelShell onClose={requestExit} label="Ordenador: Mi escritorio" variant="port-computer">
        <div className="pc pc--port" data-app={app ?? 'desktop'}>
          <ComputerShell title={resumenMes ? 'Tu mes en libros' : current ? titleOf(current) : 'Mi escritorio'} onBack={resumenMes ? () => window.history.back() : app ? closeApp : null} backLabel={resumenMes ? 'Volver al calendario' : undefined} onClose={requestExit}>
            {confirmExit && (
              <div className="pc__confirm" role="alertdialog" aria-labelledby="pc-confirm-text">
                <p id="pc-confirm-text">Tienes un formulario a medias. Si sales del ordenador, se perderá lo que no hayas guardado.</p>
                <div>
                  <button type="button" className="pc-btn pc-btn--ghost" onClick={() => setConfirmExit(false)} autoFocus>
                    Seguir aquí
                  </button>
                  <button type="button" className="pc-btn pc-btn--primary" onClick={onClose}>
                    Salir
                  </button>
                </div>
              </div>
            )}
            <div
              ref={screenRef}
              className="pc__screen"
              onInput={(e) => {
                const id = e.target.closest?.('[data-pc-app]')?.dataset.pcApp;
                if (id) touched.current.add(id);
              }}
            >
              {!app &&
                desktop((id, view) => {
                  if (view) setDiary(view);
                  open(id);
                })}
              {tabs.filter((t) => alive.includes(t.id)).map((t) => (
                <section key={t.id} className="pc-win" data-pc-app={t.id} id={`pc-app-${t.id}`} hidden={app !== t.id} aria-label={titleOf(t)}>
                  <div className="pc-win__body">
                    {t.id === 'calendar' && (diary === 'calendar' ? <PortCalendar key="cal" selectDay={selectDay} onRegister={registrar} onSubview={setResumenMes} /> : <DiaryNotebook key={diary} initialView={diary} onComplete={onComplete} onOpenLibrary={onOpenLibrary} onOpenBook={(id, pagina) => onOpenBook(id, pagina, diary)} />)}
                    {t.id === 'stats' && <StatsApp />}
                    {t.id === 'sessions' && <SessionsApp />}
                    {t.id === 'goal' && <GoalApp />}
                    {t.id === 'missions' && <MissionsApp onOpenVault={onOpenVault} />}
                    {t.id === 'quote' && <DailyQuote />}
                    {t.id === 'almacen' && (
                      <Suspense fallback={null}>
                        <AlmacenApp onGo={onAlmacen} />
                      </Suspense>
                    )}
                    {t.id === 'avisos' && (
                      <Suspense fallback={null}>
                        <AvisosApp onIr={(destino) => onAviso?.(destino, 'ordenador:avisos')} />
                      </Suspense>
                    )}
                  </div>
                </section>
              ))}
            </div>
          </ComputerShell>
        </div>
      </PanelShell>
    );
  }

  return (
    <PanelShell onClose={requestExit} label="Ordenador: Mi diario y apps de lectura" variant="laptop">
      <div className="pc" data-app={app ?? 'desktop'}>
        <header className="pc__bar">
          <button type="button" className="pc__exit" onClick={requestExit} aria-label="Salir del ordenador">
            <LogOut aria-hidden="true" />
            <span>Salir</span>
          </button>
          <span className="pc__brand">Libotown</span>
          <time className="pc__time" dateTime={new Date(now).toISOString()}>
            {new Date(now).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
          </time>
        </header>

        {confirmExit && (
          <div className="pc__confirm" role="alertdialog" aria-labelledby="pc-confirm-text">
            <p id="pc-confirm-text">Tienes un formulario a medias. Si sales del ordenador, se perderá lo que no hayas guardado.</p>
            <div>
              <button type="button" className="pc-btn pc-btn--ghost" onClick={() => setConfirmExit(false)} autoFocus>
                Seguir aquí
              </button>
              <button type="button" className="pc-btn pc-btn--primary" onClick={onClose}>
                Salir
              </button>
            </div>
          </div>
        )}

        <div
          ref={screenRef}
          className="pc__screen"
          onInput={(e) => {
            const id = e.target.closest?.('[data-pc-app]')?.dataset.pcApp;
            if (id) touched.current.add(id);
          }}
        >
          {!app && desktop?.((id, view) => {
            if (view) setDiary(view);
            open(id);
          })}
          {!app && !desktop && (
            <div className="pc-home">
              <p className="pc-home__day">{new Date(now).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
              <p className="pc-home__note">{today.text ? `Hoy: ${today.text}` : 'Hoy aún no has registrado lectura.'}</p>
              <p className="pc-home__hint">Elige una aplicación en el dock.</p>
            </div>
          )}
          {TABS.filter((t) => alive.includes(t.id)).map((t) => (
            <section key={t.id} className="pc-win" data-pc-app={t.id} id={`pc-app-${t.id}`} hidden={app !== t.id} aria-labelledby={`pc-title-${t.id}`}>
              <header className="pc-win__head">
                <SectionIcon name={t.icon} size={36} className="pc-win__icon" />
                <h2 className="pc-win__title" id={`pc-title-${t.id}`}>
                  {t.label}
                </h2>
                {t.id === 'goal' && <span className="pc-win__meta">{year}</span>}
                <button type="button" className="pc-win__close" onClick={closeApp} aria-label={`Cerrar ${t.label}`}>
                  <X aria-hidden="true" />
                </button>
              </header>
              <div className="pc-win__body">
                {t.id === 'calendar' && <DiaryApp key={diary} initialView={diary} selectDay={selectDay} onComplete={onComplete} onOpenLibrary={onOpenLibrary} onOpenBook={onOpenBook} />}
                {t.id === 'stats' && <StatsApp />}
                {t.id === 'sessions' && <SessionsApp />}
                {t.id === 'goal' && <GoalApp />}
                {t.id === 'missions' && <MissionsApp onOpenVault={onOpenVault} />}
                {t.id === 'quote' && <DailyQuote />}
              </div>
            </section>
          ))}
        </div>

        {(app || !desktop) && <nav className="pc-dock" role="tablist" aria-label="Aplicaciones del ordenador">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={app === t.id} aria-controls={alive.includes(t.id) ? `pc-app-${t.id}` : undefined} aria-label={t.label} data-app={t.id} onClick={() => open(t.id)}>
              <span className="pc-dock__icon">
                <SectionIcon name={t.icon} size={32} />
                {t.id === 'quote' && dailyQuoteReady(state) && <i className="pc-dock__badge" aria-label="(sobre por abrir)" />}
              </span>
              <span className="pc-dock__label" aria-hidden="true">
                {t.short}
              </span>
            </button>
          ))}
        </nav>}
      </div>
    </PanelShell>
  );
}
