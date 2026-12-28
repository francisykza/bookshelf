import { useEffect, useMemo, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { Cover } from '../shelf/BookItem';
import { formatPercent, fmtNum } from '../../domain/books';
import { sesionesTexto } from '../../domain/calendario';
import { parseDay } from '../../domain/dates';
import { minutosSesion, progresoMeta, siguienteMeta } from '../../domain/miDiaLector';
import './miDiaLector.css';

const posicion = (n, pct) => (pct ? formatPercent(n) : 'Pág. ' + n);
const rango = (a, b, pct) => posicion(a, pct) + ' → ' + (pct ? formatPercent(b) : b);
const avance = (pag, puntos) =>
  [pag > 0 ? pag + (pag === 1 ? ' página' : ' páginas') : '', puntos > 0 ? fmtNum(puntos / 10) + (puntos === 10 ? ' punto' : ' puntos') : '']
    .filter(Boolean)
    .join(' · ');
function tramo(entries) {
  const primero = entries[0],
    ultimo = entries.at(-1),
    pct = primero.unit === 'percent';
  if (primero.from == null || !entries.every((e, i) => e.to != null && e.unit === primero.unit && (!i || entries[i - 1].to === e.from))) return '';
  return rango(primero.from, ultimo.to, pct);
}

function LibroDia({ grupo, meta, today }) {
  const { book, entries, pages, puntos, minutos } = grupo;
  const recorrido = tramo(entries);
  const dato = [avance(pages, puntos), minutos ? minutos + ' min' : ''].filter(Boolean).join(' · ');
  return (
    <details className="md-card">
      <summary>
        <span aria-hidden="true" className="log-pick__cover">
          <Cover book={book} steady />
        </span>
        <span className="md-data">
          <b>{book.title}</b>
          <span>{recorrido || sesionesTexto(entries.length)}</span>
          {dato && <strong>{dato}</strong>}
          {meta && (
            <span className={'md-meta' + (meta.done ? ' md-done' : '')}>
              <span className="md-bar" aria-hidden="true">
                <i style={{ width: progresoMeta(meta, today) + '%' }} />
              </span>
              {meta.done ? '✓ Meta cumplida' : 'Meta del día · ' + posicion(meta.percent ? meta.target / 10 : meta.target, meta.percent)}
            </span>
          )}
        </span>
        <ChevronDown size={17} aria-hidden="true" />
      </summary>
      <div className="md-detail">
        <strong>{sesionesTexto(entries.length)}</strong>
        {entries.map((e, i) => (
          <div key={e.id ?? i}>
            <span>
              {tramo([e]) ||
                avance(e.pages, e.unit === 'percent' ? Math.round(e.delta * 10) : 0) ||
                (e.to != null ? posicion(e.to, e.unit === 'percent') : 'Sesión ' + (i + 1))}
            </span>
            <b>{minutosSesion(e) ? e.minutes + ' min' : 'Sin tiempo'}</b>
          </div>
        ))}
      </div>
    </details>
  );
}

export function MiDiaLector({ today, diario, items, log, onPick, volver }) {
  const { grupos, minutos, sesiones, sinTiempo } = diario;
  const inicio = useRef(null);
  useEffect(() => {
    inicio.current?.focus({ preventScroll: true });
  }, []);
  const metas = new Map(items.map((m) => [m.book.id, m]));
  const siguiente = useMemo(() => siguienteMeta(items, log, today), [items, log, today]);
  const fecha = parseDay(today).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
  return (
    <section className="md-panel" ref={inicio} tabIndex={-1} aria-label={'Resumen de hoy · ' + fecha}>
      <div className="md-totals">
        <div>
          <b>{minutos ? minutos + ' min' : '—'}</b>
          {sinTiempo ? 'registrados' : 'de lectura'}
        </div>
        <div>
          <b>{sesiones}</b>
          {sesiones === 1 ? 'sesión' : 'sesiones'}
        </div>
        <div>
          <b>{grupos.length}</b>
          {grupos.length === 1 ? 'libro' : 'libros'}
        </div>
      </div>
      {sinTiempo > 0 && <p>{sesionesTexto(sinTiempo)} sin tiempo registrado.</p>}
      <div className="md-line">
        <h4>Lo que has leído</h4>
        <span>{items.length ? items.filter((m) => m.done).length + ' de ' + items.length + (items.length === 1 ? ' meta' : ' metas') : 'Sin metas'}</span>
      </div>
      {!sesiones && <p>Todavía no has registrado lecturas hoy.</p>}
      {grupos.map((g) => (
        <LibroDia key={g.book.id} grupo={g} meta={metas.get(g.book.id)} today={today} />
      ))}
      {siguiente ? (
        <div className="md-next">
          <small>Si tienes otro rato</small>
          <h4>{siguiente.minutos ? 'Unos ' + siguiente.minutos + ' min para tu meta' : 'Tu próxima meta'}</h4>
          <p>
            <em>{siguiente.book.title}</em> ·{' '}
            {siguiente.percent ? rango(siguiente.current / 10, siguiente.target / 10, true) : rango(siguiente.current, siguiente.target, false)}
          </p>
          <button type="button" onClick={() => onPick(siguiente.book.id, true)}>
            Registrar lectura
          </button>
        </div>
      ) : (
        items.length > 0 && <p>¡Has cumplido todas las metas de hoy!</p>
      )}
      <button type="button" className="md-back" onClick={volver}>
        Volver a Mi semana
      </button>
    </section>
  );
}
