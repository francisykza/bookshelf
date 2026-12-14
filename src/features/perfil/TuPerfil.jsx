// 1.239 · «Tu perfil» (Francisco, 9-12-2026: «Hacer más intuitiva la opción de personalizar tu perfil»; maqueta 2 aprobada el
// 10-12-2026, con el personaje centrado en su marco y en el eje del escaparate). Una sola hoja con el acabado de LiboPremium
// (caoba, latón, cabecera esmeralda) que junta lo que antes estaba en tres sitios: el armario del piso isométrico, «Mi perfil y
// avatar» y «Lo que ven tus amigos» de la Comunidad. Tres pestañas (Aspecto, Nombre y Privacidad) y un solo «Guardar»: lo que se
// toca se ve al momento arriba y no se guarda hasta pulsarlo («Deshacer» vuelve a lo guardado; cerrar, también).
// Solo usa lo que ya existe en el servidor (pisos.personaje y companero, el perfil, socio_elegir_aspecto, amigos_ajustes y las
// funciones del tablón): sin
// migración. El diálogo es el ModalShell de siempre (Escape, Atrás del móvil, foco).
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { ModalShell, EsquinasLaton, FilterBar } from '../../components/ui';
import { ReaderAvatar } from '../../components/avatars/ReaderAvatar';
import { playUiSound } from '../../audio/uiSounds';
import { oirSuscripcion, planSocio } from '../../domain/suscripcion';
import { ALIAS_MAX, aliasError } from '../reviews/opinion';
import { useCommunity } from '../social/hooks/useCommunity';
import { refrescarRetrato } from '../social/retratos';
import { guardarAjustes, loadAmigos } from '../social/services/amigos';
import { BlockedList } from '../social/components/BlockedList';
import { MARCOS_SOCIO, RETRATOS_SOCIO, elegirAspecto, miAspecto } from '../premium/aspecto';
import { COLORES_PELO, COMPLEMENTOS, JERSEYS, PANTALONES, PELOS, PIELES, isPrenda, prendaKey, prendaOrigen } from '../edificio/actor';
import { COMPANEROS, catalogItem, companeroVisible } from '../edificio/catalog';
import { ownedCopies } from '../edificio/inventory';
import { misticoThumb } from '../edificio/misticos';
import { renderActorThumb } from '../edificio/render';
import { loadBoard, sentNotes, setBoardOptions, setNotePermission, unpublish } from '../tablon/service';
import { loadArmario, loadInventario, loadMiAspecto, saveCompanero, savePersonaje } from '../edificio/service';
import { todayKey } from '../edificio/dailyMissions';
import { poseUrl } from '../libo/poses';
import { marcarPerfilVisto } from './perfilVisto';
import './tu-perfil.css';

