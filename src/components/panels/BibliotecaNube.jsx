import { useLayoutEffect, useRef, useState } from 'react';
import { Cloud, Smartphone, X, Check } from 'lucide-react';
import { Cover } from '../shelf/BookItem';
import { formatPercent, percentRead, positionOf, trackUnit } from '../../domain/books';
import { planValido, repartoPlan } from '../../domain/planLectura';
import { dayKey } from '../../domain/dates';
import { cantidades } from '../../state/copias';
import { useAtras } from '../../hooks/useAtras';
import './bibliotecaNube.css';

const names = { device: 'Este dispositivo', cloud: 'Mi cuenta' };
const choices = ['device', 'cloud'];
const labels = { device: 'Usar la versión local', cloud: 'Usar la versión de mi cuenta' };
function fecha(value) {
  return value ? new Date(value).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Versión local';
}
function meta(b) {
  if (b.pausedAt) return 'En pausa';
  if (!b.readingPlan || b.status !== 'reading') return b.status === 'reading' ? 'Sin plan' : b.estado;
  const today = dayKey();
  const r = repartoPlan(b, b.readingPlan, today);
  if (r.completed) return 'Meta cumplida';
  if (r.error) return 'Revisar el plan';
  if (r.rows[0]?.date !== today) return 'Hoy descansas';
  return 'Hasta ' + (r.percent ? 'el ' + formatPercent(r.rows[0].target / 10) : 'la pág. ' + r.rows[0].target);
}
function Resumen({ b, types, other }) {
  if (!b) return <b>No está en la biblioteca</b>;
  const progress = types.includes('Progreso') || types.includes('Plan de lectura') || !other;
  const showQuotes = types.includes('Citas') || !other;
  const pct = percentRead(b);
  return (
    <>
      {progress && (
        <>
          <b>
            {trackUnit(b) === 'pages' ? 'Pág. ' + positionOf(b) + ' · ' : ''}
            {formatPercent(pct)}
          </b>
          <span className="bn-bar">
            <i style={{ width: Math.max(0, Math.min(100, pct)) + '%' }} />
          </span>
          <span>{meta(b)}</span>
        </>
      )}
      {types.includes('Estado') && !progress && <b>{b.estado}</b>}
      {showQuotes && (
        <b>
          {b.citas} {b.citas === 1 ? 'cita' : 'citas'} {other && b.citas > other.citas && <mark>+{b.citas - other.citas}</mark>}
        </b>
      )}
      {types.includes('Sesiones') && (
        <b>
          {b.sesiones} {b.sesiones === 1 ? 'sesión' : 'sesiones'}
        </b>
      )}
    </>
  );
}
function Diferencia({ row, selected }) {
  const { device, cloud, tipos = [], titulo, detalle } = row;
  const book = device || cloud;
  const columns = selected ? [selected] : choices;
  const extra = detalle
    .split(' · ')
    .filter((t) => !t.includes(' / ') && !['plan de lectura o pausa diferente', 'citas distintas', 'sesiones distintas'].includes(t));
  if (book && device && cloud && tipos.includes('Citas') && device.citas === cloud.citas) extra.push('Texto o datos de citas diferentes');
  if (book && device && cloud && tipos.includes('Sesiones') && device.sesiones === cloud.sesiones) extra.push('Sesiones distintas');
  return (
    <article>
      <div className="bn-lead">
        {book && (
          <span className="bn-cover" aria-hidden="true">
            <Cover book={book} steady />
          </span>
        )}
        <div>
          <h4>{titulo}</h4>
          <small>{book ? [...tipos, ...extra].join(' · ') : detalle}</small>
        </div>
      </div>
      {book && (tipos.length > 0 || !cloud || !device || cloud.title !== device.title) && (
        <div className="bn-data">
          {columns.map((k) => {
            const b = row[k],
              other = row[k === 'cloud' ? 'device' : 'cloud'];
            return (
              <div key={k}>
                <small>{selected ? 'Tras confirmar' : k === 'device' ? 'Dispositivo' : 'Cuenta'}</small>
                {b && other && b.title !== other.title && <b>{b.title}</b>}
                <Resumen b={b} types={tipos} other={other} />
                {b && tipos.includes('Plan de lectura') && planValido(b.readingPlan) && <small>Fin · {b.readingPlan.end.split('-').reverse().join('/')}</small>}
                {selected && other && (!b || other.citas > b.citas || (trackUnit(other) === trackUnit(b) && positionOf(other) > positionOf(b))) && (
                  <small className="bn-warning">
                    {!b
                      ? 'Este libro solo quedará en la copia.'
                      : (other.citas > b.citas ? 'La copia conserva ' + other.citas + ' citas. ' : '') +
                        (trackUnit(other) === trackUnit(b) && positionOf(other) > positionOf(b) ? 'El avance mayor quedará en la copia.' : '')}
                  </small>
                )}
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
export function LuaCopia({ success }) {
  return (
    <div className={'bn-info' + (success ? ' bn-ok' : '')} role={success ? 'status' : undefined}>
      <img src="/assets/correo/lua.webp" alt="" />
      <b>{success ? 'Copia de seguridad guardada' : 'Antes de elegir'}</b>
      {success
        ? 'Se ha aplicado la versión ' + (success === 'cloud' ? 'de tu cuenta' : 'local') + '. La anterior está en el historial de copias de este dispositivo.'
        : 'Guardaremos una copia de la versión que sustituyas en este dispositivo.'}
    </div>
  );
}
export function BibliotecaNube({ cloud, later, done }) {
  const current = cloud.conflict;
  const [review, setReview] = useState(null);
  const [limit, setLimit] = useState(6);
  const title = useRef(null);
  const active = review?.comparison === current;
  const selected = active ? review.choice : null;
  const busy = cloud.status === 'syncing';
  const rows = current.diferencias;
  const reset = () => {
    setReview(null);
    setLimit(6);
  };
  useAtras(active, () => {
    if (!busy) reset();
  });
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true });
    const veil = title.current?.closest('.panel-veil');
    if (veil) veil.scrollTop = 0;
    const panel = title.current?.closest('.panel');
    if (panel) panel.scrollTop = 0;
  }, [active, current, cloud.error]);
  const pick = (choice) => {
    setReview({ comparison: current, choice });
    setLimit(6);
  };
  const confirm = async () => {
    if (!selected || busy || !active) return;
    if (await cloud.resolve(selected, current)) done(selected);
  };
  const list = (
    <>
      {rows.slice(0, limit).map((row, i) => (
        <Diferencia key={i} row={row} selected={selected} />
      ))}
      {rows.length > limit && (
        <button type="button" disabled={busy} onClick={() => setLimit((n) => n + 12)}>
          Ver más cambios ({rows.length - limit})
        </button>
      )}
    </>
  );
  return (
    <div className="bn-pane">
      <header>
        <small>Mi cuenta · Libotown</small>
        <h2>
          Mi biblioteca
          <br />
          en la nube
        </h2>
        <button type="button" disabled={busy} aria-label="Volver a mi cuenta" onClick={later}>
          <X size={20} />
        </button>
      </header>
      <section>
        <h3 ref={title} tabIndex={-1}>
          {active ? '¿Qué versión conservas?' : 'Hay dos versiones'}
        </h3>
        {cloud.error ? (
          <p role="alert">{cloud.error}</p>
        ) : review && !active ? (
          <p role="alert">La biblioteca ha cambiado. Compara de nuevo antes de elegir.</p>
        ) : null}
        {!active ? (
          <>
            <p>
              {current.reason === 'first' ? 'Tu cuenta y este dispositivo tienen datos distintos.' : 'Se guardaron cambios en dos sitios.'} Compara antes de
              elegir.
            </p>
            <div className="bn-pair">
              {choices.map((k) => (
                <div key={k}>
                  <small>{names[k]}</small>
                  <b>{fecha(current[k].updatedAt)}</b>
                  <span>{cantidades(current[k])}</span>
                </div>
              ))}
            </div>
            <h5>Qué ha cambiado</h5>
            {rows.length ? list : <p>No detectamos diferencias en las lecturas. Puede haber otros cambios, como los ajustes.</p>}
            <LuaCopia />
            <button type="button" className="bn-go" disabled={busy} onClick={() => pick(null)}>
              Revisar las opciones ›
            </button>
            <button type="button" disabled={busy} onClick={later}>
              Decidir más tarde
            </button>
          </>
        ) : (
          <>
            <p>La elección se aplica a toda la biblioteca. Los cambios de ambas versiones no se combinarán.</p>
            {choices.map((k) => {
              const Icon = k === 'cloud' ? Cloud : Smartphone;
              return (
                <button type="button" key={k} className="bn-pick" aria-pressed={selected === k} disabled={busy} onClick={() => pick(k)}>
                  <Icon />
                  <span>
                    {names[k]}
                    <small>
                      {fecha(current[k].updatedAt)} · {cantidades(current[k])}
                    </small>
                  </span>
                  <i>{selected === k && <Check size={16} />}</i>
                </button>
              );
            })}
            <div aria-live="polite" key={selected || 'none'} className="bn-result">
              {selected ? (
                <>
                  <h5>Así quedará tu biblioteca</h5>
                  {list}
                  <p>
                    Se sustituirá la versión {selected === 'cloud' ? 'de este dispositivo' : 'de tu cuenta'}. La anterior se guardará en el historial de copias
                    de este dispositivo.
                  </p>
                </>
              ) : (
                <p>Selecciona una opción para ver el resultado.</p>
              )}
            </div>
            <button type="button" className="bn-go" disabled={busy || !selected} onClick={confirm}>
              {busy ? 'Verificando la copia…' : labels[selected] || 'Elige una versión'}
            </button>
            <button type="button" disabled={busy} onClick={reset}>
              Volver a comparar
            </button>
          </>
        )}
      </section>
    </div>
  );
}
