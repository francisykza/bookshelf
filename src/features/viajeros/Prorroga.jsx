import { useState } from 'react';
import { addDays, dayKey, parseDay } from '../../domain/dates';
import { formatPercent, progressLabel } from '../../domain/books';
import { equivalentePagina, planValido, repartoPlan } from '../../domain/planLectura';
import { planViaje } from '../../domain/viajeros';
import './prorroga.css';

const shift = (key, n) => dayKey(addDays(parseDay(key), n));
const fecha = (key) => parseDay(key).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const amount = (p) => (!p?.rows.length ? '—' : p.percent ? (p.rows[0].amount / 10).toLocaleString('es-ES') + ' pp' : p.rows[0].amount + ' pág.');
function Compare({ left, right, a, b }) {
  return (
    <div className="comparar306">
      <div>
        <small>{left}</small>
        <b>{a}</b>
      </div>
      <span aria-hidden="true">→</span>
      <div>
        <small>{right}</small>
        <b key={b}>{b}</b>
      </div>
    </div>
  );
}
function Semana({ preview, today }) {
  return (
    <div className="semana306" aria-label="Próximos siete días">
      {Array.from({ length: 7 }, (_, i) => {
        const date = shift(today, i),
          row = preview.rows.find((r) => r.date === date);
        return (
          <span key={date} style={{ '--i': i }} data-lectura={!!row} title={fecha(date)}>
            {parseDay(date).toLocaleDateString('es-ES', { weekday: 'short' })}
            <b>{row ? (preview.percent ? (row.amount / 10).toLocaleString('es-ES') : row.amount) : '–'}</b>
          </span>
        );
      })}
    </div>
  );
}
export function Prorroga({ c, book, loan, today, cover, send, savePlan, back, service }) {
  const options = [3, 7, 14],
    [days, choose] = useState(7);
  const pending = c.prorroga === 'pedida',
    approved = c.prorroga === 'aceptada',
    denied = c.prorroga === 'denegada',
    asking = !c.prorroga && !c.out;
  const alias = c.alias || 'El lector';
  const old = approved ? shift(c.vence, -c.dias) : c.vence;
  const due = approved ? c.vence : shift(c.vence, c.dias || days);
  const before =
    book && loan && !c.out
      ? planValido(book.readingPlan)
        ? repartoPlan(book, book.readingPlan, today)
        : planViaje(book, { ...loan, due: old }, today)
      : null;
  const preview = loan && !c.out ? planViaje(book, { ...loan, due }, today) : null;
  const row = preview?.rows[0],
    disabled = !!service.error || service.busy;
  const act = (action, label, secondary = false, invalid = false) => (
    <button
      className={secondary ? 'back' : 'go'}
      disabled={disabled || invalid}
      onClick={() => send(action, c, action === 'pedir_plazo' ? { dias: days } : {})}
    >
      {label}
    </button>
  );
  return (
    <div className="ruta304">
      <article className="hero plazo306">
        <section>
          {cover}
          <div>
            <small>
              {c.out ? 'Lo tiene ' : 'De '}
              {alias}
            </small>
            <h2>{c.titulo}</h2>
            <small>{c.autor}</small>
            <strong>Devolución · {fecha(c.vence)}</strong>
          </div>
        </section>
        {asking && (
          <>
            {book && (
              <p>
                {progressLabel(book)}
                {book.trackBy !== 'percent' && book.pageCount ? ' · ' + equivalentePagina(book.currentPage, book.pageCount) : ''}
              </p>
            )}
            <h3>¿Cuánto tiempo necesitas?</h3>
            <div className="elegir306">
              {options.map((n) => (
                <button key={n} disabled={disabled || shift(old, n) <= today} aria-pressed={days === n} onClick={() => choose(n)}>
                  +{n} días<small>{fecha(shift(old, n))}</small>
                </button>
              ))}
            </div>
          </>
        )}
        {pending && c.out && (
          <blockquote>
            ¿Podría quedarme el libro {c.dias} días más?<b>— {alias}</b>
          </blockquote>
        )}
        {(pending || denied) && <Compare left="Fecha actual" right={denied ? 'Solicitada' : 'Nueva fecha'} a={fecha(old)} b={fecha(due)} />}
        {(asking || approved) && row && (
          <>
            <Compare left={book.readingPlan ? 'Plan actual' : 'Sin prórroga'} right="Con prórroga" a={amount(before)} b={amount(preview)} />
            <p>
              Próxima meta · {row.date === today ? 'Hoy' : fecha(row.date)}
              <strong aria-live="polite">
                {preview.percent
                  ? 'Hasta el ' + formatPercent(row.target / 10)
                  : 'Hasta la página ' + row.target + ' · ' + equivalentePagina(row.target, preview.total)}
              </strong>
            </p>
            {approved && (
              <>
                <h3>¿Ajustamos tu plan?</h3>
                <small>{preview.percent ? 'Puntos porcentuales' : 'Páginas'} por día · Vista previa</small>
                <Semana preview={preview} today={today} />
                <p>
                  Fin el {fecha(preview.plan.end)}. Se respetan tus días de lectura. {book.status === 'want' ? 'Pasará a Leyendo.' : ''}
                </p>
                <button className="go" disabled={disabled} onClick={() => savePlan(c, book, preview.plan)}>
                  {book.readingPlan ? 'Actualizar Mi semana' : 'Añadir a Mi semana'}
                </button>
              </>
            )}
          </>
        )}
        {(asking || approved) && !row && <p>{book?.pausedAt ? 'Tu pausa se mantiene.' : 'Sin metas disponibles para este plazo.'}</p>}
        {asking && (
          <>
            <p>{due <= today ? 'Elige una fecha futura.' : 'Solo se comparte la fecha solicitada. Tu progreso es privado.'}</p>
            {act('pedir_plazo', 'Pedir hasta el ' + fecha(due) + ' con Lúa', false, due <= today || !c.alias)}
          </>
        )}
        {pending &&
          (c.out ? (
            <>
              <p>{due <= today ? 'El plazo solicitado ya pasó.' : 'Si aceptas, cambiará la fecha en las dos bibliotecas.'}</p>
              {act('ampliar', 'Aceptar hasta el ' + fecha(due), false, due <= today || !c.alias)}
              {act('mantener', 'Mantener el ' + fecha(old), true)}
            </>
          ) : (
            <>
              <p>Esperando respuesta de {alias}. Tu plan sigue igual.</p>
              {act('retirar_plazo', 'Retirar petición')}
            </>
          ))}
        {denied && <p>Se mantienen la fecha y tu plan de lectura.</p>}
        {(approved || denied) && act('leer_plazo', approved && book?.readingPlan ? 'Conservar mi plan actual' : 'Entendido', !!row && approved)}
        {service.error && (
          <button className="back" onClick={() => service.run()}>
            {service.error} Actualizar
          </button>
        )}
      </article>
      <button className="back" disabled={service.busy} onClick={back}>
        Volver
      </button>
    </div>
  );
}
