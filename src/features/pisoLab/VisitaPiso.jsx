// La visita en primera persona a otro piso (1.89, SPEC §89). Es la misma habitación 3D, con el piso real de quien vive ahí tal
// como llega del portal. Quien visita y quien vive son dos cuentas distintas: aquí no entra nada de tu biblioteca ni de tu
// piso, no hay Registrar ni Decorar y no se guarda nada. Los libros son solo los que esa persona comparte (`sharedBooks`, con
// los permisos de su rincón); sin libros compartidos, su estantería se ve vacía, nunca rellena con otros.
// 1.164 (Francisco, 28-11-2026: «hay demasiados menús que afean la experiencia. Querría que se viese su piso y que estuviesen
// las opciones bien integradas y orgánicas de dejar un regalo y un post it»; docs/qa/comunidad-visita.md, bloque 2): la
// habitación ocupa la pantalla y todo se toca en ella. Su estantería abre su biblioteca; el libro de su mesa dice qué lee; el
// tablón, sus notas; la puerta, volver. Junto a la puerta, una caja de regalo con lazo (en el suelo) y un post-it en blanco
// (en el marco) abren una nota de papel pequeña, nunca una hoja que tape la habitación. Fuera la tarjeta de datos, los grupos
// de baldas, «Ver de noche» y el botón del tablón.
// 1.182 (Francisco, 30-11-2026: «las opciones de post-it y regalo tienen que ser opciones reales no ser imágenes pegadas en sus
// habitaciones. Además querría algo más de mimo en cómo se visualizan los menús de dejarle una nota o dibujo»; «Sí, así» a la
// maqueta): fuera la caja y el post-it de la escena. Abajo, una barra con «Un regalo», «Una nota» (o «Firmar», sin el tablón) y
// «Tablón», que dicen lo que ya has dejado hoy; el regalo y la nota se abren en una hoja de papel desde abajo (RegaloVisita.jsx y
// el aspecto «visita» de los formularios del tablón).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCommunity } from '../social/hooks/useCommunity';
import { useReaderCorner } from '../social/hooks/useReaderCorner';
import { VisitBookSheet } from '../social/components/VisitBookSheet';
import { ReviewCard } from '../reviews/ReadersPanel';
import { emptyLibraryMemory, PisoLibrary } from './PisoLibrary';
import { currentTitle, sharedBooks } from '../social/visit';
import { ROOM_LIMIT } from './roomSelection';
import { Interior } from './PisoLabPanel';
import { shelfRows } from './shelfLayout';
import { pisoFrom, withDoorAndComputer } from './useMyPiso';
import { cargarExpuestos } from './expuestos';
import { loadVisit } from '../tablon/service';
import { drawBoard } from '../tablon/drawBoard';
import TablonVisita, { DibujoForm, PostItForm } from '../tablon/TablonVisita';
import { VecinoMesa } from '../edificio/VecinoMesa';
import { regaloHechoHoy } from '../edificio/regaloDiario';
import { PortIcon } from '../../ui/PortIcon';
import { FilterBar, ModalCabecera } from '../../components/ui';
import { RegaloVisita } from './RegaloVisita';
import './visitaHojas.css';
import { FACADE_HORA } from '../edificio/facade';
import { useAtras } from '../../hooks/useAtras';
import { cumplirMision } from '../edificio/misionesDia';
import { fasesDePiezas, verVitrinaDe } from '../edificio/vitrinaMiniaturas';
import { fasesDeSeries, verGaleriaDe } from '../edificio/galeriaMuseo';
import { cargarVisitaCasa, loadPisoVisita } from '../edificio/service';
import { PantallaCarga } from '../../ui/PantallaCarga';
import { VitrinaVista } from './VitrinaVista';
import { MiniaturaEscena } from './MiniaturaEscena';

const VACIA = { cover: null, rows: [[], [], []], hidden: [], placed: 0 };
const nada = () => {};
const SIN_COLOCAR = new Set();
/**
 * `regalo`: `{ social, inventory, myRoom, myId, today, onFirmar, onRegalar }`, lo mismo que la mesa del vecino (VecinoMesa.jsx);
 * desde la 1.166 también desde la Comunidad a un amigo (`amigo: true`, sin libro de visitas). Null si no se le puede regalar.
 */
