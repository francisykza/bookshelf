// Piloto «Del portal al sillón» (solo en el laboratorio, se abre con /?piloto=piso): el portal de siempre, el interior
// del piso en primera persona y el editor isométrico de siempre sobre el mismo layout. Cada vista es un paso del
// historial (`panel.id`: piso; `panel.select`: 'decorar', 'actual', 'registro', 'balda:N', 'toda', 'ficha:N:libro', 'ordenador…' o 'abrir:herramienta'), así que Atrás
// funciona. La ficha y el registro se abren encima con el interior montado: al cerrarlos sigues con el mismo encuadre.
import { IconoBarra } from './IconoBarra';
import { Cover } from '../../components/shelf/BookItem';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { Button, FilterBar, SceneBackButton } from '../../components/ui';
import { findFreeSpot, ladoDe, setRevest } from '../edificio/room';
import { SALAS, conSala, salaComoPiso, salasDe, todosLosMuebles } from '../edificio/salas';
import { SITIOS_GALERIA, esDePeana, galeriaALaVista, giroDe, girarEnPeana } from '../edificio/galeriaMuseo';
import { nombreEnFrase } from '../celestino/miniaturasHoja';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PanelShell } from '../../components/panels/PanelShell';
import { currentBook, progress, formatPercent, percentRead, trackUnit } from '../../domain/books';
import { essentialItems, essentialName, mainShelf } from './essentials';
import { useLibrary } from '../../state/useLibrary';
import { useEstacion } from './useEstacion';
import { useLuzLocal } from './useLuzLocal';
import { mountFacade } from '../edificio/facadeView';
import { mountPiso } from '../edificio/piso';
import { installPixelVars } from '../edificio/pixelUi';
import { MudanzaPiso } from './MudanzaPiso';
import { CompraPared } from './CompraPared';
import { AvisoPisoTarda } from './AvisoPisoTarda';
import { apuntarFallo, etapaPiso } from '../../ui/registroFallos';
import { preloadCover } from './coverPreload';
import { bookFace } from './spineLooks';
import { LabMeter, wantsMeter } from './LabMeter';
import { beginMount, cancelMount, markCode, markInteractive, markPortal, markPress, markScene } from './labTiming';
import { playUiSound } from '../../audio/uiSounds';
import { PortIcon } from '../../ui/PortIcon';
import { Pixeles } from '../../components/ui/Pixeles.jsx';
import { SALA_CUARTO, SALA_GALERIA, SALA_TERRAZA } from './iconosBarra';

/** 1.206 · El dibujo de cada sitio en la plaquita de los atajos. */
const ICONO_SALA = { cuarto: SALA_CUARTO, terraza: SALA_TERRAZA, galeria: SALA_GALERIA };
import '../edificio/edificio.css';
import './pisoLab.css';
import './decorar-madera.css';
import { useAtras } from '../../hooks/useAtras';
import { PisoLibrary, emptyLibraryMemory } from './PisoLibrary';
import { roomLimit, toggleExhibit } from './roomSelection';
import { TOP_ROW, copyData, fitSlots, sceneKey, shelfRows } from './shelfLayout';
import { canEdit, doorLabel, loadRoom, pendientes, pisoById, portalFlats, repairNews, resetRoom, saveRoom, ventanasDe } from './labStore';
import { useCorreo } from '../correo/useCorreo';
import { Correo } from '../correo/Correo';
import { ElegirLectura, DeshacerInicio } from './ElegirLectura';
import { proximas } from '../../domain/proximas';
import { useViaje } from '../mapa/viajeEstado';
import { volar } from './vuelo339';
import { MetaMesa, MetasHoy, useMetasMesa } from './MetaMesa';
import { PisoMenu } from './PisoMenu';
import { demoLibraryActive } from './sampleLibrary';
import { HOME_PISO } from './inicio';
import { rememberMyPiso, saveMyPiso } from '../edificio/myPiso';
import { abrirPared, abrirRegalo, abrirRegaloObra, cargarCalendario, cargarGanadoLeyendo, cargarHucha, cargarHuerto, cargarParedes, cargarRegalosObra, regalosPorAbrir, salaPersonajes } from '../edificio/service';
import { pasoDeMeta } from '../edificio/obras';
import { abrirPedido, llegaPedido, pedidosPorAbrir } from '../edificio/pedidosAlmacen';
import { CATALOG, PAREDES, REVESTIMIENTOS, catalogItem } from '../edificio/catalog';
import { GUARDIA, cambiableDe, itemsDeRol, sustituir } from '../edificio/esenciales';
import { HITOS_LECTURA } from '../edificio/variantesLectura';
import { renderThumb } from '../edificio/render';
import { marcarSalida } from '../edificio/salida';
import { useMonitorAlmacen } from '../edificio/hotel/almacenHoy';
import { cargarHoyLibo, useAmigosLibo, useAvisosLibo } from '../libo/useAvisosLibo';
import { anuncioDeInvitacion, avisoDeInvitacion, useInvitaciones } from '../edificio/invitaciones';
import { savable, useMyPiso, withDoorAndComputer } from './useMyPiso';
import { expuestosDe, publicarExpuestos } from './expuestos';
import '../tablon/tablon.css';
import { PantallaCarga } from '../../ui/PantallaCarga';
import { Libo } from '../libo/LiboRincon';
import { estaVisible, haVisto, presentadoAqui } from '../libo/libo';
import { AvisoEjemplos, HojaEmpezar, PistaMirar } from './PrimeraVez';
import { cuantosEjemplos, ejemplosDejados, esEjemplo } from '../../domain/ejemplos';
import { oirMisiones } from '../edificio/misionesDia';
import { colaDe, COLA, faseDe, idMiniatura, miniaturaAlDia, miniaturasDe, MINIATURAS, PIEZAS_MINIATURA, plumasDe, serieDe, vaEnVitrina } from '../edificio/miniatura';
import { anchoMiniatura, esVitrina, sitioEnVitrina, vitrinaALaVista } from '../edificio/vitrinaMiniaturas';
import { NOMBRE_EXPOSITOR, elegido, expositorDe, expositoresDe, ponerEn } from '../edificio/expositores';
import { abrirCaja, cajasPorAbrir, fasesALaVista, llegaPieza, pasoDe } from '../edificio/paquetesMiniatura';
import { VitrinaVista } from './VitrinaVista';
import { MiniaturaEscena } from './MiniaturaEscena';
import { CajaMiniatura } from './CajaMiniatura';
import { crearDecorar3d } from './decorar3d';
import { ObrasPiso } from './ObrasPiso';
import { HuchaEscena } from './HuchaEscena';
import { CalendarioEscena } from './CalendarioEscena';
import { HuertoEscena } from './HuertoEscena';
import { LEYENDO, vistaDe } from '../edificio/calendario';
import { PERFECTA } from '../edificio/huerto';
import { todayKey } from '../edificio/dailyMissions';
import { BarrioEntrada } from '../../components/book/VistaBarrio';
import { weekKey } from '../../domain/dates';
import { llenadoDe } from './huchaForma';
import { EncargosCelestino } from '../celestino/EncargosCelestino';
import { CelestinoRincon } from '../celestino/CelestinoRincon';
import { LluviaSocio } from '../premium/LluviaSocio';
import { poseCelestinoUrl } from '../celestino/poses';
import { BotonMapa } from '../mapa/BotonMapa';
import { colocarCartel } from './cartelFlotante';
import { AvisoPremium, LiboPremium, useProbadorSocio } from '../premium/LiboPremium';
import { TuPerfil } from '../perfil/TuPerfil';
import { PlacaPerfil } from '../perfil/PlacaPerfil';

/** 1.179 · Adónde lleva el «Ir» de cada encargo de don Celestino (lo que entiende `onLibo`). */
const ENCARGO_IR = { leer: 'registrar', cafe: 'cafe', casino: 'casino', albaran: 'almacen-hotel', tablon: 'tablon', visita: 'comunidad', decorar: 'decorar', armario: 'misiones' };

const SAVE_MS = 400;
const NO_NEWS = { added: [], moved: 0, stored: 0 };
/** Un dedo que se desliza más que esto sobre un libro no lo está eligiendo. */
const SPOT_SLOP = 8;
const doorName = (piso) => (piso.propio ? `Entrar en tu piso, ${doorLabel(piso)}` : `Llamar y entrar en el piso de ${piso.nombre}, ${doorLabel(piso)}`);

