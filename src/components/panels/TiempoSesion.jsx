import { useState, useLayoutEffect, useRef } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { minutosSesion } from '../../domain/miDiaLector';
import { parseDay } from '../../domain/dates';
import { formatPercent } from '../../domain/books';
import { Cover } from '../shelf/BookItem';
import { DialogoBalance } from './BalanceLectura';
import './tiempoSesion.css';

const opciones = [5, 10, 15, 20, 30];
const conflicto = 'La sesión ha cambiado. Cierra el resumen y vuelve a abrirlo.';
const fallo = 'No se pudo guardar en este dispositivo. Vuelve a intentarlo.';

function Reloj({ text, write, valid }) {
  const n = valid ? Number(text) : 0;
  const step = (delta) => write(String(Math.max(1, Math.min(1440, n + delta))));
  return (
    <div className="ts-clock">
      <label htmlFor="ts-min">¿Cuánto tiempo leíste?</label>
      <div className="ts-dial">
        <button type="button" aria-label="Restar un minuto" onClick={() => step(-1)} disabled={n <= 1}>
          −
        </button>
        <div>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="55" fill="none" stroke="#547282" strokeWidth="4" />
            <circle
              className="ts-arc"
              cx="60"
              cy="60"
              r="55"
              fill="none"
              stroke="#ffce74"
              strokeWidth="5"
              pathLength="60"
              strokeDasharray="60"
              strokeDashoffset={60 - Math.min(n, 60)}
              strokeLinecap="round"
            />
          </svg>
          <input
            id="ts-min"
            inputMode="numeric"
            placeholder="—"
            value={text}
            onChange={(ev) => write(ev.target.value)}
            onFocus={(ev) => ev.target.select()}
            aria-invalid={Boolean(text && !valid)}
          />
          <span>minutos</span>
        </div>
        <button type="button" aria-label="Sumar un minuto" onClick={() => step(1)} disabled={n >= 1440}>
          +
        </button>
      </div>
      <div className="ts-quick">
        {opciones.map((x) => (
          <button type="button" key={x} aria-pressed={x === n} onClick={() => write(String(x))}>
            {x}
            <span>min</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Editor({ entry, book, recientes, close, done }) {
  const { state, actions } = useLibrary();
  const log = state.progress.readingLog;
  const original = useRef({ entry, book, log }).current;
  const old = minutosSesion(entry);
  const [text, setText] = useState(old ? String(old) : '');
  const [remove, ask] = useState(false);
  const [error, warn] = useState('');
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current.closest('dialog');
    dialog.scrollTop = 0;
    dialog.querySelector('h1').focus({ preventScroll: true });
  }, [remove]);
  const valid = /^[0-9]{1,4}$/.test(text) && Number(text) >= 1 && Number(text) <= 1440;
  const next = remove ? 0 : valid ? Number(text) : old;
  const changed = original.log !== log || original.entry !== entry || original.book !== book;
  const fecha = parseDay(entry.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
  const day = recientes.find((d) => d.date === entry.date);
  const grupo = day.grupos.find((g) => g.book.id === book.id);
  const num = grupo.entries.indexOf(entry) + 1;
  const percent = entry.unit === 'percent';
  const pos = (x) => (percent ? formatPercent(x) : x);
  const rango = entry.to == null ? '' : (percent ? '' : 'Pág. ') + (entry.from == null ? '' : pos(entry.from) + ' → ') + pos(entry.to);
  function save() {
    if (changed || next === old || (!remove && !valid)) return;
    try {
      const undo = actions.guardarHistorial(book, log, { type: 'minutosSesion', entry, minutes: remove ? null : next });
      if (!undo) return warn(conflicto);
      done(undo);
    } catch {
      warn(fallo);
    }
  }
  const cancel = () => {
    if (remove) {
      ask(false);
      warn('');
    } else close();
  };
  return (
    <DialogoBalance
      close={cancel}
      headingId="ts-title"
      title={remove ? '¿Quitar el tiempo?' : old ? 'Editar minutos' : 'Añadir minutos'}
      label={'Mi día lector · ' + fecha}
      back={remove ? 'Conservar tiempo' : 'Cancelar'}
    >
      <div ref={ref} className="ts-editor">
        {!remove && (
          <Reloj
            valid={valid}
            text={text}
            write={(val) => {
              setText(val);
              warn('');
            }}
          />
        )}
        <article>
          <span aria-hidden="true" className="bl-cover">
            <Cover book={book} steady />
          </span>
          <div>
            <h2>{book.title}</h2>
            <p>{book.author}</p>
            <strong>
              Sesión {num}
              {rango && ' · ' + rango}
            </strong>
          </div>
        </article>
        <div className="ts-totals" aria-live="polite">
          {[
            [fecha, day.minutos],
            ['Últimos 7 días', recientes.reduce((sum, d) => sum + d.minutos, 0)],
          ].map(([label, total]) => (
            <div key={label}>
              <span>{label}</span>
              <b>
                {total}
                {old !== next && ' → ' + (total - old + next)} min
              </b>
            </div>
          ))}
        </div>
        <p>
          {remove
            ? 'Se quitará solo el tiempo de esta sesión. El registro y el avance se conservarán.'
            : 'Solo cambia el tiempo de esta sesión. El avance y la fecha se conservan.'}
        </p>
        {(changed || error || (!remove && text && !valid)) && <p role="alert">{changed ? conflicto : error || 'Escribe entre 1 y 1440 minutos enteros.'}</p>}
        <button type="button" className="bl-close ts-save" disabled={changed || old === next} onClick={save}>
          {remove ? 'Quitar solo los minutos' : 'Guardar tiempo'}
        </button>
        {old > 0 && !remove && (
          <button
            type="button"
            className="ts-remove"
            onClick={() => {
              ask(true);
              warn('');
            }}
          >
            Quitar tiempo
          </button>
        )}
      </div>
    </DialogoBalance>
  );
}

export function TiempoSesion({ entry, book, recientes }) {
  const { actions } = useLibrary();
  const [editing, edit] = useState(false);
  const [undo, setUndo] = useState(null);
  const [error, warn] = useState('');
  function revert() {
    try {
      if (!actions.guardarHistorial(undo.previo.libro, undo.previo.log, undo)) return warn(conflicto);
      setUndo(null);
      warn('');
    } catch {
      warn(fallo);
    }
  }
  return (
    <>
      {undo && (
        <div className="ts-saved" role="status">
          ✓ Tiempo actualizado{' '}
          <button type="button" onClick={revert}>
            Deshacer
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <button type="button" className="ts-open" onClick={() => edit(true)}>
        {minutosSesion(entry) ? 'Editar minutos' : 'Añadir minutos'}
      </button>
      {editing && (
        <Editor
          entry={entry}
          book={book}
          recientes={recientes}
          close={() => edit(false)}
          done={(action) => {
            setUndo(action);
            warn('');
            edit(false);
          }}
        />
      )}
    </>
  );
}
