import { useMemo, useRef, useState } from 'react';
import { useLibrary } from '../../../state/useLibrary';
import { weekKey, parseDay } from '../../../domain/dates';
import { Cover } from '../../../components/shelf/BookItem';
import { Libocoin } from '../../../ui/Libocoin';
import { MISION_TICKETS } from '../economy';
import { cartaSemanal } from './cartaSemanal';
import './carta342.css';

const avisos = {
  loading: 'Consultando el saldo…',
  'signed-out': 'Inicia sesión y activa la comunidad para cobrar.',
  'no-community': 'Activa la comunidad en tu perfil para cobrar.',
  soon: 'No se pudo consultar la caja. Vuelve a abrir el vestíbulo para reintentar.',
};
const medidas = { pages: 'páginas', quotes: 'citas', pomodoro: 'sesiones', finish: 'libro', review: 'reseña' };
const hechos = {
  pages: '150 páginas leídas',
  quotes: 'Dos citas guardadas',
  pomodoro: 'Dos sesiones completas',
  finish: 'Libro terminado',
  review: 'Reseña escrita',
};

export function CartaConserje({ fecha, ...props }) {
  const semana = weekKey(parseDay(fecha));
  return <Carta key={semana} {...props} fecha={fecha} semana={semana} />;
}

function Carta({ alias, onEncargo, missions, t, fecha, semana, enSesion, onFloor }) {
  const { state, actions } = useLibrary();
  const [ocupado, cambiando] = useState('');
  const [mensaje, anunciar] = useState('');
  const [fiesta, celebrar] = useState('');
  const bloqueo = useRef(false);
  const lista = useRef(null);
  const saldo = useRef(null);
  const vuelo = useRef(null);
  const encargos = useMemo(() => missions.map((m) => ({ ...m, done: m.done || t.cobrada(m.id) })), [missions, t]);
  const { ideas, destacada, actual } = useMemo(() => cartaSemanal(state, fecha, encargos, enSesion), [state, fecha, encargos, enSesion]);
  const idea = ideas[destacada?.id];
  const completos = encargos.filter((m) => m.done);
  const pendientes = completos.filter((m) => !t.cobrada(m.id));
  const perfecta = completos.length === encargos.length;
  const cambio = (i) => i.destino === 'cafe' && i.book && !enSesion && i.book.id !== actual?.id;

  function ir(i) {
    if (i.destino === 'cafe') {
      if (cambio(i)) actions.setSettings({ currentBookId: i.book.id });
      onFloor('cafe');
    } else onEncargo(i.book.id, i.destino);
  }

  async function cobrar(m, event) {
    if (bloqueo.current || !m.done || t.cobrada(m.id) || t.status !== 'ready' || semana !== weekKey()) return;
    bloqueo.current = true;
    const origen = event.currentTarget.getBoundingClientRect();
    cambiando(m.id);
    anunciar('');
    celebrar('');
    try {
      const inv = await t.cobrar(m.id);
      if (!inv?.reclamadas?.includes('mision:' + m.id + ':' + semana)) throw new Error('No se pudo verificar el cobro.');
      if (semana !== weekKey()) return;
      if (!m.claimed) actions.claimMission(m.id);
      anunciar('Cobrado · ' + m.title + '. Saldo: ' + inv.tickets + ' Libocoins.');
      if (saldo.current && vuelo.current && inv.tickets > t.tickets) {
        const fin = saldo.current.getBoundingClientRect();
        vuelo.current.style.setProperty('--dx', origen.left + origen.width / 2 - fin.left - fin.width / 2 + 'px');
        vuelo.current.style.setProperty('--dy', origen.top + origen.height / 2 - fin.top - fin.height / 2 + 'px');
        celebrar(m.id);
      }
    } catch {
      anunciar('No pudimos confirmar el cobro. Comprueba tu conexión y vuelve a intentarlo.');
    } finally {
      bloqueo.current = false;
      cambiando('');
    }
  }
  const premio = (m) =>
    t.cobrada(m.id) ? (
      <b>Cobrado</b>
    ) : t.status === 'ready' ? (
      <button type="button" className="c342-oro" disabled={!!ocupado} onClick={(e) => cobrar(m, e)}>
        {ocupado === m.id ? '…' : 'Cobrar ' + MISION_TICKETS}
        <Libocoin size={19} />
      </button>
    ) : (
      <b>Hecho</b>
    );
  return (
    <div className="c342">
      <div className="c342-puerto" data-perfecta={perfecta}>
        <strong>{perfecta ? '¡Semana perfecta!' : 'Tu semana en el puerto'}</strong>
        <span>{completos.length} de 5 encargos</span>
        <div aria-hidden="true">
          {encargos.map((m, i) => (
            <i key={i} style={{ '--i': i }} data-luz={i < completos.length} />
          ))}
        </div>
      </div>
      <div className="c342-caja">
        <small>{t.status === 'ready' ? 'En tu casillero' : avisos[t.status]}</small>
        {t.status === 'ready' && (
          <b ref={saldo}>
            <Libocoin size={18} />
            {t.tickets} Libocoins
            <span ref={vuelo} aria-hidden="true">
              {fiesta &&
                [0, 1, 2].map((n) => (
                  <i key={fiesta + n} style={{ '--i': n }}>
                    <Libocoin size={21} />
                  </i>
                ))}
            </span>
          </b>
        )}
      </div>
      {idea ? (
        <article className="c342-nota">
          <div className="c342-libro">
            {idea.book && (
              <div className="c342-portada">
                <Cover book={idea.book} steady />
              </div>
            )}
            <div>
              <small>Para ti{alias ? ', ' + alias : ''}</small>
              <h5>{idea.book?.title ?? 'Un rato de lectura'}</h5>
              <p>{idea.texto}</p>
            </div>
          </div>
          <div className="c342-meta">
            <div>
              <b>
                Semana · {destacada.value}/{destacada.target} {medidas[destacada.id]}
              </b>
              <progress value={destacada.value} max={destacada.target} aria-label={destacada.title} />
            </div>
            <span aria-label={MISION_TICKETS + ' Libocoins'}>
              <Libocoin size={23} />+{MISION_TICKETS}
            </span>
          </div>
          {cambio(idea) && <small>Al entrar será tu lectura actual.</small>}
          <button type="button" className="c342-ir" disabled={!!ocupado} onClick={() => ir(idea)}>
            {idea.accion}
          </button>
        </article>
      ) : (
        <p className="c342-fin">
          {perfecta
            ? 'Has iluminado todas las ventanas. El lunes te espera una nueva carta.'
            : 'Disfruta del descanso. Elige un libro en tu biblioteca para recibir otra sugerencia.'}
        </p>
      )}
      {pendientes.length > 0 && (
        <div className="c342-pago">
          <strong>✓ {hechos[pendientes[0].id]}</strong>
          {premio(pendientes[0])}
        </div>
      )}
      <div className="c342-estado" role="status">
        {mensaje}
      </div>
      {!idea && !perfecta && !actual && (
        <button type="button" className="c342-ir" onClick={() => onEncargo(null, 'add')}>
          Añadir un libro
        </button>
      )}
      <details
        ref={lista}
        onToggle={(e) => {
          if (e.currentTarget.open) lista.current?.querySelector('summary')?.scrollIntoView({ block: 'start' });
        }}
      >
        <summary>
          <span>Ver los 5 encargos</span>
          <span>Ocultar encargos</span>
        </summary>
        <ul>
          {encargos.map((m) => (
            <li className="gh-task" key={m.id}>
              <div>
                <strong>{m.title}</strong>
                <small>
                  {m.done ? '✓ Completado' : m.value + ' / ' + m.target} · {MISION_TICKETS} Libocoins
                </small>
                {!m.done && ideas[m.id] && cambio(ideas[m.id]) && <small>Al entrar, «{ideas[m.id].book.title}» será tu lectura actual.</small>}
              </div>
              {m.done ? (
                premio(m)
              ) : ideas[m.id] ? (
                <button type="button" disabled={!!ocupado} onClick={() => ir(ideas[m.id])}>
                  {ideas[m.id].accion}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        <small>Cada lunes llegan nuevos encargos. Puedes cobrar cada uno una vez por semana, también desde el ordenador o con don Celestino.</small>
      </details>
    </div>
  );
}
