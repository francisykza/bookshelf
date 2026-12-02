// El escritorio del ordenador en el piso (Puerto Pixel, ajuste v3): los objetos principales, la lectura en curso, los avisos, el
// almacén y la barra de tareas. Las pantallas son las de siempre: aquí solo se elige cuál abrir.
// 1.189 (docs/qa/app-intuitiva.md §7, bloque 3): todo en una sola pantalla, sin el cajón «Aplicaciones». El resto de funciones son
// las doce fichas ilustradas de Francisco (public/assets/ordenador/, scripts/iconos-herramientas.mjs) en la tarjeta «Herramientas»,
// con una pestaña por grupo del color de sus fichas (Lectura en azul, Progreso en dorado, Libros en rosa) y una fila de cuatro: no
// salen todas juntas. Fuera del ordenador: Avisos (ya es la tarjeta), «Cuenta y copias» (es Ajustes, en el Menú) y el Almacén (un
// sitio del hotel: con el mapa; su tarjeta de ofertas se queda). Sesiones, solo en la pestaña Lectura.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { currentBook, formatPercent, percentRead, progressLabel, trackUnit } from '../../domain/books';
import { dailyQuoteReady } from '../../components/panels/DailyQuote';
import { Cover } from '../../components/shelf/BookItem';
import { FilterBar } from '../../components/ui';
import { AlmacenTarjeta } from '../edificio/hotel/AlmacenOrdenador';
import { AvisosTarjeta } from '../social/avisos/AvisosOrdenador';
import { useLibrary } from '../../state/useLibrary';
import { PixelIcon } from '../../ui/PixelIcon';
import { PortIcon } from '../../ui/PortIcon';

const MAIN = (open, go) => [
  { name: 'Calendario', icon: 'calendario', run: () => open('calendar', 'calendar') },
  { name: 'Mi diario', icon: 'diario', run: () => open('calendar', 'today') },
  { name: 'Estadísticas', icon: 'estadisticas', run: () => open('stats') },
  { name: 'Mi biblioteca', icon: 'biblioteca', run: () => go.library() },
  // 1.183 · Comunidad abre en Amigos (docs/qa/app-intuitiva.md §5); Lectores, Salón y Clubes, a una pestaña
  { name: 'Comunidad', icon: 'comunidad', run: () => go.community('amigos') },
];

// Cada herramienta: `ficha`, su dibujo; `corto`, lo que se lee debajo; `name`, el nombre entero (para el lector de pantalla y
// para volver a ella al salir de su pantalla). Por grupos, como en la hoja de Francisco
const HERRAMIENTAS = (open, tool, go) => [
  {
    id: 'lectura',
    etiqueta: 'Lectura',
    tono: 'azul',
    items: [
      { name: 'Temporizador', corto: 'Tempori­zador', ficha: 'temporizador', run: () => tool('tray') },
      { name: 'Sesiones', ficha: 'sesiones', run: () => open('sessions') },
      { name: 'Radio', ficha: 'radio', run: () => tool('radio') },
      { name: 'Notas', ficha: 'notas', run: () => open('calendar', 'notes') },
    ],
  },
  {
    id: 'progreso',
    etiqueta: 'Progreso',
    tono: 'oro',
    items: [
      { name: 'Reto anual', ficha: 'reto', run: () => open('goal') },
      ...(go.encargos ? [{ name: 'Encargos de don Celestino', corto: 'Encargos', ficha: 'encargos', run: () => go.encargos() }] : []),
      { name: 'Misiones de la semana', corto: 'Misiones', ficha: 'misiones', run: () => open('missions') },
      { name: 'Citas', ficha: 'citas', run: () => open('quote'), badge: 'quote' },
    ],
  },
  {
    id: 'libros',
    etiqueta: 'Libros',
    tono: 'rosa',
    items: [
      { name: 'Añadir un libro', corto: 'Añadir', ficha: 'anadir', run: () => tool('add') },
      { name: 'Importar biblioteca', corto: 'Importar', ficha: 'importar', run: () => tool('import') },
      { name: 'Pedir recomendación', corto: 'Recomendar', ficha: 'recomendar', run: () => tool('librarian') },
      { name: 'Mapa de sagas', corto: 'Sagas', ficha: 'sagas', run: () => tool('atlas') },
    ],
  },
];

const FICHA = (id, n) => `/assets/ordenador/${id}-${n}.webp`;

// Al abrir una función esta pantalla se desmonta: se recuerda por dónde ibas (y la pestaña) hasta volver. Si se sale del ordenador,
// se olvida
const START = { desk: 0, pestana: 'lectura', name: null, leaving: false, mounted: false };
const place = { ...START };