// Las filas del armario, como en el de tu piso (piso.js): cada una con su encuadre para la muestra
const FILAS = [
  { key: 'jersey', nombre: 'Jersey', frame: 'torso', grupo: 'ropa', options: JERSEYS.map((p) => ({ value: p.id, nombre: p.nombre })) },
  { key: 'pantalon', nombre: 'Pantalón', frame: 'legs', grupo: 'ropa', options: PANTALONES.map((p) => ({ value: p.id, nombre: p.nombre })) },
  {
    key: 'gafas',
    nombre: 'Gafas',
    frame: 'head',
    grupo: 'ropa',
    options: [
      { value: false, nombre: 'Sin gafas' },
      { value: true, nombre: 'Con gafas' },
    ],
  },
  { key: 'complemento', nombre: 'Complemento', frame: 'head', grupo: 'ropa', options: COMPLEMENTOS.map((p) => ({ value: p.id, nombre: p.nombre })) },
  { key: 'piel', nombre: 'Piel', frame: 'head', grupo: 'pelo', options: PIELES.map((p) => ({ value: p.id, nombre: p.nombre })) },
  { key: 'pelo', nombre: 'Pelo', frame: 'head', grupo: 'pelo', options: PELOS.map((p) => ({ value: p.id, nombre: p.nombre })) },
  { key: 'colorPelo', nombre: 'Color del pelo', frame: 'head', grupo: 'pelo', options: COLORES_PELO.map((p) => ({ value: p.id, nombre: p.nombre })) },
];
const RETRATOS = [{ id: null, nombre: 'Tu personaje' }, ...RETRATOS_SOCIO];
const MARCOS = [{ id: null, nombre: 'Sin marco' }, ...MARCOS_SOCIO];
const AJUSTES = [
  { id: 'leyendo', titulo: 'Qué lees ahora', texto: 'El título y el autor de lo que tienes empezado.' },
  { id: 'terminados', titulo: 'Los libros que terminas', texto: 'Los cinco últimos y el día.' },
  { id: 'juntos', titulo: 'Tu avance al leer a la vez', texto: 'Solo para el amigo con quien leéis el mismo.' },
];
const GIROS = ['de frente', 'girado un cuarto de vuelta', 'girado media vuelta', 'girado tres cuartos de vuelta'];
// Las muestras se dibujan una vez por aspecto (como en el armario y el probador)
const muestras = new Map();
function muestra(avatar, frame, size, facing = 0) {
  const key = JSON.stringify(avatar) + frame + size + facing;
  if (!muestras.has(key)) muestras.set(key, renderActorThumb(avatar, { frame, size, facing }).toDataURL());
  return muestras.get(key);
}
const seres = new Map();
function ser(id) {
  if (!seres.has(id)) seres.set(id, misticoThumb(id, 96).toDataURL());
  return seres.get(id);
}
const mismo = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** `inicial`: la pestaña con la que se abre ('aspecto', 'nombre' o 'privacidad'). */
export function TuPerfil({ onClose, inicial = 'aspecto' }) {
  const community = useCommunity({ autoload: true });
  const plan = useSyncExternalStore(oirSuscripcion, planSocio, planSocio);
  const plus = plan === 'plus';
  const [pestana, setPestana] = useState(inicial);
  const [sub, setSub] = useState('ropa');
  // Lo guardado (`base`) y lo que estás probando; null mientras llega
  const [base, setBase] = useState(null);
  const [look, setLook] = useState(null);
  const [pal, setPal] = useState(null);
  const [socio, setSocio] = useState({ retrato: null, marco: null });
  const [ajustes, setAjustes] = useState(null);
  // 1.239 · Tu tablón (Francisco: «la opción de privacidad de los tablones [...] estaba muy oculta en su sitio»): null sin tablón
  // en la nube; { publica, titulo, acepta, notas: { [id]: permitir } } y la lista de tus post-its enviados
  const [tablonBase, setTablonBase] = useState(null);
  const [tablon, setTablon] = useState(null);
  const [enviadas, setEnviadas] = useState([]);
  const [alias, setAlias] = useState('');
  const [participar, setParticipar] = useState(false);
  const [perfilBase, setPerfilBase] = useState(null);
  const [giro, setGiro] = useState(0);
  const [nota, setNota] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');

  useEffect(() => {
    marcarPerfilVisto();
    let vivo = true;
    Promise.all([loadMiAspecto(), loadArmario(todayKey()).catch(() => null), loadInventario().catch(() => null), miAspecto(), loadAmigos().catch(() => null)]).then(
      ([yo, armario, inv, aspecto, amigos]) => {
        if (!vivo) return;
        const companeros = yo.tienePiso ? COMPANEROS.filter((c) => companeroVisible(c.id) && ownedCopies(inv, c.id) > 0).map((c) => c.id) : [];
        const companero = companeros.includes(yo.companero) ? yo.companero : null;
        const b = { uid: yo.uid, personaje: yo.personaje, companero, tienePiso: yo.tienePiso, companeros, prendas: armario?.prendas ?? null, socio: aspecto, ajustes: amigos?.ajustes ?? null };
        setBase(b);
        setLook(b.personaje);
        setPal(b.companero);
        setSocio(b.socio);
        setAjustes(b.ajustes);
        Promise.all([loadBoard(yo.uid), sentNotes().catch(() => [])]).then(
          ([board, notas]) => {
            if (!vivo || !board || board.local) return;
            const vivas = (notas ?? []).filter((n) => !n.withdrawn_at);
            const publica = board.composiciones.find((c) => c.id === board.tablero.publica) ?? null;
            const t = { publica: Boolean(publica), titulo: publica?.title ?? '', acepta: Boolean(board.tablero.acepta), notas: Object.fromEntries(vivas.map((n) => [n.id, Boolean(n.author_allows_public)])) };
            setEnviadas(vivas);
            setTablonBase(t);
            setTablon(t);
          },
          () => {},
        );
      },
      (e) => vivo && setBase({ error: e?.message || 'No se ha podido abrir tu perfil. Prueba otra vez.' }),
    );
    return () => {
      vivo = false;
    };
  }, []);

  // El perfil de la Comunidad (alias y participar), en cuanto llega; solo si aún no se ha tocado
  const profile = community.profile;
  useEffect(() => {
    if (community.status !== 'ready' || perfilBase) return;
    const p = { alias: profile?.alias ?? '', participar: Boolean(profile?.community_enabled) };
    setPerfilBase(p);
    setAlias(p.alias);
    setParticipar(p.participar);
  }, [community.status, profile, perfilBase]);

  const listo = base && !base.error;
  const cambios = {
    look: listo && !mismo(look, base.personaje),
    pal: listo && pal !== base.companero,
    socio: listo && plus && !mismo(socio, base.socio),
    ajustes: listo && ajustes && !mismo(ajustes, base.ajustes),
    tablon: Boolean(tablon) && !mismo(tablon, tablonBase),
    perfil: Boolean(perfilBase) && (alias !== perfilBase.alias || participar !== perfilBase.participar),
  };
  const cambiado = Object.values(cambios).some(Boolean);
  const errorAlias = cambios.perfil ? aliasError(alias) : '';
  const nombre = (perfilBase ? alias : profile?.alias ?? '').trim();

  const tocar = (texto) => {
    playUiSound('toque');
    setFallo('');
    setNota(texto);
  };
  const elegirPrenda = (fila, o, bloqueada) => {
    if (bloqueada) {
      playUiSound('save-error');
      setNota(`${o.nombre}: ${prendaOrigen(fila.key, o.value)}.`);
      return;
    }
    setLook((l) => ({ ...l, [fila.key]: o.value }));
    tocar(`${fila.nombre}: ${o.nombre.toLowerCase()}. Ya se ve arriba.`);
  };
  const girar = (paso) => {
    playUiSound('toque');
    setGiro((g) => (g + paso + 4) % 4);
  };
  const deshacer = () => {
    playUiSound('panel-close');
    if (listo) {
      setLook(base.personaje);
      setPal(base.companero);
      setSocio(base.socio);
      setAjustes(base.ajustes);
    }
    setTablon(tablonBase);
    if (perfilBase) {
      setAlias(perfilBase.alias);
      setParticipar(perfilBase.participar);
    }
    setFallo('');
    setNota('Vuelves a lo que tenías guardado.');
  };
  const guardar = async () => {
    if (!cambiado || ocupado) return;
    if (errorAlias) {
      setPestana('nombre');
      setFallo(errorAlias);
      return;
    }
    setOcupado(true);
    setFallo('');
    try {
      if (cambios.look) await savePersonaje(base.uid, look);
      if (cambios.pal) await saveCompanero(base.uid, pal);
      let guardadoSocio = base.socio;
      if (cambios.socio) guardadoSocio = await elegirAspecto(socio);
      if (cambios.ajustes) await guardarAjustes(ajustes);
      if (cambios.tablon) {
        if (tablon.acepta !== tablonBase.acepta) await setBoardOptions({ acepta: tablon.acepta });
        if (tablonBase.publica && !tablon.publica) await unpublish();
        for (const [id, permitir] of Object.entries(tablon.notas)) if (permitir !== tablonBase.notas[id]) await setNotePermission(id, permitir);
        setTablonBase(tablon);
      }
      if (cambios.perfil) {
        await community.saveProfile({ alias, avatar_id: profile?.avatar_id ?? null, community_enabled: participar });
        setPerfilBase({ alias, participar });
      }
      if (listo) {
        setBase({ ...base, personaje: look, companero: pal, socio: guardadoSocio, ajustes });
        setSocio(guardadoSocio);
        refrescarRetrato(base.uid);
      }
      playUiSound('save-success');
      setNota('Guardado. Así te ven en la Comunidad, en Amigos y de visita.');
    } catch (e) {
      playUiSound('save-error');
      setFallo(e?.message || 'No se ha podido guardar. Prueba otra vez.');
    } finally {
      setOcupado(false);
    }
  };

  const vista = plus ? socio : null;
  const retrato = (cls, size = 'list') => <ReaderAvatar userId={base?.uid ?? profile?.user_id ?? null} alias={nombre} personaje={conPiso ? look : null} vista={vista} size={size} className={cls} decorative />;

  // Sin piso en el edificio aún, tu personaje no tiene dónde guardarse: solo lo de socio
  const conPiso = listo && base.tienePiso;
  const subs = [
    ...(conPiso
      ? [
          { id: 'ropa', etiqueta: 'Ropa' },
          { id: 'pelo', etiqueta: 'Pelo' },
          { id: 'compania', etiqueta: 'Compañía' },
        ]
      : []),
    ...(plus ? [{ id: 'socio', etiqueta: 'De socio' }] : []),
  ];
  const subActiva = subs.some((s) => s.id === sub) ? sub : (subs[0]?.id ?? null);

  const pie = (
    <div className="perfil-pie">
      <p className={`perfil-pie__nota${fallo ? ' perfil-pie__nota--fallo' : ''}`} role={fallo ? 'alert' : 'status'} aria-live="polite">
        {fallo || nota || (cambiado ? 'Tienes cambios sin guardar.' : 'Elige y míralo arriba; nada se guarda hasta «Guardar».')}
      </p>
      <div className="perfil-pie__botones">
        <button type="button" className="perfil-btn perfil-btn--suave" disabled={!cambiado || ocupado} onClick={deshacer}>
          Deshacer
        </button>
        <button type="button" className="perfil-btn perfil-btn--miel" disabled={!cambiado || ocupado} onClick={guardar}>
          {ocupado ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </div>
  );

  return (
    <ModalShell
      abierto
      onCerrar={onClose}
      etiquetaCerrar="Cerrar tu perfil"
      className="perfil-modal"
      titulo={
        <span className="perfil-titulo">
          <span className="perfil-titulo__nombre">Tu perfil</span>
          <span className="perfil-titulo__lema">Tu ficha de lector</span>
        </span>
      }
      cabeceraAntes={<img className="perfil-libo" src={poseUrl('saluda', plan)} alt="" draggable={false} />}
      adorno={
        <>
          <EsquinasLaton />
          <span className="perfil-emblema" aria-hidden="true">
            {retrato('perfil-emblema__retrato')}
          </span>
        </>
      }
      pie={pie}
    >
      <FilterBar
        rol="pestanas"
        reparto
        etiqueta="Partes de tu perfil"
        className="perfil-pestanas"
        valor={pestana}
        onCambiar={(id) => {
          playUiSound('toque');
          setPestana(id);
        }}
        opciones={[
          { id: 'aspecto', etiqueta: 'Aspecto' },
          { id: 'nombre', etiqueta: 'Nombre' },
          { id: 'privacidad', etiqueta: 'Privacidad' },
        ]}
      />
      {pestana === 'aspecto' && (
        <>
          <Escaparate base={base} look={conPiso ? look : null} pal={pal} giro={giro} nombre={nombre} retrato={retrato('perfil-escaparate__mini')} onGirar={girar} />
          {listo && !conPiso && <p className="perfil-nota perfil-nota--centro">Tu personaje se viste cuando tengas tu piso: entra en «Al edificio» y te espera tu puerta.</p>}
          {listo && subs.length > 0 && (
            <>
              <FilterBar rol="pestanas" reparto etiqueta="Qué cambias" className="perfil-sub" valor={subActiva} onCambiar={(id) => (playUiSound('toque'), setSub(id))} opciones={subs} />
              <div className="perfil-estante">
                {(subActiva === 'ropa' || subActiva === 'pelo') &&
                  FILAS.filter((f) => f.grupo === subActiva).map((f) => <Fila key={f.key} fila={f} look={look} base={base} onElegir={elegirPrenda} />)}
                {subActiva === 'compania' && (
                  <Compania
                    look={look}
                    ids={base.companeros}
                    pal={pal}
                    onElegir={(id) => {
                      setPal(id);
                      tocar(id ? `Te acompaña: ${catalogItem(id).nombre.toLowerCase()}. Ya se ve arriba.` : 'Sin compañía. Ya se ve arriba.');
                    }}
                  />
                )}
                {subActiva === 'socio' && (
                  <DeSocio
                    socio={socio}
                    retratoBase={<ReaderAvatar userId={base.uid} personaje={look} vista={{ retrato: null, marco: null }} className="perfil-opcion__mini" decorative />}
                    onElegir={(cambio, texto) => {
                      setSocio((s) => ({ ...s, ...cambio }));
                      tocar(`${texto}. Ya se ve arriba.`);
                    }}
                  />
                )}
              </div>
            </>
          )}
        </>
      )}
      {pestana === 'nombre' && (
        <Seccion titulo="Tu nombre en la Comunidad">
          {community.status !== 'ready' ? (
            <AunNo status={community.status} />
          ) : (
            <div className="perfil-nombre">
              <label className="perfil-nombre__rotulo" htmlFor="perfil-alias">
                Alias público
              </label>
              <input
                id="perfil-alias"
                className="perfil-nombre__campo"
                value={alias}
                maxLength={ALIAS_MAX}
                autoComplete="off"
                onChange={(e) => {
                  setFallo('');
                  setNota('');
                  setAlias(e.target.value);
                }}
                aria-invalid={Boolean(alias) && Boolean(aliasError(alias))}
                aria-describedby="perfil-alias-ayuda"
              />
              <small id="perfil-alias-ayuda" className="perfil-nombre__ayuda">
                {alias && aliasError(alias) ? aliasError(alias) : `Entre 2 y ${ALIAS_MAX} caracteres. Elígelo tú: no usamos tu nombre de cuenta.`}
              </small>
              <div className="perfil-nombre__muestra" aria-hidden="true">
                {retrato('perfil-nombre__retrato')}
                <span className="perfil-placa">{alias.trim() || 'Tu alias'}</span>
              </div>
            </div>
          )}
        </Seccion>
      )}
      {pestana === 'privacidad' && (
        <>
          <Seccion titulo="En la Comunidad">
            {community.status !== 'ready' ? (
              <AunNo status={community.status} />
            ) : (
              <Palanca titulo="Participar" texto="Quien tenga sesión verá tu alias, tu retrato y las opiniones que publiques." activa={participar} onCambiar={(v) => (setParticipar(v), tocar(v ? 'Participarás en la Comunidad.' : 'Dejarás de participar en la Comunidad.'))} />
            )}
          </Seccion>
          <Seccion titulo="Lo que ven tus amigos">
            {ajustes ? (
              AJUSTES.map((a) => <Palanca key={a.id} titulo={a.titulo} texto={a.texto} activa={ajustes[a.id]} onCambiar={(v) => (setAjustes((x) => ({ ...x, [a.id]: v })), tocar(v ? 'Tus amigos lo verán.' : 'Tus amigos dejarán de verlo.'))} />)
            ) : (
              <p className="perfil-nota">{base ? 'Cuando tengas amigos aquí, eliges qué ven de tu lectura.' : 'Cargando…'}</p>
            )}
            <p className="perfil-nota">Solo amigos (os seguís los dos). Nunca tus notas, tus reseñas privadas ni tus páginas por día.</p>
          </Seccion>
          {tablon && (
            <Seccion titulo="Tu tablón">
              {tablon.publica || tablonBase.publica ? (
                <Palanca
                  titulo="Tus visitas ven tu tablón"
                  texto={tablon.publica ? `Publicada: «${tablon.titulo}». Si lo apagas, deja de verse.` : 'Al guardar, nadie más lo verá. Para volver a enseñarlo, publícalo desde el tablón.'}
                  activa={tablon.publica}
                  onCambiar={(v) => (setTablon((t) => ({ ...t, publica: v })), tocar(v ? 'Tus visitas seguirán viendo tu tablón.' : 'Tus visitas dejarán de ver tu tablón.'))}
                />
              ) : (
                <p className="perfil-nota">Ahora es solo tuyo: tus visitas no lo ven. Para enseñarlo, publícalo desde el tablón con «Publicar…».</p>
              )}
              <Palanca titulo="Recibir post-its y dibujos" texto="Amigos y vecinos te pueden dejar uno al día en tu tablón." activa={tablon.acepta} onCambiar={(v) => (setTablon((t) => ({ ...t, acepta: v })), tocar(v ? 'Podrán dejarte post-its y dibujos.' : 'Nadie podrá dejarte post-its ni dibujos.'))} />
              {enviadas.length > 0 && (
                <>
                  <h4 className="perfil-seccion__sub">Lo que has dejado en otros tablones</h4>
                  <p className="perfil-nota">Encendido: quien lo recibió puede enseñarlo en su tablón publicado.</p>
                  {enviadas.map((n) => (
                    <Palanca
                      key={n.id}
                      titulo={`Para ${n.alias ?? 'un lector'}`}
                      texto={n.dibujo ? 'Un dibujo' : `«${String(n.body ?? '').slice(0, 60)}${String(n.body ?? '').length > 60 ? '…' : ''}»`}
                      activa={tablon.notas[n.id]}
                      onCambiar={(v) => (setTablon((t) => ({ ...t, notas: { ...t.notas, [n.id]: v } })), tocar(v ? `${n.alias ?? 'Quien lo recibió'} podrá enseñarlo en público.` : `${n.alias ?? 'Quien lo recibió'} no podrá enseñarlo en público.`))}
                    />
                  ))}
                </>
              )}
            </Seccion>
          )}
          {profile && (
            <div className="perfil-seccion perfil-bloqueos">
              <BlockedList />
            </div>
          )}
          <p className="perfil-candado">Tu correo nunca se muestra.</p>
        </>
      )}
    </ModalShell>
  );
}

/**
 * El escaparate: tu personaje en su peana, en el eje del escaparate (la compañía, a un lado, no lo mueve), con las flechas para
 * girarlo, tu retrato y tu nombre en su placa.
 */
function Escaparate({ base, look, pal, giro, nombre, retrato, onGirar }) {
  const src = useMemo(() => (look ? muestra(look, 'all', 152, giro) : null), [look, giro]);
  return (
    <section className="perfil-escaparate" aria-label="Así te ven">
      <p className="perfil-escaparate__rotulo">
        Así te ven
        <small>en la Comunidad, en Amigos y de visita</small>
      </p>
      <figure className="perfil-escaparate__retrato">
        {retrato}
        <figcaption>Tu retrato</figcaption>
      </figure>
      <div className="perfil-escaparate__escena">
        <button type="button" className="perfil-flecha" aria-label="Girar a la izquierda" disabled={!look} onClick={() => onGirar(3)}>
          ‹
        </button>
        <div className="perfil-escaparate__eje">
          {base?.error ? (
            <p className="perfil-escaparate__aviso" role="alert">
              {base.error}
            </p>
          ) : src ? (
            <img className="perfil-escaparate__pj" src={src} width="152" height="152" alt={`Tu personaje, ${GIROS[giro]}`} draggable={false} />
          ) : (
            <p className="perfil-escaparate__aviso">{base && !base.tienePiso ? 'Hasta que tengas tu piso, te representa Libo.' : 'Abriendo tu armario…'}</p>
          )}
          {pal && <img className="perfil-escaparate__pal" src={ser(pal)} width="96" height="96" alt={`Te acompaña: ${catalogItem(pal).nombre.toLowerCase()}`} draggable={false} />}
          <span className="perfil-escaparate__peana" aria-hidden="true" />
        </div>
        <button type="button" className="perfil-flecha" aria-label="Girar a la derecha" disabled={!look} onClick={() => onGirar(1)}>
          ›
        </button>
      </div>
      <p className="perfil-placa perfil-escaparate__placa">{nombre || 'Tu alias'}</p>
    </section>
  );
}

/** Una fila del armario: lo de serie, lo ganado y lo que llevas; lo que aún no es tuyo, con candado (dice cómo se gana). */
function Fila({ fila, look, base, onElegir }) {
  const mias = base.prendas;
  const opciones = fila.options.filter((o) => !isPrenda(fila.key, o.value) || mias || base.personaje[fila.key] === o.value);
  return (
    <div className="perfil-fila">
      <h3 className="perfil-fila__nombre" id={`perfil-fila-${fila.key}`}>
        {fila.nombre}
      </h3>
      <div className="perfil-fila__opciones" role="group" aria-labelledby={`perfil-fila-${fila.key}`}>
        {opciones.map((o) => {
          const bloqueada = isPrenda(fila.key, o.value) && !(mias ?? []).includes(prendaKey(fila.key, o.value)) && base.personaje[fila.key] !== o.value;
          const puesta = look[fila.key] === o.value;
          return (
            <button
              key={String(o.value)}
              type="button"
              className="perfil-opcion"
              data-prenda={prendaKey(fila.key, o.value)}
              data-bloqueada={bloqueada || undefined}
              aria-pressed={puesta}
              aria-label={bloqueada ? `${o.nombre} (${prendaOrigen(fila.key, o.value)})` : o.nombre}
              onClick={() => onElegir(fila, o, bloqueada)}
            >
              <img src={muestra({ ...look, [fila.key]: o.value }, fila.frame, 44)} width="44" height="44" alt="" draggable={false} />
              <span>{o.nombre}</span>
              {puesta && <i className="perfil-opcion__eleccion">Tu elección</i>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Quién te acompaña: los seres que tienes, en tarjetas. */
function Compania({ look, ids, pal, onElegir }) {
  const opciones = [{ id: null, nombre: 'Sin compañía', src: muestra(look, 'all', 96) }, ...ids.map((id) => ({ id, nombre: catalogItem(id).nombre, src: ser(id) }))];
  return (
    <div className="perfil-fila">
      <div className="perfil-fila__opciones perfil-fila__opciones--seres" role="group" aria-label="Compañía">
        {opciones.map((o) => (
          <button key={o.id ?? 'nadie'} type="button" className="perfil-opcion perfil-opcion--ser" data-pal={o.id ?? 'nadie'} aria-pressed={pal === o.id} onClick={() => pal !== o.id && onElegir(o.id)}>
            <img src={o.src} width="72" height="72" alt="" draggable={false} />
            <span>{o.nombre}</span>
            {pal === o.id && <i className="perfil-opcion__eleccion">Tu elección</i>}
          </button>
        ))}
      </div>
      {ids.length === 0 && <p className="perfil-nota">Los seres que consigas te podrán acompañar.</p>}
    </div>
  );
}

/** Con LiboPremium+: tu retrato de gala y tu marco (antes, «Tu identidad de socio» con su propio botón). */
function DeSocio({ socio, retratoBase, onElegir }) {
  return (
    <>
      <div className="perfil-fila">
        <h3 className="perfil-fila__nombre" id="perfil-fila-retrato">
          Retrato de socio
        </h3>
        <div className="perfil-fila__opciones perfil-fila__opciones--socio" role="radiogroup" aria-labelledby="perfil-fila-retrato">
          {RETRATOS.map((r) => (
            <button key={r.id ?? 'personaje'} type="button" role="radio" aria-checked={socio.retrato === r.id} aria-label={r.nombre} className="perfil-opcion perfil-opcion--socio" onClick={() => onElegir({ retrato: r.id }, `Retrato: ${r.nombre.toLowerCase()}`)}>
              {r.src ? <img src={r.src} alt="" draggable={false} /> : retratoBase}
            </button>
          ))}
        </div>
      </div>
      <div className="perfil-fila">
        <h3 className="perfil-fila__nombre" id="perfil-fila-marco">
          Marco de socio
        </h3>
        <div className="perfil-fila__opciones perfil-fila__opciones--socio" role="radiogroup" aria-labelledby="perfil-fila-marco">
          {MARCOS.map((m) => (
            <button key={m.id ?? 'sin'} type="button" role="radio" aria-checked={socio.marco === m.id} aria-label={m.nombre} className="perfil-opcion perfil-opcion--socio perfil-opcion--marco" onClick={() => onElegir({ marco: m.id }, `Marco: ${m.nombre.toLowerCase()}`)}>
              {m.src ? <img src={m.src} alt="" draggable={false} /> : <i className="perfil-opcion__sin" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function Seccion({ titulo, children }) {
  return (
    <section className="perfil-seccion" aria-label={titulo}>
      <h3 className="perfil-seccion__titulo">{titulo}</h3>
      <div className="perfil-seccion__cuerpo">{children}</div>
    </section>
  );
}

/** Una palanca de latón: un interruptor de verdad (checkbox con role="switch"). */
function Palanca({ titulo, texto, activa, onCambiar }) {
  return (
    <label className="perfil-palanca">
      <span>
        <b>{titulo}</b>
        <small>{texto}</small>
      </span>
      <input type="checkbox" role="switch" checked={Boolean(activa)} onChange={(e) => onCambiar(e.target.checked)} />
    </label>
  );
}

function AunNo({ status }) {
  if (status === 'off') return <p className="perfil-nota">Esta versión no tiene la nube configurada: la Comunidad necesita una cuenta.</p>;
  if (status === 'signed-out') return <p className="perfil-nota">Para tener perfil, inicia sesión en «Tu cuenta».</p>;
  if (status === 'unavailable') return <p className="perfil-nota">La Comunidad aún no está disponible en este servidor.</p>;
  if (status === 'error') return <p className="perfil-nota">No se ha podido abrir tu perfil de la Comunidad. Prueba otra vez en un momento.</p>;
  return <p className="perfil-nota">Cargando…</p>;
}
