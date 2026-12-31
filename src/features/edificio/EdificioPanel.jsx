// «El edificio del puerto» (1.63, SPEC §63), abierto desde la tablet del Salón Social. El portal enseña las seis
// puertas de tu edificio (el servidor te reparte al azar la primera vez), tu buzón con lo que te dejan tus vecinos, tu
// piso (se decora y se guarda solo) y el de cada vecino (se mira, se firma su libro y se le regala). Hace falta la
// comunidad activada. Se carga bajo demanda: nada de esto pesa en la habitación.
import { useLibrary } from '../../state/useLibrary';
import { estadoBalcon, descripcionBalcon } from './balcon338';
import { useEstacion } from '../pisoLab/useEstacion';
import { X } from 'lucide-react';
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ReaderAvatar } from '../../components/avatars/ReaderAvatar';
import { escucharMudanza } from './vivirCon';
import { PanelShell } from '../../components/panels/PanelShell';
import { dayKey } from '../../domain/dates';
import { useCommunity } from '../social/hooks/useCommunity';
import { correoLeido, lineaPorRestaurar, lineasCorreo, lineasRestaurados, marcarCorreo } from './correo';
import { adoptMyPiso } from './myPiso';
import { companeroVisible } from './catalog';
import './edificio.css';
import { mountCalleView } from './calleView';
import { installPixelVars } from './pixelUi';
import { todayKey } from './dailyMissions';
import { almacenAmigos, salaCitas, doorLabel, escucharMesas, firmar, loadCasino, loadEdificio, loadInventario, loadSocial, localAvatar, regalar } from './service';
import { UNIRSE_KEY } from './invitaciones';
import { VecinoMesa } from './VecinoMesa';
import { mesasQueEsperan } from './hotel/veintiuna';
import { cargarFachada, cargarPorRestaurar, cargarRestaurados } from './cafe/cafeService';
import { PantallaCarga } from '../../ui/PantallaCarga';
import { SinTresD } from './SinTresD';
import { mensajeLlegada } from './llegada';
import { Libo } from '../libo/LiboRincon';
import { useAtras } from '../../hooks/useAtras';
import { Telefonillo } from './Telefonillo';
import { Button, SceneBackButton } from '../../components/ui';
import { BotonMapa } from '../mapa/BotonMapa';
import { dondeEstoy } from '../mapa/lugares';
// La visita en primera persona trae Three.js: solo se descarga si se entra
const GranHotel = lazy(() => import('./hotel/GranHotel').then(m => ({ default: m.GranHotel })));
const Cafe = lazy(() => import('./cafe/Cafe').then(m => ({ default: m.Cafe })));
const VisitaPiso = lazy(() => import('../pisoLab/VisitaPiso'));
const VisitaCafe = lazy(() => import('./cafe/VisitaCafe'));

/** La tienda del bajo se abre como un «piso» más del portal (1.67, §67). */
const TIENDA_ID = 'tienda';
/** El Gran Hotel, adonde lleva la limusina (1.74, §74), también se abre como un «piso» más (Atrás vuelve al portal). */
const HOTEL_ID = 'hotel';

// Cada cuánto se mira si te espera una mesa para dos del casino, estés donde estés del edificio (1.81)
const AVISO_MS = 20000;
const fechaCorta = (dia) => dia.split('-').reverse().slice(0, 2).join('/');
const nombreMesa = (m) => m.amigo?.alias ?? 'Tu amigo';
const avisoMesa = (m) => (m.estado === 'invitada' ? `${nombreMesa(m)} te invita a la mesa para dos del casino.` : `Te toca en la mesa para dos con ${nombreMesa(m)}.`);
// Lo del buzón que ya has leído (1.78): en correo.js, que también usa Libo
const readMail = correoLeido;
const markMail = marcarCorreo;

// 1.151: el telefonillo lleva un brillo hasta que lo abres por primera vez en este dispositivo
const TELEFONILLO_KEY = 'bookshelf:telefonillo';
const telefonilloVisto = () => {
  try {
    return localStorage.getItem(TELEFONILLO_KEY) === '1';
  } catch {
    return true;
  }
};
const verTelefonillo = () => {
  try {
    localStorage.setItem(TELEFONILLO_KEY, '1');
  } catch {
    // Sin almacenamiento, el brillo vuelve la próxima vez
  }
};

