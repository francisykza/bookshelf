// «El Gran Hotel del Puerto» en la app (1.74, SPEC §74; bloque 1 de docs/qa/gran-hotel.md). Se llega en la limusina
// negra que espera delante del portal del edificio: el viaje por la calle del puerto de noche (ride.js; se salta
// tocándolo; sin él, con movimiento reducido) y la fachada viva del hotel, a todo lo que da la pantalla, que se toca
// planta a planta (Francisco: «el gran hotel tiene demasiados menús y se empequeñece»: sin fila de botones; para el
// teclado, cada planta tiene un botón invisible sobre el dibujo que se ve al enfocarlo). Aún no se entra en ninguna
// sala salvo el vestíbulo (1.75, Vestibulo.jsx), y el casino del
// sótano (1.80, Casino.jsx): tocarlas es
// entrar; las demás plantas dicen qué habrá y «Abre pronto».
// 1.77 (maqueta de Francisco): el hotel entero cabe en la pantalla, de la aguja a la limusina, por encima de una cartela
// crema al pie que dice qué es la planta elegida («Café-biblioteca», «Próxima apertura» y su lema); la planta elegida
// lleva un filete de latón con un rombo a su izquierda (hotelView.js). «Directorio», en la barra, abre la lista de las
// plantas con su estado: elegir una ahí es lo mismo que tocarla en la fachada.
// «Exteriores en 3D», bloque 3 (11-11-2026): la fachada es la plaza del muelle en 3D (hotelView3d.js), con la misma
// cartela, el mismo Directorio y las plantas que se tocan en la torre. El paseo por el puerto termina en la plaza.
// Al entrar en una sala se sigue andando hasta la puerta.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useEstacion } from '../../pisoLab/useEstacion';
import { FLOOR_ORDER, mountHotel, ZONES } from './hotelView';
import { Casino } from './Casino';
import { mountRide, vistaPlaza } from './ride';
import { canHotel3d, mountHotelView3d } from './hotelView3d';
import { Vestibulo } from './Vestibulo';
import { Almacen } from './Almacen';
import { SalaLectura } from './SalaLectura';
import './hotel.css';

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let has3d = null;
const hotel3d = () => (has3d ??= canHotel3d());

/** El viaje: la limusina por la calle del puerto de noche, con la cámara detrás. Tocar llega ya. */
function LimoRide({ onDone }) {
  const host = useRef(null);
  const done = useRef(onDone);
  const { estacion } = useEstacion();
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const ride = mountRide(host.current, { estacion, onArrive: () => done.current() });
    return () => ride.destroy();
  }, [estacion]);
  return (
    <button type="button" className="gh-ride" onClick={() => done.current()} aria-label="En limusina hacia el Gran Hotel. Toca para llegar ya.">
      <span className="gh-ride__view" ref={host} aria-hidden="true" />
      <span className="gh-ride__note" aria-hidden="true">
        Camino del Gran Hotel…<small>Toca para llegar ya</small>
      </span>
    </button>
  );
}

// Damos al navegador la oportunidad de presentar la llegada antes de montar la plaza 3D.
function Llegada({ terminar }) {
  const host = useRef(null);
  useLayoutEffect(() => {
    host.current.replaceChildren(vistaPlaza());
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => terminar(false));
    });
    return () => cancelAnimationFrame(raf);
  }, [terminar]);
  return <div className="gh-llegada" role="status" aria-label="Llegada al Gran Hotel del Puerto" ref={host} />;
}