export function PisoDesktop({ open, tool, go }) {
  const { state } = useLibrary();
  const deskRef = useRef(null);
  const [pestana, setPestana] = useState(place.pestana);
  const book = currentBook(state.books, state.settings);
  const reading = book?.status === 'reading' ? book : null;
  const grupos = HERRAMIENTAS(open, tool, go);
  const grupo = grupos.find((g) => g.id === pestana) ?? grupos[0];
  const sobre = dailyQuoteReady(state);

  useLayoutEffect(() => {
    deskRef.current.scrollTop = place.desk;
    if (place.name) deskRef.current.parentElement.querySelector(`button[data-name="${place.name}"]`)?.focus({ preventScroll: true });
    place.mounted = true;
    place.leaving = false;
    return () => {
      place.mounted = false;
      // En el turno siguiente: un remontaje inmediato (StrictMode) no es salir
      setTimeout(() => {
        if (!place.mounted && !place.leaving) Object.assign(place, START);
      }, 0);
    };
  }, []);
  useEffect(() => {
    place.pestana = pestana;
  }, [pestana]);

  const choose = (item) => {
    place.desk = deskRef.current.scrollTop;
    place.name = item.name;
    place.leaving = true;
    item.run();
  };
  const pages = reading && trackUnit(reading) === 'pages' && reading.pageCount ? `${reading.currentPage || 0} / ${reading.pageCount}` : reading && progressLabel(reading);

  return (
    <div className="plab-desktop">
      <div ref={deskRef} className="pp-desk">
        <div className="pp-desk__in">
          <section aria-label="Lo principal">
            <ul className="pp-desk__main">
              {MAIN(open, go).map((item) => (
                <li key={item.name}>
                  <button type="button" data-name={item.name} onClick={() => choose(item)}>
                    <PixelIcon name={item.icon} size={80} />
                    <strong>{item.name}</strong>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          {reading && (
            <section className="pp-reading" aria-label="Lectura actual">
              <h3>Leyendo ahora</h3>
              <div className="pp-reading__body">
                <span className="pp-reading__cover">
                  <Cover key={reading.id} book={reading} steady />
                </span>
                <div className="pp-reading__text">
                  <b>{reading.title}</b>
                  <small>{pages}</small>
                  <span className="pp-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(percentRead(reading))} aria-label={`Progreso: ${formatPercent(percentRead(reading))}`}>
                    <i style={{ width: `${percentRead(reading)}%` }} />
                  </span>
                  <button type="button" className="pp-btn pp-btn--primary" data-name="Registrar" aria-label={`Registrar lectura de ${reading.title}`} onClick={() => choose({ name: 'Registrar', run: () => go.register() })}>
                    Registrar
                  </button>
                </div>
              </div>
            </section>
          )}
          {go.aviso && <AvisosTarjeta onOpen={() => choose({ name: 'Ver los avisos', run: () => open('avisos') })} onIr={(destino) => choose({ name: `aviso:${destino}`, run: () => go.aviso(destino) })} />}
          {go.almacen && <AlmacenTarjeta onGo={(id) => choose({ name: `almacen:${id}`, run: () => go.almacen(id) })} onOpen={() => choose({ name: 'Ver el almacén', run: () => open('almacen') })} />}
          <section className="pp-reading pp-tools" aria-labelledby="pp-tools-titulo">
            <h3 id="pp-tools-titulo">Herramientas</h3>
            <div className="pp-tools__body">
              <FilterBar
                rol="pestanas"
                reparto
                etiqueta="Herramientas"
                valor={grupo.id}
                onCambiar={setPestana}
                opciones={grupos.map((g) => ({ id: g.id, etiqueta: g.etiqueta, props: { id: `pp-tools-${g.id}`, 'aria-controls': 'pp-tools-panel', 'data-tono': g.tono } }))}
              />
              <ul id="pp-tools-panel" className="pp-tools__grid" role="tabpanel" aria-labelledby={`pp-tools-${grupo.id}`}>
                {grupo.items.map((item) => {
                  const aviso = item.badge === 'quote' && sobre;
                  return (
                    <li key={item.name}>
                      <button type="button" data-name={item.name} aria-label={aviso ? `${item.name}, sobre por abrir` : item.name} onClick={() => choose(item)}>
                        <span className="pp-tools__ficha">
                          <img src={FICHA(item.ficha, 64)} srcSet={`${FICHA(item.ficha, 64)} 1x, ${FICHA(item.ficha, 128)} 2x, ${FICHA(item.ficha, 192)} 3x`} width={64} height={64} alt="" draggable={false} decoding="async" />
                          {aviso ? <span className="pp-tools__punto" aria-hidden="true" /> : null}
                        </span>
                        <span className="pp-tools__nombre" aria-hidden="true">
                          {item.corto ?? item.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </div>
      </div>
      <footer className="pp-taskbar">
        <button type="button" className="pp-taskbar__sound" data-name="Sonido" onClick={() => choose({ name: 'Sonido', run: () => tool('sonido') })}>
          <PortIcon name="altavoz" />
          <span className="pp-sr">Sonido</span>
        </button>
      </footer>
    </div>
  );
}