/** La calle del edificio en 3D (calleView.js, fuera de React; sin WebGL, la fachada 2D); cada piso ocupado es un botón. */
function Facade({ vecinos, plantas = 3, onOpenPiso, onOpenMiPiso = null, onTelefonillo = null, shopBadge, mail = null, userId = '', cafe = null }) {
  const ref = useRef(null);
  const { estacion } = useEstacion();
  const { state: { books, progress: { readingLog } } } = useLibrary();
  const [hoy, setHoy] = useState(dayKey);
  useEffect(() => {
    let timer;
    function cambiarDia() {
      clearTimeout(timer);
      const ahora = new Date();
      setHoy(dayKey(ahora));
      const siguiente = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
      timer = setTimeout(cambiarDia, siguiente - ahora + 100);
    }
    cambiarDia();
    document.addEventListener('visibilitychange', cambiarDia);
    window.addEventListener('pageshow', cambiarDia);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', cambiarDia);
      window.removeEventListener('pageshow', cambiarDia);
    };
  }, []);
  const balcon = useMemo(() => estadoBalcon(books, readingLog, hoy), [books, readingLog, hoy]);
  // La fecha y las metas pertenecen al balcón, no a la geometría del edificio.
  const entradaActual = useRef(null);
  useEffect(() => {
    const entrada = entradaActual.current;
    if (!entrada || (entrada.hoy === hoy && entrada.balcon === balcon)) return;
    entrada.hoy = hoy;
    entrada.balcon = balcon;
    entrada.descripcion = descripcionBalcon[balcon];
    entrada.pintar?.();
    ref.current?.querySelector('.ed-window--mine')?.setAttribute('aria-description', descripcionBalcon[balcon]);
  }, [hoy, balcon]);
  const open = useRef(onOpenPiso);
  const tel = useRef(onTelefonillo);
  const mio = useRef(onOpenMiPiso);
  useEffect(() => {
    open.current = onOpenPiso;
    tel.current = onTelefonillo;
    mio.current = onOpenMiPiso;
  }, [onOpenPiso, onTelefonillo, onOpenMiPiso]);
  useEffect(() => {
    const me = vecinos.find((v) => v.yo);
    entradaActual.current = me ? { uid: userId, hoy, balcon } : null;
    const view = mountCalleView(ref.current, {
      estacion,
      balcon: me ? balcon : null,
      entrada: entradaActual.current,
      // 1.152: el edificio, de 3 a 5 plantas
      plantas,
      flats: vecinos.map((v) => ({
        puerta: v.puerta,
        room: v.room,
        mine: v.yo,
        descripcion: v.yo ? descripcionBalcon[balcon] : null,
        name: v.yo ? 'Tu piso' : v.alias,
        label: v.yo ? `Entrar en tu piso, ${doorLabel(v.puerta)}` : `Llamar y entrar en el piso de ${v.alias}, ${doorLabel(v.puerta)}`,
        // 1.240 (punto 9): tu ventana lleva a tu piso 3D; la vista isométrica de tu piso ya no está fuera de Decorar
        onOpen: (regreso) => (v.yo ? mio.current?.(regreso) : open.current(v.user_id)),
      })),
      // Sin la migración de la tienda (o sin inventario aún), el escaparate es solo dibujo
      onOpenShop: shopBadge == null ? null : () => open.current(TIENDA_ID),
      shopBadge: shopBadge ?? '',
      mail: mail && { lines: mail, read: readMail(userId), onRead: (lines) => markMail(userId, lines) },
      onOpenLimo: () => open.current(HOTEL_ID),
      // 1.151: el telefonillo del portal (Telefonillo.jsx)
      onOpenTelefonillo: () => {
        verTelefonillo();
        tel.current?.();
      },
      telefonilloNuevo: !telefonilloVisto(),
      // Tu personaje (y el legendario que te sigue), que van andando hasta la tienda o la limusina (1.78)
      walker: me ? { avatar: me.personaje ?? localAvatar(userId), companion: companeroVisible(me.companero) } : null,
      // 1.123: tu café visto desde la calle (la terraza y el escaparate, desde el nivel 5)
      cafe,
    });
    return () => { entradaActual.current = null; view.destroy(); };
    // El correo llega como lista nueva en cada render: se compara por su texto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vecinos, plantas, estacion, shopBadge, mail?.join('|'), userId, cafe]);
  return <div ref={ref} className="ed-facade-mount" />;
}

/**
 * 1.134 · `sala`, `mueble` y `desde`: llegar desde el ordenador del piso directamente a una sala del hotel (hoy, 'lonja': el
 * almacén, delante de `mueble`), sin el viaje; con `desde` 'ordenador', la barra dice «Al ordenador» y vuelve allí.
 * 1.158 · También 'casino' (desde «Lo de hoy» de Libo): directamente en el casino del sótano.
 */
export function EdificioPanel({ pisoId = null, sala = null, mueble = null, desde = null, soundOn = false, onOpenPiso, onOpenMiPiso = null, onClose, onOpenProfile, onOpenMissions: _onOpenMissions = null, onEncargo, timer: reloj = null, askPages = false, onPagesDone, onOpenCalendar }) {
  const community = useCommunity({ autoload: true });
  // El edificio no pone música propia (Fase 1, decisión de Francisco): sigue la que tengas elegida en Sonido
  const ready = community.status === 'ready' && community.member;
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  // 1.151: el telefonillo abierto, y lo que dice al mudarte (con la llave o al irte)
  const [telefonillo, setTelefonillo] = useState(false);
  // 1.250: una mudanza (la tuya o la de un amigo) se ve al momento en la fachada
  useEffect(() => escucharMudanza(() => setAttempt((n) => n + 1)), []);
  const [mudanza, setMudanza] = useState('');
  // Mis copias de cada mueble (1.66, §66); null: sin la migración del inventario, todo libre como antes
  const [inventory, setInventory] = useState(null);
  // Dentro del hotel, la sala en la que estás (1.75): null es la fachada; el «Volver» de la barra sale a la calle
  // 1.243 · También la sala de lectura ('cafe'), desde la invitación de un amigo en tu piso
  const [hotelRoom, setHotelRoom] = useState(() => (pisoId === HOTEL_ID && sala === 'recepcion' ? 'vestibulo' : pisoId === HOTEL_ID && (sala === 'lonja' || sala === 'casino' || sala === 'cafe') ? sala : null));
  // Desde el ordenador (1.134): el almacén con ese mueble delante, y la barra vuelve al ordenador
  const delOrdenador = desde === 'ordenador' && pisoId === HOTEL_ID && sala === 'lonja';
  // 1.158 · Desde «Lo de hoy» de Libo, directamente en el casino: Atrás y la barra vuelven a tu piso, como el almacén al ordenador
  const deLibo = pisoId === HOTEL_ID && (sala === 'casino' || sala === 'cafe') && desde !== 'mapa';
  const directo = (sala === 'recepcion' && hotelRoom === 'vestibulo') || (delOrdenador && hotelRoom === 'lonja') || (deLibo && hotelRoom === sala);
  const [hotelDir, setHotelDir] = useState(false);
  // 1.155: la visita a un vecino es siempre en 3D; true si este móvil no ha podido dibujarla
  const [visitaSin3d, setVisitaSin3d] = useState(false);
  const [wasHotel, setWasHotel] = useState(false);
  // Vecinos (1.71): libro de visitas, «me gusta» y regalos de cada piso abierto; null sin la migración
  const [socialOf, setSocialOf] = useState({});
  const [day] = useState(todayKey);

  // Marcos de píxel para la mesa del vecino y el buzón (los mismos que los controles del piso)
  useEffect(() => installPixelVars(), []);

  useEffect(() => {
    if (!ready) return undefined;
    let alive = true;
    loadEdificio()
      .then((d) => {
        if (!alive) return;
        // La primera vez, tu piso empieza con unos pocos muebles (y se guarda ya). Si lo acabas de cambiar en la
        // habitación de inicio, esa versión (myPiso.js): su guardado puede ir aún de camino
        setData(adoptMyPiso(community.userId, d));
        // Si no llega, la balda ofrece todo y el servidor sigue siendo quien decide al guardar
        return loadInventario().then((inv) => alive && setInventory(inv), () => {});
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [ready, community.userId, attempt]);

  const inShop = pisoId === TIENDA_ID;
  // 1.141: el café de otro lector que visitas desde el ranking ({ userId, alias, cafe }); al volver, a tu café
  const [cafeVisita, setCafeVisita] = useState(null);
  useEffect(() => {
    if (!inShop) setCafeVisita(null);
  }, [inShop]);
  // 1.123 (bloque 4b): tu café visto desde la calle; se vuelve a pedir al salir del café (puede haber subido de nivel o
  // cambiado el escaparate). Sin la migración o sin café, null: la fachada de siempre
  const [fachadaCafe, setFachadaCafe] = useState(null);
  const [restaurados, setRestaurados] = useState([]);
  const [porRestaurar, setPorRestaurar] = useState(null);
  useEffect(() => {
    if (inShop) return undefined;
    let vivo = true;
    cargarFachada().then((c) => {
      if (!vivo) return;
      // Solo cambia la calle si cambia lo que se ve
      setFachadaCafe((antes) => (JSON.stringify(antes) === JSON.stringify(c) ? antes : c));
    });
    // 1.229: tus libros que un amigo te ha devuelto restaurados, también al buzón (sin la migración, nada)
    cargarRestaurados().then(
      (r) => vivo && setRestaurados(r ?? []),
      () => {},
    );
    cargarPorRestaurar().then(
      (e) => vivo && setPorRestaurar(e),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, [inShop]);
  const inHotel = pisoId === HOTEL_ID;
  // Libo, bloque 4 (hooks/useAtras.js): Atrás del móvil cierra lo último abierto dentro del edificio (una sala del
  // hotel, el café de otro lector, el directorio del hotel) igual que el botón de volver de la barra, antes de salir de la escena.
  // Desde el ordenador, la Lonja vuelve al ordenador con el Atrás de siempre
  useAtras(Boolean((inHotel && hotelRoom && !directo) || (inShop && cafeVisita)), () => {
    if (inHotel && hotelRoom) setHotelRoom(null);
    else if (inShop && cafeVisita) setCafeVisita(null);
  });
  useAtras(inHotel && hotelDir, () => setHotelDir(false));
  useAtras(telefonillo, () => setTelefonillo(false));
  const open = pisoId && !inShop && !inHotel ? (data?.vecinos.find((v) => v.user_id === pisoId) ?? null) : null;
  const me = data?.vecinos.find((v) => v.yo) ?? null;
  const mine = open?.yo;
  // 1.240 (punto 9 del encargo del 9-12-2026): tu piso ya no se abre aquí en la vista isométrica; quien llegue a él (un enlace o
  // un historial de antes) va a tu piso 3D
  useEffect(() => {
    if (mine) onOpenMiPiso?.();
  }, [mine, onOpenMiPiso]);
  // Dentro de un piso, la melodía baja; en la fachada y en la tienda, a su volumen
  // Las mesas para dos que te esperan avisan estés donde estés, menos dentro del propio casino
  const enCasino = inHotel && hotelRoom === 'casino';
  const [mesas, setMesas] = useState([]);
  const [avisosVistos, setAvisosVistos] = useState(() => new Set());
  // El toque de un amigo llega al momento; la consulta periódica queda por si falla
  const mirarMesas = useRef(null);
  useEffect(() => (ready ? escucharMesas(() => mirarMesas.current?.()) : undefined), [ready]);
  useEffect(() => {
    if (!ready || enCasino) return undefined;
    let alive = true;
    const mirar = () => {
      if (document.hidden) return;
      loadCasino(dayKey()).then(
        (c) => alive && setMesas(c?.mesas ?? []),
        () => {},
      );
    };
    mirarMesas.current = mirar;
    mirar();
    const t = setInterval(mirar, AVISO_MS);
    document.addEventListener('visibilitychange', mirar);
    return () => {
      alive = false;
      mirarMesas.current = null;
      clearInterval(t);
      document.removeEventListener('visibilitychange', mirar);
    };
  }, [ready, enCasino]);
  // 1.99 (§99): la invitación a recorrer el almacén con un amigo también avisa estés donde estés, menos dentro del almacén
  const enAlmacen = inHotel && hotelRoom === 'lonja';
  const [visitas, setVisitas] = useState([]);
  useEffect(() => {
    if (!ready || enAlmacen) return undefined;
    let alive = true;
    let parado = false;
    const mirar = () => {
      if (document.hidden || parado) return;
      almacenAmigos().then(
        (a) => {
          if (!alive) return;
          // Sin la migración del almacén no hay nada que mirar: se deja de preguntar
          if (a === null) parado = true;
          setVisitas((a?.invitaciones ?? []).filter((x) => x.estado === 'invitada'));
        },
        () => {},
      );
    };
    mirar();
    const t = setInterval(mirar, AVISO_MS);
    document.addEventListener('visibilitychange', mirar);
    return () => {
      alive = false;
      clearInterval(t);
      document.removeEventListener('visibilitychange', mirar);
    };
  }, [ready, enAlmacen]);
  // 1.117 (§117): la cita de lectura de un amigo avisa estés donde estés, menos dentro de la sala de lectura
  const enSala = inHotel && hotelRoom === 'cafe';
  const [citas, setCitas] = useState([]);
  useEffect(() => {
    if (!ready || enSala) return undefined;
    let alive = true;
    let parado = false;
    const mirar = () => {
      if (document.hidden || parado) return;
      salaCitas().then(
        (r) => {
          if (!alive) return;
          // Sin la migración de las citas no hay nada que mirar: se deja de preguntar
          if (r === null) parado = true;
          setCitas((r?.invitaciones ?? []).map((c) => ({ ...c, dentro: Math.max(0, Math.round((c.empieza - r.ahora) / 60000)) })));
        },
        () => {},
      );
    };
    mirar();
    const t = setInterval(mirar, AVISO_MS);
    document.addEventListener('visibilitychange', mirar);
    return () => {
      alive = false;
      clearInterval(t);
      document.removeEventListener('visibilitychange', mirar);
    };
  }, [ready, enSala]);
  const avisoDe = (m) => `${m.id}:${m.estado}`;
  const avisoMesaPendiente = enCasino ? null : (mesasQueEsperan(mesas).find((m) => !avisosVistos.has(avisoDe(m))) ?? null);
  const visita = avisoMesaPendiente || enAlmacen ? null : (visitas.find((v) => !avisosVistos.has(`almacen:${v.sala}`)) ?? null);
  const cita = avisoMesaPendiente || visita || enSala ? null : (citas.find((c) => !avisosVistos.has(`sala:${c.cita}`)) ?? null);
  const aviso =
    avisoMesaPendiente ??
    (visita
      ? { almacen: true, sala: visita.sala, amigo: { alias: visita.alias, avatar_id: visita.avatar_id } }
      : cita
        ? { lectura: true, cita: cita.cita, dentro: cita.dentro, minutos: cita.minutos, amigo: { alias: cita.alias, avatar_id: cita.avatar_id } }
        : null);
  const textoAviso = (a) => {
    if (a.almacen) return `${nombreMesa(a)} te invita a recorrer el almacén de muebles.`;
    if (a.lectura) return `${nombreMesa(a)} te invita a leer juntos en la sala de lectura ${a.dentro > 0 ? `dentro de ${a.dentro} min` : 'ahora'} (${a.minutos} min).`;
    return avisoMesa(a);
  };
  const claveAviso = (a) => (a.almacen ? `almacen:${a.sala}` : a.lectura ? `sala:${a.cita}` : avisoDe(a));
  const irALaSala = () => {
    setHotelRoom('cafe');
    if (!inHotel) onOpenPiso(HOTEL_ID);
  };
  const irAlAlmacen = (sala) => {
    try {
      sessionStorage.setItem(UNIRSE_KEY, sala);
    } catch {
      /* sin almacenamiento: se entra igualmente y se acepta desde «Con un amigo» */
    }
    setHotelRoom('lonja');
    if (!inHotel) onOpenPiso(HOTEL_ID);
  };
  const irAlCasino = () => {
    setHotelRoom('casino');
    if (!inHotel) onOpenPiso(HOTEL_ID);
  };
  // Al salir del hotel se olvida la sala: la próxima vez se llega otra vez a la fachada
  if (wasHotel !== inHotel) {
    setWasHotel(inHotel);
    if (!inHotel) {
      setHotelRoom(null);
      setHotelDir(false);
    }
  }

  // Lo social del piso abierto (o el tuyo, en el portal, para tu buzón)
  const socialId = open ? open.user_id : !pisoId && me ? me.user_id : null;
  useEffect(() => {
    if (!socialId) return undefined;
    let alive = true;
    loadSocial(socialId).then(
      (sx) => alive && setSocialOf((m) => ({ ...m, [socialId]: sx })),
      () => alive && setSocialOf((m) => ({ ...m, [socialId]: null })),
    );
    return () => {
      alive = false;
    };
  }, [socialId]);
  const social = socialId ? socialOf[socialId] : undefined;
  const setSocial = (id, sx) => setSocialOf((m) => ({ ...m, [id]: sx }));
  const onFirmar = async (frase) => setSocial(open.user_id, await firmar(open.user_id, frase));
  const onRegalar = async (mueble, acabado) => setInventory(await regalar(open.user_id, mueble, acabado));

  let body;
  if (community.status === 'signed-out' || community.status === 'off') {
    body = <p className="ed-note">Inicia sesión en «Tu cuenta» para tener un piso en el edificio.</p>;
  } else if (community.status === 'unavailable' || community.status === 'error') {
    body = <p className="ed-note">{community.error || 'La comunidad no está disponible ahora mismo.'}</p>;
  } else if (community.status !== 'ready') {
    body = <PantallaCarga mensaje={mensajeLlegada(pisoId, sala)} />;
  } else if (!community.member) {
    body = (
      <div className="ed-note">
        <p>El edificio es para quien tiene la comunidad activada: tus vecinos verán tu piso y tu alias.</p>
        <button type="button" className="ed-btn ed-btn--primary" onClick={onOpenProfile}>
          Activar la comunidad en mi perfil
        </button>
      </div>
    );
  } else if (error) {
    body = (
      <div className="ed-note" role="alert">
        <p>{error}</p>
        <button type="button" className="ed-btn" onClick={() => (setError(''), setAttempt((n) => n + 1))}>
          Reintentar
        </button>
      </div>
    );
  } else if (!data) {
    body = <PantallaCarga mensaje={mensajeLlegada(pisoId, sala)} />;
  } else if (inHotel) {
    body = <GranHotel carta={sala === 'recepcion'} alias={community.profile?.alias} onEncargo={onEncargo} room={hotelRoom} onRoom={setHotelRoom} directory={hotelDir} onDirectory={setHotelDir} soundOn={soundOn} timer={reloj} askPages={askPages} onPagesDone={onPagesDone} onOpenCalendar={onOpenCalendar} onInventory={setInventory} destino={delOrdenador ? mueble : null} sinViaje={desde === 'mapa'} />;
  } else if (inShop) {
    // 1.119 (docs/qa/cafe-libreria.md, bloque 1): el bajo en traspaso, que será tu café-librería. Sobres, muebles y
    // reciclar ya no se ven aquí (la tienda isométrica, Tienda.jsx, se retiró en la 1.155; el servidor y tus datos no cambian)
    body = cafeVisita ? (
      <Suspense fallback={<PantallaCarga mensaje={`Entrando en ${cafeVisita.cafe}…`} />}>
        <VisitaCafe key={cafeVisita.userId} visita={cafeVisita} soundOn={soundOn} />
      </Suspense>
    ) : (
      <Cafe inventario={inventory} layoutPiso={me?.room ?? null} soundOn={soundOn} onVisitar={setCafeVisita} userId={community.userId} abrir={sala === 'taller' ? 'taller' : null} salida={{ texto: directo ? (deLibo ? 'A tu piso' : 'Al ordenador') : 'Al edificio', ir: onClose }} />
    );
  } else if (pisoId && !open) {
    body = <p className="ed-note">Este piso ya no está en tu edificio.</p>;
  } else if (open && mine) {
    body = <PantallaCarga mensaje="Abriendo tu piso…" />;
  } else if (open) {
    // 1.164 (Francisco, 28-11-2026: «hay demasiados menús que afean la experiencia»; docs/qa/comunidad-visita.md, bloque 2): su
    // piso a pantalla completa, sin cabecera ni mesa debajo. La franja de arriba lleva volver y su nombre (ed-bar); el regalo y
    // el post-it están en la habitación, junto a la puerta (VisitaPiso.jsx). Sin 3D, el aviso y la mesa de siempre debajo
    const regalo = { social: social ?? null, inventory, myRoom: me?.room ?? null, myId: community.userId, today: day, onFirmar, onRegalar };
    body = (
      <div className="ed-visita">
        {!open.room ? (
          <p className="ed-note">Aún no ha decorado su piso.</p>
        ) : visitaSin3d ? (
          <>
            <SinTresD sala={`el piso de ${open.alias ?? 'tu vecino'}`} />
            <VecinoMesa vecino={open} social={social ?? null} inventory={inventory} myRoom={me?.room ?? null} myId={community.userId} today={day} onFirmar={onFirmar} onRegalar={onRegalar} />
          </>
        ) : (
          <Suspense fallback={<PantallaCarga mensaje={`Entrando en el piso de ${open.alias ?? 'tu vecino'}…`} />}>
            <VisitaPiso key={open.user_id} vecino={open} edificio={data.edificio} onVolver={onClose} onSin3d={() => setVisitaSin3d(true)} regalo={regalo} />
          </Suspense>
        )}
      </div>
    );
  } else {
    // El correo del buzón dibujado en la fachada (1.73: sin la tarjeta «Tu buzón» ni el título, a petición de Francisco)
    const mail = [
      ...lineasCorreo(social),
      ...lineaPorRestaurar(porRestaurar),
      ...lineasRestaurados(restaurados),
      // Con su fecha: el buzón recuerda lo leído por su texto, y mañana puede ser otra mesa con la misma persona
      ...mesasQueEsperan(mesas).map((m) => `${avisoMesa(m)} (${fechaCorta(m.dia)})`),
      ...mesas.filter((m) => m.estado === 'cerrada').map((m) => `Ha terminado la mesa para dos con ${nombreMesa(m)}: mira el resultado en el casino. (${fechaCorta(m.dia)})`),
    ];
    // El portal (1.65): el edificio de borde a borde; el nombre queda para los lectores de pantalla
    body = (
      <div className="ed-portal ed-portal--3d">
        <h2 className="px-sr" id="ed-title">
          El edificio del puerto. Tu puerta: {doorLabel(data.puerta)}.
        </h2>
        <Facade
          vecinos={data.vecinos}
          plantas={data.plantas}
          onOpenPiso={onOpenPiso}
          onOpenMiPiso={onOpenMiPiso}
          onTelefonillo={() => setTelefonillo(true)}
          shopBadge={fachadaCafe?.inaugurado && fachadaCafe.nombre ? fachadaCafe.nombre : 'Se traspasa'}
          mail={mail}
          userId={community.userId}
          cafe={fachadaCafe}
        />
        {telefonillo && (
          <Telefonillo
            vecinos={data.vecinos}
            plantas={data.plantas}
            libres={data.libres}
            onClose={() => setTelefonillo(false)}
            onLlamar={(uid) => {
              setTelefonillo(false);
              if (uid === me?.user_id) onOpenMiPiso?.();
              else onOpenPiso(uid);
            }}
            onMudado={(texto) => {
              setTelefonillo(false);
              setMudanza(texto);
              setAttempt((n) => n + 1);
            }}
          />
        )}
        {mudanza && (
          <div className="ed-tel-hecho" role="status">
            <p>{mudanza}</p>
            <button type="button" className="ed-tel__mini" onClick={() => setMudanza('')}>
              Entendido
            </button>
          </div>
        )}
      </div>
    );
  }

  // Libo (docs/qa/libo.md, bloque 2): en su esquina de cada escena y, la primera vez, la guía de ese sitio. Se aparta de lo
  // que tiene sus propios controles: las salas del hotel, la ficha o la visita de un piso, el armario y, en el café, todo lo
  // que no sea la sala con Pilar (eso lo resuelve libo.css)
  let libo = null;
  if (community.status === 'signed-out' || community.status === 'off') libo = { lugar: 'signed-out' };
  else if (community.status === 'ready' && !community.member) libo = { lugar: 'no-member' };
  else if (ready && data && !error) {
    if (inHotel) libo = hotelRoom ? null : { lugar: 'hotel', capitulo: 'hotel', espera: '.gh-zone', respiro: 1500 };
    else if (inShop) libo = cafeVisita ? { lugar: 'otro', variante: 'arriba' } : { lugar: 'cafe', capitulo: 'cafe', espera: '.cf3[data-ready="true"] .cf3-franja', respiro: 1200, variante: 'arriba' };
    else if (open) libo = null;
    // 1.154: con el telefonillo abierto, su capítulo (arriba, por encima de su velo)
    else if (!pisoId && telefonillo) libo = { lugar: 'telefonillo', capitulo: 'telefonillo', espera: '.ed-tel__placa[data-vista="inicio"] .ed-tel__botones', respiro: 500, variante: 'arriba' };
    else if (!pisoId) libo = { lugar: 'edificio', capitulo: 'edificio', espera: '.ed-facade:not(.is-arriving) .ed-window--mine', respiro: 900 };
  }

  // Design System, Fase 2: en la calle, el hotel (y sus salas) y el café, la barra es el HUD: sin fondo, encima de la escena, con
  // volver a la izquierda y lo demás a la derecha, a 12 px de la zona segura (edificio.css, «El HUD de las escenas»)
  const hud = !error && Boolean(data) && (inHotel || inShop || !pisoId);
  // 1.188 · El mapa de Libotown, al lado de volver
  const conMapa = Boolean(ready) && Boolean(data) && !error;
  const dondeMapa = dondeEstoy({ panel: { type: 'edificio', id: pisoId ?? undefined } }, { salaHotel: hotelRoom, cafeAjeno: Boolean(cafeVisita) });
  return (
    <PanelShell onClose={onClose} label={inHotel ? 'El Gran Hotel del Puerto' : inShop ? (cafeVisita ? `${cafeVisita.cafe}, el café de ${cafeVisita.alias}` : 'El café-librería del bajo') : pisoId && open ? (mine ? 'Tu piso' : `Piso de ${open.alias}`) : 'El edificio del puerto'} variant="edificio">
      <div className={hud ? 'ed-bar ed-hud' : 'ed-bar'}>
        {/* Design System, Fase 2 (docs/DESIGN_SYSTEM.md): volver, siempre el mismo botón arriba a la izquierda. En la calle
            (el portal) vuelve a tu piso; antes era una cruz */}
        {pisoId ? (
          <SceneBackButton enEsquina={false} className="ed-bar__back" onClick={directo ? onClose : inHotel && hotelRoom ? () => setHotelRoom(null) : inShop && cafeVisita ? () => setCafeVisita(null) : onClose}>
            {/* 1.191 (bloque 5 de docs/qa/app-intuitiva.md): dice el sitio al que vuelves, y un sitio se llama siempre igual: al
                portal de tu edificio, «Al edificio» (como desde tu piso); de una sala del hotel, «Al Gran Hotel» (como su placa) */}
            {directo ? (deLibo || sala === 'recepcion' ? 'A tu piso' : 'Al ordenador') : inHotel ? (hotelRoom ? 'Al Gran Hotel' : 'Al edificio') : inShop && cafeVisita ? 'A tu café' : 'Al edificio'}
          </SceneBackButton>
        ) : (
          <SceneBackButton enEsquina={false} className="ed-bar__close" onClick={onClose}>
            A tu piso
          </SceneBackButton>
        )}
        {conMapa && <BotonMapa donde={dondeMapa} className="ed-bar__mapa" />}
        {/* En la fachada del hotel, el Directorio de las plantas (1.77) */}
        {inHotel && !hotelRoom && (
          <Button variant="secondary" className="ed-bar__dir" aria-expanded={hotelDir} onClick={() => setHotelDir((d) => !d)}>
            Directorio
          </Button>
        )}
        {/* 1.164: en casa de un vecino, solo su nombre (su piso siempre se visita por dentro) */}
        {pisoId && open && !mine && !inHotel && !inShop && (
          <p className="ed-bar__quien">
            <ReaderAvatar userId={open.user_id} avatarId={open.avatar_id} alias={open.alias ?? ''} size="list" decorative />
            <b>{open.alias ?? 'Tu vecino'}</b>
            <span>{doorLabel(open.puerta)}</span>
          </p>
        )}
      </div>
      {aviso && (
        <div className="ed-aviso" role="status">
          <ReaderAvatar userId={aviso.amigo?.uid} avatarId={aviso.amigo?.avatar_id} alias={nombreMesa(aviso)} size="list" decorative />
          <p>{textoAviso(aviso)}</p>
          <button type="button" className="px-btn" onClick={aviso.almacen ? () => irAlAlmacen(aviso.sala) : aviso.lectura ? irALaSala : irAlCasino}>
            {aviso.almacen ? 'Ir al almacén' : aviso.lectura ? 'Ir a la sala' : 'Ir al casino'}
          </button>
          <button type="button" className="ed-aviso__no" aria-label="Ahora no" onClick={() => setAvisosVistos((v) => new Set(v).add(claveAviso(aviso)))}>
            <X aria-hidden="true" />
          </button>
        </div>
      )}
      <Suspense fallback={<PantallaCarga mensaje={mensajeLlegada(pisoId, sala)} />}>{body}</Suspense>
      {libo && <Libo key={libo.lugar} variante="esquina" {...libo} />}
    </PanelShell>
  );
}
