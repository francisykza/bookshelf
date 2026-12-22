import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Bookmark, Pencil, Trash2, X } from 'lucide-react';
import { useLibrary } from '../../state/useLibrary';
import { fmtNum, percentRead, progressLabel } from '../../domain/books';
import { bookLog, ciclo, describeEntry, entryInput, entryText, planEditar, posicionVinculada, puedeRetroceder } from '../../domain/reading';
import { useAtras } from '../../hooks/useAtras';
import { modales } from '../ui/modalesAbiertos';
import './historial.css';

const fecha = (day) => {
  const date = new Date(day + 'T12:00:00');
  return Number.isNaN(date.getTime()) ? 'Sin fecha' : date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
};
const lugar = (entry, n) => (entry.unit === 'percent' ? fmtNum(n) + ' %' : 'pág. ' + n);
function tramo(entry) {
  if (entry.to == null || entry.from == null) return entryText(entry);
  return (entry.unit === 'percent' ? '' : 'Pág. ') + fmtNum(entry.from) + ' → ' + fmtNum(entry.to) + (entry.unit === 'percent' ? ' %' : '');
}
const obsoleto = 'La lectura ha cambiado. Cierra y vuelve a abrir la sesión.';
const fallo = 'No se ha podido guardar en este dispositivo. Revisa el espacio disponible y vuelve a intentarlo.';

function Editor({ datos, cerrar, listo }) {
  const { book, log, entry } = datos;
  const { actions } = useLibrary();
  const [text, escribir] = useState(entryInput(entry));
  const [borrar, confirmar] = useState(false);
  const [volver, retroceder] = useState(false);
  const [error, avisar] = useState('');
  const ref = useRef(null);
  const atras = () => (borrar ? confirmar(false) : cerrar());
  useAtras(true, cerrar);
  useAtras(borrar, () => confirmar(false));
  useLayoutEffect(() => {
    const d = ref.current,
      soltar = modales.abrir();
    d.showModal();
    return () => {
      d.close();
      soltar();
    };
  }, []);
  useLayoutEffect(() => {
    ref.current.querySelector(borrar ? '.hs-cancel' : 'header button').focus();
  }, [borrar]);
  const plan = planEditar(log, book, entry, text);
  const percent = entry.mode === 'percent';
  const linked = posicionVinculada(book, log, entry);
  const canReturn = puedeRetroceder(book, log, entry);
  const ajustar = (n) => escribir(fmtNum(Math.max(0, Number(text.replace(',', '.')) || 0) + n));
  const guardar = () => {
    try {
      const undo = actions.guardarHistorial(
        book,
        log,
        borrar ? { type: 'removeSession', sessionId: entry.id, retroceder: volver } : { type: 'editSession', sessionId: entry.id, text },
      );
      if (!undo) return avisar(obsoleto);
      listo(undo, borrar);
    } catch {
      avisar(fallo);
    }
  };
  const valor = plan.entry?.to,
    total = entry.unit === 'percent' ? 100 : entry.total || book.pageCount;
  return createPortal(
    <dialog
      className="hs-dialog"
      ref={ref}
      aria-labelledby="hs-title"
      onCancel={(e) => {
        e.preventDefault();
        atras();
      }}
    >
      <header>
        <div>
          <small>{fecha(entry.date).toUpperCase()}</small>
          <b id="hs-title">{borrar ? '¿Eliminar sesión?' : 'Editar sesión'}</b>
        </div>
        <button type="button" onClick={cerrar} aria-label="Cerrar editor">
          <X />
        </button>
      </header>
      <section>
        {borrar ? (
          <>
            <p className="question">
              Se quitará del historial esta sesión de <b>{book.title}</b>.
            </p>
            <p>
              <b>{entryText(entry)}</b>
              {entry.minutes > 0 ? ' · ' + entry.minutes + ' min' : ''}
            </p>
            {canReturn ? (
              <>
                <label className="choice">
                  <input type="radio" name="hs-pos" checked={!volver} onChange={() => retroceder(false)} />
                  Conservar el marcador en {lugar(entry, entry.to)}
                </label>
                <label className="choice">
                  <input type="radio" name="hs-pos" checked={volver} onChange={() => retroceder(true)} />
                  Volver a {lugar(entry, entry.from)}
                </label>
              </>
            ) : (
              <p>Tu marcador se mantendrá sin cambios.</p>
            )}
            <div className="actions">
              <button type="button" className="hs-cancel" onClick={() => confirmar(false)}>
                Cancelar
              </button>
              <button type="button" className="danger" onClick={guardar}>
                Eliminar
              </button>
            </div>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!plan.error && text !== entryInput(entry)) guardar();
            }}
          >
            <label htmlFor="hs-num">
              {percent ? 'Porcentaje alcanzado (%)' : entry.mode === 'page' ? 'Página alcanzada' : 'Páginas leídas en esta sesión'}
            </label>
            <div className="step">
              <button type="button" aria-label="Restar uno" disabled={!(Number(text.replace(',', '.')) >= 1)} onClick={() => ajustar(-1)}>
                −
              </button>
              <input
                id="hs-num"
                value={text}
                inputMode={percent ? 'decimal' : 'numeric'}
                onChange={(e) => escribir(e.target.value)}
                aria-invalid={!!plan.error}
                aria-describedby="hs-preview"
              />
              <button type="button" aria-label="Sumar uno" onClick={() => ajustar(1)}>
                +
              </button>
            </div>
            <div className="preview" id="hs-preview" aria-live="polite">
              {plan.error ? (
                <span className="hs-error">{plan.error}</span>
              ) : (
                <>
                  <small>
                    <Bookmark /> {linked ? 'Marcador del libro' : 'Tramo de esta sesión'}
                  </small>
                  <strong>{linked && valor != null ? tramo({ ...plan.entry, from: entry.to }) : tramo(plan.entry)}</strong>
                  {valor != null && total > 0 && (
                    <div className="track">
                      <i style={{ width: Math.min(100, (valor / total) * 100) + '%' }} />
                    </div>
                  )}
                  <small>{linked ? entryText(plan.entry) : 'Tu marcador se mantiene. ' + progressLabel(book)}</small>
                  {plan.avisoAjuste && <small>{plan.avisoAjuste}</small>}
                  {plan.position != null && plan.position === total && book.status !== 'read' && <small>El libro quedará terminado.</small>}
                  {plan.position != null && plan.position < total && book.status === 'read' && <small>El libro volverá a «Leyendo».</small>}
                </>
              )}
            </div>
            <div className="actions">
              <button className="primary" disabled={!!plan.error || text === entryInput(entry)}>
                Guardar cambios
              </button>
            </div>
            <button
              type="button"
              className="link"
              onClick={() => {
                avisar('');
                confirmar(true);
              }}
            >
              <Trash2 />
              Eliminar sesión
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="hs-error">
            {error}
          </p>
        )}
      </section>
    </dialog>,
    document.body,
  );
}

