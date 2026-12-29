import { useEffect, useMemo, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { Cover } from '../shelf/BookItem';
import { SesionesDia, posicion, rango, avance, tramo } from './SesionesDia';
import { sesionesTexto } from '../../domain/calendario';
import { parseDay } from '../../domain/dates';
import { progresoMeta, siguienteMeta } from '../../domain/miDiaLector';
import './miDiaLector.css';
import { DiasRecientes } from './DiasRecientes';

function LibroDia({ grupo, meta, today, recientes }) {
  const { book, entries, pages, puntos, minutos } = grupo;
  const recorrido = tramo(entries);
  const dato = [recorrido ? sesionesTexto(entries.length) : avance(pages, puntos), minutos ? minutos + ' min' : ''].filter(Boolean).join(' · ');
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
      <SesionesDia recientes={recientes} grupo={grupo} meta={meta} today={today} />
    </details>
  );
}

export function MiDiaLector({ today, recientes, dia, setDia, items, log, onPick, volver }) {
  const { grupos, minutos, sesiones, sinTiempo } = recientes.find(d => d.date === dia);
  const hoy = dia === today;
  const inicio = useRef(null);
  useEffect(() => {
    inicio.current?.focus({ preventScroll: true });
  }, []);
  const metas = new Map(items.map((m) => [m.book.id, m]));
  const siguiente = useMemo(() => siguienteMeta(items, log, today), [items, log, today]);
  const fecha = parseDay(dia).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
  return (
    <section className="md-panel" ref={inicio} tabIndex={-1} aria-label={'Resumen · ' + fecha}>
      <DiasRecientes dias={recientes} dia={dia} elegir={setDia} />
      <div key={dia} className="dr-page">
      <div className="dr-date">
        <h4 aria-live="polite">{fecha}</h4>
        {!hoy && <button type="button" onClick={() => {
          setDia(today);
          inicio.current?.querySelector('.dr-days button:last-child')?.focus({preventScroll:true});
        }}>Volver a hoy</button>}
      </div>
      {(sesiones > 0 || hoy) && <div className="md-totals">
        <div>
          <b>{minutos ? minutos + ' min' : '—'}</b>
        </div>
        <div>
          <b>{sesiones}</b>{' '}
          {sesiones === 1 ? 'sesión' : 'sesiones'}
        </div>
        <div>
          <b>{grupos.length}</b>{' '}
          {grupos.length === 1 ? 'libro' : 'libros'}
        </div>
      </div>}
      {sinTiempo > 0 && <p>{sesionesTexto(sinTiempo)} sin tiempo registrado.</p>}
      {hoy && <div className="md-line">
        <h4>Lo que has leído</h4>
        <span>{items.length ? items.filter((m) => m.done).length + ' de ' + items.length + (items.length === 1 ? ' meta' : ' metas') : 'Sin metas'}</span>
      </div>}
      {!sesiones && <div className="dr-empty">
        <img src="/assets/correo/lua.webp" alt="" />
        <h4>{hoy ? 'Todavía no has registrado lecturas hoy.' : 'Sin lecturas registradas'}</h4>
        <span>Puedes consultar otro día en la barra superior.</span>
      </div>}
      {grupos.map((g) => (
        <LibroDia recientes={recientes} key={g.book.id} grupo={g} meta={hoy ? metas.get(g.book.id) : null} today={today} />
      ))}
      {hoy && (siguiente ? (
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
      ))}
      </div>
      <button type="button" className="md-back" onClick={volver}>
        Volver a Mi semana
      </button>
    </section>
  );
}
