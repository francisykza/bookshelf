// 1.217 · Una economía que reconforte, bloque 1 (docs/qa/economia-reconfortante.md, A4): las cinco misiones de la semana, que
// estaban escondidas en una app del ordenador, a la vista en la hoja de don Celestino. Las mismas cifras de siempre (12 Libocoins
// cada una, una vez por semana; lo cobra el servidor con piso_reclamar_mision) y lo mismo que la app del ordenador: qué está
// cumplido lo calcula la biblioteca y cobrarlo lo apunta también en ella. Sin comunidad o sin la migración, no se enseña.
import { useState } from 'react';
import { playUiSound } from '../../audio/uiSounds';
import { missionStatus } from '../../domain/missions';
import { useLibrary } from '../../state/useLibrary';
import { MISION_TICKETS } from '../edificio/economy';
import { useMissionTickets } from '../edificio/useMissionTickets';

export function EncargoSemana() {
  const { state, actions } = useLibrary();
  const t = useMissionTickets();
  const [ocupada, setOcupada] = useState('');
  const [msg, setMsg] = useState('');
  if (t.status !== 'ready') return null;
  const misiones = missionStatus(state);
  const cobradas = misiones.filter((m) => t.cobrada(m.id)).length;
  const cobrar = async (m) => {
    setOcupada(m.id);
    setMsg('');
    try {
      await t.cobrar(m.id);
      if (!m.claimed) actions.claimMission(m.id);
      playUiSound('save-success');
      setMsg(`+${MISION_TICKETS} Libocoins por «${m.title}».`);
    } catch (e) {
      setMsg(`No se ha podido cobrar: ${e.message}`);
    } finally {
      setOcupada('');
    }
  };
  return (
    <section className="cel-semana" aria-label={`Encargos de la semana, ${cobradas} de ${misiones.length} cobrados`}>
      <h3 className="cel-semana__titulo">
        Los de la semana
        <small>
          {cobradas} de {misiones.length} · +{MISION_TICKETS} Libocoins cada uno
        </small>
      </h3>
      <ul className="cel-semana__lista">
        {misiones.map((m) => {
          const cobrada = t.cobrada(m.id);
          return (
            <li key={m.id} className="cel-semana__fila" data-mision={m.id} data-cobrada={cobrada || undefined}>
              <span className="cel-semana__texto">
                <b>{m.title}</b>
                <span className="cel-semana__avance">
                  <i className="cel-semana__barra" style={{ '--p': `${(m.value / m.target) * 100}%` }} aria-hidden="true" />
                  <small>
                    {m.value} / {m.target}
                  </small>
                </span>
              </span>
              {cobrada ? (
                <span className="cel-semana__ok">Cobrado</span>
              ) : m.done ? (
                <button type="button" className="cel-semana__cobrar" disabled={Boolean(ocupada)} onClick={() => cobrar(m)} aria-label={`Cobrar ${MISION_TICKETS} Libocoins por «${m.title}»`}>
                  {ocupada === m.id ? '…' : `+${MISION_TICKETS}`}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {msg ? (
        <p className="cel-semana__msg" role="status">
          {msg}
        </p>
      ) : null}
    </section>
  );
}