/** El Directorio: las plantas reales de arriba abajo, con su estado. Elegir una es lo mismo que tocarla en la fachada. */
function Directory({ zone, onPick, onClose }) {
  const first = useRef(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <section className="gh-dir" role="dialog" aria-modal="false" aria-labelledby="gh-dir-title" data-escape-local="open">
      <h3 id="gh-dir-title">Directorio</h3>
      <ul>
        {FLOOR_ORDER.map((id, k) => (
          <li key={id}>
            <button type="button" ref={k === 0 ? first : null} className="gh-dir__floor" aria-current={zone === id ? 'true' : undefined} onClick={() => onPick(id)}>
              <span className="gh-dir__name">{ZONES[id].corto}</span>
              <span className={ZONES[id].abierta ? 'gh-dir__state is-open' : 'gh-dir__state'}>{ZONES[id].abierta ? id === 'vestibulo' ? 'Abierto · entrar · Metas de hoy y encargos' : 'Abierto · entrar' : 'Próxima apertura'}</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="gh-dir__close" onClick={onClose}>
        Cerrar
      </button>
    </section>
  );
}

/** La fachada viva del hotel; la planta elegida se dice en la cartela del pie. */
function HotelFacade({ onEnter, directory, onDirectory }) {
  const box = useRef(null);
  const host = useRef(null);
  const foot = useRef(null);
  const view = useRef(null);
  const lista = useRef(directory);
  useLayoutEffect(() => {
    lista.current = directory;
    view.current?.pausar(directory);
  }, [directory]);
  const { estacion } = useEstacion();
  const [zones, setZones] = useState([]);
  const [zone, setZone] = useState(null);
  const [is3d, setIs3d] = useState(false);
  const enter = useRef(onEnter);
  useEffect(() => {
    enter.current = onEnter;
  }, [onEnter]);
  // Una planta abierta (el vestíbulo) se entra; las demás se señalan y se dicen en la cartela
  // En 3D, primero se anda hasta la puerta
  const choose = useRef((id) => {
    if (id && ZONES[id].abierta) return view.current?.goIn ? view.current.goIn(id).then(() => enter.current(id)) : enter.current(id);
    view.current?.select(id);
    setZone(id);
  });
  useEffect(() => {
    const opts = { estacion, still: reducedMotion(), t0: 3, onPick: (id) => choose.current(id) };
    const use = (v) => {
      view.current = v;
      v.pausar(lista.current);
      setIs3d(v.mode === '3d');
      if (v.mode !== '3d') {
        host.current.style.setProperty('--gh-ratio', String(v.canvas.width / v.canvas.height));
        box.current.style.setProperty('--gh-entry', String(v.entry));
      }
      setZones(v.zones);
      if (import.meta.env.DEV) window.__granHotel = v;
    };
    const v = hotel3d() ? mountHotelView3d(host.current, { ...opts, onFallback: use }) : mountHotel(host.current, opts);
    use(v);
    return () => view.current?.destroy();
  }, [estacion]);
  // El alto que hay (de la barra al pie de la pantalla) y el de la cartela: el hotel cabe entre los dos
  useLayoutEffect(() => {
    const panel = box.current?.closest('.panel--edificio');
    const fit = () => {
      const el = box.current;
      if (!el) return;
      // En 3D el panel tiene un alto fijo (hotel.css): el hotel llega hasta su borde de abajo, no hasta el de la ventana
      panel?.style.setProperty('--alto-cartela', `${foot.current?.offsetHeight ?? 0}px`);
      const bottom = el.classList.contains('gh--3d') && panel ? Math.min(window.innerHeight, panel.getBoundingClientRect().bottom) : window.innerHeight;
      el.style.setProperty('--gh-h', `${Math.max(320, bottom - el.getBoundingClientRect().top)}px`);
      el.style.setProperty('--gh-foot', `${foot.current?.offsetHeight ?? 0}px`);
    };
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    if (foot.current) ro?.observe(foot.current);
    window.addEventListener('resize', fit);
    return () => {
      panel?.style.removeProperty('--alto-cartela');
      ro?.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [is3d]);
  const pick = (id) => choose.current(id);
  useEffect(() => {
    if (!zone) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape' || directory) return;
      view.current?.select(null);
      setZone(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [zone, directory]);
  const closeDirectory = () => {
    onDirectory(false);
    document.querySelector('.ed-bar__dir')?.focus();
  };
  const info = zone ? ZONES[zone] : null;
  return (
    <div className={is3d ? 'gh gh--3d' : 'gh'} ref={box}>
      <div className="gh-art" ref={host}>
        <ul className="gh-zones" data-capa="etiquetas-mundo" aria-label="Plantas del hotel">
          {zones.map((z) => (
            <li key={z.id}>
              <button
                type="button"
                className="gh-zone"
                data-zone={z.id}
                style={{ left: `${z.center.x * 100}%`, top: `${z.center.y * 100}%` }}
                aria-pressed={zone === z.id}
                onClick={() => pick(zone === z.id ? null : z.id)}
              >
                {ZONES[z.id].nombre}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {/* La cartela del pie: con una planta elegida, Escape la deja sin elegir y no cierra el hotel (PanelShell lo respeta) */}
      {/* 1.79 (encargo de Francisco): sin planta elegida, la cartela es pequeña y deja ver el hotel; el resto lo dice el Directorio */}
      <section className={info ? 'gh-plaque' : 'gh-plaque gh-plaque--small'} ref={foot} aria-live="polite" aria-label={info ? info.nombre : 'El Gran Hotel del Puerto'} data-escape-local={zone ? 'open' : undefined}>
        <h3>{info ? info.corto : 'Gran Hotel del Puerto'}</h3>
        <p className="gh-plaque__state">
          <i aria-hidden="true" />
          {info ? (info.abierta ? 'Abierto' : 'Próxima apertura') : 'Toca una planta'}
          <i aria-hidden="true" />
        </p>
        <p className={info ? 'gh-plaque__text' : 'px-sr'}>{info ? info.lema : 'O abre el Directorio para ver qué hay en cada una.'}</p>
      </section>
      {directory && (
        <Directory
          zone={zone}
          onClose={closeDirectory}
          onPick={(id) => {
            onDirectory(false);
            pick(id);
          }}
        />
      )}
    </div>
  );
}

/**
 * `room`: la sala en la que estás (null, la fachada); `onRoom(sala)` entra en ella o sale a la calle. `directory`:
 * el Directorio abierto (lo abre la barra del panel); `onDirectory(abierto)`. `soundOn`: el sonido de la app (el casino lo usa).
 * `timer`, `askPages`, `onPagesDone` y `onOpenCalendar`: el temporizador de la app, para la sala de lectura.
 * `onInventory`: la Lonja avisa al edificio de que tu inventario ha cambiado.
 * `destino` (1.134): el mueble del almacén delante del que se aparece (al llegar desde el ordenador del piso).
 * `sinViaje` (1.188): se llega por el mapa de Libotown, directamente a la plaza, sin la limusina ni bajar de ella.
 */
export function GranHotel({ carta, alias, onEncargo, room = null, onRoom = () => {}, directory = false, onDirectory = () => {}, soundOn = false, timer = null, askPages = false, onPagesDone, onOpenCalendar, onInventory = () => {}, destino = null, sinViaje = false }) {
  // Si se llega ya a una sala (el aviso de la mesa para dos), sin el viaje
  // Tanto en 3D como en 2D el recorrido termina en la plaza sin un segundo paseo.
  const [riding, setRiding] = useState(() => !sinViaje && !reducedMotion() && !room);
  // Abrir el Directorio durante el viaje es llegar ya
  if (directory && riding) setRiding(false);
  return (
    <div className="gh-wrap">
      <h2 className="px-sr" id="ed-title">
        El Gran Hotel del Puerto
      </h2>
      {riding === 'plaza' ? (
        <Llegada terminar={setRiding} />
      ) : riding ? (
        <LimoRide onDone={() => setRiding('plaza')} />
      ) : room === 'vestibulo' ? (
        <Vestibulo carta={carta} alias={alias} onEncargo={onEncargo} enSesion={Boolean(timer && (timer.running || timer.remaining < timer.total))} onStreet={() => onRoom(null)} onFloor={onRoom} />
      ) : room === 'casino' ? (
        <Casino onStreet={() => onRoom(null)} soundOn={soundOn} />
      ) : room === 'lonja' ? (
        <Almacen onStreet={() => onRoom(null)} onInventory={onInventory} soundOn={soundOn} destino={destino} />
      ) : room === 'cafe' && timer ? (
        <SalaLectura onStreet={() => onRoom(null)} timer={timer} askPages={askPages} onPagesDone={onPagesDone} onOpenCalendar={onOpenCalendar} soundOn={soundOn} />
      ) : (
        <HotelFacade onEnter={onRoom} directory={directory} onDirectory={onDirectory} />
      )}
    </div>
  );
}
