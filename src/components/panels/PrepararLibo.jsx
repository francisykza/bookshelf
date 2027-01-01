import { useEffect, useRef, useState } from 'react';
import { progressLabel, trackUnit, progress } from '../../domain/books';
import { semanaLectora } from '../../domain/semanaLectora';
import './prepararLibo.css';

export function detalleLibo(book, day, time) {
  const meta = semanaLectora([book], day).days[0].items.find((m) => !m.done);
  return { id: book.id, cycle: book.startedAt ?? null, day, time, percent: trackUnit(book) === 'percent', goal: meta?.target ?? null, libre: !meta };
}

export function PrepararLibo({ book, mark, disponible, cerrar, empezar }) {
  const [time, elegir] = useState(20);
  const [saliendo, salir] = useState(false);
  const inicio = useRef(null);
  const lanzar = useRef(null);
  lanzar.current = empezar;
  useEffect(() => {
    if (!saliendo) return;
    if (!disponible || !book) {
      salir(false);
      return;
    }
    const reloj = setTimeout(() => lanzar.current(time), 320);
    return () => clearTimeout(reloj);
  }, [saliendo, time, disponible, book?.id]);
  useEffect(() => {
    inicio.current?.focus({ preventScroll: true });
  }, []);
  function empezarAhora() {
    if (!disponible || saliendo) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) empezar(time);
    else salir(true);
  }
  const texto = book && [progressLabel(book), trackUnit(book) === 'pages' ? progress(book) + ' %' : null].filter(Boolean).join(' · ');
  return (
    <div className="r344 r345">
      <div className="r344-plano">
        <img src="/assets/libo/poses/lee.webp" alt="Libo leyendo" />
      </div>
      <section className="ficha345" data-salida={saliendo}>
        <div className="cinta345" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="26" fill="#ffda82">
            <path d="M2 19l10 3h18l-7 5H9zM15 5v15H5zm2 3 10 12H17z" />
          </svg>
        </div>
        <button type="button" aria-label="Volver al piso" className="cerrar345" onClick={cerrar}>
          ×
        </button>
        <small>Leer con Libo</small>
        {book ? (
          <>
            <h2>{book.title}</h2>
            <p>{texto}</p>
            {mark && (mark.chapter || mark.note) && (
              <div className="nota345">
                <strong>{mark.chapter || 'Tu marcapáginas'}</strong>
                {mark.note && <div>{mark.note}</div>}
                {mark.position && mark.position !== progressLabel(book) && <em>Marca anterior · {mark.position}</em>}
              </div>
            )}
            {disponible ? (
              <>
                <div className="tiempo345" role="group" aria-label="Duración de la sesión">
                  {[10, 20, 30, 45].map((n) => (
                    <button type="button" key={n} disabled={saliendo} aria-pressed={time === n} onClick={() => elegir(n)}>
                      {n} min
                    </button>
                  ))}
                </div>
                <button ref={inicio} type="button" disabled={saliendo} className="iniciar345" onClick={empezarAhora}>
                  Empezar a leer
                </button>
              </>
            ) : (
              <p role="status">Ya tienes una sesión o un informe pendiente. Termínalo antes de empezar otra lectura.</p>
            )}
          </>
        ) : (
          <p>Esta lectura ya no está disponible.</p>
        )}
      </section>
    </div>
  );
}