export default function Historial({ book, log, children }) {
  const { actions } = useLibrary();
  const [editor, editar] = useState(null);
  const [limite, mostrar] = useState(20);
  const [aviso, avisar] = useState(null);
  const [error, fallar] = useState('');
  const titulo = useRef(null);
  const lista = useMemo(() => bookLog(log, book.id).reverse(), [log, book.id]);
  const mins = lista.reduce((s, e) => s + (Number(e.minutes) || 0), 0);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => avisar(null), 8000);
    return () => clearTimeout(t);
  }, [aviso]);
  const listo = (undo, borrada) => {
    editar(null);
    avisar({ undo, borrada, hasta: Date.now() + 8000 });
    if (borrada) requestAnimationFrame(() => titulo.current?.focus({ preventScroll: true }));
  };
  const deshacer = () => {
    if (Date.now() >= aviso.hasta) return avisar(null);
    fallar('');
    const { previo } = aviso.undo;
    try {
      if (!actions.guardarHistorial(previo.libro, previo.log, aviso.undo))
        fallar('La lectura ha cambiado. No se ha deshecho para conservar los cambios posteriores.');
      avisar(null);
    } catch {
      fallar(fallo);
    }
  };
  return (
    <div className="hs">
      <div className="hero">
        <div className="gold">MI RECORRIDO</div>
        <h3>{progressLabel(book)}</h3>
        <div className="track">
          <i style={{ width: percentRead(book) + '%' }} />
        </div>
        <div className="row">
          <span>
            <BookOpen />
            {lista.length} {lista.length === 1 ? 'sesión' : 'sesiones'}
            {mins > 0 ? ' · ' + (mins >= 60 ? Math.floor(mins / 60) + ' h ' : '') + (mins % 60) + ' min' : ''}
          </span>
          {book.pageCount > 0 && book.trackBy !== 'percent' && <span>{fmtNum(percentRead(book))} % leído</span>}
        </div>
      </div>
      <h3 ref={titulo} tabIndex={-1}>
        Mis sesiones
      </h3>
      {!lista.length && <p>Aún no hay sesiones registradas de este libro.</p>}
      <div>
        {lista.slice(0, limite).map((e, i) => {
          const esActual = i === 0 && posicionVinculada(book, log, e);
          const lectura = ciclo(book, e);
          const detalle = describeEntry(e, { compact: true });
          return (
            <article key={e.id} style={{ animationDelay: Math.min(i, 4) * 45 + 'ms' }}>
              <div>
                <time>
                  {fecha(e.date)}
                  {esActual && (
                    <span className="flag">
                      <Bookmark />
                      Marcador
                    </span>
                  )}
                </time>
                {book.pastReads?.length > 0 && <small>{lectura ? 'Lectura ' + lectura : 'Lectura sin identificar'}</small>}
                <strong>{tramo(e)}</strong>
                <small>
                  {[detalle.correction ? 'Corrección' : e.from != null && detalle.advance, e.minutes > 0 && e.minutes + ' min'].filter(Boolean).join(' · ')}
                </small>
              </div>
              <button
                type="button"
                aria-label={'Editar sesión del ' + fecha(e.date) + ', ' + tramo(e)}
                onClick={() => {
                  avisar(null);
                  fallar('');
                  editar({ book, log, entry: e });
                }}
              >
                <Pencil />
              </button>
            </article>
          );
        })}
      </div>
      {lista.length > limite && (
        <button type="button" onClick={() => mostrar(limite + 20)}>
          Ver registros anteriores
        </button>
      )}
      <details>
        <summary>Fechas de lectura</summary>
        {children}
      </details>
      {editor && <Editor datos={editor} cerrar={() => editar(null)} listo={listo} />}
      {aviso && (
        <div className="hs-notice" role="status">
          {aviso.borrada ? 'Sesión eliminada' : 'Sesión actualizada'}{' '}
          <button type="button" onClick={deshacer}>
            Deshacer
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="hs-error">
          {error}
        </p>
      )}
    </div>
  );
}
