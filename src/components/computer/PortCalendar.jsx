// Calendario del ordenador del piso (1.90). Los datos y el criterio de «día con lectura» son los del calendario de siempre; al elegir un día,
// sus lecturas aparecen debajo, sin ninguna ventana encima. Cada registro se puede editar y borrar como antes.
import { useEffect, useMemo, useRef, useState } from 'react';
import { playUiSound } from '../../audio/uiSounds';
import { isActive } from '../../domain/reading';
import { dayKey, parseDay } from '../../domain/dates';
import { useLuzBarrio } from '../book/useLuzBarrio';
import { estacionDelMes, lecturasDelDia } from '../../domain/calendario';
import { monthCells } from '../../domain/roomSurfaces';
import { monthCovers, pagesOf } from '../../domain/monthSummary';
import { YearBooks } from '../../features/monthBooks/YearBooks';
import { MonthBooks } from '../../features/monthBooks/MonthBooks';
import { warmCovers } from '../shelf/BookItem';
import { useLibrary } from '../../state/useLibrary';
import { PixelChevron, PixelControl } from '../../ui/PixelIcon';
import { BookGroup, useDays, usePomodoros } from '../panels/ReadingCalendar';

const WEEK = [
  ['L', 'lunes'],
  ['M', 'martes'],
  ['X', 'miércoles'],
  ['J', 'jueves'],
  ['V', 'viernes'],
  ['S', 'sábado'],
  ['D', 'domingo'],
];
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const longDay = (key) => parseDay(key).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
const fullDay = (key) => cap(parseDay(key).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));

/** La cuadrícula completa: los huecos de los días de otros meses quedan vacíos y sin acción. */
function fullCells(month) {
  const out = monthCells(dayKey(month)).map((date) => (date ? { date } : {}));
  while (out.length % 7) out.push({});
  return out;
}