function Portal({ onOpen, onPress, doorRef }) {
  const ref = useRef(null);
  useEffect(() => {
    const stop = new AbortController();
    // Al tocar una puerta, antes de que empiece el acercamiento
    const pressed = (e) => {
      const label = e.target.closest?.('button')?.getAttribute('aria-label');
      const piso = portalFlats().find((flat) => doorName(flat.piso) === label)?.piso;
      if (piso) onPress(piso, e.type === 'click');
    };
    ref.current.addEventListener('pointerdown', pressed, { signal: stop.signal, capture: true });
    ref.current.addEventListener('click', pressed, { signal: stop.signal, capture: true });
    const view = mountFacade(ref.current, {
      flats: portalFlats().map(({ piso, room }) => ({ puerta: piso.puerta, room, mine: piso.propio, name: piso.nombre, label: doorName(piso), onOpen: () => onOpen(piso.id) })),
    });
    markPortal();
    // Al volver, el foco a la puerta de la que vienes
    const piso = pisoById(doorRef.current);
    if (piso) ref.current.querySelector(`button[aria-label="${doorName(piso)}"]`)?.focus({ preventScroll: true });
    return () => {
      stop.abort();
      view.destroy();
    };
    // El portal se monta una vez por visita
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div ref={ref} className="ed-facade-mount" />;
}

/**
 * El editor, sobre el mismo piso. 1.173 · Decorar en 3D (Francisco, 29-11-2026: «cuando le das a decorar te abre la versión
 * antigua de app», la isométrica, y confunde): con `tres` ({ book, shelfBooks, hora }) el editor dibuja sobre la misma
 * habitación 3D vista desde arriba (decorar3d.js). Sin 3D en el dispositivo, el dibujo isométrico de siempre.
 */
function VistaActual({ piso, room, editable, evening, inventory = null, paredes = null, onChange, onView, tres = null, onObras = null, onGaleria = null, placeId = null, placeAcabado = null, pestanas = null, onLimpio = null, onComprarPared = null }) {
  const ref = useRef(null);
  // 1.242 · Comprar paredes y suelos desde «Pintura»: el editor pide comprar y el panel abre la hoja
  const compraRef = useRef(onComprarPared);
  compraRef.current = onComprarPared;
  // 1.241 · El ojo de Decorar: el editor avisa al esconder o enseñar la interfaz (el panel esconde lo suyo)
  const limpioRef = useRef(onLimpio);
  limpioRef.current = onLimpio;
  // 1.205 · El hueco del editor encima de la balda, para las pestañas de las salas
  const [ranura, setRanura] = useState(null);
  const api = useRef(null);
  const [sin3d, setSin3d] = useState(false);
  const en3d = Boolean(tres) && !sin3d;
  const [listo, setListo] = useState(!en3d);
  // Los libros y la hora con que se monta la escena (y cada vez que se rehace tras un cambio)
  const datos = useRef(tres);
  datos.current = tres;
  useEffect(() => {
    const montar = (host, r) => import('./interior3d').then(({ mountInterior }) => mountInterior(host, { room: r, piso, ventanas: ventanasDe(piso, r), book: tableData(datos.current.reading), shelfBooks: shelfScene(datos.current.shelfBooks), hora: datos.current.hora, arriba: true }));
    const escena3d = en3d ? (el) => crearDecorar3d(el, { montar, alListo: () => setListo(true), alFallo: () => setSin3d(true) }) : null;
    setListo(!en3d);
    // Tu piso real: tus copias de cada mueble, como al decorar en el edificio (el servidor decide al guardar)
    const view = mountPiso(ref.current, { room, editable, decorate: editable, inside: true, evening, label: `Piso ${doorLabel(piso)}`, onChange, stackTaps: true, inventory, paredes, escena3d, onObras, onGaleria, placeId, placeAcabado, onLimpio: (on) => limpioRef.current?.(on), onComprarPared: compraRef.current ? (c) => compraRef.current?.(c) : null });
    api.current = view;
    setRanura(view.ranura ?? null);
    if (import.meta.env.DEV) window.__edificioPiso = view;
    onView?.(view);
    return () => {
      api.current = null;
      onView?.(null);
      limpioRef.current?.(false);
      view.destroy();
    };
    // Se monta una vez (o, si el 3D no puede, otra vez con el dibujo isométrico): los cambios los lleva él y avisa con onChange
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [en3d]);
  useEffect(() => {
    if (inventory) api.current?.setInventory(inventory);
  }, [inventory]);
  // 1.218 · Las paredes que tienes (las compradas y los regalos ya abiertos)
  useEffect(() => {
    api.current?.setParedes?.(paredes);
  }, [paredes]);
  return (
    <>
      <div ref={ref} className={en3d ? 'ed-piso ed-piso--3d' : 'ed-piso'} />
      {ranura && pestanas && createPortal(pestanas, ranura)}
      {!listo && <PantallaCarga mensaje="Abriendo Decorar…" />}
    </>
  );
}

/** El ejemplar dibujado es el que se toca: encima solo hay un botón transparente, para el dedo y el lector de pantalla. */
function BookSpot({ book, slot, selected, onChoose }) {
  const down = useRef(null);
  const name = `${book.title}${book.author ? `, de ${book.author}` : ''}`;
  return (
    <button
      type="button"
      className="plab-spot"
      style={{ left: slot.left, top: slot.top, width: slot.width, height: slot.height }}
      aria-label={name}
      aria-pressed={selected}
      onPointerDown={(e) => (down.current = [e.clientX, e.clientY])}
      onClick={(e) => {
        // Con el teclado no hay dedo que comprobar
        if (e.detail && down.current && Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > SPOT_SLOP) return;
        onChoose(book);
      }}
    />
  );
}

/** Lo que se ve del ejemplar elegido: qué viene de su edición y qué está reconstruido. */
const copyNote = (book) => {
  const spine = typeof book.spine === 'string' && book.spine ? 'lomo de su edición' : 'lomo reconstruido';
  // 1.223 · La portada puede ser tu foto o la de otra edición (Buscar portada)
  const portada = !book.cover ? 'Sin portada' : book.coverOrigen === 'foto' ? 'Tu foto de la portada' : book.coverOrigen === 'otra' ? 'Portada de otra edición' : 'Portada de su edición';
  return `${portada} · ${spine}`;
};
// El mismo ejemplar en la mesa y en la estantería (1.88): mismos datos, mismas medidas y la misma cara (portada y lomo)
const tableData = (book) => book && { ...copyData(book), coverLoad: preloadCover(book.cover), face: bookFace(book) };
// Cada ejemplar, con la portada de su edición (1.88): solo se piden las de los que se dibujan, en miniatura
const shelfScene = (shelfBooks) => shelfBooks && { cover: tableData(shelfBooks.cover), rows: shelfBooks.rows.map((row) => row.map((i) => ({ ...i, face: bookFace(i.book) }))) };


/** Una acción secundaria: un icono y una palabra. El nombre completo es para el lector de pantalla y empieza igual. */
// 1.203 · Cada herramienta, una baldosa de madera con su dibujo de píxel a color (iconosBarra.js); sin dibujo, el icono del puerto
function Tool({ icon, name, short, onClick }) {
  return (
    <button type="button" className="plab-tool" aria-label={name} onClick={onClick}>
      {icon === 'busqueda' ? <PortIcon name={icon} /> : <IconoBarra nombre={icon} />}

      <span>{short}</span>
    </button>
  );
}

/**
 * 1.242.2 · Con la escena aplastada (el lienzo a 0 de alto en el móvil de Francisco, 10-12-2026), lo que ocupa el sitio: lo que hay
 * junto a la escena y sus alturas, la altura de los de encima y el navegador. Va en el aviso de tu piso (AvisoPisoTarda.jsx).
 */
function quienOcupa(stage) {
  const nombre = (el) => (el.className && typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : el.tagName.toLowerCase());
  const alto = (el) => Math.round(el.getBoundingClientRect().height);
  try {
    const sala = stage?.parentElement;
    if (!sala) return 'sin sala';
    const hijos = [...sala.children].map((c) => `${nombre(c)} ${alto(c)}`).join(', ');
    const padres = [];
    for (let el = sala; el && el !== document.body && padres.length < 5; el = el.parentElement) padres.push(`${nombre(el)} ${alto(el)} ${getComputedStyle(el).display}`);
    const has = typeof CSS !== 'undefined' && CSS.supports?.('selector(:has(a))') ? 'con :has' : 'sin :has';
    return `hijos: ${hijos} · padres: ${padres.join(' < ')} · ventana ${innerWidth}×${innerHeight} · ${has} · ${navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 110)}`;
  } catch (e) {
    return `sin medir (${e?.message ?? e})`;
  }
}

export function Interior({ piso, room, hora, vistaExterior = '', clima = 'despejado', estacion = '', reading, balda, covered, leaning, listing, yawMemory, hint, shelfBooks, onBook, onShelf, onOpenBook, onLost, onApi, onDesk, onDoor, onBoard, onVitrina = null, onHucha = null, hucha = null, onCalendario = null, calendario = null, onHuerto = null, huerto = null, onMiniatura = null, deVisita = false, onReady, aviso = false, cargando = null }) {
  const [picked, setPicked] = useState(null);
  const [pointed, setPointed] = useState(null);
  // 1.178 · De pie en tu habitación ('sillon' o 'sitio': adónde vuelve el botón) o null, sentado
  // De pie o sentado: desde la 1.230 ya no se enseña nada con ello, pero repintar al levantarse sigue haciendo falta
  const [, setDePie] = useState(null);
  // 1.206 · El acceso rápido a las habitaciones: dónde estás ('cuarto' o una sala)
  const [donde, setDonde] = useState('cuarto');
  const salas = salasDe(room);
  const host = useRef(null);
  const api = useRef(null);
  const [ready, setReady] = useState(false);
  const [slots, setSlots] = useState(null);
  // Al volver de la ficha de un libro, la vista sigue en la balda sin rehacer el recorrido
  const firstZoom = useRef(balda !== null);
  // De cerca, tocar fuera de un libro suelta el elegido
  const choose = (book) => {
    setPicked(book);
    api.current?.selectBook(book?.id ?? null);
  };
  const handlers = useRef({});
  useEffect(() => {
    handlers.current = { onBook, onShelf, onLost, onDesk, onDoor, onBoard, onVitrina, onHucha, onCalendario, onHuerto, onMiniatura, onReady, onShelfTap: () => choose(null) };
  });

  useEffect(() => {
    let gone = false;
    let view = null;
    setDePie(null);
    beginMount();
    // 1.242.1 · Cada paso, apuntado para el aviso de tu piso si no termina de abrirse (AvisoPisoTarda.jsx)
    etapaPiso('el código de la escena 3D');
    import('./interior3d')
      .then(({ mountInterior }) => {
        markCode();
        etapaPiso('montando la escena');
        // Desmontado mientras llegaba el código (p. ej., al volver a montarse con una pieza nueva de la miniatura): nada que montar
        if (gone || !host.current) return null;
        // 1.212 · De visita, la hucha y el huerto solo se miran: sin tocarlos (tocar ahí es andar hasta allí)
        return mountInterior(host.current, { room, piso, ventanas: ventanasDe(piso, room), book: tableData(reading), shelfBooks: shelfScene(shelfBooks), hora, startYaw: yawMemory.current, onEtapa: etapaPiso, onPie: setDePie, onBook: () => handlers.current.onBook(), onShelf: (row) => handlers.current.onShelf(row), onShelfTap: () => handlers.current.onShelfTap(), onLost: () => handlers.current.onLost(), onDesk: () => handlers.current.onDesk?.(), onDoor: () => handlers.current.onDoor?.(), onBoard: () => handlers.current.onBoard?.(), onVitrina: () => handlers.current.onVitrina?.(), onHucha: deVisita ? null : () => handlers.current.onHucha?.(), onCalendario: deVisita ? null : () => handlers.current.onCalendario?.(), onHuerto: deVisita ? null : () => handlers.current.onHuerto?.(), onMiniatura: onMiniatura ? (serie) => handlers.current.onMiniatura?.(serie) : null, onPoint: setPointed });
      })
      .then((v) => {
        if (gone) return v?.destroy();
        // Montada, pero ¿se ve? Un lienzo que falta o sin tamaño deja la pantalla en blanco sin ningún error
        const lienzo = host.current?.querySelector('canvas');
        etapaPiso(!v ? 'la escena no se ha montado' : !lienzo ? 'lista, pero sin lienzo' : lienzo.clientWidth && lienzo.clientHeight ? 'lista' : `lista, pero el lienzo mide ${lienzo.clientWidth}×${lienzo.clientHeight} · ${quienOcupa(host.current)}`);
        view = v;
        api.current = v;
        onApi(v);
        markScene();
        setReady(true);
        markInteractive();
        handlers.current.onReady?.();
        return undefined;
      })
      .catch((error) => {
        console.error('Piloto: no se ha podido montar el interior', error);
        apuntarFallo(error, 'montar tu piso');
        if (!gone) handlers.current.onLost();
      });
    return () => {
      gone = true;
      cancelMount();
      if (view) yawMemory.current = view.yaw();
      view?.destroy();
      api.current = null;
      onApi(null);
    };
    // El interior se monta al entrar y se libera entero al salir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [piso.id]);

  useEffect(() => {
    if (api.current?.debug().hora !== hora) api.current?.setHora(hora);
  }, [hora, ready]);

  useEffect(() => {
    if (ready) api.current?.setVista(vistaExterior);
  }, [vistaExterior, ready]);
  useEffect(() => {
    if (ready) api.current?.setClima(clima);
  }, [clima, ready]);
  useEffect(() => {
    if (ready) api.current?.setEstacion(estacion);
  }, [estacion, ready]);

  useEffect(() => {
    api.current?.setCovered(covered);
  }, [covered, ready]);

  // 1.208 · La hucha de las obras, encima de tu estantería, con lo lleno que esté (null: sin hucha)
  useEffect(() => {
    if (ready) api.current?.llenarHucha?.(onHucha || deVisita ? hucha : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hucha, ready, Boolean(onHucha), deVisita]);

  // 1.209 · El calendario de visitas, por dentro de tu puerta (null: sin calendario)
  useEffect(() => {
    if (ready) api.current?.pintarCalendario?.(onCalendario ? calendario : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendario?.marcadas, calendario?.vuelta, calendario?.hoy, ready, Boolean(onCalendario)]);

  // 1.210 · Tu huertecito, en la barandilla de la terracita (null: sin huerto)
  useEffect(() => {
    if (ready) api.current?.pintarHuerto?.(onHuerto || deVisita ? huerto : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [huerto, ready, Boolean(onHuerto), deVisita]);
  // 1.212 · El día que traes tu planta perfecta, brilla (solo en tu piso)
  const brilla = Boolean(!deVisita && onHuerto && huerto?.efecto);
  useEffect(() => {
    if (ready) api.current?.brilloPerfecta?.(brilla);
  }, [brilla, ready]);

  // 1.109 · El compañero de quien vive aquí: si es el mapache crupier, se queda contigo en el suelo (en volúmenes, interior3d.js)
  const dueño = piso.userId ?? null;
  useEffect(() => {
    if (!dueño || !ready) return undefined;
    let alive = true;
    salaPersonajes([dueño]).then(
      (r) => alive && api.current?.setCompanero?.(r[dueño]?.companero ?? null),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [dueño, ready]);

  // Lo que dejas sobre la mesa desde la ficha es el ejemplar que hay en la habitación, y la estantería se recoloca con él
  const key = sceneKey(reading, shelfBooks);
  const placed = useRef(key);
  useEffect(() => {
    if (!ready || placed.current === key) return;
    placed.current = key;
    api.current.setBooks({ book: tableData(reading), shelfBooks: shelfScene(shelfBooks) });
    if (balda !== null) {
      const next = fitSlots(api.current.bookSlots(balda));
      setSlots(next);
      // Si el elegido ya no está en esta balda, se suelta
      const still = picked && next.some((s) => s.id === picked.id) ? picked : null;
      setPicked(still);
      api.current.selectBook(still?.id ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  // Al guardar o cancelar el registro, de vuelta al encuadre del que saliste
  useEffect(() => {
    if (ready && !leaning && balda === null) api.current?.leanToBook(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaning, ready]);

  // La indicación de las guías sigue al libro al girar, sin pasar por React
  const hintRef = useRef(null);
  useEffect(() => {
    const el = hintRef.current;
    if (!ready || !el) return undefined;
    const place = () => {
      const at = api.current?.bookAnchor();
      if (!at) return;
      // Sin salirse por los lados (el texto mide lo que mide) ni meterse bajo «Al edificio» o el mapa (1.215)
      colocarCartel(el, { ...at, dentro: at.shown }, { arriba: 0, abajo: 0 });
    };
    place();
    api.current.onFrame(place);
    return () => api.current?.onFrame(null);
  }, [ready, hint]);

  // 1.135 · La «!» del almacén sobre el monitor (algo nuevo sin ver o algo que sigues rebajado): sigue al monitor al girar, sin
  // pasar por React, y no sale con algo encima ni con el ordenador abierto
  const avisoRef = useRef(null);
  const conAviso = Boolean(aviso && !covered && !leaning);
  useEffect(() => {
    const el = avisoRef.current;
    if (!ready || !el || !conAviso) return undefined;
    const place = () => {
      const at = api.current?.deskAnchor();
      if (!at) return;
      el.hidden = !at.shown;
      el.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -50%)`;
    };
    place();
    api.current.onFrame(place, 'aviso');
    return () => api.current?.onFrame(null, 'aviso');
  }, [ready, conAviso]);

  useEffect(() => {
    if (!ready) return undefined;
    let stale = false;
    const instant = firstZoom.current;
    firstZoom.current = false;
    api.current.zoomShelf(balda, { instant }).then(() => {
      if (!stale) setSlots(balda !== null ? fitSlots(api.current?.bookSlots(balda) ?? []) : null);
    });
    return () => {
      stale = true;
      setSlots(null);
      setPicked(null);
      api.current?.selectBook(null);
    };
  }, [balda, ready]);

  // Dónde estás, al moverte (cada dibujo de la escena); sin salas no hace falta
  useEffect(() => {
    if (!ready || !salas.length) return undefined;
    const mirar = () => setDonde(api.current?.dondeEstas?.() ?? 'cuarto');
    mirar();
    api.current.onFrame(mirar, 'salas');
    return () => api.current?.onFrame(null, 'salas');
  }, [ready, salas.length]);

  return (
    <div ref={host} className="plab-stage" data-ready={ready || undefined} inert={listing}>
      {pointed && (pointed.name === 'Tablón' ? onBoard : onDesk) && (
        <span className="plab-objlabel" style={{ left: pointed.x, top: pointed.y }}>
          {pointed.name}
        </span>
      )}
      {!ready && <PantallaCarga mensaje={cargando ?? (piso.propio ? 'Abriendo tu piso…' : 'Entrando en el piso…')} />}
      {/* 1.206 · Los atajos a cada habitación: una plaquita de madera colgada arriba a la derecha, con el dibujo de cada sitio; el
          de donde estás, encendido (Francisco: «ocupan mucho espacio quiero que se vean más organicos y sutiles») */}
      {ready && salas.length > 0 && !slots && !leaning && (
        <div className="plab-salas" role="group" aria-label={piso.propio ? 'Ir a otra parte de tu casa' : 'Ir a otra parte de la casa'}>
          {[{ id: 'cuarto', nombre: piso.propio ? 'Tu cuarto' : 'Su cuarto' }, ...salas.map((id) => ({ id, nombre: SALAS[id].corto }))].map(({ id, nombre }) => (
            <button key={id} type="button" className="plab-salas__sitio" aria-label={nombre} title={nombre} aria-pressed={donde === id} onClick={() => api.current?.irA(id)}>
              <Pixeles icono={ICONO_SALA[id]} size={28} />
            </button>
          ))}
        </div>
      )}
      {/* 1.230 · Sin el botón «Volver al sillón» / «Volver al sitio» de pie (Francisco, 8-12-2026: «que elimines la opción de volver
          al sillón»): se vuelve tocando el sillón, o con «Tu cuarto» en los atajos */}
      {/* El acceso de verdad es el botón de abajo: esto solo lo señala */}
      {ready && hint && (
        <span ref={hintRef} className="plab-hint" aria-hidden="true" hidden>
          {hint}
        </span>
      )}
      {ready && conAviso && (
        <i ref={avisoRef} className="plab-aviso" data-name="aviso-almacen" hidden>
          <span className="plab-aviso__sr">Hay algo para ti en el almacén: míralo en el ordenador</span>
        </i>
      )}
      {slots && shelfBooks && slots.map((slot) => {
        // 1.184: los huecos son de la última vez que se pintó la estantería; si un libro acaba de irse («Empezar con los míos»
        // con la balda abierta), su hueco se salta hasta el siguiente repintado
        const book = slot.id === shelfBooks.cover?.id ? shelfBooks.cover : shelfBooks.rows.flat().find((i) => i.id === slot.id)?.book;
        if (!book) return null;
        return <BookSpot key={slot.id} book={book} slot={slot} selected={picked?.id === book.id} onChoose={(b) => (picked?.id === b.id ? onOpenBook(b, balda) : choose(b))} />;
      })}
      {slots && picked && (
        <div className="plab-pick" role="status">
          <p className="plab-pick__text">
            <strong>{picked.title}</strong>
            {picked.author ? <span>{picked.author}</span> : null}
            {/* Qué es de su edición y qué no: la portada es la real; un lomo sin imagen propia es reconstruido */}
            <small className="plab-pick__note">{copyNote((shelfBooks?.cover?.id === picked.id ? shelfBooks.cover : shelfBooks?.rows.flat().find((i) => i.id === picked.id)?.book) ?? picked)}</small>
          </p>
          <button type="button" className="px-btn plab-pick__open" onClick={() => onOpenBook(picked, balda)}>
            Abrir ficha
          </button>
        </div>
      )}
    </div>
  );
}

/** Los cuatro esenciales, en el decorador: se eligen desde aquí y se puede volver a la distribución de partida. */
function EssentialsBar({ room, onPick, onReset }) {
  const [asking, setAsking] = useState(false);
  const fixed = essentialItems(room);
  return (
    <div className="plab-essentials" role="group" aria-label="Elementos esenciales">
      <p>Esenciales: siempre están y con paso libre. Muévelos a tu gusto.</p>
      <div>
        {fixed.map((item) => (
          <button key={item.uid} type="button" onClick={() => onPick(item.uid)}>
            {essentialName(item)}
          </button>
        ))}
      </div>
      {asking ? (
        <p role="alert">
          Se quitará lo que has colocado y todo volverá a la distribución de partida.{' '}
          <button
            type="button"
            onClick={() => {
              setAsking(false);
              onReset();
            }}
          >
            Restablecer
          </button>{' '}
          <button type="button" onClick={() => setAsking(false)}>
            Cancelar
          </button>
        </p>
      ) : (
        <button type="button" className="link-btn" onClick={() => setAsking(true)}>
          Restablecer la habitación
        </button>
      )}
    </div>
  );
}

function PortadaRegistro({ book }) {
  return (
    <span className="plab-primary__icono" aria-hidden="true">
      {book ? (
        <>
          <span className="plab-tapa"><Cover book={book} steady /></span>
          <i className="plab-cinta" />
        </>
      ) : (
        <>
          <span className="plab-tapa plab-vacia"><BookOpen /></span>
          <i className="plab-elegir">+</i>
        </>
      )}
    </span>
  );
}

function PisoView({ compania, llegada, piso, real = null, select, onSelect, onBack, onExit, onOpenBook, onRegister, libroAntes, onOpenLibrary, onAddBook, home = false, onEdificio, onLibo = null }) {
  const { state, actions } = useLibrary();
  const { books, settings } = state;
  // `real`: tu piso del edificio (useMyPiso), tal como está guardado. Sin él, un piso del piloto (solo con ?piloto=piso)
  const [room, setRoom] = useState(() => (real ? real.room : loadRoom(piso)));
  const [news] = useState(() => (real ? NO_NEWS : repairNews(piso)));
  const [saving, setSaving] = useState('');
  const [roomRev, setRoomRev] = useState(0);
  const isoView = useRef(null);
  const editable = canEdit(piso);
  // 1.135 · La «!» del almacén sobre el monitor: solo en tu piso, con cuenta
  const monitor = useMonitorAlmacen(Boolean(real) && editable);
  // Libo (bloque 3): en tu piso de inicio reúne los avisos del almacén, el café y el buzón
  const avisosLibo = useAvisosLibo(Boolean(home && real && editable), real?.userId ?? null);
  const amigosLibo = useAmigosLibo(Boolean(home && real && editable), real?.userId ?? null);
  // 1.243 · Las invitaciones de un amigo (casino, almacén, sala de lectura), también aquí: Libo las anuncia y, con «Luego», se
  // quedan en «Lo de hoy» hasta que vas o caducan (Francisco, 10-12-2026, «Sí, constrúyela»)
  const invitaciones = useInvitaciones(Boolean(home && real && editable));
  const avisosConInvitaciones = useMemo(() => (invitaciones.length ? [...invitaciones.map(avisoDeInvitacion), ...avisosLibo] : avisosLibo), [invitaciones, avisosLibo]);
  // 1.158 · Lo de hoy: lo que Libo pregunta al servidor al abrir su tarjeta, y las misiones, en tu piso del edificio
  const uidLibo = real?.userId ?? null;
  const correo = useCorreo(home && editable ? uidLibo : null, real?.inventory);
  const cargarHoy = useCallback(() => cargarHoyLibo(uidLibo), [uidLibo]);
  // 1.231 · LiboPremium, fase 1: solo las cuentas de `socio_probadores` ven el aviso, el Menú y la ficha (sin precios ni pagos)
  const probadorSocio = useProbadorSocio(Boolean(home && real && editable));
  // 1.179 · Las misiones de «Lo de hoy» abren los encargos de don Celestino, aquí encima
  const irLibo = useCallback((ir, libro) => (ir === 'misiones' && uidLibo ? onSelect('encargos') : onLibo?.(ir, ir === 'misiones' ? uidLibo : libro)), [onLibo, onSelect, uidLibo]);
  // Cada encargo lleva a donde se hace; el armario está en tu piso del edificio. Atrás vuelve a los encargos
  const irEncargo = useCallback((mision) => onLibo?.(ENCARGO_IR[mision] ?? 'edificio', mision === 'armario' ? uidLibo : null), [onLibo, uidLibo]);
  // 1.195 · «Ver en tu piso» desde «¿Qué miniatura montas?» (Francisco: «añade una opción de preview de como quedaría la
  // miniatura en tu hogar»): la hoja se cierra y la miniatura, acabada, se dibuja en tu piso (donde ya la tengas o en el primer
  // hueco que le valga), sin guardar nada; «Volver a elegir» la quita y abre otra vez la hoja de elegir
  const [probando, setProbando] = useState(null);
  const [encargosEn, setEncargosEn] = useState('encargos');
  // 1.171 · La librería en miniatura (docs/qa/miniatura-libreria.md): cada 90 Plumas de las misiones del día, una pieza. Al
  // llegar, tu piso pasa a la fase nueva al momento (el servidor ya la ha cambiado en el tuyo) y Libo lo cuenta. Si llegó sin tu
  // piso a la vista, lo cuenta al volver
  const [inventarioNuevo, setInventarioNuevo] = useState(null);
  // 1.197 · Las obras de tu piso (ObrasPiso.jsx), desde Decorar → «Paredes y suelo». `obraNueva`: hecha una, al cerrar la hoja
  // se vuelve a montar Decorar con el piso más grande
  const [obras, setObras] = useState(false);
  // 1.241 · La interfaz de Decorar escondida con el ojo: solo se ve el ojo; Atrás (y Escape) la vuelve a enseñar
  const [limpio, setLimpio] = useState(false);
  useAtras(limpio, () => isoView.current?.setLimpio(false));
  const obraNueva = useRef(false);
  // 1.208 · La hucha de las obras (HuchaEscena.jsx): lo que tiene dentro ({ hucha, tickets, meta }; null sin la migración) y cuándo se abre
  const [hucha, setHucha] = useState(null);
  const [abrirHucha, setAbrirHucha] = useState(0);
  // 1.209 · El calendario de visitas (CalendarioEscena.jsx): cómo va ({ visitas, marcadas, vuelta, puede }; null sin la migración),
  // lo ya cobrado leyendo y cuándo se abre
  const [cal, setCal] = useState(null);
  const [leyendo, setLeyendo] = useState(null);
  const [abrirCal, setAbrirCal] = useState(0);
  // 1.210 · Tu huertecito (HuertoEscena.jsx): cómo va (`huertoDe`; null sin la migración, y sin la terracita no sale) y cuándo se abre
  const [huerto, setHuerto] = useState(null);
  const [abrirHuerto, setAbrirHuerto] = useState(0);
  // 1.204 · La casa crece (docs/qa/casa-crece.md): en Decorar, qué parte de la casa decoras (null, tu cuarto; o una sala). Cada
  // sala se decora como un piso aparte, con el editor de siempre (salaComoPiso), y vuelve a la casa al guardar (conSala)
  const [salaDecor, setSalaDecor] = useState(null);
  // 1.205 · Lo que «A la galería» lleva en la mano al abrirse la galería: { id, acabado }
  const [aLaGaleria, setALaGaleria] = useState(null);
  const inventario = inventarioNuevo ?? real?.inventory ?? null;
  const [anuncioLibo, setAnuncioLibo] = useState(null);
  // 1.218 · Lo que flota en la escena (la hucha, el calendario, el huerto) se aparta solo mientras su bocadillo está abierto;
  // antes se quedaba oculto toda la visita en cuanto Libo anunciaba algo
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [liboHabla, setLiboHabla] = useState(false);
  // 1.172 · Tus miniaturas de cerca, al tocar una vitrina
  const [vitrina, setVitrina] = useState(false);
  // 1.192 · «Verla de cerca» al acabar de colocar una pieza: tus miniaturas, abiertas en esa
  const [vitrinaSerie, setVitrinaSerie] = useState(null);
  // 1.226 · La miniatura de la galería que se mira de cerca (MiniaturaEscena.jsx), o null
  const [mirando, setMirando] = useState(null);
  const alPieza = useRef(null);
  // 1.172 · La caja de cartón de cada pieza (paquetesMiniatura.js, CajaMiniatura.jsx; Francisco: «más artesanal, que puedas abrir
  // una caja de cartón con la pieza dentro y se coloque en el expositor o donde la tengas»): el servidor ya la ha montado, pero
  // hasta abrir su caja tu piso y tus vitrinas enseñan la fase de antes, y la caja espera junto a la puerta
  const [cajasRev, setCajasRev] = useState(0);
  const [abrirCajaYa, setAbrirCajaYa] = useState(0);
  // 1.193 · Cuál abre el botón de Libo (la caja que ha anunciado)
  const [abrirCajaId, setAbrirCajaId] = useState(null);
  const [fiestaLibo, setFiestaLibo] = useState(0);
  const uidCajas = real && editable ? real.userId : null;
  const actualesMini = useMemo(() => miniaturasDe(inventario), [inventario]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cajas = useMemo(() => (uidCajas ? cajasPorAbrir(uidCajas, actualesMini) : []), [uidCajas, actualesMini, cajasRev]);
  // Lo que enseñan tus vitrinas se fija aquí, al dibujar, antes de que la escena 3D lo pida al montarse
  const aLaVista = useMemo(() => {
    const v = cajas.length ? fasesALaVista(actualesMini, cajas) : null;
    if (uidCajas) {
      vitrinaALaVista(v);
      // 1.225: y tu galería (una con peana propia espera tapada, o en su fase de antes, hasta abrir su caja)
      galeriaALaVista(v);
    }
    return v;
  }, [uidCajas, actualesMini, cajas]);
  // En primera persona, con la puerta y el ordenador si caben (solo dibujados: no se guardan), y sin lo que aún está en su caja
  const inner = useMemo(() => {
    const r = real ? withDoorAndComputer(room) : room;
    return aLaVista ? miniaturaAlDia(r, aLaVista) : r;
  }, [real, room, aLaVista]);
  // 1.235 · El regalo de bienvenida de LiboPremium: el mueble llega envuelto junto a la puerta; la miniatura, pieza a pieza en sus
  // cajas, como las de Olmo
  const regaloSocio = ({ mueble, pieza: laPieza, inventario: inv }) => {
    if (mueble) {
      llegaPedido(real.userId, `socio-${mueble}-${Date.now()}`, [{ id: mueble, n: 1 }], { origen: 'socio' });
      setCajasRev((k) => k + 1);
    }
    if (laPieza) pieza({ pieza: laPieza, inventario: inv, socio: true });
    else if (inv) setInventarioNuevo(inv);
  };
  // 1.244 · «de» + «el …» es «del …»
  const deLa = (el) => (el.startsWith('el ') ? `del ${el.slice(3)}` : `de ${el}`);
  const pieza = ({ pieza: mueble, inventario: inv, socio = false, serieSocio = false }) => {
    // 1.225 · La fase que tenías: si llegan varias de golpe, cada una espera en su caja (y van en la caja grande)
    const fase = faseDe(mueble);
    const tenia = faseDe(actualesMini.find((id) => serieDe(id) === serieDe(mueble)));
    const desde = tenia < fase ? tenia : fase - 1;
    const varias = fase - desde;
    llegaPieza(real.userId, mueble, desde);
    if (inv) setInventarioNuevo(inv);
    const next = miniaturaAlDia(room, mueble);
    setRoom(next);
    rememberMyPiso(real.userId, { room: savable(next) });
    if (pending.current) pending.current = miniaturaAlDia(pending.current, mueble);
    setCajasRev((n) => n + 1);
    const cola = colaDe(mueble) ?? COLA[0];
    // 1.195 · La vitrina llega con la primera pieza de las de vitrina (se eligen en cualquier orden)
    const primeraVitrina = desde === 0 && vaEnVitrina(mueble) && !actualesMini.some((id) => vaEnVitrina(id) && serieDe(id) !== serieDe(mueble));
    const conExpositor = cola.especial ? ` Y viene en ${cola.expositor}.` : primeraVitrina ? ' Y viene con una vitrina de cristal para enseñarlas.' : '';
    setAnuncioLibo({
      id: mueble,
      tipo: 'paquete',
      pose: 'sorpresa',
      partes: [
        // 1.244 · La serie de socio: una pieza al unirte a LiboPremium+ y otra cada mes
        serieSocio
          ? fase === 1
            ? `¡Empieza tu serie de socio de LiboPremium+! Llega la primera pieza ${deLa(cola.el)}.${conExpositor} Cada mes, otra.`
            : fase >= PIEZAS_MINIATURA
              ? `¡La pieza de este mes de tu serie de socio! Es la última ${deLa(cola.el)}.`
              : `¡La pieza de este mes de tu serie de socio! Ya llevas ${fase} de ${PIEZAS_MINIATURA} ${deLa(cola.el)}.`
          : socio
          ? desde === 0
            ? `¡Tu regalo de LiboPremium+! Es ${cola.una}, con sus ${varias} piezas para montar.${conExpositor}`
            : `¡Tu regalo de LiboPremium+! Las ${varias} piezas que le faltaban a tu ${cola.nombre}.`
          : varias > 1
          ? desde === 0
            ? `¡Ha llegado un paquete grande del taller de Olmo! Tus ${plumasDe(cola.serie) * varias} Plumas ya son ${cola.una}${fase >= PIEZAS_MINIATURA ? ' entera' : ''}: ${varias} piezas para montar.${conExpositor}`
            : `¡Ha llegado un paquete grande del taller de Olmo! Tus ${plumasDe(cola.serie) * varias} Plumas ya son ${varias} piezas de tu ${cola.nombre}${fase >= PIEZAS_MINIATURA ? ', hasta la última' : ''}.`
          : fase === 1
            ? `¡Ha llegado un paquete del taller de Olmo! Tus ${plumasDe(cola.serie)} Plumas ya son una miniatura nueva: ${cola.una}.${conExpositor}`
            : fase >= PIEZAS_MINIATURA
              ? `¡Ha llegado un paquete del taller de Olmo! Trae la última pieza de tu ${cola.nombre}.`
              : `¡Ha llegado un paquete del taller de Olmo! Tus ${plumasDe(cola.serie)} Plumas ya son una pieza nueva de tu ${cola.nombre}.`,
      ],
      albaran: {
        // 1.235 · El regalo de LiboPremium+ no viene del taller de Olmo
        ...(socio ? { titulo: 'Regalo', de: 'LiboPremium+', sello: null } : null),
        ...(serieSocio ? { titulo: 'Serie de socio', de: 'LiboPremium+', sello: null } : null),
        trae:
          varias > 1
            ? `Piezas ${desde + 1} a ${fase} de ${PIEZAS_MINIATURA} · de «${pasoDe(idMiniatura(desde + 1, cola.serie))}» a «${pasoDe(mueble)}»`
            : `Pieza ${fase} de ${PIEZAS_MINIATURA} · ${pasoDe(mueble)}`,
      },
      logro: logroDePieza(mueble, fase, cola),
      gracia:
        varias > 1
          ? 'Cada pieza va en su cajita, todas en una caja grande junto a la puerta. Se montan de una en una, en orden.'
          : 'Huele a serrín y suena a madera. Te lo he dejado junto a la puerta.',
      boton: 'Abrirlo',
      cerrar: 'Luego',
    });
  };
  /** Dónde se coloca la pieza de una caja: en la miniatura colocada de su serie o, si no la tienes puesta, en tu vitrina. */
  // 1.192 · Cada miniatura, en un solo expositor (expositores.js): el elegido o, sin elegir, el primero. Con dos o más y ninguno
  // elegido para esta miniatura, `opciones` para elegirlo en la hoja de la caja; `uid`, el que se ha tocado allí
  const destinoDe = (caja, uid = null) => {
    const puesta = inner.items.find((i) => serieDe(i.id) === caja.serie);
    // 1.195 · La casa de baños vive en su pabellón (2 × 2, de suelo): o en su sitio o a la balda de Decorar, nunca a un expositor
    if (puesta && !vaEnVitrina(caja.id)) return { uid: puesta.uid, local: [1, 1, 1.5], distancia: 3.4, donde: 'sitio', nombre: 'su sitio' };
    // 1.225 · Sin ponerla en tu cuarto ni en la terracita, con galería: a su peana de la galería, y se monta allí
    const fuera = todosLosMuebles(inner).some((i) => serieDe(i.id) === caja.serie);
    if (!vaEnVitrina(caja.id) && !fuera && salasDe(room).includes('galeria') && SITIOS_GALERIA.some((s) => s.serie === caja.serie))
      return { uid: null, serie: caja.serie, distancia: 3.4, donde: 'peana', nombre: 'su peana de la galería' };
    if (!vaEnVitrina(caja.id)) return null;
    if (puesta) return { uid: puesta.uid, local: [anchoMiniatura(caja.serie) / 2, 0.5, 0.34], distancia: anchoMiniatura(caja.serie) > 1 ? 1.6 : 1.2, donde: 'sitio', nombre: 'su sitio' };
    const lista = expositoresDe(inner);
    if (!lista.length) return null;
    const v = (uid != null && lista.find((i) => i.uid === uid)) || expositorDe(inner, caja.serie);
    // Dos del mismo modelo se distinguen por orden de llegada («la torre», «la torre 2»)
    const nombreDe = (e) => {
      const iguales = lista.filter((x) => x.id === e.id);
      return iguales.length > 1 && iguales.indexOf(e) > 0 ? `${NOMBRE_EXPOSITOR[e.id]} ${iguales.indexOf(e) + 1}` : NOMBRE_EXPOSITOR[e.id];
    };
    const opciones = lista.length > 1 && !elegido(inner, caja.serie) ? lista.map((e) => ({ uid: e.uid, nombre: nombreDe(e) })) : null;
    return { uid: v.uid, local: sitioEnVitrina(v.id, caja.serie), distancia: v.id === 'aparador-miniaturas' ? 1.2 : 1.35, donde: v.id, nombre: nombreDe(v), opciones };
  };
  /** Abierta la caja: se apunta y la escena enseña la pieza nueva (la miniatura colocada y las vitrinas), sin volver a montarse. */
  const alColocar = (caja, expositor = null) => {
    abrirCaja(uidCajas, caja.id);
    // 1.192 · El expositor elegido en la hoja: se guarda con tu piso y los expositores se rehacen con su reparto
    if (expositor != null) {
      const next = ponerEn(room, caja.serie, expositor);
      onChange(next);
      apiRef.current?.repartir?.(next.expositores);
    }
    const quedan = cajasPorAbrir(uidCajas, actualesMini);
    const vista = quedan.length ? fasesALaVista(actualesMini, quedan) : null;
    vitrinaALaVista(vista);
    galeriaALaVista(vista);
    const ahora = (vista ?? actualesMini).find((id) => serieDe(id) === caja.serie);
    // 1.225 · La de su peana de la galería: se quita el paño y se ve la fase nueva, ahí mismo
    if (destinoDe(caja)?.donde === 'peana') apiRef.current?.peana?.(caja.serie, ahora ?? caja.id);
    const cambios = inner.items.filter((i) => esVitrina(i.id) || (ahora && serieDe(i.id) === caja.serie)).map((i) => ({ uid: i.uid, id: esVitrina(i.id) ? i.id : ahora }));
    apiRef.current?.rehacer?.(cambios);
    setCajasRev((n) => n + 1);
  };

  useEffect(() => {
    alPieza.current = pieza;
  });
  /** 1.195 · Enseña la miniatura `serie` acabada en tu piso, sin guardar nada (ver «probando», arriba). */
  function verEnPiso(serie) {
    const id = idMiniatura(PIEZAS_MINIATURA, serie);
    if (!id) return;
    const puesta = inner.items.find((i) => serieDe(i.id) === serie);
    const hueco = puesta ? null : findFreeSpot(inner, id);
    setEncargosEn('elegir');
    onBack();
    setProbando({ serie, sitio: Boolean(puesta || hueco), especial: !vaEnVitrina(id) });
    if (puesta) apiRef.current?.probar?.(null, { uid: puesta.uid, id });
    else if (hueco) apiRef.current?.probar?.({ ...hueco, uid: -1, tono: 0 });
  }
  /** Deja de enseñarla; con `volver`, otra vez a la hoja de elegir. */
  function dejarDeProbar(volver) {
    apiRef.current?.probar?.(null);
    setProbando(null);
    if (volver) onSelect('encargos');
    else setEncargosEn('encargos');
  }
  // Si abres otra cosa mientras la ves, deja de verse (una vez cerrada la hoja: Atrás va por el historial y llega después)
  const pruebaALaVista = useRef(false);
  useEffect(() => {
    if (!probando) {
      pruebaALaVista.current = false;
      return;
    }
    if (!select) {
      pruebaALaVista.current = true;
      return;
    }
    if (!pruebaALaVista.current) return;
    apiRef.current?.probar?.(null);
    setProbando(null);
    if (select !== 'encargos') setEncargosEn('encargos');
  }, [probando, select]);
  const recibe = Boolean(home && real && editable);
  useEffect(() => {
    if (!recibe) return undefined;
    return oirMisiones(
      ({ armario }) => {
        if (!armario?.pieza) return undefined;
        alPieza.current?.(armario);
        return 'pieza';
      },
      { piezas: true },
    );
  }, [recibe]);
  // 1.208 · La hucha: al entrar en tu piso se pregunta lo que tiene dentro (sin la migración no sale, y Obras sigue como antes)
  useEffect(() => {
    if (!recibe) return undefined;
    let vivo = true;
    cargarHucha().then(
      (h) => vivo && setHucha(h),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, [recibe]);
  // 1.218 · Tus paredes ({ paredes, envueltas }; null sin la migración): al entrar y cada vez que cambia la hucha (a mitad de cada
  // paso, su regalo llega envuelto junto a la puerta)
  const [paredes, setParedes] = useState(null);
  // 1.242 · Lo que se está comprando desde «Pintura» de Decorar ({ tipo, id, nombre, precio, muestra }; null: nada)
  const [compra, setCompra] = useState(null);
  const huchaVa = hucha ? `${hucha.hucha}:${hucha.meta?.tipo ?? ''}${hucha.meta?.n ?? ''}` : '';
  useEffect(() => {
    if (!recibe) return undefined;
    let vivo = true;
    cargarParedes().then(
      (p) => vivo && setParedes(p),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, [recibe, huchaVa]);
  // 1.219 · Los regalos de las obras ({ envueltos, abiertos }; null sin la migración): al entrar y al hacer una obra o una reforma
  const [regalosObra, setRegalosObra] = useState(null);
  const casaVa = `${ladoDe(room)}:${salasDe(room).join('+')}`;
  useEffect(() => {
    if (!recibe) return undefined;
    let vivo = true;
    cargarRegalosObra().then(
      (r) => vivo && setRegalosObra(r),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, [recibe, casaVa]);
  // 1.209 · El calendario: al entrar en tu piso se pregunta cómo va, y lo que llevas cobrado leyendo (sin la migración no sale)
  useEffect(() => {
    if (!recibe) return undefined;
    let vivo = true;
    cargarCalendario(todayKey()).then(
      (c) => vivo && setCal(c),
      () => {},
    );
    cargarGanadoLeyendo(todayKey(), weekKey()).then(
      (g) => vivo && setLeyendo(g),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, [recibe]);
  // 1.210 · El huerto: al entrar en tu piso se pregunta cómo va (sin la migración no sale)
  useEffect(() => {
    if (!recibe) return undefined;
    let vivo = true;
    cargarHuerto(todayKey()).then(
      (h) => vivo && setHuerto(h),
      () => {},
    );
    // 1.214 · Con los tres encargos, el sobre de don Celestino trae una semilla: se vuelve a preguntar
    const deja = oirMisiones((ev) => {
      if (!ev?.armario?.sobre) return undefined;
      cargarHuerto(todayKey()).then(
        (h) => vivo && setHuerto(h),
        () => {},
      );
      return undefined;
    });
    return () => {
      vivo = false;
      deja();
    };
  }, [recibe]);
  const llenoHucha = hucha ? (pasoDeMeta(hucha.meta) ? llenadoDe(hucha.hucha, hucha.meta.precio) : 0) : null;
  // Un visitante nunca llega al editor, aunque el historial lo pida
  const listing = select === 'toda' && editable;
  // Tu piso abre la biblioteca actual; la de siempre queda solo para quien no tiene piso que mostrar
  const abrirBiblioteca = editable ? () => onSelect('toda') : onOpenLibrary;
  const shelfView = /^(?:balda|ficha):(\d)/.exec(select ?? '');
  const balda = listing ? TOP_ROW : shelfView ? Number(shelfView[1]) : null;
  const view = select === 'decorar' && !editable ? 'actual' : shelfView || listing ? 'balda' : select;
  const iso = view === 'decorar' || view === 'actual';
  // 1.204 · La sala que decoras, si sigue siendo tuya y estás en Decorar
  const salaActual = view === 'decorar' && real && salaDecor && salasDe(room).includes(salaDecor) ? salaDecor : null;
  const roomDecor = useMemo(() => (salaActual ? salaComoPiso(room, salaActual) : room), [room, salaActual]);
  // Al salir de Decorar, la próxima vez empieza en tu cuarto
  useEffect(() => {
    if (view !== 'decorar') setSalaDecor(null);
  }, [view]);
  // Lo de «A la galería» vale para esa vez: la galería se monta con ello (antes que este efecto) y se olvida
  useEffect(() => {
    setALaGaleria(null);
  }, [salaActual]);
  // Lo que se abre encima, con el interior montado debajo
  const overlay = select === 'metas' || select === 'proximas' || select === 'lecturas' || /^registro/.test(select ?? '') || /^(ficha:|ordenador|tablon|abrir:|encargos)/.test(select ?? '');
  const { hora, modo, setHora, clima, setClima } = useLuzLocal();
  const temporada = useEstacion();
  const [vistaExterior, setVistaExterior] = useState('');
  // El tema de la interfaz sigue a la hora elegida aquí: no hay un segundo selector. La escena no usa estos colores
  useEffect(() => {
    document.documentElement.dataset.uiTheme = hora === 'noche' ? 'noche' : 'dia';
    return () => delete document.documentElement.dataset.uiTheme;
  }, [hora]);
  const [noGpu, setNoGpu] = useState(false);
  // 1.242.1 · Decorar y el aviso de un móvil sin 3D no son un piso en blanco (AvisoPisoTarda.jsx)
  useEffect(() => {
    if (iso) etapaPiso('lista');
    else if (noGpu) etapaPiso('sin 3D: el aviso de siempre');
  }, [iso, noGpu]);
  const [boardReady, setBoardReady] = useState(0);
  // 1.193 · La caja, también para lo comprado y lo regalado (Francisco, 2-12-2026, «Sí, las dos»): lo que pagas en el almacén
  // llega en una caja de cartón por pedido (pedidosAlmacen.js) y el regalo de un vecino, en una caja envuelta en papel de regalo
  // (antes, un dibujo plano junto a la puerta: RegaloEnvuelto). Esperan en la misma cola que las piezas, detrás de ellas
  const [regalos, setRegalos] = useState([]);
  const listoPiso = boardReady > 0;
  useEffect(() => {
    if (!uidCajas || !listoPiso) return undefined;
    let vivo = true;
    regalosPorAbrir().then(
      (l) => vivo && setRegalos(l.map((r) => ({ tipo: 'regalo', id: `regalo:${r.id}`, regaloId: r.id, mueble: r.mueble, acabado: r.acabado, alias: r.alias }))),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, [uidCajas, listoPiso]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pedidos = useMemo(() => (uidCajas ? pedidosPorAbrir(uidCajas) : []), [uidCajas, cajasRev]);
  // 1.218 · Los regalos de pared de la hucha, envueltos (en el color de tu pared, para la muestra de la hoja)
  const colorPared = PAREDES.find((p) => p.id === room.pared)?.color ?? PAREDES[0].color;
  const paredesEnvueltas = useMemo(() => (uidCajas ? (paredes?.envueltas ?? []).map((id) => ({ tipo: 'pared', id: `pared:${id}`, pared: id, tono: colorPared })) : []), [uidCajas, paredes, colorPared]);
  // 1.219 · La mesita o la estantería de cada obra, envuelta
  const obrasEnvueltas = useMemo(() => (uidCajas ? (regalosObra?.envueltos ?? []).filter((id) => CATALOG.some((c) => c.id === id)).map((id) => ({ tipo: 'obra', id: `obra-regalo:${id}`, mueble: id })) : []), [uidCajas, regalosObra]);
  // El premio de una obra (la miniatura única), delante de lo demás que espera
  const enPuerta = useMemo(() => [...pedidos.filter((p) => p.tipo === 'premio'), ...paredesEnvueltas, ...obrasEnvueltas, ...regalos, ...pedidos.filter((p) => p.tipo !== 'premio')], [paredesEnvueltas, obrasEnvueltas, regalos, pedidos]);
  const paquetes = useMemo(() => [...cajas, ...enPuerta], [cajas, enPuerta]);
  // 1.219 · De uno en uno: con varios esperando, el que llegaba después pisaba el aviso del primero antes de que se leyera
  const avisando = useRef(false);
  // 1.243 · Al cerrarse un anuncio, el siguiente que esperaba (otro paquete o una invitación) puede salir
  const [libreLibo, setLibreLibo] = useState(0);
  const alHablarLibo = useCallback((habla) => {
    setLiboHabla(habla);
    if (!habla && avisando.current) {
      avisando.current = false;
      setLibreLibo((n) => n + 1);
    }
  }, []);
  // Libo los anuncia una vez (en este dispositivo), como la pieza al llegar
  useEffect(() => {
    if (!uidCajas || !listoPiso || avisando.current) return undefined;
    const k = `bookshelf:paquetes-anunciados:${uidCajas}`;
    let vistos = [];
    try {
      vistos = JSON.parse(localStorage.getItem(k) ?? '[]');
      if (!Array.isArray(vistos)) vistos = [];
    } catch {
      vistos = [];
    }
    const sinVer = enPuerta.filter((p) => !vistos.includes(p.id));
    if (!sinVer.length) return undefined;
    // 1.220 · Los que van en la caja grande, en un solo aviso; la miniatura única, aparte y primero. Se espera un momento porque cada
    // clase de paquete llega del servidor por su lado
    const t = setTimeout(() => {
      const unica = sinVer.find((p) => p.tipo === 'premio');
      const juntos = unica ? [unica] : sinVer;
      try {
        localStorage.setItem(k, JSON.stringify([...vistos, ...juntos.map((p) => p.id)].slice(-40)));
      } catch {
        // Sin almacenamiento, Libo lo anuncia también la próxima vez
      }
      avisando.current = true;
      setAnuncioLibo(juntos.length > 1 ? anuncioDeVarios(juntos) : anuncioDePaquete(juntos[0]));
    }, 500);
    return () => clearTimeout(t);
  }, [uidCajas, listoPiso, enPuerta, libreLibo]);
  // 1.243 · Cada invitación, una vez por dispositivo y de una en una, después de los paquetes (que salen a los 0,5 s)
  useEffect(() => {
    if (!uidCajas || !listoPiso || avisando.current || !invitaciones.length) return undefined;
    const k = `bookshelf:invitaciones-anunciadas:${uidCajas}`;
    let vistas = [];
    try {
      vistas = JSON.parse(localStorage.getItem(k) ?? '[]');
      if (!Array.isArray(vistas)) vistas = [];
    } catch {
      vistas = [];
    }
    const nueva = invitaciones.find((i) => !vistas.includes(i.clave));
    if (!nueva) return undefined;
    const t = setTimeout(() => {
      if (avisando.current) return;
      try {
        localStorage.setItem(k, JSON.stringify([...vistas, nueva.clave].slice(-40)));
      } catch {
        // Sin almacenamiento, Libo la anuncia también la próxima vez
      }
      avisando.current = true;
      setAnuncioLibo(anuncioDeInvitacion(nueva));
    }, 1500);
    return () => clearTimeout(t);
  }, [uidCajas, listoPiso, invitaciones, libreLibo]);
  // 1.218 · La pared se da por abierta en el servidor al salir el rollo; «Ponerla ahora» espera a eso antes de guardarla puesta
  const abriendoPared = useRef(null);
  const abriendoObra = useRef(null);
  const alAbrirPaquete = (caja) => {
    if (caja.tipo === 'pared') abriendoPared.current = abrirPared(caja.pared).then((p) => p && setParedes(p), () => {});
    else if (caja.tipo === 'obra')
      abriendoObra.current = abrirRegaloObra(caja.mueble).then(
        (r) => {
          setRegalosObra({ envueltos: r.envueltos, abiertos: r.abiertos });
          if (r.inventario) setInventarioNuevo(r.inventario);
          return true;
        },
        () => false,
      );
    else if (caja.tipo === 'regalo') return abrirRegalo(caja.regaloId).then(() => true, () => false);
    else abrirPedido(uidCajas, caja.clave);
    // 1.220 · «Guardarlo todo» espera a cada uno (false: no se ha podido)
    return caja.tipo === 'pared' ? abriendoPared.current : caja.tipo === 'obra' ? abriendoObra.current : true;
  };
  const alPonerPared = async (caja) => {
    await abriendoPared.current;
    apiRef.current?.setRevest?.(caja.pared);
    onChange(setRevest(room, caja.pared));
  };
  // 1.219 · «Cambiar mi estantería» (o mi mesita) al sacarla de su caja: al mismo sitio, con tus libros y lo que hay encima, como en
  // Decorar → Esenciales. Con las mismas reglas, y sin sitio para ella no se ofrece (se coloca en Decorar)
  const cambioPor = (casa, id) => {
    const rol = cambiableDe(id);
    const ahora = rol && catalogItem(id)?.rol ? itemsDeRol(casa, rol)[0] : null;
    if (!ahora) return null;
    const res = sustituir({ ...casa, guard: GUARDIA }, ahora.uid, { id });
    return res.error ? null : { rol: rol.id, uid: ahora.uid, room: { ...res.room, guard: casa.guard } };
  };
  const cambiaPor = (id) => (real ? (cambioPor(room, id)?.rol ?? null) : null);
  const [escenaRev, setEscenaRev] = useState(0);
  const alCambiar = async (caja, id) => {
    // El regalo entra en tu inventario al abrirlo: si no ha podido, sigue envuelto junto a la puerta
    if (caja.tipo === 'obra' && !(await abriendoObra.current)) return;
    const res = cambioPor(casaRef.current, id);
    if (!res) {
      onSelect('decorar');
      return;
    }
    onChange(res.room);
    // La escena se vuelve a montar con el mueble nuevo, mirando hacia él
    apiRef.current?.mirarMueble?.(res.uid);
    setEscenaRev((n) => n + 1);
  };
  const alTerminarPaquete = (caja) => {
    if (caja.tipo === 'regalo') setRegalos((l) => l.filter((r) => r.id !== caja.id));
    setCajasRev((n) => n + 1);
  };
  const apiRef = useRef(null);
  // Libo (docs/qa/libo.md): la guía se dibuja sobre toda la habitación
  const raiz = useRef(null);
  // Salir a pie (Exteriores en 3D, bloque 2): vas andando hasta la puerta y el portal sigue desde el umbral
  const goingOut = useRef(false);
  const goOut = () => {
    if (goingOut.current) return;
    goingOut.current = true;
    const out = () => {
      marcarSalida();
      onEdificio();
    };
    const walk = apiRef.current?.walkToDoor?.();
    if (walk) walk.then(out);
    else out();
  };
  // Habitación de inicio: su puerta y «atrás» llevan al edificio del puerto, no al portal de prueba
  const leave = home && !select ? goOut : onBack;
  // El nombre del piso visitado, entero al tocarlo cuando no cabe
  const [fullTitle, setFullTitle] = useState(false);
  const activas = useMemo(() => editable && home ? books.filter(b => b.status === 'reading' && !b.pausedAt).length : 0, [books, editable, home]);
  const leyendoConLibo = compania && books.find(b => b.id === compania.id);
  const reading = editable ? leyendoConLibo || currentBook(books, settings) : null;
  useEffect(() => {
    const api = apiRef.current;
    if (!api || !boardReady || !leyendoConLibo || noGpu) return;
    api.sentarLibo?.(true, compania.marca);
    return () => api.sentarLibo?.(false);
  }, [boardReady, leyendoConLibo?.id, compania?.marca, noGpu]);
  useEffect(() => {
    if (leyendoConLibo && !compania.marca) apiRef.current?.ritmoLibo?.(compania.activa, compania.fin, compania.previa, !correo.pendiente && !correo.abierto, compania.foco, compania.ultimo);
  }, [boardReady, leyendoConLibo?.id, compania?.activa, compania?.fin, compania?.previa, compania?.marca, compania?.foco, compania?.ultimo, correo.pendiente, correo.abierto]);
  const regreso = useViaje()?.regreso;
  useEffect(() => {
    if (!home || !editable || !boardReady || noGpu || select) return;
    return volar(regreso, uidLibo, apiRef.current, reading?.id);
  }, [home, editable, boardReady, noGpu, select, regreso, uidLibo, reading?.id]);
  const limit = useMemo(() => roomLimit(location.search), []);
  const shelfBooks = useMemo(() => (editable ? shelfRows(books, settings, limit) : null), [books, settings, editable, limit]);
  const [libraryMemory] = useState(emptyLibraryMemory);
  const [inicioLista, setInicioLista] = useState(null);
  const cola = useMemo(() => home && editable && !reading ? proximas(books, settings.nextReadingIds) : [], [home, editable, reading, books, settings.nextReadingIds]);
  const puedeDeshacer = inicioLista && reading === inicioLista.from && settings.nextReadingIds === inicioLista.previous && settings.currentBookId === reading.id;
  useEffect(() => {
    if (inicioLista && !puedeDeshacer) setInicioLista(null);
  }, [inicioLista, puedeDeshacer]);
  const verPendientes = () => {
    Object.assign(libraryMemory, emptyLibraryMemory(), { status: 'want', filtros: {}, coleccion: null });
    onSelect('toda');
  };
  useEffect(() => {
    if (select === 'proximas' && reading) onBack();
  }, [select, reading, onBack]);
  const [notice, setNotice] = useState('');
  // 1.184 · La primera vez en tu piso (docs/qa/app-intuitiva.md §6): la bienvenida de Libo señala el libro de la mesa y el
  // escritorio en la escena, y en el paso de la estantería la cámara va a ella (sin cambiar de pantalla) y vuelve al seguir
  const enEstanteria = useRef(false);
  const hayEstanteria = Boolean(mainShelf(inner));
  const hayOrdenador = inner.items.some((i) => i.id === 'ordenador');
  const hayLibro = Boolean(reading);
  const escenaLibo = useMemo(
    () => ({
      tiene: (que) => (que === 'libro' ? hayLibro : que === 'ordenador' ? hayOrdenador : que === 'estanteria' ? hayEstanteria : false),
      recto: (que) => apiRef.current?.rectoEnPantalla?.(que) ?? null,
      alPaso: (id) => {
        const api = apiRef.current;
        if (!api) return;
        if (id === 'hola') api.mirarAlFrente?.();
        const quiere = id === 'estanteria' && hayEstanteria;
        if (quiere === enEstanteria.current) return;
        enEstanteria.current = quiere;
        api.zoomShelf?.(quiere ? TOP_ROW : null);
      },
    }),
    [hayLibro, hayOrdenador, hayEstanteria],
  );
  const hayEjemplos = useMemo(() => books.some(esEjemplo), [books]);
  // Los libros de ejemplo, avisados en la estantería hasta «Dejarlos por ahora»; «Empezar con los míos» abre la hoja
  const [ejemplosFuera, setEjemplosFuera] = useState(ejemplosDejados);
  const [hojaEmpezar, setHojaEmpezar] = useState(false);
  const cerrarHoja = useCallback(() => setHojaEmpezar(false), []);
  const muestraEjemplos = useMemo(() => books.filter(esEjemplo).slice(0, 2).map((b) => b.title), [books]);
  const empezarConLosMios = (luego) => {
    actions.quitarEjemplos();
    setHojaEmpezar(false);
    // La hoja sale del historial (useAtras) antes de navegar: si no, lo navegado caería en la entrada que se va a quitar
    setTimeout(luego, 30);
  };
  const apiPista = useCallback(() => apiRef.current, []);
  const noticeTimer = useRef(0);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);
  // Exponer solo cambia los ajustes: ni el estado de lectura ni la página del libro
  const exhibit = (book) => {
    const patch = toggleExhibit(settings, book.id, limit);
    if (patch) actions.setSettings(patch);
    clearTimeout(noticeTimer.current);
    setNotice(patch ? '' : `Ya hay ${limit - 1} elegidos: retira alguno para exponer otro`);
    if (!patch) noticeTimer.current = setTimeout(() => setNotice(''), 5000);
  };
  const faltan = useMemo(() => pendientes(room), [room]);
  useEffect(() => installPixelVars(), []);

  // Registrar: la cámara se inclina sobre el libro y se abre el registro de siempre. Un segundo toque no abre otro. Con el
  // teclado o el lector de pantalla no hay nada que ver ni esperar: se abre directamente
  const opening = useRef(false);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);
  const openLog = () => {
    if (opening.current) return;
    if (balda !== null || !apiRef.current) {
      onRegister();
      return;
    }
    opening.current = true;
    apiRef.current.leanToBook(true).then(() => {
      opening.current = false;
      if (!gone.current) onRegister();
    });
  };
  // Tocar el ordenador: la cámara se acerca y se abre su pantalla. El mismo seguro que el registro
  const openDesk = () => {
    if (opening.current) return;
    playUiSound('computer-open');
    if (balda !== null || !apiRef.current) {
      onSelect('ordenador');
      return;
    }
    opening.current = true;
    apiRef.current.leanToDesk().then(() => {
      opening.current = false;
      if (!gone.current) onSelect('ordenador');
    });
  };
  // Tocar el tablón: el mismo seguro, y siempre se abre el suyo
  const openBoard = () => {
    if (opening.current) return;
    if (balda !== null || !apiRef.current) {
      onSelect('tablon');
      return;
    }
    opening.current = true;
    apiRef.current.leanToBoard().then(() => {
      opening.current = false;
      if (!gone.current) onSelect('tablon');
    });
  };
  // Lo que se ve en el corcho: tu composición activa, al entrar y al volver de editarla (una vez por revisión)
  const hasBoard = inner.items.some((i) => i.id === 'ordenador');
  // Quien te visita ve lo que tienes a la vista: se publica poco después de cambiar
  const expuestos = useMemo(() => (real && editable && books.length ? expuestosDe(shelfBooks) : null), [real, editable, books.length, shelfBooks]);
  const firmaExpuestos = expuestos && JSON.stringify(expuestos);
  useEffect(() => {
    if (!firmaExpuestos) return undefined;
    const t = setTimeout(() => publicarExpuestos(real.userId, JSON.parse(firmaExpuestos)), 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firmaExpuestos]);
  const showingBoard = /^tablon/.test(select ?? '');
  useEffect(() => {
    if (!editable || !hasBoard || showingBoard || !boardReady) return undefined;
    let off = false;
    (async () => {
      const [{ loadBoard }, { drawBoard }] = await Promise.all([import('../tablon/service'), import('../tablon/drawBoard')]);
      const d = await loadBoard(real?.userId ?? null);
      const image = await drawBoard(d.actual.doc, { unread: d.sinLeer > 0 });
      if (!off) apiRef.current?.setBoardImage(image);
    })().catch(() => {});
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editable, hasBoard, showingBoard, boardReady]);
  // Hacia dónde mirabas: se conserva aunque Decorar desmonte la habitación
  const yawMemory = useRef(0);
  const metas = useMetasMesa(books, home && editable ? reading : null);
  const conMeta = !compania?.marca && metas.length > 0 && !noGpu && !select && boardReady > 0 && !limpio && !menuAbierto && !correo.abierto && !liboHabla && !mirando && !vitrina && !puedeDeshacer;
  const hint = metas.length || !editable || balda !== null || overlay || !settings.showGuides ? null : reading ? 'Toca para registrar' : 'Elige una lectura';

  // Guardado: como en el edificio, poco después de cada cambio y siempre al salir
  const pending = useRef(null);
  const timer = useRef(0);
  const flush = () => {
    clearTimeout(timer.current);
    const next = pending.current;
    pending.current = null;
    if (!next) return;
    if (!real) {
      saveRoom(piso, next);
      return;
    }
    // Tu piso real, con el servicio del edificio: el servidor solo deja escribir el tuyo y lo vuelve a validar
    saveMyPiso(real.userId, savable(next)).then(
      () => !gone.current && setSaving('Guardado.'),
      (e) => !gone.current && setSaving(`No se ha podido guardar: ${e.message}`),
    );
  };
  const onChange = (next) => {
    setRoom(next);
    if (real) {
      // El edificio lo ve ya así, aunque el guardado aún no haya salido
      rememberMyPiso(real.userId, { room: savable(next) });
      setSaving('Guardando…');
    }
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_MS);
  };
  useEffect(() => flush, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 1.204 · Lo que cambia en una sala vuelve a la casa: con la casa de ese momento (el editor se monta una vez por sala)
  const casaRef = useRef(room);
  casaRef.current = room;
  const onChangeSala = (id) => (next) => onChange(conSala(casaRef.current, id, next));
  // 1.205 · «A la galería»: sale de donde está (tu cuarto o la terracita), se guarda así y la galería se abre con ella en la mano
  const llevarALaGaleria = (item) => {
    const casa = casaRef.current;
    const fuera = (lista) => lista.filter((i) => i.uid !== item.uid);
    onChange(salaActual ? { ...casa, salas: { ...(casa.salas ?? {}), [salaActual]: fuera(casa.salas?.[salaActual] ?? []) } } : { ...casa, items: fuera(casa.items) });
    // 1.206 · Una especial o una única tiene su peana en la galería (galeriaMuseo.js): basta con quitarla de aquí, aparece sola allí
    setALaGaleria(esDePeana(item.id) ? null : { id: item.id, acabado: item.acabado ?? null });
    setSalaDecor('galeria');
  };
  // 1.197 · Antes de la obra, lo que quede por guardar sale ya (el servidor agranda el piso que tiene guardado)
  const abrirObras = () => {
    flush();
    setObras(true);
  };
  // 1.204 · Una reforma hecha: tu casa tiene su sala nueva y lo que colgaba donde va el paso ya no está (ha vuelto a tu balda)
  const reformaHecha = ({ sala, layout, inventario: inv }) => {
    if (inv) setInventarioNuevo(inv);
    const quedan = new Set((layout?.items ?? []).map((i) => i.uid));
    const pared = SALAS[sala].pared;
    const conLaSala = (r) => ({ ...r, items: r.items.filter((i) => i.pared !== pared || quedan.has(i.uid)), salas: { ...(r.salas ?? {}), ...(layout?.salas ?? { [sala]: [] }) } });
    const next = conLaSala(room);
    setRoom(next);
    rememberMyPiso(real.userId, { room: savable(next) });
    if (pending.current) pending.current = conLaSala(pending.current);
    obraNueva.current = true;
  };
  const obraHecha = (r) => {
    // 1.208 · La hucha, con la meta nueva (la trae el servidor al romperla; si no, se pregunta)
    if (r.hucha !== undefined) setHucha(r.hucha);
    else
      cargarHucha().then(
        (h) => setHucha(h),
        () => {},
      );
    if (r.sala) {
      reformaHecha(r);
      return;
    }
    const { obras: n, layout, inventario: inv, premio } = r;
    const tam = layout?.tam;
    if (inv) setInventarioNuevo(inv);
    // 1.201 · El premio de la obra (la miniatura única) llega envuelto, junto a la puerta, y Libo lo anuncia
    if (premio) {
      llegaPedido(real.userId, `obra-${n}`, [{ id: premio, n: 1 }], { premio: n });
      setCajasRev((k) => k + 1);
    }
    const next = { ...room, tam };
    setRoom(next);
    rememberMyPiso(real.userId, { room: savable(next) });
    if (pending.current) pending.current = { ...pending.current, tam };
    obraNueva.current = true;
  };
  const cerrarObras = () => {
    setObras(false);
    if (obraNueva.current) {
      obraNueva.current = false;
      setRoomRev((n) => n + 1);
    }
  };

  useEffect(() => {
    if (!import.meta.env.PROD || location.search.includes('piloto=piso')) window.__pisoLab = () => apiRef.current;
    return () => {
      delete window.__pisoLab;
    };
  }, []);

  const title = piso.propio ? `Tu piso · ${doorLabel(piso)}` : `Piso de ${piso.nombre} · ${doorLabel(piso)}`;
  return (
    <div ref={raiz} className="ed-room ed-inside plab-room" data-limpio={limpio ? '' : undefined}>
      <div className="ed-bar plab-bar" inert={listing} data-tapa-arriba="">
        {/* Design System, Fase 2: volver, el mismo botón que en todas las escenas. 1.191: al portal, siempre «Al edificio»
            (también desde el piso de un vecino) */}
        {/* 1.241 · En Decorar, «← Volver» (el lector de pantalla oye adónde: al sillón) */}
        <SceneBackButton enEsquina={false} onClick={leave} inert={limpio} className={view === 'decorar' && editable ? 'plab-volver--madera' : ''} aria-label={view === 'decorar' && editable ? 'Volver al sillón' : undefined}>
          {view === 'decorar' && editable ? 'Volver' : view === 'decorar' || view === 'balda' ? (editable ? 'Volver al sillón' : 'Volver a la sala') : view === 'actual' ? 'Volver' : 'Al edificio'}
        </SceneBackButton>
        {/* 1.188 · El mapa de Libotown: en tu piso, en la vista de siempre (no decorando ni con la estantería abierta) */}
        {home && editable && !select && <BotonMapa donde="piso" className="plab-bar__mapa" />}
        {piso.propio ? (
          <h2 className="plab-title plab-title--quiet">{title}</h2>
        ) : (
          // De visita, el nombre puede no caber: un toque lo muestra entero (y otro lo recoge)
          <h2 className={fullTitle ? 'plab-title plab-title--full' : 'plab-title'} title={title}>
            <button type="button" className="plab-title__btn" aria-expanded={fullTitle} onClick={() => setFullTitle((v) => !v)}>
              {title}
            </button>
          </h2>
        )}
        {wantsMeter(location.search) && <LabMeter apiRef={apiRef} total={books.length} limit={limit} placed={shelfBooks?.placed.size ?? 0} />}
      </div>
      {iso ? (
        <>
          <VistaActual
            key={`${roomRev}-${salaActual ?? 'cuarto'}`}
            piso={piso}
            room={roomDecor}
            editable={view === 'decorar'}
            evening={hora !== 'dia'}
            inventory={inventario}
            paredes={paredes?.paredes ?? null}
            onChange={salaActual ? onChangeSala(salaActual) : onChange}
            onView={(v) => (isoView.current = v)}
            onLimpio={setLimpio}
            onComprarPared={real && view === 'decorar' && !salaActual ? setCompra : null}
            // En una sala no van tus libros ni tu lectura: son del cuarto
            tres={view === 'decorar' && !noGpu ? (salaActual ? { reading: null, shelfBooks: null, hora } : { reading, shelfBooks, hora }) : null}
            onObras={real && view === 'decorar' && !salaActual ? abrirObras : null}
            onGaleria={real && view === 'decorar' && salasDe(room).includes('galeria') && salaActual !== 'galeria' ? llevarALaGaleria : null}
            placeId={salaActual === 'galeria' ? (aLaGaleria?.id ?? null) : null}
            placeAcabado={salaActual === 'galeria' ? (aLaGaleria?.acabado ?? null) : null}
            pestanas={
              real && view === 'decorar' && salasDe(room).length > 0 ? (
                <FilterBar
                  className="plab-casa"
                  rol="pestanas"
                  reparto
                  etiqueta="Qué parte de tu casa decoras"
                  valor={salaActual ?? 'cuarto'}
                  onCambiar={(id) => setSalaDecor(id === 'cuarto' ? null : id)}
                  opciones={[{ id: 'cuarto', etiqueta: 'Tu cuarto' }, ...salasDe(room).map((id) => ({ id, etiqueta: SALAS[id].corto }))]}
                />
              ) : null
            }
          />
          {real && view === 'decorar' && <ObrasPiso abierto={obras} room={room} inventario={inventario} hucha={hucha} conRegalo={Boolean(regalosObra)} onCerrar={cerrarObras} onHecha={obraHecha} onDecorar={(sala) => (sala && setSalaDecor(sala), cerrarObras())} />}
          {/* 1.240 (punto 9): «Tu mudanza», que estaba en la vista isométrica de la fachada */}
          <CompraPared
            key={compra ? `${compra.tipo}:${compra.id}` : 'nada'}
            compra={view === 'decorar' ? compra : null}
            onCerrar={() => setCompra(null)}
            onComprada={(r, c) => {
              setParedes(r);
              isoView.current?.setParedes?.(r?.paredes ?? null);
              isoView.current?.ponerCompra?.(c.tipo, c.id);
            }}
          />
          {real && view === 'decorar' && <MudanzaPiso inventario={inventario} onHecha={(inv) => inv && setInventarioNuevo(inv)} />}
          {real && view === 'decorar' && (
            <p className="ed-saving plab-saving" role="status" aria-live="polite">
              {saving}
            </p>
          )}
          {!real && view === 'decorar' && (
            <EssentialsBar
              room={room}
              onPick={(uid) => isoView.current?.selectItem(uid)}
              onReset={() => {
                clearTimeout(timer.current);
                pending.current = null;
                setRoom(resetRoom(piso));
                setRoomRev((n) => n + 1);
              }}
            />
          )}
        </>
      ) : noGpu ? (
        <div className="plab-fallback" role="alert" inert={listing} hidden={listing}>
          {correo.disponible && (
            <>
              <Correo alias={real?.alias} irHotel={() => irLibo('conserje')} correo={correo} apiRef={apiRef} escena={boardReady} oculto />
              <button type="button" className="px-btn" onClick={correo.abrirArchivo}>Correo del barrio{correo.pendiente ? ' · Sin leer' : ''}</button>
            </>
          )}
          <p>Este dispositivo no puede dibujar el interior. Tu biblioteca y tu registro siguen aquí.</p>
          <button type="button" className="px-btn" onClick={abrirBiblioteca}>
            Abrir Mi biblioteca
          </button>
          {reading && (
            <button type="button" className="px-btn" onClick={() => onRegister()}>
              Registrar lectura de {reading.title}
            </button>
          )}
          {editable && (
            <button type="button" className="px-btn" onClick={() => onSelect('ordenador')}>
              Abrir el ordenador
            </button>
          )}
          <button type="button" className="px-btn" onClick={() => onSelect(editable ? 'decorar' : 'actual')}>
            Ver el piso en la vista de siempre
          </button>
        </div>
      ) : (
        <>
          <Interior
            // 1.197 · Tras una obra el piso es más grande: la escena se vuelve a montar con sus medidas. 1.204: y con una reforma, con
            // su sala nueva
            // 1.219: y al cambiar tu estantería o tu mesita por la que sale de una caja
            key={`lado-${ladoDe(inner)}-${salasDe(inner).join('+')}-${escenaRev}`}
            piso={piso}
            room={inner}
            hora={hora}
            vistaExterior={vistaExterior} clima={clima} estacion={editable ? temporada.estacion : ''}
            reading={reading}
            balda={balda}
            covered={listing || overlay || correo.abierto || menuAbierto}
            leaning={/^registro/.test(select ?? '') || /^(?:ordenador|tablon|abrir:)/.test(select ?? '')}
            yawMemory={yawMemory}
            listing={listing}
            hint={hint}
            shelfBooks={shelfBooks}
            onApi={(v) => (apiRef.current = v)}
            onBook={openLog}
            onShelf={(row) => onSelect(`balda:${row}`)}
            onOpenBook={onOpenBook}
            onDesk={editable ? openDesk : null}
            onBoard={editable ? openBoard : null}
            onVitrina={() => setVitrina(true)}
            onMiniatura={(serie) => setMirando(serie)}
            onHucha={recibe && hucha ? () => setAbrirHucha((n) => n + 1) : null}
            hucha={llenoHucha}
            onCalendario={recibe && cal ? () => setAbrirCal((n) => n + 1) : null}
            calendario={cal ? vistaDe(cal) : null}
            onHuerto={recibe && huerto?.terraza ? () => setAbrirHuerto((n) => n + 1) : null}
            huerto={huerto}
            aviso={monitor}
            onReady={() => setBoardReady((n) => n + 1)}
            onDoor={home ? goOut : onBack}
            onLost={() => setNoGpu(true)}
          />
          {/* 1.166: lo que te regalan espera envuelto junto a tu puerta hasta que lo abres */}
          {/* 1.208 · La hucha de las obras, encima de tu estantería: su cartelito y, al tocarla, todo ahí mismo */}
          {recibe && hucha && (
            <HuchaEscena
              apiRef={apiRef}
              listo={boardReady > 0}
              escena={boardReady}
              oculto={Boolean(select) || listing || vitrina || menuAbierto || liboHabla || Boolean(mirando)}
              hucha={hucha}
              inventario={inventario}
              conRegalo={Boolean(regalosObra)}
              abrir={abrirHucha}
              onHucha={setHucha}
              onHecha={obraHecha}
              onDecorar={(sala) => {
                if (sala) setSalaDecor(sala);
                onSelect('decorar');
              }}
            />
          )}
          {/* 1.209 · El calendario de visitas, por dentro de tu puerta: su cartelito y, al tocarlo, todo ahí mismo */}
          {recibe && cal && (
            <CalendarioEscena
              apiRef={apiRef}
              listo={boardReady > 0}
              escena={boardReady}
              oculto={Boolean(select) || listing || vitrina || menuAbierto || liboHabla || Boolean(mirando)}
              cal={cal}
              onCal={setCal}
              leyendo={leyendo}
              leerVale={huerto?.efecto ? PERFECTA.leer : LEYENDO.dia}
              abrir={abrirCal}
              onPremio={(mueble) => {
                // La miniatura llega envuelta junto a la puerta, como el premio de una obra, y Libo lo anuncia
                llegaPedido(real.userId, `calendario-${mueble}`, [{ id: mueble, n: 1 }], { premio: 28, origen: 'calendario' });
                setCajasRev((k) => k + 1);
              }}
            />
          )}
          {/* 1.210 · Tu huertecito, en la barandilla de la terracita: su cartel y, al tocarlo, todo ahí mismo */}
          {recibe && huerto?.terraza && (
            <HuertoEscena apiRef={apiRef} listo={boardReady > 0} escena={boardReady} oculto={Boolean(select) || listing || vitrina || menuAbierto || liboHabla || Boolean(mirando)} huerto={huerto} onHuerto={setHuerto} onInventario={(inv) => inv && setInventarioNuevo(inv)} abrir={abrirHuerto} />
          )}
          {/* 1.226 · Una miniatura de la galería, de cerca: se mira por todos lados y, en tu piso, se gira en su peana */}
          <MiniaturaEscena
            apiRef={apiRef}
            serie={mirando}
            onGirar={
              editable
                ? async (serie, hacia) => {
                    const next = girarEnPeana(room, serie, hacia);
                    onChange(next);
                    await apiRef.current?.miniatura?.girar(serie, giroDe(next, serie), hacia);
                  }
                : null
            }
            onCerrar={() => setMirando(null)}
          />
          {vitrina && (
            <VitrinaVista
              serie={vitrinaSerie}
              onCerrar={() => {
                setVitrina(false);
                setVitrinaSerie(null);
              }}
            />
          )}
          {uidCajas && (
            <CajaMiniatura
              apiRef={apiRef}
              listo={boardReady > 0}
              escena={boardReady}
              oculto={Boolean(select) || listing || vitrina}
              cajas={paquetes}
              abrir={abrirCajaYa}
              abrirId={abrirCajaId}
              alAbrirPaquete={alAbrirPaquete}
              alTerminarPaquete={alTerminarPaquete}
              alPonerPared={alPonerPared}
              cambiaPor={cambiaPor}
              alCambiar={alCambiar}
              destinoDe={destinoDe}
              alColocar={alColocar}
              primeraDeTodas={cajas[0]?.fase === 1 && vaEnVitrina(cajas[0]?.id) && actualesMini.filter(vaEnVitrina).length === 1}
              todas={actualesMini.filter((id) => faseDe(id) >= PIEZAS_MINIATURA).length === MINIATURAS.length}
              onDecorar={() => onSelect('decorar')}
              onHecho={() => setFiestaLibo((n) => n + 1)}
              onVerCerca={(serie) => {
                setVitrinaSerie(serie);
                setVitrina(true);
              }}
            />
          )}
          {correo.disponible && (
            <Correo alias={real?.alias} irHotel={() => irLibo('conserje')} correo={correo} apiRef={apiRef} escena={boardReady} oculto={Boolean(select || listing || vitrina || menuAbierto || liboHabla || mirando)} />
          )}
          <div className="plab-controls" data-menu={menuAbierto || undefined} inert={listing} data-primary={reading || editable ? undefined : 'no'} style={{ '--tools': (view !== 'balda' || (editable && shelfBooks) ? 1 : 0) + (editable ? 1 : 0) + 1 }}>
            {(news.added.length > 0 || news.moved > 0 || news.stored > 0) && (
              <p className="plab-note plab-repair" role="status">
                {news.added.length > 0 && `Tu piso se ha completado: ${news.added.join(', ').toLowerCase()}. `}
                {news.moved > 0 && `${news.moved === 1 ? 'Un objeto ha cambiado' : `${news.moved} objetos han cambiado`} de sitio para dejar paso. `}
                {news.stored > 0 && `${news.stored === 1 ? 'Un objeto espera' : `${news.stored} objetos esperan`} a que haya sitio; no se ha borrado nada.`}
              </p>
            )}
            {reading ? (
              <button type="button" className="plab-primary" data-guardado={libroAntes?.id === reading.id || undefined} onClick={(e) => (e.detail ? openLog() : onRegister())}>
                <PortadaRegistro key={`portada-${reading.id}`} book={reading} />
                <span className="plab-primary__texto">
                  <span className="plab-primary__accion">Registrar lectura</span>
                  <small className="plab-primary__libro">{reading.title}</small>
                </span>
                <span className="plab-primary__avance" key={reading.id}>
                  <span className="plab-primary__barra" aria-hidden="true">
                    <i style={{ width: (trackUnit(reading) === 'percent' ? percentRead(reading) : progress(reading)) + '%', '--desde': libroAntes ? progress(libroAntes) + '%' : undefined }} />
                  </span>
                  <b className="plab-primary__pct">{trackUnit(reading) === 'percent' ? formatPercent(percentRead(reading)) : progress(reading) + ' %'}</b>
                </span>
              </button>
            ) : editable && !books.length && onAddBook ? (
              // Libo, bloque 4 (§3.5): sin libros, «Elegir una lectura» llevaba a una biblioteca vacía; el primer paso es añadir uno
              <button type="button" className="plab-primary" onClick={onAddBook}>
                <PortadaRegistro />
                <span className="plab-primary__texto">
                  <span className="plab-primary__accion">Añadir libro</span>
                  <small>Mi primer libro</small>
                </span>
              </button>
            ) : cola.length ? (
              <button type="button" className="plab-primary plab-cola" aria-haspopup="dialog" onClick={() => onSelect('proximas')}>
                <PortadaRegistro key={cola[0].id} book={cola[0]} />
                <span className="plab-primary__texto">
                  <span className="plab-primary__accion">Elegir lectura</span>
                  <small>{cola[0].title}</small>
                  <b>{cola.length} en tu lista ›</b>
                </span>
              </button>
            ) : editable ? (
              <button type="button" className="plab-primary" onClick={abrirBiblioteca}>
                <PortadaRegistro />
                <span className="plab-primary__texto">
                  <span className="plab-primary__accion">Elegir lectura</span>
                  <small>De mi biblioteca</small>
                </span>
              </button>
            ) : null}
            {reading && activas > 1 && (
              <button type="button" className="plab-cambiar" aria-label={`Cambiar de libro, ${activas} en curso`} aria-haspopup="dialog"
                aria-expanded={select === 'lecturas'} onClick={() => onSelect('lecturas')}>
                <span>{activas} ▴</span>
              </button>
            )}
            <div className="plab-tools" role="group" aria-label="Más acciones">
              {/* 1.88.2: sin estantería en el piso no hay balda que mirar; el mismo botón lleva a la biblioteca entera (no se añade ningún mueble) */}
              {view !== 'balda' && (mainShelf(room) || !editable ? <Tool icon="estanteria" name="Ver tu estantería" short="Estantería" onClick={() => onSelect(`balda:${TOP_ROW}`)} /> : <Tool icon="estanteria" name="Toda la biblioteca (tu piso no tiene estantería)" short="Biblioteca" onClick={() => onSelect('toda')} />)}
              {view === 'balda' && editable && shelfBooks && <Tool icon="busqueda" name={`Buscar en toda la biblioteca, ${books.length} libros`} short="Buscar" onClick={() => onSelect('toda')} />}
              {editable && <Tool icon="pincel" name="Decorar" short="Decorar" onClick={() => onSelect('decorar')} />}
              <PisoMenu
                onOpenChange={setMenuAbierto}
                loans={editable ? settings.viajes ?? [] : null}
                off={overlay || correo.abierto}
                title={editable ? 'Tu rincón' : `Piso de ${piso.nombre}`}
                perfil={editable && home && real ? { nombre: 'Tu perfil: aspecto, nombre y privacidad', contenido: <PlacaPerfil compacto userId={real.userId} />, run: () => onSelect('perfil') } : null}
                hora={modo} setHora={setHora} temporada={editable ? temporada : null} clima={clima} setClima={setClima} vista={vistaExterior} setVista={editable && inner.items.some(i => i.id === 'ventana') ? setVistaExterior : null} onSelect={onSelect} desk={openDesk}
                board={hasBoard ? openBoard : null}
                friends={editable && home ? () => irLibo('amigos') : null}
                count={amigosLibo?.solicitudes?.length ?? 0}
                exit={!editable || !home ? () => (select ? onExit() : onBack()) : null}
                correo={editable && home && real && correo.disponible ? correo : null}
                celestino={poseCelestinoUrl('saluda')}
                premium={editable && home && real && probadorSocio}
              />
            </div>
            {!editable && <p className="plab-note">Puedes mirar y salir por la puerta; lo demás no se toca.</p>}
            {/* 1.179 · Los encargos de don Celestino, encima de tu piso (Atrás o la «×» vuelven a él) */}
            {select === 'encargos' && home && real && editable && (
              <EncargosCelestino
                vista={encargosEn}
                onClose={() => {
                  setEncargosEn('encargos');
                  onBack();
                }}
                onIr={irEncargo}
                onVer={verEnPiso}
              />
            )}
            {/* 1.239 · Tu perfil, encima de tu piso (Atrás o la «×» vuelven a él) */}
            {select === 'perfil' && home && real && editable && <TuPerfil onClose={onBack} />}
            {/* 1.231 · La ficha de LiboPremium y LiboPremium+, encima de tu piso (Atrás o la «×» vuelven a él) */}
            {select === 'premium' && home && real && editable && probadorSocio && <LiboPremium onClose={onBack} onRegalo={regaloSocio} userId={real.userId} inventario={inventario} />}
            {/* y su aviso: la corona con destellos y monedas, mientras no tengas plan (1.232) */}
            {home && real && editable && probadorSocio && !select && !probando && <AvisoPremium onVer={() => onSelect('premium')} />}
            {probando && (
              <div className="cel-prueba" role="status" aria-live="polite">
                <p>
                  <strong>{probando.sitio ? `Así quedaría ${nombreEnFrase(probando.serie)}, ${MINIATURAS.find((c) => c.serie === probando.serie)?.acabada ?? 'acabada'}` : 'Ahora no le encuentro sitio'}</strong>
                  <span>{probando.sitio ? 'Es solo para verla: no se coloca ni se guarda nada.' : probando.especial ? 'Necesita un hueco libre de 2 × 2 en el suelo. Haz sitio en Decorar y vuelve a probar.' : 'Necesita un hueco encima de una mesa o un mueble con superficie.'}</span>
                </p>
                <Button onClick={() => dejarDeProbar(true)}>Volver a elegir</Button>
              </div>
            )}
            {/* 1.179 · Don Celestino se asoma por el borde izquierdo cuando tiene algo que decir (Libo es el único fijo): tocándole, sus encargos */}
            {home && real && editable && !select && !probando && <CelestinoRincon onAbrir={() => onSelect('encargos')} />}
            {/* 1.238 · La fiesta de los Libocoins de LiboPremium (el cofre del mes, la corona del día) */}
            {home && real && editable && !probando && <LluviaSocio listo={boardReady > 0} />}
            {/* Libo vive en la esquina de tu piso de inicio; la primera vez, la bienvenida */}
            {home && real && editable && !select && !probando && !compania?.marca && <Libo lugar="piso" capitulo="bienvenida" contexto={{ leyendo: Boolean(reading), ejemplo: reading?.source === 'sample', titulo: reading?.title ?? '', hayEjemplos }} escena={escenaLibo} listo={boardReady > 0} raiz={raiz} onAjustes={() => onSelect('abrir:libo')} hub avisos={avisosConInvitaciones} amigos={amigosLibo} onIr={irLibo} cargarHoy={cargarHoy} anuncio={anuncioLibo} onAnunciando={alHablarLibo} onAnuncio={() => {
                if (anuncioLibo?.tipo === 'invitacion') return irLibo(anuncioLibo.invitacion.ir);
                if (anuncioLibo?.tipo !== 'paquete') return onSelect('decorar');
                setAbrirCajaId(anuncioLibo.id);
                setAbrirCajaYa((n) => n + 1);
              }} fiesta={fiestaLibo} />}
            {/* Biblioteca de demostración en este navegador: se dice, y se puede volver a la tuya (la nube está apagada mientras tanto) */}
            {editable && demoLibraryActive() && (
              <p className="plab-note">
                Biblioteca de demostración en este navegador.{' '}
                <a className="link-btn" href="/?piloto=piso&biblioteca=propia">
                  Volver a la tuya
                </a>
              </p>
            )}
            {faltan.length > 0 && (
              <p className="plab-note">
                Aún sin esta vista: {faltan.join(', ')}.{' '}
                <button type="button" className="link-btn" onClick={() => onSelect(editable ? 'decorar' : 'actual')}>
                  Verlos en la vista de siempre
                </button>
              </p>
            )}
          </div>
          {/* 1.184 · La primera vez en tu piso (docs/qa/app-intuitiva.md §6) */}
          {home && real && editable && !select && boardReady > 0 && (haVisto(settings, 'bienvenida') || presentadoAqui('bienvenida') || !estaVisible(settings)) && <PistaMirar api={apiPista} />}
          {home && real && editable && view === 'balda' && !listing && !overlay && hayEjemplos && !ejemplosFuera && <AvisoEjemplos onEmpezar={() => setHojaEmpezar(true)} onDejar={() => setEjemplosFuera(true)} />}
          {home && real && editable && hojaEmpezar && hayEjemplos && (
            <HojaEmpezar cuantos={cuantosEjemplos(books)} muestra={muestraEjemplos} onAnadir={() => empezarConLosMios(onAddBook)} onTraer={() => empezarConLosMios(() => onSelect('abrir:import'))} onCerrar={cerrarHoja} />
          )}
          {conMeta && <MetaMesa key={reading.id} apiRef={apiRef} scene={boardReady} item={metas[0]} open={() => onSelect('metas')} />}
          {select === 'metas' && home && editable && <MetasHoy items={metas} close={onBack} select={onSelect} />}
          {select === 'proximas' && home && editable && !reading && (
            <ElegirLectura queue={cola} close={onBack} all={verPendientes} started={setInicioLista} />
          )}
          {puedeDeshacer && !select && !menuAbierto && !correo.abierto && !liboHabla && (
            <DeshacerInicio undo={inicioLista} clear={setInicioLista} />
          )}
        </>
      )}
      {listing && <PisoLibrary onSagas={() => onSelect('abrir:atlas')} llegada={llegada} books={books} settings={settings} placed={shelfBooks?.placed ?? new Set()} memory={libraryMemory} notice={notice} onBack={onBack} onOpen={(book) => onOpenBook(book, TOP_ROW)} onToggle={exhibit} onAdd={onAddBook} onImport={() => onSelect('abrir:import')} />}
    </div>
  );
}

/**
 * La habitación de inicio: tu piso del edificio (1.88). Hasta que se sabe quién eres y llega tu piso, solo un aviso; sin
 * cuenta o sin la comunidad, lo que falta y los caminos de siempre. Nunca un piso de prueba.
 */
function HomePiso({ onAlta, onTraer, onOpenLibrary, onEdificio, onOpenAccount, onOpenProfile, onLibo, ...rest }) {
  const mine = useMyPiso();
  const { state } = useLibrary();
  // 1.253 · El portal puede esperar a tener piso. Sin sesión o con ahorro de datos, solo se pide al entrar.
  useEffect(() => {
    if (mine.state !== 'ready' || rest.select) return undefined;
    const id = setTimeout(() => {
      const red = navigator.connection;
      if (document.hidden || !navigator.onLine || red?.saveData || ['slow-2g', '2g', '3g'].includes(red?.effectiveType)) return;
      import('../edificio/EdificioPanel').catch(() => {});
    }, 2500);
    return () => clearTimeout(id);
  }, [mine.state, rest.select]);
  const raiz = useRef(null);
  useEffect(() => installPixelVars(), []);
  // 1.242.1 · Si tu piso no termina de abrirse, un aviso con dónde se ha quedado (AvisoPisoTarda.jsx); con algo abierto encima
  // (la ficha, el ordenador…) no hace falta
  useEffect(() => {
    // Ya con tu piso, lo apunta la escena (Interior); sus efectos van antes que este y no se pisan
    if (mine.state !== 'ready') etapaPiso(`tu cuenta (${mine.state})`);
  }, [mine.state]);
  const tarda = !rest.select && <AvisoPisoTarda onBiblioteca={onOpenLibrary} />;
  if (mine.state === 'ready')
    return (
      <>
        <PisoView key={mine.piso.id} piso={mine.piso} real={{ userId: mine.userId, room: mine.room, alias: mine.alias, inventory: mine.inventory }} onOpenLibrary={onOpenLibrary} onEdificio={onEdificio} onLibo={onLibo} {...rest} />
        {tarda}
      </>
    );
  // 1.138 (SPEC §138): mientras llega tu piso, la pantalla de carga de Libotown, la misma que al abrir la app
  if (mine.state === 'loading')
    return (
      <div className="plab-room">
        <PantallaCarga mensaje="Abriendo tu piso…" />
        {tarda}
      </div>
    );
  if (mine.state === 'signed-out') {
    const propios = state.books.some(libro => libro.source !== 'sample');
    const ejemplos = !propios && state.books.length > 0;
    return (
      <div ref={raiz} className="mar-entrada" data-estado={mine.state}>
        <div className="mar-ventana">
          <BarrioEntrada />
          <SceneBackButton enEsquina={false} onClick={onEdificio}>Al edificio</SceneBackButton>
          <Libo listo={false} lugar={mine.state} variante="arriba" raiz={raiz} onAjustes={onOpenAccount} />
        </div>
        <section className="mar-carta">
          <img className="mar-sello" alt="" src="/assets/library/mar-254/sello.webp" />
          <h1>Tu biblioteca<br />junto al mar</h1>
          <p>{propios ? 'Tus libros están en este dispositivo.' : ejemplos ? 'Empieza con un libro o explora los de ejemplo.' : 'Añade tu primer libro o importa tu biblioteca.'}</p>
          {propios && <button className="mar-btn mar-verde" onClick={onOpenLibrary}>Abrir Mi biblioteca</button>}
          <button className={propios ? 'mar-btn' : 'mar-btn mar-verde'} onClick={onAlta}>＋ {propios ? 'Añadir libro' : 'Añadir mi primer libro'}</button>
          {!propios && <button className="mar-btn" onClick={onOpenLibrary} aria-label={ejemplos ? 'Ver libros de ejemplo · Abrir Mi biblioteca' : 'Abrir Mi biblioteca'}>{ejemplos ? 'Ver libros de ejemplo' : 'Abrir Mi biblioteca'}</button>}
          <button className="mar-btn" onClick={onTraer}>Importar biblioteca</button>
          <div className="mar-cuenta">
            <span>¿Ya tienes cuenta?</span>
            <button className="mar-btn mar-verde" onClick={onOpenAccount} aria-label="Iniciar sesión · Abrir «Tu cuenta»">Iniciar sesión</button>
          </div>
        </section>
      </div>
    );
  }
  const text = {
    'no-member': 'Tu habitación es tu piso del edificio del puerto, que es para quien tiene la comunidad activada: tus vecinos verán tu piso y tu alias.',
    unavailable: mine.error || 'Tu piso no está disponible ahora mismo.',
    error: mine.error || 'No se ha podido abrir tu piso.',
  }[mine.state];
  return (
    <div ref={raiz} className="ed-room ed-inside plab-room plab-home" data-estado={mine.state}>
      <div className="ed-bar plab-bar">
        <SceneBackButton enEsquina={false} onClick={onEdificio}>
          Al edificio
        </SceneBackButton>
        <h2 className="plab-title plab-title--quiet">Tu piso</h2>
      </div>
      <div className="plab-fallback plab-gate" role="alert">
        <p>{text}</p>
        {mine.state === 'no-member' && onOpenProfile && (
          <button type="button" className="px-btn px-btn--sage" onClick={onOpenProfile}>
            Activar la comunidad en mi perfil
          </button>
        )}
        {mine.state === 'error' && (
          <button type="button" className="px-btn" onClick={mine.retry}>
            Reintentar
          </button>
        )}
        <button type="button" className="px-btn" onClick={onOpenLibrary}>
          Abrir Mi biblioteca
        </button>
      </div>
      <Libo lugar={mine.state} variante="esquina" raiz={raiz} onAjustes={onOpenAccount} />
    </div>
  );
}

/** 1.202 · El dibujo de una pieza para el aviso de Libo (AvisoLogro), al tamaño que pida. */
const dibujoDe = (id) => (lado) => renderThumb(id, 0, lado, null, 400).toDataURL();

/**
 * 1.202 · El aviso de una pieza de miniatura según su rareza (Francisco: «de manera más sutil [...] para las otras, acorde a su
 * rareza»): la última pieza, «acabada»; una de una miniatura especial, «especial»; la primera de una normal, «nueva»; las demás,
 * «pieza». La única (premio de las obras) va en anuncioDePaquete.
 */
function logroDePieza(mueble, fase, cola) {
  const nombre = cola.nombre.charAt(0).toUpperCase() + cola.nombre.slice(1);
  const dibujar = dibujoDe(mueble);
  if (fase >= PIEZAS_MINIATURA) return { nivel: 'acabada', cinta: '¡Miniatura acabada!', etiqueta: 'Acabada', nombre, dibujar };
  if (cola.especial) return { nivel: 'especial', cinta: fase === 1 ? '¡Nueva miniatura especial!' : 'Nueva pieza especial', etiqueta: 'Especial', nombre, dibujar };
  if (fase === 1) return { nivel: 'nueva', cinta: '¡Nueva miniatura!', etiqueta: `1 de ${PIEZAS_MINIATURA}`, nombre, dibujar };
  return { nivel: 'pieza', cinta: 'Nueva pieza', etiqueta: `${fase} de ${PIEZAS_MINIATURA}`, nombre, dibujar };
}

/** 1.220 · Varios paquetes de golpe: un solo aviso, con lo que hay en la caja grande. */
function anuncioDeVarios(lista) {
  const n = (f) => lista.filter(f).length;
  const regalos = n((p) => p.tipo === 'regalo');
  const trae = [
    [n((p) => p.tipo === 'pared'), 'pared nueva', 'paredes nuevas'],
    [n((p) => p.tipo === 'obra'), 'regalo de tu casa', 'regalos de tu casa'],
    [regalos, 'regalo de un amigo', 'regalos de tus amigos'],
    [n((p) => p.tipo === 'pedido'), 'pedido del almacén', 'pedidos del almacén'],
  ]
    .filter(([k]) => k)
    .map(([k, uno, varios]) => `${k} ${k === 1 ? uno : varios}`)
    .join(', ');
  return {
    id: `varios:${lista.map((p) => p.id).join()}`,
    tipo: 'paquete',
    pose: 'sorpresa',
    partes: [`¡Te han llegado ${lista.length} paquetes!`],
    albaran: { titulo: 'Reparto', marca: null, sello: null, de: 'el portal', trae },
    gracia: 'Los he juntado en una caja grande, junto a la puerta. Se abre una vez y ya está.',
    boton: 'Abrirla',
    cerrar: 'Luego',
  };
}

/** 1.193 · Lo que cuenta Libo de un pedido del almacén o del regalo de un vecino, con su albarán (como el de la pieza). */
function anuncioDePaquete(p) {
  const nombre = (id) => CATALOG.find((c) => c.id === id)?.nombre ?? 'Un mueble';
  // 1.218 · El regalo de la hucha a mitad de camino: una pared nueva, que no se vende
  if (p.tipo === 'pared') {
    const pared = REVESTIMIENTOS.find((r) => r.id === p.pared)?.nombre ?? 'Una pared nueva';
    return {
      id: p.id,
      tipo: 'paquete',
      pose: 'celebra',
      partes: ['¡Tu hucha va por la mitad del camino! Y eso tiene regalo: una pared nueva para tu piso.'],
      albaran: { titulo: 'Regalo', marca: null, sello: null, de: 'tu hucha', trae: pared },
      gracia: 'Esta no se vende en el almacén. Te la he dejado envuelta junto a la puerta.',
      boton: '¡Abrirlo!',
      cerrar: 'Luego',
    };
  }
  // 1.219 · La mesita o la estantería que trae una obra
  if (p.tipo === 'obra') {
    const galeria = HITOS_LECTURA.find((h) => h.id === p.mueble)?.reformas;
    const que = CATALOG.find((c) => c.id === p.mueble)?.rol === 'mesita' ? 'una mesita' : 'una estantería';
    return {
      id: p.id,
      tipo: 'paquete',
      pose: 'celebra',
      partes: [`¡${galeria ? 'Tu galería' : 'Tu obra'} trae regalo! Es ${que} de las que no se venden.`],
      albaran: { titulo: 'Regalo', marca: null, sello: null, de: 'las obras de tu piso', trae: nombre(p.mueble) },
      gracia: 'Pesa lo suyo. Te lo he dejado envuelto junto a la puerta.',
      boton: '¡Abrirlo!',
      cerrar: 'Luego',
    };
  }
  // 1.201 · El premio de una obra: la miniatura única, envuelta
  // 1.209 · El premio del calendario de visitas: la miniatura de la visita 28
  if (p.tipo === 'premio' && p.origen === 'calendario') {
    return {
      id: p.id,
      tipo: 'paquete',
      pose: 'celebra',
      partes: ['¡Tu visita 28 trae premio! Una miniatura única, de las que no se montan con Plumas.'],
      albaran: { titulo: 'Premio', marca: null, sello: null, de: 'tu calendario de visitas', trae: nombre(p.muebles[0]) },
      logro: { nivel: 'unica', cinta: '¡Nueva miniatura!', etiqueta: '¡Única!', nombre: nombre(p.muebles[0]), dibujar: dibujoDe(p.muebles[0]) },
      gracia: 'Solo se gana viniendo a verme 28 días. Te la he dejado junto a la puerta.',
      boton: '¡Ver mi premio!',
      cerrar: 'Luego',
    };
  }
  if (p.tipo === 'premio') {
    return {
      id: p.id,
      tipo: 'paquete',
      pose: 'celebra',
      partes: ['¡Tu obra trae premio! Una miniatura única, de las que no se montan con Plumas.'],
      albaran: { titulo: 'Premio', marca: null, sello: null, de: 'las obras de tu piso', trae: nombre(p.muebles[0]) },
      logro: { nivel: 'unica', cinta: '¡Nueva miniatura!', etiqueta: '¡Única!', nombre: nombre(p.muebles[0]), dibujar: dibujoDe(p.muebles[0]) },
      gracia: 'Solo se gana con las obras. Te la he dejado junto a la puerta.',
      boton: '¡Ver mi premio!',
      cerrar: 'Luego',
    };
  }
  if (p.tipo === 'regalo') {
    return {
      id: p.id,
      tipo: 'paquete',
      pose: 'sorpresa',
      partes: [`¡${p.alias} te ha dejado un regalo!`],
      albaran: { titulo: 'Regalo', marca: null, sello: null, de: p.alias, trae: 'Una sorpresa' },
      gracia: 'Lleva un lazo dorado. Te lo he dejado junto a la puerta.',
      boton: 'Abrirlo',
      cerrar: 'Luego',
    };
  }
  // 1.235 · El regalo de bienvenida de LiboPremium: el mueble que elegiste, envuelto
  if (p.tipo === 'pedido' && p.origen === 'socio') {
    return {
      id: p.id,
      tipo: 'paquete',
      pose: 'celebra',
      partes: ['¡Tu regalo de bienvenida de LiboPremium! El mueble que elegiste ya es tuyo.'],
      albaran: { titulo: 'Regalo', marca: null, sello: null, de: 'LiboPremium', trae: nombre(p.muebles[0]) },
      gracia: 'Viene con lazo de socio. Te lo he dejado junto a la puerta.',
      boton: '¡Abrirlo!',
      cerrar: 'Luego',
    };
  }
  const cuenta = new Map();
  for (const id of p.muebles) cuenta.set(id, (cuenta.get(id) ?? 0) + 1);
  const trae = [...cuenta].map(([id, n]) => `${nombre(id)} × ${n}`).join(', ');
  return {
    id: p.id,
    tipo: 'paquete',
    pose: 'sorpresa',
    partes: ['¡Ha llegado tu pedido del Almacén del Puerto!'],
    albaran: { de: 'el Almacén del Puerto', sello: '/assets/libo/libocoin-48.webp', trae },
    gracia: 'Lo ha subido el mozo del almacén. Te lo he dejado junto a la puerta.',
    boton: 'Abrirlo',
    cerrar: 'Luego',
  };
}

export function PisoLabPanel({ compania, llegada, onAlta, onTraer, pisoId, select, onOpen, onSelect, onBack, onClose, onExit, onOpenBook, onRegister, libroAntes, onOpenLibrary, onAddBook, home = false, onEdificio, onOpenAccount, onOpenProfile, onLibo = null }) {
  const isHome = pisoId === HOME_PISO;
  const piso = isHome ? null : pisoById(pisoId);
  const { state } = useLibrary();
  // Lo que hace falta al otro lado de la puerta empieza a llegar al tocarla
  const prepare = (door, repeat) => {
    markPress({ repeat });
    import('./interior3d');
    if (door.propio) preloadCover(currentBook(state.books, state.settings)?.cover);
  };
  // La puerta de la que vienes, para devolverle el foco al volver al portal
  const lastDoor = useRef(null);
  useEffect(() => {
    if (piso) lastDoor.current = piso.id;
  }, [piso]);
  return (
    // Con el registro encima, Escape es suyo
    // Con el registro encima, Escape es suyo; en la habitación de inicio, Escape no la cierra (es la pantalla de inicio)
    <PanelShell behindLog={/^registro/.test(select ?? '')} onClose={/^registro/.test(select ?? '') || /^(ficha:|ordenador|tablon|abrir:)/.test(select ?? '') || (home && !select) ? () => {} : select === 'toda' ? onBack : onClose} label={piso || isHome ? 'Interior del piso' : 'El edificio del puerto · piloto'} variant="edificio">
      {isHome ? (
        <HomePiso compania={compania} llegada={llegada} onAlta={onAlta} onTraer={onTraer} select={select} onSelect={onSelect} onBack={onBack} onExit={onExit} onOpenBook={onOpenBook} onRegister={onRegister} libroAntes={libroAntes} onOpenLibrary={onOpenLibrary} onAddBook={onAddBook} home={home} onEdificio={onEdificio} onOpenAccount={onOpenAccount} onOpenProfile={onOpenProfile} onLibo={onLibo} />
      ) : piso ? (
        <PisoView llegada={llegada} key={piso.id} piso={piso} select={select} onSelect={onSelect} onBack={onBack} onExit={onExit} onOpenBook={onOpenBook} onRegister={onRegister} libroAntes={libroAntes} onOpenLibrary={onOpenLibrary} onAddBook={onAddBook} home={home} onEdificio={onEdificio} />
      ) : (
        <>
          <div className="ed-bar plab-bar">
            <button type="button" className="px-btn" onClick={onClose}>
              <ArrowLeft aria-hidden="true" /> Salir
            </button>
            <h2 className="px-sr">El edificio del puerto</h2>
          </div>
          <Portal onOpen={onOpen} onPress={prepare} doorRef={lastDoor} />
        </>
      )}
    </PanelShell>
  );
}
