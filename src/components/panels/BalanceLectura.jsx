import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { modales } from '../ui/modalesAbiertos';
import { useAtras } from '../../hooks/useAtras';
import { dayKey, parseDay } from '../../domain/dates';
import { fmtNum, formatPercent } from '../../domain/books';
import { equivalentePagina } from '../../domain/planLectura';
import { metaBalance } from '../../domain/balanceLectura';
import { useLibrary } from '../../state/useLibrary';
import { Cover } from '../shelf/BookItem';
import { MarcaLectura } from '../book/MarcaLectura';
import './balanceLectura.css';

function Ruta({ goal, entry, pos }) {
  const { remaining, progress, target, start } = goal;
  const pages = entry.unit === 'pages';
  const unit = pages ? 'página' : 'punto';
  return (
    <div className="bl-route">
      <small>Tu meta de hoy</small>
      <h2>
        {remaining === 0 ? '¡Meta cumplida!' : (remaining === 1 ? 'Te falta ' : 'Te faltan ') + fmtNum(remaining) + ' ' + unit + (remaining === 1 ? '' : 's')}
      </h2>
      <div className="bl-track" aria-hidden="true">
        <i style={{ width: progress + '%' }}>
          <svg width="35" height="31" viewBox="0 0 35 31">
            <path fill="#fff1bc" d="M17 3L4 21H17ZM19 8V21H31Z" />
            <path fill="#ffb951" d="M0 22L17 25L35 22L26 30H9Z" />
            <path fill="#f9713e" d="M17 2L5 0L17 6Z" />
          </svg>
        </i>
      </div>
      <div className="bl-end">
        <span>{pos(start)}</span>
        {remaining > 0 && entry.to > start && <b>{pos(entry.to)}</b>}
        <span>{pos(target)}</span>
      </div>
      <p>
        {remaining ? 'Objetivo' : 'Objetivo alcanzado'} · {pages ? 'Pág. ' + target + ' · ' + equivalentePagina(target, entry.total) : formatPercent(target)}
      </p>
    </div>
  );
}
export function DialogoBalance({ close, label, back, children, title = 'Tu rato de lectura', headingId = 'bl-title' }) {
  const ref = useRef(null);
  useAtras(true, close);
  useLayoutEffect(() => {
    const d = ref.current,
      release = modales.abrir();
    d.showModal();
    d.querySelector('h1').focus({ preventScroll: true });
    return () => {
      d.close();
      release();
    };
  }, []);
  return createPortal(
    <dialog
      className="bl-dialog"
      aria-labelledby={headingId}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <small>{label}</small>
        <h1 tabIndex={-1} id={headingId}>
          {title}
        </h1>
      </header>
      <section>
        {children}
        <button type="button" className="bl-close" onClick={close}>
          {back}
        </button>
      </section>
    </dialog>,
    document.body,
  );
}

export function BalanceLectura({ item, close, valid }) {
  const { state } = useLibrary();
  const { entry, before, control } = item;
  const book = control.book;
  const mark = state.settings.readingMarks?.[book.id];
  const today = dayKey();
  const goal = metaBalance(before, entry, today);
  const pages = entry.unit === 'pages';
  const pos = (n) => (pages ? 'Pág. ' + n : formatPercent(n));
  return (
    <DialogoBalance close={close} label={'Registro rápido · '+(entry.date === today ? 'Hoy' : parseDay(entry.date).toLocaleDateString('es-ES'))} back="Cerrar resumen">
      {!valid ? (
        <p>La lectura ha cambiado. Consulta el historial para ver el registro actualizado.</p>
      ) : (
        <>
          <div className="bl-stats">
            {entry.minutes > 0 && (
              <div>
                <b>{entry.minutes}</b>
                {entry.minutes === 1 ? 'minuto' : 'minutos'}
              </div>
            )}
            {entry.delta != null && (
              <div>
                <b>+{fmtNum(entry.delta)}</b>
                {pages ? (entry.delta === 1 ? 'página' : 'páginas') : entry.delta === 1 ? 'punto' : 'puntos'}
              </div>
            )}
            {goal && (
              <div>
                <b>{goal.progress} %</b>de la meta
              </div>
            )}
            {!goal && (
              <div>
                <b>✓</b>Guardado
              </div>
            )}
          </div>
          <article>
            <span aria-hidden="true" className="bl-cover">
              <Cover book={book} steady />
            </span>
            <div>
              <h2>{book.title}</h2>
              <p>{book.author}</p>
              {entry.to != null && (
                <strong>
                  {entry.from != null && pos(entry.from) + ' → '}
                  {pos(entry.to)}
                  {pages && entry.total ? ' de ' + entry.total : ''}
                </strong>
              )}
              {pages && entry.to != null && entry.total > 0 && <p>{equivalentePagina(entry.to, entry.total)} del libro</p>}
            </div>
          </article>
          {goal && <Ruta goal={goal} entry={entry} pos={pos} />}
          {book.status === 'reading' && !book.pausedAt && entry.date === today && (
            <MarcaLectura book={book}>
              <span aria-hidden="true">✦</span>
              <span>
                <strong>{mark ? 'Editar marcapáginas' : 'Dejar un marcapáginas'}</strong>
                <em>{mark?.chapter || mark?.position || 'Apunta dónde seguir la próxima vez.'}</em>
              </span>
              <b aria-hidden="true">›</b>
            </MarcaLectura>
          )}
        </>
      )}
    </DialogoBalance>
  );
}
