import { useMemo, useState } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { useCloud } from '../../state/cloudSync';
import { useLuzBarrio } from '../../components/book/useLuzBarrio';
import { estacionDelMes } from '../../domain/calendario';
import { monthOf, yearSummary } from '../../domain/monthSummary';
import './year.css';

const names = 'Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre'.split(' ');
const number = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });
const count = (n, one, many) => number.format(n) + ' ' + (n === 1 ? one : many);
export function YearBooks({ selected, onSelect, onOpen }) {
  const { state } = useLibrary();
  const cloud = useCloud();
  const light = useLuzBarrio();
  const [direction, setDirection] = useState(0);
  const year = Number(selected.slice(0, 4)),
    index = Number(selected.slice(5)) - 1;
  const now = monthOf();
  const { months, totals } = useMemo(
    () => yearSummary({ books: state.books, log: state.progress.readingLog }, year),
    [state.books, state.progress.readingLog, year],
  );
  const current = months[index];
  const view = (i) => 'url(/assets/library/calendario-266/' + estacionDelMes(i) + '-' + light + '.webp)';
  function turn(delta) {
    setDirection(delta);
    const next = year + delta + selected.slice(4);
    onSelect(next > now && delta > 0 ? now : next);
  }
  if (cloud?.status === 'loading') return <p role="status">Abriendo el álbum…</p>;
  return (
    <section className="annual" data-luz={light} aria-label="Álbum anual">
      <div className="annual-banner" style={{ '--vista': view(index) }}>
        <small>LIBOTOWN · MI DIARIO</small>
        <h2>Tu año en libros</h2>
        <div>
          <button type="button" aria-label="Año anterior" disabled={year <= 1000} onClick={() => turn(-1)}>
            ‹
          </button>
          <span aria-live="polite">{year}</span>
          <button type="button" aria-label="Año siguiente" disabled={year >= Number(now.slice(0, 4))} onClick={() => turn(1)}>
            ›
          </button>
        </div>
      </div>
      <div className="annual-stats">
        {[
          ['Libros', 'finishedCount'],
          ['Sesiones', 'sessions'],
          ['Páginas', 'pages'],
          ['Días', 'days'],
        ].map(([label, key]) => (
          <div key={key}>
            <b>{number.format(totals[key])}</b>
            {label}
          </div>
        ))}
      </div>
      <small>✦　SELLOS DEL BARRIO　✦</small>
      <div className="annual-sheet" key={year} data-turn={direction}>
        {months.map((m, i) => (
          <div key={m.month} style={{ '--delay': i * 32 + 'ms' }}>
            <button
              type="button"
              disabled={m.month > now}
              aria-pressed={i === index}
              aria-label={names[i] + ', ' + count(m.finishedCount, 'libro', 'libros') + ', ' + count(m.pages, 'página', 'páginas')}
              onClick={() => onSelect(m.month)}
            >
              <span style={{ backgroundImage: view(i), backgroundPosition: [10, 50, 90][i % 3] + '% center' }}>
                <strong>{m.finishedCount}</strong>
              </span>
              <b>{names[i]}</b>
              {number.format(m.pages)} pág.
            </button>
          </div>
        ))}
      </div>
      <div className="annual-detail">
        <div aria-live="polite">
          <b>
            {names[index]} · {count(current.finishedCount, 'libro', 'libros')}
          </b>
          {count(current.sessions, 'sesión', 'sesiones')} · {count(current.days, 'día', 'días')} de lectura
        </div>
        <button type="button" onClick={onOpen}>
          Ver mes ›
        </button>
      </div>
      {!!(totals.converted || totals.unknown) && (
        <p>
          {totals.converted > 0 ? 'Incluye páginas estimadas a partir de porcentajes. ' : ''}
          {totals.unknown > 0 ? 'Hay avances sin equivalencia en páginas.' : ''}
        </p>
      )}
    </section>
  );
}
