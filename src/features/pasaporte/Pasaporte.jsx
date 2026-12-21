import { SellosCompartidos } from './SellosCompartidos';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLibrary } from '../../state/useLibrary';
import { useCommunity } from '../social/hooks/useCommunity';
import { ReaderAvatar } from '../../components/avatars/ReaderAvatar';
import { useAtras } from '../../hooks/useAtras';
import { parseDay } from '../../domain/dates';
import { viajeLector } from './viajeLector';
import './pasaporte.css';

const fecha = (d) => parseDay(d).toLocaleDateString('es-ES', { dateStyle: 'medium' });
const numero = (n) => n.toLocaleString('es-ES', { useGrouping: 'always' });
const avance = (s) => numero(s.valor) + ' de ' + numero(s.meta) + (s.meta === 1 ? '' : ' ' + s.unidad);
const vistos = new Map();

function Sello({ s, nuevo = false }) {
  return (
    <div
      className={'stamp' + (nuevo ? ' nuevo' : '')}
      style={{ '--ink': s.tinta, '--tilt': [-4, 3, -2, 3, -3, 4][s.i] + 'deg', '--turno': s.i * 75 + 'ms' }}
      aria-hidden="true"
    >
      <img src={s.imagen} alt="" />
      <i>{['I', 'II', 'III', 'IV', 'V', 'VI'][s.i]}</i>
      <b>LIBOTOWN</b>
    </div>
  );
}

function Ficha({ s, album, cerrar }) {
  const ref = useRef(null);
  useAtras(true, cerrar);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={s.nombre}
      data-escape-local="open"
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        cerrar();
      }}
    >
      <small>{s.obtenido ? 'Sello conseguido' : 'Sello por conseguir'}</small>
      <Sello s={s} />
      <h2>{s.nombre}</h2>
      <p>{s.requisito}</p>
      <p className="frase">{s.historia}</p>
      <strong>{s.obtenido ? (s.fecha ? 'Conseguido el ' + fecha(s.fecha) : 'Conseguido · Sin fecha registrada') : avance(s)}</strong>
      <br />
      <button type="button" onClick={cerrar}>
        {album ? 'Volver al álbum' : 'Volver a mi viaje'}
      </button>
    </dialog>
  );
}

function Coleccion({ sellos, total, abrir, cuenta }) {
  const [anteriores] = useState(() => vistos.get(cuenta) ?? []);
  useEffect(() => {
    vistos.set(
      cuenta,
      sellos.filter((s) => s.obtenido).map((s) => s.i),
    );
  }, [cuenta, sellos]);
  return (
    <section className="album">
      <small>✦ Colección del puerto ✦</small>
      <h2>Mis sellos</h2>
      <p>{total} de 6 conseguidos</p>
      <div className="bar">
        <div style={{ width: (total / 6) * 100 + '%' }} />
      </div>
      <div className="pas-sellos">
        {sellos.map((s) => (
          <button type="button" key={s.i} onClick={() => abrir(s.i)} className={s.obtenido ? '' : 'locked'}>
            <Sello s={s} nuevo={s.obtenido && !anteriores.includes(s.i)} />
            {s.nombre}
            <span>{s.obtenido ? 'Conseguido' : avance(s)}</span>
          </button>
        ))}
      </div>
      <p>Toca un sello para descubrir su historia.</p>
    </section>
  );
}

export default function Pasaporte({ cerrar }) {
  const {
    state: {
      books,
      progress: { readingLog },
    },
  } = useLibrary();
  const { userId, profile } = useCommunity({ autoload: true });
  const { libros, paginas, dias, hitos, sellos, proximo } = useMemo(() => viajeLector(books, readingLog), [books, readingLog]);
  const total = sellos.filter((s) => s.obtenido).length;
  const [album, cambiar] = useState(false);
  const [indice, abrir] = useState(null);
  const ref = useRef(null);
  const alias = profile?.alias || 'Mi biblioteca';
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return createPortal(
    <dialog
      className="pasaporte-lector"
      data-escape-local="open"
      aria-label="Pasaporte lector"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        cerrar();
      }}
    >
      <div className="pas-libro">
        <header>
          <small>✦ Libotown</small>
          <h1>
            Pasaporte
            <br />
            lector
          </h1>
          <button type="button" aria-label="Volver a Mi diario" onClick={cerrar}>
            ×
          </button>
        </header>
        <nav aria-label="Pasaporte lector">
          <button type="button" aria-pressed={!album} onClick={() => cambiar(false)}>
            Mi viaje
          </button>
          <button type="button" aria-pressed={album} onClick={() => cambiar(true)}>
            Sellos · {total}/6
          </button>
        </nav>
        {album ? (
          <Coleccion cuenta={userId} sellos={sellos} total={total} abrir={abrir} />
        ) : (
          <section>
            <div className="id">
              <ReaderAvatar userId={userId} alias={alias} avatarId={profile?.avatar_id} size="profile" decorative />
              <div>
                <small>Identidad lectora</small>
                <h2>{alias}</h2>
                <p>
                  {hitos.length
                    ? 'En ruta desde ' + parseDay(hitos[0].date).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
                    : 'Tu historia en Libotown'}
                </p>
              </div>
            </div>
            <div className="nums">
              <div>
                <b>{numero(libros)}</b>Libros leídos
              </div>
              <div>
                <b>{numero(paginas)}</b>Páginas
              </div>
              <div>
                <b>{numero(dias)}</b>Días de lectura
              </div>
            </div>
            <h3>Mi travesía</h3>
            <div className="line">
              {hitos.map((h, i) => (
                <div key={i}>
                  <em>{fecha(h.date)}</em>
                  {h.texto}
                  {h.titulo && (
                    <>
                      {' '}
                      · <i>{h.titulo}</i>
                    </>
                  )}
                </div>
              ))}
              {!hitos.length && (
                <p>{libros ? 'Los libros sin fecha cuentan para tus sellos.' : 'Registra una lectura en el diario para comenzar tu travesía.'}</p>
              )}
            </div>
            <button type="button" className="next" onClick={() => (proximo ? abrir(proximo.i) : cambiar(true))}>
              <img src={proximo?.imagen ?? sellos[5].imagen} alt="" />
              <div>
                <small>{proximo ? 'Tu próximo sello' : 'Colección completa'}</small>
                <b>{proximo?.nombre ?? 'Ver mis seis sellos'}</b>
                {proximo && (
                  <>
                    <br />
                    {proximo.meta === 1 ? proximo.requisito : avance(proximo)}
                  </>
                )}
              </div>
              <i aria-hidden="true">›</i>
            </button>
          </section>
        )}
        {userId && profile?.user_id === userId && <SellosCompartidos key={userId} userId={userId} propios={sellos} miembro={profile.community_enabled} />}
        <footer>✦　 LIBOTOWN　 ✦</footer>
        {indice !== null && <Ficha s={sellos[indice]} album={album} cerrar={() => abrir(null)} />}
      </div>
    </dialog>,
    document.body,
  );
}
