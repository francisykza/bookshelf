// 1.169 · Los avisos, donde antes estaba Amigos en el ordenador del piso (docs/qa/comunidad-amigos.md, bloque 4). Dos piezas con
// los mismos datos (`useAvisos`):
// - `AvisosTarjeta`: la tarjeta «Avisos» del escritorio, con los tres más recientes;
// - `AvisosApp`: la pantalla «Avisos» (todos).
// Cada aviso lleva a su sitio (`onIr(destino)`): el regalo, a tu piso, donde está envuelto; el post-it y el dibujo, a Recibidas de
// tu tablón; lo de amigos (recomendaciones, propuestas para leer a la vez y llaves), a la Comunidad, en Amigos. Sin sonidos de
// aviso, cuentas atrás ni prisas: lo que hay, hasta que lo abres, lo lees o lo respondes.
import { useEffect, useRef } from 'react';
import { ReaderAvatar } from '../../../components/avatars/ReaderAvatar';
import { PortIcon } from '../../../ui/PortIcon';
import { BOTONES, cuantosDe, fraseDe, horaDe } from './avisos';
import { abrirHoja, escucharMudanza } from '../../edificio/vivirCon';
import { olvidarAvisos, useAvisos } from './useAvisos';
import './avisos.css';

const ICONO = { regalo: 'regalo', postit: 'chincheta', dibujo: 'lapiz', recomendacion: 'libro', juntos: 'amigos', llave: 'llave', amigo: 'amigos', restaurado: 'libro', porRestaurar: 'libro', mudanza: 'edificio' };
const QUE = 'regalos, post-its, dibujos, recomendaciones, propuestas para leer a la vez, llaves y quien quiere ser tu amigo';

function Cara({ a }) {
  return (
    <span className="pp-av-cara">
      <ReaderAvatar userId={a.de ?? undefined} avatarId={a.avatar_id} alias={a.alias} size="list" decorative />
      <span className="pp-av-cara__tipo">
        <PortIcon name={ICONO[a.tipo]} size={24} />
      </span>
    </span>
  );
}

/** Lo que se dice si no hay avisos que enseñar (o no puede haberlos). */
function Vacio({ estado }) {
  if (estado === 'cargando') return <p className="pp-av-nota">Mirando el buzón…</p>;
  if (estado === 'fuera') return <p className="pp-av-nota">Con tu cuenta, aquí te llegarán {QUE}.</p>;
  if (estado === 'apagada') return <p className="pp-av-nota">Activa la comunidad en tu perfil para recibir {QUE}.</p>;
  if (estado === 'error') return <p className="pp-av-nota">Ahora no se pueden ver tus avisos. Prueba en un rato.</p>;
  return <p className="pp-av-nota">Nada nuevo. Aquí te llegarán {QUE}.</p>;
}

// 1.250: contestada la mudanza, la lista vuelve a preguntar
function useAlMudarse(refrescar) {
  const ref = useRef(refrescar);
  useEffect(() => {
    ref.current = refrescar;
  });
  useEffect(() => escucharMudanza(() => ref.current()), []);
}

const ir = (onIr, a) => {
  // 1.250: a quien quiere vivir contigo se le contesta aquí mismo
  if (a.tipo === 'mudanza') {
    abrirHoja({ tipo: 'responder', peticion: a.peticion });
    return;
  }
  olvidarAvisos();
  onIr(a.destino);
};

export function AvisosTarjeta({ onOpen, onIr }) {
  const { estado, avisos, refrescar } = useAvisos();
  useAlMudarse(refrescar);
  const primeros = avisos.slice(0, 3);
  return (
    <section className="pp-reading pp-av-card" aria-labelledby="pp-av-card-title">
      <h3 id="pp-av-card-title">
        Avisos
        {avisos.length > 0 && <span className="pp-av-nuevos">{cuantosDe(avisos.length)}</span>}
      </h3>
      <div className="pp-av-card__body">
        {primeros.length ? (
          <ul className="pp-av-lista pp-av-lista--corta">
            {primeros.map((a) => (
              <li key={a.id}>
                <button type="button" className="pp-av-fila" data-name={`aviso:${a.destino}`} onClick={() => ir(onIr, a)} aria-label={`${a.alias} ${fraseDe(a)} ${BOTONES[a.destino]}`}>
                  <Cara a={a} />
                  <span className="pp-av-texto">
                    <span>
                      <b>{a.alias}</b> {fraseDe(a)}
                    </span>
                    {horaDe(a.t) && <small className="pp-av-hora">{horaDe(a.t)}</small>}
                  </span>
                  <PortIcon name="flecha" className="pp-av-ir" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Vacio estado={estado} />
        )}
        <button type="button" className="pp-btn pp-btn--primary" data-name="Ver los avisos" onClick={onOpen}>
          {avisos.length > primeros.length ? `Ver los ${avisos.length} avisos` : 'Ver los avisos'}
        </button>
      </div>
    </section>
  );
}

export function AvisosApp({ onIr }) {
  const { estado, avisos, quitar, refrescar } = useAvisos();
  useAlMudarse(refrescar);
  return (
    <div className="pp-av-app">
      <header className="pp-av-app__head">
        <PortIcon name="sobre" size={48} />
        <div>
          <h3>Lo que te ha llegado</h3>
          <p>De tus amigos y tus vecinos. Cada aviso te lleva a su sitio y se va cuando lo abres, lo lees o lo respondes; con la ×, lo quitas de aquí.</p>
        </div>
      </header>
      {avisos.length ? (
        <ul className="pp-av-lista" aria-label={`${avisos.length} ${avisos.length === 1 ? 'aviso' : 'avisos'}`}>
          {avisos.map((a) => (
            <li key={a.id} className="pp-av-item" data-tipo={a.tipo}>
              <Cara a={a} />
              <div className="pp-av-texto">
                <p>
                  <b>{a.alias}</b> {fraseDe(a)}
                </p>
                {horaDe(a.t) && <small className="pp-av-hora">{horaDe(a.t)}</small>}
              </div>
              <button type="button" className="pp-btn" onClick={() => ir(onIr, a)} aria-label={`${BOTONES[a.destino]}: ${a.alias} ${fraseDe(a)}`}>
                {BOTONES[a.destino]}
              </button>
              {/* 1.230 · Quitarlo de la lista (solo el aviso, en este aparato: lo que hay detrás sigue en su sitio) */}
              <button type="button" className="pp-av-quitar" data-name="quitar-aviso" onClick={() => quitar(a.id)} aria-label={`Quitar el aviso: ${a.alias} ${fraseDe(a)}`} title="Quitar el aviso">
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Vacio estado={estado} />
      )}
    </div>
  );
}