export default function VisitaPiso({ vecino, edificio, onVolver, onSin3d, regalo = null }) {
  const community = useCommunity();
  const corner = useReaderCorner(vecino.user_id, community);
  // 1.171: visitar el piso de otro lector es una misión del día
  useEffect(() => {
    if (vecino.user_id && vecino.user_id !== community.userId) cumplirMision('visita');
  }, [vecino.user_id, community.userId]);
  const yawMemory = useRef(0);
  const [biblioteca, setBiblioteca] = useState(false);
  const [ficha, setFicha] = useState(null);
  const memoriaLista = useRef({ ...emptyLibraryMemory(), order: 'shared' });
  const [tablon, setTablon] = useState(false);
  const [visitaTablon, setVisitaTablon] = useState(null);
  const [listo3d, setListo3d] = useState(false);
  const [expuestos, setExpuestos] = useState([]);
  // La nota de papel que se abre al tocar algo: 'regalo', 'postit', 'lectura' o 'estanteria'
  const [nota, setNota] = useState(null);
  const [dibujo, setDibujo] = useState(false);
  const [regalado, setRegalado] = useState(() => Boolean(regalo && regaloHechoHoy(regalo.myId)));
  const apiRef = useRef(null);
  const ultimoObjeto = useRef(null);
  // Solo en desarrollo: al salir, las pruebas vuelven a ver tu habitación, que sigue montada debajo
  const previo = useRef(import.meta.env.DEV ? window.__pisoLab : null);
  const onApi = (api) => {
    apiRef.current = api;
    if (import.meta.env.DEV) window.__pisoLab = api ? () => apiRef.current : previo.current;
  };
  const piso = useMemo(
    () => ({ ...pisoFrom(vecino.user_id, { edificio, puerta: vecino.puerta }), id: `visita:${vecino.user_id}`, real: false, propio: false, nombre: `Piso de ${vecino.alias ?? 'tu vecino'}` }),
    [vecino.user_id, vecino.alias, vecino.puerta, edificio],
  );
  // 1.172: sus vitrinas enseñan sus miniaturas (las piezas que lleva, de piso_visita), no las tuyas; al salir, otra vez las tuyas
  // Desde el portal no llega cuántas lleva: se pregunta antes de entrar (y si no se puede, tapadas). 1.212: siempre, no solo con
  // una vitrina: su galería y lo que tenga suelto también las enseñan (Francisco, 6-12-2026: «no salen todas sus miniaturas»)
  // 1.195: lo que lleva de cada miniatura (`series`); con un servidor de antes, el total en cola (`miniaturas`)
  const [minis, setMinis] = useState(() => vecino.series ?? null);
  useEffect(() => {
    if (minis !== null) return undefined;
    let off = false;
    loadPisoVisita(vecino.user_id).then(
      (v) => !off && setMinis(v?.series ?? v?.miniaturas ?? vecino.miniaturas ?? 0),
      () => !off && setMinis(vecino.miniaturas ?? 0),
    );
    return () => {
      off = true;
    };
  }, [minis, vecino.user_id, vecino.miniaturas]);
  // 1.212 · Su hucha y su huerto, solo para mirar (Francisco, 6-12-2026: «no salen [...] ni la hucha ni las plantas»): lo llena
  // que está su hucha y las plantas de su terracita. Sin la migración, la visita sigue como antes
  const [casa, setCasa] = useState(null);
  useEffect(() => {
    let off = false;
    cargarVisitaCasa(vecino.user_id).then(
      (c) => !off && setCasa(c),
      () => {},
    );
    return () => {
      off = true;
    };
  }, [vecino.user_id]);
  useMemo(() => verVitrinaDe(fasesDePiezas(minis ?? 0)), [minis]);
  // 1.206 · Y su galería: cada miniatura en su sitio, también las especiales (con lo que lleva de cada una)
  useMemo(() => verGaleriaDe(minis && typeof minis === 'object' ? fasesDeSeries(minis) : fasesDePiezas(minis ?? 0)), [minis]);
  useEffect(
    () => () => {
      verVitrinaDe(null);
      verGaleriaDe(null);
    },
    [],
  );
  const [vitrina, setVitrina] = useState(false);
  // 1.226 · Una miniatura de su galería, de cerca (solo se mira)
  const [mirando, setMirando] = useState(null);
  const room = useMemo(() => withDoorAndComputer(vecino.room), [vecino.room]);
  const nombre = vecino.alias ?? 'tu vecino';
  const listo = corner.status === 'ready' && corner.data;
  useEffect(() => {
    let off = false;
    cargarExpuestos(vecino.user_id).then((l) => !off && setExpuestos(l));
    return () => {
      off = true;
    };
  }, [vecino.user_id]);
  // Lo que tiene a la vista y lo que decide compartir, nada más; nada se guarda ni se marca por visitarla
  const compartidos = useMemo(() => (listo ? sharedBooks({ ownerId: vecino.user_id, corner: corner.data.corner, collections: corner.data.collections ?? [], expuestos }).all : []), [listo, corner.data, vecino.user_id, expuestos]);
  // En su estantería, los primeros que caben (el modelo y las portadas siguen acotados aunque la biblioteca sea enorme); todos,
  // en su biblioteca, que se abre tocándola
  const shelf = useMemo(() => {
    const books = compartidos.slice(0, ROOM_LIMIT).map((it) => ({ id: it.key, title: it.ref.title, author: it.ref.author, cover: it.ref.cover, status: 'read' }));
    return shelfRows(books, {}) ?? VACIA;
  }, [compartidos]);
  // «Está leyendo» es solo el título que enseña; la portada, únicamente si ese libro también está entre los compartidos
  const titulo = listo ? currentTitle(corner.data.corner) : null;
  const lectura = useMemo(() => {
    if (!titulo) return null;
    const igual = compartidos.find((it) => it.ref.title === titulo);
    return { id: `visita-lectura:${vecino.user_id}`, title: titulo, author: igual?.ref.author ?? '', cover: igual?.ref.cover ?? '', status: 'reading' };
  }, [titulo, compartidos, vecino.user_id]);
  const fichaAbierta = compartidos.find((it) => it.key === ficha) ?? null;
  // La biblioteca actual, con referencias públicas: el primer origen dice por qué está a la vista
  const librosVisita = useMemo(() => compartidos.map((it) => ({ id: it.key, title: it.ref.title, author: it.ref.author, cover: it.ref.cover, origin: it.origins[0] })), [compartidos]);
  const leerTablon = () => loadVisit(vecino.user_id).then(setVisitaTablon, () => setVisitaTablon(null));
  useEffect(() => {
    leerTablon();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vecino.user_id]);
  // En el corcho, solo la copia pública: sin composición compartida, corcho vacío
  useEffect(() => {
    if (!listo3d) return undefined;
    let off = false;
    drawBoard(visitaTablon?.publico?.doc ?? null).then((image) => !off && apiRef.current?.setBoardImage(image));
    return () => {
      off = true;
    };
  }, [listo3d, visitaTablon]);
  // Hay nota si el tablón lo acepta (o, sin su migración, el libro de visitas de siempre); hay regalo si se viene del portal
  // 1.166: desde Comunidad, a un amigo, no hay libro de visitas: la nota, solo con el tablón
  const conPostit = Boolean(visitaTablon || (regalo?.social && !regalo.amigo));
  const conRegalo = Boolean(regalo?.social && regalo.inventory && regalo.myRoom);
  const postitUsado = Boolean(visitaTablon?.enviada_hoy);

  const abrirNota = (que, desde = null) => {
    ultimoObjeto.current = desde;
    setDibujo(false);
    setNota(que);
  };
  const cerrarNota = () => {
    setNota(null);
    setDibujo(false);
    requestAnimationFrame(() => ultimoObjeto.current?.focus({ preventScroll: true }));
  };
  const verTablon = (e) => {
    ultimoObjeto.current = e.currentTarget;
    setTablon(true);
  };
  const cerrarTablon = () => {
    setTablon(false);
    requestAnimationFrame(() => ultimoObjeto.current?.focus({ preventScroll: true }));
  };
  // Atrás del móvil y Escape cierran de uno en uno (la ficha, la biblioteca, la nota) sin llegar al panel del edificio
  useAtras(Boolean(nota), cerrarNota);
  useAtras(biblioteca && !ficha, () => cerrar());
  useAtras(Boolean(ficha), () => cerrarFicha());
  useEffect(() => {
    if (!biblioteca && !nota) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape' || tablon) return;
      e.stopPropagation();
      if (ficha) cerrarFicha();
      else if (biblioteca) cerrar();
      else cerrarNota();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biblioteca, ficha, nota, tablon]);
  // La lista sigue montada debajo de la ficha: conserva búsqueda y posición, y el foco vuelve al libro
  function cerrarFicha() {
    const abierto = ficha;
    setFicha(null);
    requestAnimationFrame(() => document.querySelector(`.ed-visita3d__lista [data-book="${CSS.escape(abierto)}"]`)?.focus({ preventScroll: true }));
  }
  function cerrar() {
    setBiblioteca(false);
    setFicha(null);
  }
  // Su estantería: su biblioteca si comparte algo; si no (o mientras llega), una nota que lo dice
  const onShelf = () => {
    if (listo && compartidos.length) {
      setNota(null);
      setBiblioteca(true);
    } else abrirNota('estanteria');
  };

  let contenidoNota = null;
  let tituloNota = '';
  if (nota === 'regalo') {
    tituloNota = `Un regalo para ${nombre}`;
    contenidoNota = <RegaloVisita alias={nombre} inventory={regalo.inventory} myRoom={regalo.myRoom} myId={regalo.myId} paraId={vecino.user_id} onRegalar={regalo.onRegalar} onHecho={() => setRegalado(true)} />;
  } else if (nota === 'postit') {
    if (visitaTablon) {
      // Escribir o dibujar: dos pestañas (FilterBar, Design System, Fase 3) mientras aún se le puede dejar algo hoy
      const abierta = visitaTablon.acepta && !visitaTablon.enviada_hoy;
      const pestana = (de, etiqueta) => ({ id: de, etiqueta, props: { id: `vh-pest-${de}`, 'aria-controls': `vh-pestana-${de}` } });
      tituloNota = `Una nota para ${nombre}`;
      contenidoNota = (
        <>
          {abierta && (
            <FilterBar className="vh-filtros" rol="pestanas" reparto etiqueta="Cómo se la dejas" opciones={[pestana('escribir', 'Escribir'), pestana('dibujar', 'Dibujar')]} valor={dibujo ? 'dibujar' : 'escribir'} onCambiar={(de) => setDibujo(de === 'dibujar')} />
          )}
          {/* Las dos montadas: pasar a dibujar y volver no borra lo que llevabas escrito */}
          <div id="vh-pestana-escribir" role={abierta ? 'tabpanel' : undefined} aria-labelledby={abierta ? 'vh-pest-escribir' : undefined} hidden={dibujo}>
            <PostItForm aspecto="visita" destino={vecino.user_id} alias={nombre} visit={visitaTablon} onSent={leerTablon} />
          </div>
          <div id="vh-pestana-dibujar" role={abierta ? 'tabpanel' : undefined} aria-labelledby={abierta ? 'vh-pest-dibujar' : undefined} hidden={!dibujo}>
            <DibujoForm aspecto="visita" destino={vecino.user_id} alias={nombre} visit={visitaTablon} onSent={leerTablon} />
          </div>
        </>
      );
    } else {
      tituloNota = 'Su libro de visitas';
      contenidoNota = <VecinoMesa vecino={vecino} social={regalo.social} inventory={regalo.inventory} myRoom={regalo.myRoom} myId={regalo.myId} today={regalo.today} onFirmar={regalo.onFirmar} onRegalar={regalo.onRegalar} solo="libro" />;
    }
  } else if (nota === 'lectura') {
    tituloNota = 'En su mesa';
    contenidoNota = <p className="ed-visita3d__texto">{titulo ? <>Está leyendo «{titulo}».</> : 'No comparte su lectura actual.'}</p>;
  } else if (nota === 'estanteria') {
    tituloNota = `La estantería de ${nombre}`;
    contenidoNota =
      corner.status === 'error' ? (
        <p className="ed-visita3d__texto" role="alert">
          No se ha podido cargar lo que comparte.{' '}
          <button type="button" className="ed-visita3d__cambiar" onClick={corner.reload}>
            Reintentar
          </button>
        </p>
      ) : (
        <p className="ed-visita3d__texto" role="status">
          {listo ? `${nombre} aún no ha compartido libros.` : 'Cargando lo que comparte…'}
        </p>
      );
  }

  return (
    <div className="ed-visita3d" data-visita={vecino.user_id}>
      {minis === null && <PantallaCarga mensaje={`Entrando en el piso de ${nombre}…`} />}
      {minis !== null && <Interior onBoard={() => visitaTablon && setTablon(true)} onVitrina={() => setVitrina(true)} onMiniatura={(serie) => setMirando(serie)} onReady={() => setListo3d(true)} piso={piso} room={room} hora={FACADE_HORA} reading={lectura} balda={null} covered={false} leaning={false} listing={false} yawMemory={yawMemory} hint={null} shelfBooks={shelf} onBook={() => abrirNota('lectura')} onShelf={onShelf} onOpenBook={nada} onLost={onSin3d} onApi={onApi} onDesk={nada} onDoor={onVolver} deVisita hucha={casa ? casa.hucha : null} huerto={casa?.huerto?.terraza ? casa.huerto : null} cargando={`Entrando en el piso de ${nombre}…`} />}
      {listo3d && (conRegalo || conPostit || visitaTablon) && (
        <nav className="vh-barra" aria-label={`Para ${nombre}`} inert={nota || biblioteca || tablon || vitrina ? true : undefined}>
          {conRegalo && (
            <button type="button" className={`vh-op${regalado ? ' is-hecho' : ''}`} aria-label={regalado ? `Ya le has hecho tu regalo de hoy a ${nombre}; mañana, otro` : `Dejarle un regalo a ${nombre}`} onClick={(e) => abrirNota('regalo', e.currentTarget)}>
              <PortIcon name={regalado ? 'check' : 'regalo'} size={24} />
              <span aria-hidden="true">
                <b>{regalado ? 'Regalado' : 'Un regalo'}</b>
                <small>{regalado ? 'Mañana, otro' : 'Para su piso'}</small>
              </span>
            </button>
          )}
          {conPostit && (
            <button type="button" className={`vh-op${postitUsado ? ' is-hecho' : ''}`} aria-label={!visitaTablon ? `Firmar el libro de visitas de ${nombre}` : postitUsado ? `Ya le has dejado tu nota de hoy a ${nombre}; mañana, otra` : `Dejarle una nota a ${nombre}`} onClick={(e) => abrirNota('postit', e.currentTarget)}>
              <PortIcon name={postitUsado ? 'check' : visitaTablon ? 'nota' : 'lapiz'} size={24} />
              <span aria-hidden="true">
                <b>{!visitaTablon ? 'Firmar' : postitUsado ? 'Pegada' : 'Una nota'}</b>
                <small>{!visitaTablon ? 'Su libro de visitas' : postitUsado ? 'Mañana, otra' : 'Escrita o dibujada'}</small>
              </span>
            </button>
          )}
          {visitaTablon && (
            <button type="button" className="vh-tablon" aria-label={`Ver el tablón de ${nombre}`} onClick={verTablon}>
              <PortIcon name="chincheta" size={24} />
              <span aria-hidden="true">Tablón</span>
            </button>
          )}
        </nav>
      )}
      {(nota === 'regalo' || nota === 'postit') && <div className="vh-velo" aria-hidden="true" onClick={cerrarNota} />}
      {nota && (
        <section className={`ed-visita3d__nota${nota === 'regalo' || nota === 'postit' ? ' vh-hoja' : ''}`} role="dialog" aria-label={tituloNota} data-nota={nota} data-escape-local="open">
          <ModalCabecera nivel={3} titulo={tituloNota} onCerrar={cerrarNota} etiquetaCerrar="Cerrar la nota" />
          <div className="ed-visita3d__notacuerpo">{contenidoNota}</div>
        </section>
      )}
      {vitrina && <VitrinaVista de={nombre} onCerrar={() => setVitrina(false)} />}
      <MiniaturaEscena apiRef={apiRef} serie={mirando} de={nombre} onCerrar={() => setMirando(null)} />
      {tablon && visitaTablon && <TablonVisita ownerId={vecino.user_id} alias={nombre} visit={visitaTablon} onClose={cerrarTablon} onSent={leerTablon} />}
      {biblioteca && (
        <div className="reader-visit ed-visita3d__biblioteca" data-escape-local="open">
          <div className="ed-visita3d__lista" inert={ficha ? true : undefined}>
            <PisoLibrary
              books={librosVisita}
              placed={SIN_COLOCAR}
              memory={memoriaLista.current}
              onBack={cerrar}
              onOpen={(book) => setFicha(book.id)}
              visit={{
                title: `Biblioteca de ${nombre}`,
                backLabel: 'Volver a su piso',
                searchLabel: 'Buscar en sus libros',
                empty: `${nombre} aún no ha compartido libros`,
                after: corner.data.reviews.length > 0 && (
                  <section className="reader-visit__reviews ed-visita3d__resenas" aria-label="Reseñas publicadas">
                    <h4>Reseñas publicadas</h4>
                    {corner.data.reviews.map((r) => (
                      <div key={r.id} className="reader-profile__review">
                        {r.work && <p className="social-hand">{r.work.title}</p>}
                        <ReviewCard review={r} author={corner.data.profile} mine={false} />
                      </div>
                    ))}
                  </section>
                ),
              }}
            />
          </div>
          {ficha && <VisitBookSheet item={fichaAbierta} alias={nombre} profile={corner.data.profile} reviews={corner.data.reviews} onBack={cerrarFicha} />}
        </div>
      )}
    </div>
  );
}
