// 1.153 · Amigos (docs/qa/amigos-vecinos.md, bloque 3; SPEC §153), y desde la 1.167 dentro de la Comunidad
// (docs/qa/comunidad-amigos.md, bloque 2; Francisco, 28-11-2026: «me gusta la opción de abrir amigos pero le quita
// funcionalidades a comunidad. Quiero que traslades lo de amigos a comunidad manteniendo el nombre de comunidad»). Es la pestaña
// «Amigos» de la Comunidad, en una sola hoja: lo que te ha llegado (llaves, propuestas y recomendaciones), lo que leéis a la vez,
// una ficha por amigo (qué lee, visitar, recomendar, leer el mismo, la sala y la llave), quién te sigue y tu código de amigo.
// «Lo que ven tus amigos» se abre desde tu avatar (`AmigosAjustes`).
// 1.183 · Amigos en un sitio y con un verbo (docs/qa/app-intuitiva.md §5; Francisco, 30-11-2026, «Sí, así»): arriba, «Añadir un
// amigo» (buscar por alias o código, tu código y tu enlace) y «Quiere ser tu amigo» (con «Añadir» y «Ahora no»); el verbo es
// «Añadir» (por dentro, seguir: «Seguir» se queda solo en Lectores, para las reseñas de desconocidos); cada amigo, con «Visitar su
// piso», «Invitar a tu edificio» (la llave) y lo demás en «Más cosas juntos»; abajo, a quién esperas.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ReaderAvatar } from '../../../components/avatars/ReaderAvatar';
import { percentRead } from '../../../domain/books';
import { useAtras } from '../../../hooks/useAtras';
import { useLibrary } from '../../../state/useLibrary';
import { mudarse } from '../../edificio/llave';
import { abrirHoja, escucharMudanza } from '../../edificio/vivirCon';
import { salaCitaInvitar } from '../../edificio/service';
import { useCommunity } from '../hooks/useCommunity';
import { FRASES, FRASES_IDS, activarAmigos, diaCorto, guardarJuntos, libroDe } from '../amigosLectura';
import { buscarCodigo, darLlaveAmigo, dejarJuntos, guardarAjustes, loadAmigos, proponerJuntos, publicarLectura, recomendacionesVistas, recomendar, responderJuntos } from '../services/amigos';
import { searchProfiles } from '../services/community';
import { CODIGO_AMIGO, codigoBonito, codigoLimpio, decirAhoraNo, enlaceAmigo, quierenSer, relacionCon, textoEnlace } from './anadir';
import { guardarAmigos } from './amigosCache';
import './amigos.css';

function Avatar({ p, size = 'list' }) {
  return <ReaderAvatar userId={p?.user_id ?? p?.uid} avatarId={p?.avatar_id} alias={p?.alias ?? ''} size={size} decorative />;
}

/** Un libro con su autor, como se escribe en las fichas. */
const Libro = ({ l }) => (
  <>
    <cite>{l.titulo}</cite>
    {l.autor ? <span className="am-autor">, de {l.autor}</span> : null}
  </>
);