export function PortCalendar({ selectDay = null, onRegister, onSubview }) {
  const { state } = useLibrary();
  const days = useDays(state);
  const pomos = usePomodoros(state);
  const today = dayKey();
  const [month, setMonth] = useState(() => {
    const d = selectDay ? parseDay(selectDay) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState(selectDay ?? today);
  const cells = useMemo(() => fullCells(month), [month]);
  const luz = useLuzBarrio();
  const estacion = estacionDelMes(month.getMonth());
  const [giro, setGiro] = useState(0);
  const datos = useMemo(
    () => Object.fromEntries(cells.filter((c) => c.date).map(({ date }) => [date, lecturasDelDia(days[date] ?? [])])),
    [cells, days],
  );
  const activos = Object.values(datos).filter((d) => d.sesiones);
  const sesiones = activos.reduce((n, d) => n + d.sesiones, 0);
  const { pages: paginas, converted, unknown } = useMemo(() => {
    const entradas = cells.flatMap(({ date }) => (days[date] ?? []).flatMap(g => g.entries.filter(isActive)));
    return pagesOf(entradas, new Map(state.books.map(b => [b.id, b])));
  }, [cells, days, state.books]);
  const readDays = activos.length;
  const groups = selected ? (days[selected] ?? []) : [];
  const pomo = selected ? pomos[selected] : null;
  // «Tu mes en libros» se abre encima y deja el calendario montado: al volver, el mismo mes y la misma altura
  const [resumen, setResumen] = useState(false);
  const raiz = useRef(null);
  const altura = useRef(0);
  const cuerpo = () => raiz.current?.closest('.pc-win__body');
  const [album, setAlbum] = useState('');
  const abrirResumen = (vista) => {
    playUiSound('ui-press');
    altura.current = cuerpo()?.scrollTop ?? 0;
    // Una entrada en el historial: el «atrás» del móvil cierra el resumen y no el ordenador
    window.history.pushState(window.history.state, '');
    if (vista === 'anual') setAlbum(mesClave > today.slice(0, 7) ? today.slice(0, 7) : mesClave);
    setResumen(vista);
  };
  // El resumen del mes en pantalla, listo antes de que se pida
  const mesClave = dayKey(month).slice(0, 7);
  useEffect(() => {
    warmCovers(monthCovers({ books: state.books, log: state.progress.readingLog, notes: state.progress.monthNotes }, mesClave), 4000);
  }, [state.books, state.progress.readingLog, state.progress.monthNotes, mesClave]);
  useEffect(() => {
    if (!resumen) return undefined;
    cuerpo()?.scrollTo(0, 0);
    onSubview?.(resumen);
    const cerrar = () => setResumen(resumen === 'detalle' ? 'anual' : false);
    const tecla = (e) => {
      if (resumen === 'anual' && e.key === 'Escape') {
        e.stopPropagation();
        window.history.back();
      }
    };
    window.addEventListener('keydown', tecla, true);
    window.addEventListener('popstate', cerrar);
    return () => {
      window.removeEventListener('popstate', cerrar);
      window.removeEventListener('keydown', tecla, true);
      onSubview?.(false);
      const body = cuerpo();
      if (body) body.scrollTop = altura.current;
    };
    // `onSubview` solo avisa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumen]);

  const shift = (n) => {
    playUiSound('ui-press');
    const next = new Date(month.getFullYear(), month.getMonth() + n, 1);
    setGiro(n);
    setMonth(next);
    const inMonth = today.slice(0, 7) === dayKey(next).slice(0, 7);
    setSelected(inMonth ? today : null);
  };

  return (
    <>
      <div
        className="port-cal"
        ref={raiz}
        data-luz={luz}
        data-resumen={resumen || undefined}
        data-escape-local={resumen ? "open" : undefined}
        data-estacion={estacion}
        data-giro={giro || undefined}
        style={{ display: resumen ? 'none' : undefined, '--vista': 'url("/assets/library/calendario-266/' + estacion + '-' + luz + '.webp")' }}
      >
        <div className="port-cal__head">
          <button type="button" className="pp-btn pp-btn--icon" onClick={() => shift(-1)} aria-label="Mes anterior">
            <PixelChevron />
          </button>
          <h3 aria-live="polite">{cap(month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}</h3>
          <button type="button" className="pp-btn pp-btn--icon" onClick={() => shift(1)} aria-label="Mes siguiente">
            <PixelChevron next />
          </button>
        </div>
        <div className="cal-clave" aria-hidden="true">
          <span>
            <span className="cal-cinta">#</span> sesiones
          </span>
          <span>p. páginas</span>
          <span>% avance</span>
        </div>
        <div className="port-cal__week" aria-hidden="true">
          {WEEK.map(([short, name]) => (
            <span key={name}>{short}</span>
          ))}
        </div>
        <div key={dayKey(month)} className="port-cal__grid" role="group" aria-label="Días del mes">
          {cells.map((cell, i) => {
            if (!cell.date) return <span key={`o${i}`} className="port-cal__other" aria-hidden="true" />;
            const dato = datos[cell.date];
            const read = dato.sesiones > 0;
            const name = longDay(cell.date) + (cell.date === today ? ', hoy' : '') + (read ? ', con lectura, ' + dato.detalle : ', sin lectura');
            return (
              <button
                key={cell.date}
                type="button"
                className="port-cal__day"
                data-today={cell.date === today || undefined}
                data-read={read || undefined}
                aria-pressed={selected === cell.date}
                aria-label={name}
                onClick={() => {
                  playUiSound('ui-press');
                  setSelected(cell.date);
                }}
              >
                <span className="cal-numero">
                  {parseDay(cell.date).getDate()}
                  {read && (
                    <span className="cal-cinta" aria-hidden="true">
                      {dato.sesiones}
                    </span>
                  )}
                </span>
                {dato.paginas > 0 && (
                  <small className="port-cal__pag" aria-hidden="true">
                    {dato.paginas} p.
                  </small>
                )}
                {dato.porcentajes.map((p) => (
                  <small className="port-cal__pag" key={p.id} aria-hidden="true">
                    {p.texto}
                  </small>
                ))}
              </button>
            );
          })}
        </div>
        <p className="port-cal__summary">
          <span>
            <b>{sesiones}</b> {sesiones === 1 ? 'sesión' : 'sesiones'}
          </span>
          <span>
            <b>{paginas.toLocaleString('es-ES')}</b> {paginas === 1 ? 'página' : 'páginas'}
          </span>
          <span>
            <b>{readDays}</b> {readDays === 1 ? 'día' : 'días'} leyendo
          </span>
        </p>
        {(converted > 0 || unknown > 0) && <p className="cal-detalle">
          {converted > 0 && (converted === 1 ? 'Incluye 1 página estimada. ' : 'Incluye ' + converted + ' páginas estimadas. ')}
          {unknown > 0 && (unknown === 1 ? '1 sesión sin páginas calculables.' : unknown + ' sesiones sin páginas calculables.')}
        </p>}
        <button type="button" className="pp-btn port-cal__mes" onClick={() => abrirResumen('mes')}>
          Tu mes en libros
        </button>
        <button type="button" className="pp-btn port-cal__anual" onClick={() => abrirResumen('anual')}>
          Tu año en libros
        </button>
        <section className="port-cal__list" aria-live="polite" aria-label={selected ? `Lecturas del ${longDay(selected)}` : 'Lecturas'}>
          {selected ? (
            <>
              <h3>{fullDay(selected)}</h3>
              {datos[selected]?.sesiones > 0 && <p className="cal-detalle">{datos[selected].detalle}</p>}
              {pomo && (
                <p className="port-cal__cozy">
                  {pomo.count} {pomo.count === 1 ? 'sesión' : 'sesiones'} con temporizador · {pomo.minutes} min
                </p>
              )}
              {groups.length > 0 ? (
                <ul key={selected} className="cal-pop__list">
                  {groups.map((g) => (
                    <BookGroup key={g.book.id} group={g} />
                  ))}
                </ul>
              ) : (
                <p className="port-cal__empty">{selected > today ? 'Este día aún no ha llegado.' : 'Aún no hay lecturas este día'}</p>
              )}
              {selected <= today && (
                <button type="button" className="pp-btn pp-btn--primary" onClick={() => onRegister(selected)}>
                  <PixelControl name="check" />
                  {groups.length ? 'Registrar otra lectura' : 'Registrar lectura'}
                </button>
              )}
            </>
          ) : (
            <p className="port-cal__empty">Elige un día para ver sus lecturas.</p>
          )}
        </section>
      </div>
      {resumen === 'anual' && (
        <YearBooks selected={album} onSelect={setAlbum} onOpen={() => {
          window.history.pushState(window.history.state, '');
          setResumen('detalle');
        }} />
      )}
      {(resumen === 'mes' || resumen === 'detalle') && <MonthBooks initialMonth={resumen === 'detalle' ? album : mesClave} onBack={() => window.history.back()} />}
    </>
  );
}
