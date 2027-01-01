import { useEffect, useRef } from 'react';
import { dayKey } from '../../domain/dates';
import { formatPercent, progressLabel, percentRead } from '../../domain/books';
import { equivalentePagina } from '../../domain/planLectura';
import { paisajeDia } from '../../domain/miDiaLector';
import { Cover } from '../shelf/BookItem';
import './miRato.css';

function meta(data, book) {
  if (data.day !== dayKey()) return 'Sesión iniciada el ' + data.day.split('-').reverse().join('/');
  if (data.libre) return 'Lectura libre · ' + data.time + ' min';
  return 'Meta de hoy · ' + (data.percent ? formatPercent(data.goal / 10) : 'Pág. ' + data.goal + ' · ' + equivalentePagina(data.goal, book.pageCount));
}
export function ResumenRato({ data, book }) {
  return (
    <div className="mr-summary" role="status">
      <b>{data.minutes ? data.minutes + ' min en el reloj' : 'Menos de un minuto'}</b>
      <span>{meta(data, book)}</span>
    </div>
  );
}
export function TarjetaRato({ book }) {
  return (
    <div className="mr-card">
      <span aria-hidden="true" className="log-pick__cover">
        <Cover book={book} steady />
      </span>
      <div>
        <h3>{book.title}</h3>
        {book.author}
        <b>
          {progressLabel(book)}
          {book.pageCount && book.trackBy !== 'percent' ? ' · ' + formatPercent(percentRead(book)) : ''}
        </b>
        <div className="mr-progress">
          <i style={{ width: percentRead(book) + '%' }} />
        </div>
      </div>
    </div>
  );
}
export function MiRato({ acompanar, timer, book, luz, cancel, continuar, salir }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [cancel]);
  const seconds = Math.ceil(timer.remaining / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  if (!book)
    return (
      <div className="mr-panel">
        <p>Esta lectura ya no está disponible. No se ha registrado ningún avance.</p>
        <button onClick={salir}>Volver</button>
      </div>
    );
  return (
    <div className="mr-panel">
      <TarjetaRato book={book} />
      <div className="mr-scene" style={{ '--vista-reloj': 'url(' + paisajeDia(dayKey(), luz) + ')' }}>
        <div className="mr-face" data-resumed={timer.guide.resumed}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="94" fill="none" stroke="#688092" strokeWidth="5" />
            <circle
              cx="100"
              cy="100"
              r="94"
              fill="none"
              stroke="#f8cb70"
              strokeWidth="6"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 * (1 - timer.remaining / timer.total)}
            />
          </svg>
          <small>{timer.running ? 'Leyendo' : 'En pausa'}</small>
          <b role="timer">
            {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}
          </b>
          de {timer.guide.time} min
        </div>
        <strong>{meta(timer.guide, book)}</strong>
      </div>
      {cancel ? (
        <div role="alertdialog" aria-label="Sesión en pausa">
          <p>El reloj está en pausa. Si sales, perderás el tiempo de esta sesión.</p>
          <button type="button" ref={ref} onClick={continuar}>
            Volver al reloj
          </button>
          <button type="button" onClick={salir}>
            Salir sin registrar
          </button>
        </div>
      ) : (
        <>
          <div className="mr-buttons">
            <button ref={ref} type="button" onClick={timer.running ? timer.pause : timer.start}>
              {timer.running ? 'Pausar' : 'Reanudar'}
            </button>
            <button type="button" className="mr-end" onClick={timer.finishGuided}>
              Terminar
            </button>
          </div>
          {acompanar && <button className="mr-libo" type="button" onClick={acompanar}><img alt="" src="/assets/libo/poses/lee.webp" />Leer con Libo</button>}
          <p>Puedes terminar antes. Las pausas quedan fuera del tiempo de lectura.</p>
        </>
      )}
    </div>
  );
}