/** Los datos de Amigos con la comunidad lista: `d`, `fase`, `cargar` y `hacer` (con su aviso y `ocupado`). */
function useAmigos({ publicar = false } = {}) {
  const community = useCommunity({ autoload: true });
  const { state } = useLibrary();
  const uid = community.userId;
  const [d, setD] = useState(null);
  const [fase, setFase] = useState('cargando');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const books = state.books;

  const cargar = useCallback(async () => {
    try {
      const datos = await loadAmigos();
      setD(datos);
      setFase('listo');
      guardarJuntos(uid, datos.juntos);
      // El Menú de tu rincón y Libo, al día (quien quiere ser tu amigo)
      guardarAmigos(uid, datos);
      return datos;
    } catch (e) {
      setFase(e.code === 'unavailable' ? 'sin-servidor' : 'error');
      return null;
    }
  }, [uid]);

  useEffect(() => {
    if (community.status !== 'ready' || !community.member || !uid) return;
    activarAmigos(uid);
    let vivo = true;
    cargar().then((datos) => {
      // Al abrir: lo que lees, para que tus amigos lo vean ya (y tu avance en lo que leéis a la vez)
      if (vivo && datos && publicar) publicarLectura(uid, books, { forzar: true, juntos: datos.juntos }).catch(() => {});
    });
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [community.status, community.member, uid, cargar]);

  // 1.250 · Tras pedir, contestar o hacer una mudanza, las fichas y lo que ha llegado se vuelven a pedir
  useEffect(() => escucharMudanza(() => cargar()), [cargar]);

  const hacer = async (fn, ok) => {
    setOcupado(true);
    setAviso('');
    try {
      const r = await fn();
      if (ok) setAviso(typeof ok === 'function' ? ok(r) : ok);
      await cargar();
      return true;
    } catch (e) {
      setAviso(e.message || 'No se ha podido. Prueba otra vez.');
      return false;
    } finally {
      setOcupado(false);
    }
  };
  return { community, d, fase, setFase, cargar, aviso, setAviso, ocupado, hacer };
}

/** Lo que se ve mientras no hay datos (sin sesión, sin comunidad, sin servidor, error o cargando). */
function Espera({ a, onPerfil }) {
  const { community, fase, setFase, cargar } = a;
  if (community.status === 'off' || community.status === 'signed-out') {
    return <Vacia titulo="Tus amigos te esperan" texto="Inicia sesión en tu cuenta para encontrar a tus amigos y ver qué leen." />;
  }
  if (community.status === 'ready' && !community.member) {
    return (
      <Vacia titulo="Tus amigos te esperan" texto="Activa la comunidad en tu perfil para encontrar a tus amigos, ver qué leen y leer a la vez.">
        {onPerfil && (
          <button type="button" className="am-btn am-btn--tinta" onClick={onPerfil}>
            Ir a mi perfil
          </button>
        )}
      </Vacia>
    );
  }
  if (fase === 'sin-servidor') return <Vacia titulo="Amigos llega pronto" texto="El servidor aún no tiene los amigos. En cuanto los tenga, aparecerán aquí." />;
  if (fase === 'error') {
    return (
      <Vacia titulo="No se han podido abrir tus amigos" texto="Revisa la conexión y prueba otra vez.">
        <button type="button" className="am-btn am-btn--tinta" onClick={() => setFase('cargando') || cargar()}>
          Probar otra vez
        </button>
      </Vacia>
    );
  }
  return (
    <div className="am am--comunidad am--cargando" aria-busy="true">
      <p className="am-cargando">Buscando a tus amigos…</p>
    </div>
  );
}

/**
 * La pestaña «Amigos» de la Comunidad. `onVisitar(id)`: su piso; `onSala`: la sala del hotel; `onPerfil`: tu perfil (para
 * activar la comunidad).
 */
export function AmigosApp({ onVisitar, onSala, onPerfil }) {
  const a = useAmigos({ publicar: true });
  const { state, actions } = useLibrary();
  const [hoja, setHoja] = useState(null); // { tipo: 'recomendar' | 'juntos' | 'mudarse', amigo?, llave? }
  const [noVistos, setNoVistos] = useState(0); // cambia con cada «Ahora no» (se guarda en el dispositivo)
  const { d, aviso, ocupado, hacer, setAviso } = a;
  const uid = a.community.userId;
  const setFollow = a.community.setFollow;
  const books = state.books;
  useAtras(Boolean(hoja), () => setHoja(null));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const quieren = useMemo(() => quierenSer(d?.solicitudes, uid), [d, uid, noVistos]);

  // Lo que te ha llegado, al verlo, da por vistas las recomendaciones
  useEffect(() => {
    if (d?.recomendaciones.some((r) => !r.vista)) recomendacionesVistas().catch(() => {});
  }, [d]);

  if (!d || a.fase !== 'listo') return <Espera a={a} onPerfil={onPerfil} />;

  // «Añadir» es seguir: si ya te había añadido, sois amigos; si no, le llega el aviso de que quieres serlo
  const anadir = (p) => {
    const ya = relacionCon(d, p.user_id, uid) === 'quiere';
    return hacer(() => setFollow(p.user_id, true), ya ? `Ya sois amigos ${p.alias} y tú.` : `Has añadido a ${p.alias}. Le ha llegado un aviso: cuando te añada, seréis amigos.`);
  };
  const ahoraNo = (p) => {
    decirAhoraNo(uid, p.user_id);
    setNoVistos((n) => n + 1);
    setAviso(`Vale. ${p.alias} ya no sale aquí; si cambias de idea, búscale arriba.`);
  };

  return (
    <div className="am am--comunidad">
      <p className="am-aviso" role="status" aria-live="polite">
        {aviso}
      </p>
      <Anadir d={d} uid={uid} ocupado={ocupado} anadir={anadir} setAviso={setAviso} />
      <Quieren lista={quieren} ocupado={ocupado} anadir={anadir} ahoraNo={ahoraNo} />
      <Llegado d={d} books={books} actions={actions} ocupado={ocupado} hacer={hacer} setHoja={setHoja} setAviso={setAviso} />
      <VistaAmigos d={d} books={books} ocupado={ocupado} hacer={hacer} setHoja={setHoja} onVisitar={onVisitar} onSala={onSala} />
      <Esperando d={d} />
      {hoja && <Hoja hoja={hoja} books={books} ocupado={ocupado} hacer={hacer} onClose={() => setHoja(null)} />}
    </div>
  );
}

/** «Lo que ven tus amigos», la hoja que se abre desde tu avatar en la Comunidad. */
export function AmigosAjustes({ onPerfil }) {
  const a = useAmigos();
  if (!a.d || a.fase !== 'listo') return <Espera a={a} onPerfil={onPerfil} />;
  return (
    <div className="am am--comunidad">
      <p className="am-aviso" role="status" aria-live="polite">
        {a.aviso}
      </p>
      <VistaAjustes d={a.d} ocupado={a.ocupado} hacer={a.hacer} />
    </div>
  );
}

function Vacia({ titulo, texto, children }) {
  return (
    <div className="am am--comunidad am--vacia">
      <section className="am-hoja--sola">
        <h3 className="am-titulo">{titulo}</h3>
        <p>{texto}</p>
        {children}
      </section>
    </div>
  );
}

// ── Tus amigos ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function VistaAmigos({ d, books, ocupado, hacer, setHoja, onVisitar, onSala }) {
  const activas = d.juntos.filter((j) => j.estado === 'activa');
  const esperan = d.juntos.filter((j) => j.estado === 'invitada' && j.propuse);
  if (!d.amigos.length) {
    // 1.183: lo de añadir ya está arriba; aquí, solo qué hacer
    return <p className="am-nota am-vacio-nota">Aún no tienes amigos aquí. Pásale tu enlace a quien quieras: con un toque, os añadís.</p>;
  }
  return (
    <>
      {(activas.length > 0 || esperan.length > 0) && (
        <section className="am-juntos" aria-labelledby="am-juntos-t">
          <h3 className="am-titulo" id="am-juntos-t">
            Leemos a la vez
          </h3>
          <ul>
            {activas.map((j) => (
              <Juntos key={j.id} j={j} books={books} ocupado={ocupado} hacer={hacer} />
            ))}
            {esperan.map((j) => (
              <li key={j.id} className="am-junto am-junto--espera">
                <p>
                  Has propuesto a <b>{j.alias}</b> leer a la vez <Libro l={j} />. Aún no ha contestado.
                </p>
                <button type="button" className="am-btn am-btn--papel" disabled={ocupado} onClick={() => hacer(() => dejarJuntos(j.id), 'Propuesta retirada.')}>
                  Retirar
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <h3 className="am-titulo">Tus amigos</h3>
      <ul className="am-fichas">
        {d.amigos.map((a, i) => (
          <Ficha key={a.user_id} a={a} i={i} d={d} ocupado={ocupado} hacer={hacer} setHoja={setHoja} onVisitar={onVisitar} onSala={onSala} />
        ))}
      </ul>
    </>
  );
}

function Barra({ quien, pct }) {
  return (
    <div className="am-barra">
      <span className="am-barra__quien">{quien}</span>
      {pct == null ? (
        <span className="am-barra__nada">sin compartir</span>
      ) : (
        <>
          <span className="am-barra__pista" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct} aria-label={`${quien}: ${pct} %`}>
            <i style={{ width: `${pct}%` }} />
          </span>
          <b>{pct} %</b>
        </>
      )}
    </div>
  );
}

function Juntos({ j, books, ocupado, hacer }) {
  const mio = libroDe(books, j.titulo);
  // Lo tuyo, del libro que tienes (aunque aún no se haya mandado); si no lo tienes, lo que diga el servidor
  const pctMio = mio ? (mio.status === 'read' ? 100 : Math.round(percentRead(mio))) : j.avance_mio;
  return (
    <li className="am-junto">
      <div className="am-junto__cabeza">
        <Avatar p={j} />
        <p>
          Con <b>{j.alias}</b>: <Libro l={j} />
        </p>
      </div>
      <Barra quien="Tú" pct={pctMio ?? 0} />
      <Barra quien={j.alias} pct={j.avance_suyo} />
      {!mio && <p className="am-nota">No tienes este libro en tu biblioteca: añádelo para que cuente tu avance.</p>}
      <button type="button" className="am-btn am-btn--papel am-junto__dejar" disabled={ocupado} onClick={() => hacer(() => dejarJuntos(j.id), 'Lo habéis dejado.')}>
        Dejarlo
      </button>
    </li>
  );
}

function Ficha({ a, i, d, ocupado, hacer, setHoja, onVisitar, onSala }) {
  const tieneLlave = d.llavesDadas.includes(a.user_id);
  const pedido = d.mudanza?.enviada?.para === a.user_id;
  const [mas, setMas] = useState(false);
  const masId = useId();
  const leyendo = a.leyendo?.[0];
  const terminado = a.terminados?.[0];
  return (
    <li className={`am-ficha am-ficha--${i % 3}`}>
      <div className="am-ficha__cabeza">
        <span className="am-ficha__foto">
          <Avatar p={a} size="review" />
        </span>
        <div>
          <h4>{a.alias}</h4>
          {a.vecino ? <span className="am-sello">Vive en tu edificio</span> : tieneLlave ? <span className="am-sello am-sello--llave">Tiene tu llave</span> : null}
          {pedido && !a.vecino ? <span className="am-sello am-sello--gris">Mudanza pedida</span> : null}
        </div>
      </div>
      <dl className="am-ficha__lectura">
        <dt>Leyendo</dt>
        <dd>{a.leyendo == null ? <i className="am-nada">No lo comparte</i> : leyendo ? <Libro l={leyendo} /> : <i className="am-nada">Nada ahora mismo</i>}</dd>
        <dt>Terminó</dt>
        <dd>
          {a.terminados == null ? (
            <i className="am-nada">No lo comparte</i>
          ) : terminado ? (
            <>
              <Libro l={terminado} />
              {terminado.fecha ? <small className="am-dia"> · {diaCorto(terminado.fecha)}</small> : null}
            </>
          ) : (
            <i className="am-nada">Aún nada</i>
          )}
        </dd>
      </dl>
      {/* 1.183 · Dos botones a la vista (visitar e invitar a tu edificio, que es darle la llave); lo demás, en «Más cosas juntos» */}
      <div className="am-ficha__acciones">
        <button type="button" className="am-btn" onClick={() => onVisitar?.(a.user_id)}>
          Visitar su piso
        </button>
        {!a.vecino && !tieneLlave && (
          <button
            type="button"
            className="am-btn am-btn--llave"
            disabled={ocupado}
            onClick={() => hacer(() => darLlaveAmigo(a.user_id), `Has invitado a ${a.alias} a tu edificio: le llega tu llave en sus avisos.`)}
          >
            Invitar a tu edificio
          </button>
        )}
        {/* 1.250 · La mudanza la pide quien se muda; sin la migración, el botón no sale */}
        {!a.vecino && d.mudanza && (
          <button type="button" className="am-btn am-btn--llave" onClick={() => abrirHoja({ tipo: 'pedir', amigo: { user_id: a.user_id, alias: a.alias } })}>
            {pedido ? 'Ver mi petición' : 'Vivir en su edificio'}
          </button>
        )}
        <button type="button" className="am-btn am-btn--papel am-ficha__mas" aria-expanded={mas} aria-controls={masId} onClick={() => setMas((v) => !v)}>
          Más cosas juntos
          <span className="am-ficha__flecha" aria-hidden="true" />
        </button>
      </div>
      <div className="am-ficha__acciones am-ficha__juntos" id={masId} hidden={!mas}>
        <button type="button" className="am-btn" onClick={() => setHoja({ tipo: 'recomendar', amigo: a })}>
          Recomendar un libro
        </button>
        <button type="button" className="am-btn" onClick={() => setHoja({ tipo: 'juntos', amigo: a })}>
          Leer el mismo
        </button>
        <button
          type="button"
          className="am-btn"
          disabled={ocupado}
          onClick={async () => {
            if (await hacer(() => salaCitaInvitar(a.user_id, 0, 25), `Has invitado a ${a.alias} a leer 25 minutos en la sala del hotel.`)) onSala?.();
          }}
        >
          Leer juntos en la sala
        </button>
      </div>
    </li>
  );
}

// ── 1.183 · Añadir un amigo ────────────────────────────────────────────────────────────────────────────────────────────
// Un buscador (alias, o código de amigo con o sin guion), tu código y tu enlace. Cada resultado dice qué es para ti: «Añadir»,
// esperando a que te añada, o ya sois amigos.
function Anadir({ d, uid, ocupado, anadir, setAviso }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState(null);
  const term = q.trim();
  const codigo = codigoLimpio(term);
  const porCodigo = CODIGO_AMIGO.test(codigo);

  // A partir de dos letras, con una pausa breve; una respuesta tardía no pisa la última
  useEffect(() => {
    if (term.length < 2) {
      setFound(null);
      return undefined;
    }
    setFound(null);
    let vivo = true;
    const id = setTimeout(() => {
      (porCodigo ? buscarCodigo(codigo).then((p) => (p ? [p] : []), () => searchProfiles(term, uid)) : searchProfiles(term, uid))
        .then((rows) => vivo && setFound((rows ?? []).filter((p) => p?.user_id && p.user_id !== uid)))
        .catch((e) => vivo && setFound({ error: e.message || 'No se ha podido buscar ahora.' }));
    }, 250);
    return () => {
      vivo = false;
      clearTimeout(id);
    };
  }, [term, codigo, porCodigo, uid]);

  const compartir = async () => {
    const url = enlaceAmigo(d.codigo);
    const texto = textoEnlace(d.codigo);
    try {
      if (navigator.share) await navigator.share({ text: texto, url });
      else {
        await navigator.clipboard.writeText(`${texto} ${url}`);
        setAviso('Enlace copiado: pégaselo a quien quieras.');
      }
    } catch {
      // Compartir cancelado
    }
  };

  return (
    <section className="am-anadir" aria-labelledby="am-anadir-t">
      <h3 className="am-titulo" id="am-anadir-t">
        Añadir un amigo
      </h3>
      <p className="am-nota">Cuando os añadís los dos, sois amigos: veis qué leéis, os regaláis cosas y podéis vivir en el mismo edificio.</p>
      <div className="am-anadir__busca" role="search">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Su alias o su código" aria-label="Buscar por alias o código de amigo" autoComplete="off" enterKeyHint="search" />
      </div>
      {term.length >= 2 && (
        <div className="am-anadir__res" aria-label="Resultados" role="region">
          {found === null && <p className="am-nota">Buscando…</p>}
          {found?.error && (
            <p className="am-nota" role="alert">
              {found.error}
            </p>
          )}
          {Array.isArray(found) && found.length === 0 && <p className="am-nota">{porCodigo ? 'Ese código no es de nadie que puedas ver.' : 'Nadie con ese alias (o su perfil no es público).'}</p>}
          {Array.isArray(found) && found.length > 0 && (
            <ul className="am-lista">
              {found.slice(0, 8).map((p) => {
                const rel = relacionCon(d, p.user_id, uid);
                return (
                  <li key={p.user_id}>
                    <Avatar p={p} />
                    <b>
                      {p.alias}
                      {rel === 'esperando' && <small className="am-anadir__espera">Esperando a que te añada. Le ha llegado un aviso.</small>}
                      {rel === 'quiere' && <small className="am-anadir__espera">Te ha añadido: añádele y seréis amigos.</small>}
                    </b>
                    {rel === 'amigo' ? (
                      <span className="am-sello">Ya sois amigos</span>
                    ) : rel === 'esperando' ? (
                      <span className="am-sello am-sello--gris">Esperando</span>
                    ) : (
                      <button type="button" className="am-btn am-btn--tinta" disabled={ocupado} aria-label={`Añadir a ${p.alias}`} onClick={() => anadir(p)}>
                        Añadir
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
      <div className="am-anadir__codigo">
        <span>
          <small>Tu código</small>
          <b className="am-anadir__cod" aria-label={`Tu código: ${String(d.codigo ?? '').split('').join(' ')}`}>
            {codigoBonito(d.codigo)}
          </b>
        </span>
        <button type="button" className="am-btn am-btn--tinta" onClick={compartir}>
          Compartir mi enlace
        </button>
      </div>
    </section>
  );
}

// ── 1.183 · Quiere ser tu amigo (te ha añadido y tú aún no) ─────────────────────────────────────────────────────────────
function Quieren({ lista, ocupado, anadir, ahoraNo }) {
  if (!lista.length) return null;
  return (
    <section className="am-quieren" aria-labelledby="am-quieren-t">
      <h3 className="am-titulo" id="am-quieren-t">
        {lista.length === 1 ? 'Quiere ser tu amigo' : 'Quieren ser tus amigos'}
      </h3>
      <ul className="am-lista">
        {lista.map((p) => (
          <li key={p.user_id}>
            <Avatar p={p} />
            <b>{p.alias}</b>
            <button type="button" className="am-btn am-btn--tinta" disabled={ocupado} aria-label={`Añadir a ${p.alias}`} onClick={() => anadir(p)}>
              Añadir
            </button>
            <button type="button" className="am-btn am-btn--papel" disabled={ocupado} aria-label={`Ahora no, ${p.alias}`} onClick={() => ahoraNo(p)}>
              Ahora no
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── 1.183 · A quién esperas (le has añadido y aún no te ha añadido) ────────────────────────────────────────────────────
function Esperando({ d }) {
  if (!d.esperando.length) return null;
  return (
    <section aria-labelledby="am-esp-t">
      <h3 className="am-titulo" id="am-esp-t">
        Esperando a que te añadan
      </h3>
      <p className="am-nota">Les ha llegado un aviso. Cuando te añadan, seréis amigos.</p>
      <ul className="am-lista">
        {d.esperando.map((p) => (
          <li key={p.user_id}>
            <Avatar p={p} />
            <b>{p.alias}</b>
            <span className="am-sello am-sello--gris">Esperando</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── Lo que te ha llegado (el buzón de antes) ───────────────────────────────────────────────────────────────────────────
function Llegado({ d, books, actions, ocupado, hacer, setHoja, setAviso }) {
  const propuestas = d.juntos.filter((j) => j.estado === 'invitada' && !j.propuse);
  const mudanzas = d.mudanza?.recibidas ?? [];
  const vacio = !mudanzas.length && !d.llaves.length && !propuestas.length && !d.recomendaciones.length;
  const anadir = (l) => {
    actions.addBook({ title: l.titulo, author: l.autor || 'Autor desconocido', status: 'want' });
    setAviso(`«${l.titulo}» está en tu biblioteca, en Quiero leer.`);
  };
  if (vacio) return null;
  return (
    <section aria-labelledby="am-llega-t">
      <h3 className="am-titulo" id="am-llega-t">
        Te ha llegado
      </h3>
      <ul className="am-cartas">
      {mudanzas.map((m) => (
        <li key={m.id} className="am-carta am-carta--llave">
          <Avatar p={{ ...m, user_id: m.de }} />
          <div>
            <p>
              <b>{m.alias}</b> quiere vivir en tu edificio.
            </p>
            <p className="am-nota">Vendrá con su piso montado.</p>
            <button type="button" className="am-btn am-btn--tinta" onClick={() => abrirHoja({ tipo: 'responder', peticion: m })}>
              Contestar
            </button>
          </div>
        </li>
      ))}
      {d.llaves.map((k) => (
        <li key={k.codigo} className="am-carta am-carta--llave">
          <Avatar p={k} />
          <div>
            <p>
              <b>{k.alias}</b> te ha dado la llave de su edificio.
            </p>
            <p className="am-nota">Abre hasta el {diaCorto(k.caduca)}. Si te mudas, te llevas tu piso y tus muebles.</p>
            <button type="button" className="am-btn am-btn--tinta" disabled={ocupado} onClick={() => (d.mudanza && k.de ? abrirHoja({ tipo: 'pedir', amigo: { user_id: k.de, alias: k.alias } }) : setHoja({ tipo: 'mudarse', llave: k }))}>
              Mudarme
            </button>
          </div>
        </li>
      ))}
      {propuestas.map((j) => {
        const tengo = libroDe(books, j.titulo);
        return (
          <li key={j.id} className="am-carta am-carta--juntos">
            <Avatar p={j} />
            <div>
              <p>
                <b>{j.alias}</b> te propone leer a la vez <Libro l={j} />.
              </p>
              <p className="am-nota">Veréis el avance del otro en porcentaje, nada más.</p>
              <div className="am-carta__acciones">
                <button
                  type="button"
                  className="am-btn am-btn--tinta"
                  disabled={ocupado}
                  onClick={async () => {
                    if (!tengo) anadir(j);
                    await hacer(() => responderJuntos(j.id, true), `Leéis a la vez «${j.titulo}».`);
                  }}
                >
                  {tengo ? 'Leerlo a la vez' : 'Añadirlo y leerlo a la vez'}
                </button>
                <button type="button" className="am-btn am-btn--papel" disabled={ocupado} onClick={() => hacer(() => responderJuntos(j.id, false), 'Le has dicho que ahora no.')}>
                  Ahora no
                </button>
              </div>
            </div>
          </li>
        );
      })}
      {d.recomendaciones.map((r) => {
        const tengo = libroDe(books, r.titulo);
        return (
          <li key={r.id} className={r.vista ? 'am-carta' : 'am-carta am-carta--nueva'}>
            <Avatar p={r} />
            <div>
              <p>
                <b>{r.alias ?? 'Un amigo'}</b> te recomienda <Libro l={r} />.
              </p>
              <blockquote>«{FRASES[r.frase] ?? FRASES.te_gustara}»</blockquote>
              {tengo ? (
                <span className="am-sello am-sello--gris">Ya lo tienes</span>
              ) : (
                <button type="button" className="am-btn" onClick={() => anadir(r)}>
                  Añadir a Quiero leer
                </button>
              )}
            </div>
          </li>
        );
      })}
      </ul>
    </section>
  );
}

// ── Lo que ven de ti ───────────────────────────────────────────────────────────────────────────────────────────────────
const AJUSTES = [
  { id: 'leyendo', titulo: 'Qué leo ahora', texto: 'El título y el autor de lo que tienes empezado (hasta tres).' },
  { id: 'terminados', titulo: 'Qué termino', texto: 'Los cinco últimos libros que terminas y el día.' },
  { id: 'juntos', titulo: 'Mi avance cuando leemos a la vez', texto: 'El porcentaje del libro que leéis a la vez, solo para ese amigo.' },
];

function VistaAjustes({ d, ocupado, hacer }) {
  const cambiar = (id) => hacer(() => guardarAjustes({ ...d.ajustes, [id]: !d.ajustes[id] }), d.ajustes[id] ? 'Hecho: ya no lo ven.' : 'Hecho: tus amigos lo verán.');
  return (
    <>
      <p className="am-nota">Solo tus amigos (os seguís los dos), nunca el resto de la comunidad. Nunca tus notas, tus reseñas privadas ni tus páginas por día. Lo que apagas se borra del servidor.</p>
      <ul className="am-ajustes">
        {AJUSTES.map((a) => (
          <li key={a.id}>
            <label>
              <input type="checkbox" role="switch" checked={d.ajustes[a.id]} disabled={ocupado} onChange={() => cambiar(a.id)} />
              <span>
                <b>{a.titulo}</b>
                <small>{a.texto}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}

// ── Las hojas: recomendar, leer el mismo y mudarse ─────────────────────────────────────────────────────────────────────
function Hoja({ hoja, books, ocupado, hacer, onClose }) {
  const ref = useRef(null);
  const [libro, setLibro] = useState(null);
  const [frase, setFrase] = useState('te_gustara');
  const [filtro, setFiltro] = useState('');
  useEffect(() => {
    ref.current?.querySelector('h3')?.focus();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const candidatos = useMemo(() => {
    const base = hoja.tipo === 'recomendar' ? books.filter((b) => b.status === 'read') : books.filter((b) => b.status === 'reading' || b.status === 'want');
    const f = filtro.trim().toLowerCase();
    return base
      .filter((b) => !f || `${b.title} ${b.author}`.toLowerCase().includes(f))
      .sort((a, b) => String(b.finishedAt ?? b.updatedAt ?? '').localeCompare(String(a.finishedAt ?? a.updatedAt ?? '')))
      .slice(0, 12);
  }, [books, hoja.tipo, filtro]);

  const a = hoja.amigo;
  let cuerpo;
  if (hoja.tipo === 'mudarse') {
    const k = hoja.llave;
    cuerpo = (
      <>
        <h3 tabIndex={-1}>¿Te mudas al edificio de {k.alias}?</h3>
        <p>Te llevas tu piso y tus muebles; tu puerta será una de las libres. Si un día quieres, te puedes ir desde el telefonillo.</p>
        <div className="am-hoja-flot__acciones">
          <button
            type="button"
            className="am-btn am-btn--tinta"
            disabled={ocupado}
            onClick={async () => {
              if (await hacer(() => mudarse(k.codigo), `Ya vives en el edificio de ${k.alias}.`)) onClose();
            }}
          >
            Mudarme
          </button>
          <button type="button" className="am-btn am-btn--papel" onClick={onClose}>
            Ahora no
          </button>
        </div>
      </>
    );
  } else {
    const recomendando = hoja.tipo === 'recomendar';
    cuerpo = (
      <>
        <h3 tabIndex={-1}>{recomendando ? `Recomendar un libro a ${a.alias}` : `Leer el mismo libro que ${a.alias}`}</h3>
        <p className="am-nota">
          {recomendando ? 'Elige uno de los que has terminado y una frase: le llega a su Comunidad, en Amigos.' : 'Elige uno que estés leyendo o quieras leer. Si acepta, veréis el avance del otro en porcentaje.'}
        </p>
        <label className="am-filtro">
          <span className="px-sr">Filtrar tus libros</span>
          <input type="search" value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Busca entre tus libros" autoComplete="off" />
        </label>
        {candidatos.length === 0 ? (
          <p className="am-nada">{recomendando ? 'Aún no has terminado ningún libro.' : 'No tienes libros empezados ni por leer.'}</p>
        ) : (
          <ul className="am-libros" role="radiogroup" aria-label="Tus libros">
            {candidatos.map((b) => (
              <li key={b.id}>
                <button type="button" role="radio" aria-checked={libro?.id === b.id} onClick={() => setLibro(b)}>
                  <cite>{b.title}</cite>
                  <small>{b.author}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        {recomendando && (
          <fieldset className="am-frases">
            <legend>Con una frase</legend>
            {FRASES_IDS.map((id) => (
              <label key={id}>
                <input type="radio" name="am-frase" value={id} checked={frase === id} onChange={() => setFrase(id)} />
                <span>«{FRASES[id]}»</span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="am-hoja-flot__acciones">
          <button
            type="button"
            className="am-btn am-btn--tinta"
            disabled={!libro || ocupado}
            onClick={async () => {
              const l = { titulo: libro.title, autor: libro.author };
              const ok = recomendando
                ? await hacer(() => recomendar(a.user_id, l, frase), `Le has recomendado «${libro.title}» a ${a.alias}.`)
                : await hacer(() => proponerJuntos(a.user_id, l), `Le has propuesto a ${a.alias} leer a la vez «${libro.title}».`);
              if (ok) onClose();
            }}
          >
            {recomendando ? 'Recomendárselo' : 'Proponérselo'}
          </button>
          <button type="button" className="am-btn am-btn--papel" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </>
    );
  }
  // Encima de la pantalla, fuera de la hoja que se desplaza (con las variables de color de la Comunidad)
  return createPortal(
    <div className="comunidad-px am-velo" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <section
        ref={ref}
        className="am-hoja-flot"
        role="dialog"
        aria-modal="true"
        aria-label={hoja.tipo === 'mudarse' ? 'Mudarse' : hoja.tipo === 'recomendar' ? 'Recomendar un libro' : 'Leer el mismo libro'}
        data-escape-local="open"
      >
        {cuerpo}
      </section>
    </div>,
    document.body,
  );
}

export default AmigosApp;
