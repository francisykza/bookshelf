import { useEffect, useRef } from 'react';
import './relojLibo.css';
export function RelojLibo({ timer, book, volver }) {
  const pausa = useRef(null);
  useEffect(() => {
    pausa.current?.focus({ preventScroll: true });
  }, []);
  const segundos = Math.ceil(timer.remaining / 1000);
  const fin = timer.guide.finished;
  const descanso = !timer.running && !fin;
  const pad = (n) => String(n).padStart(2, '0');
  return (
    <section className="r344" aria-label={(descanso ? 'En pausa con Libo · ' : 'Leyendo con Libo · ') + book.title}>
      <button className="r344-volver" type="button" onClick={volver}>
        ‹ Volver al reloj
      </button>
      <div className="r344-plano">
        {descanso ? <img src="/assets/libo/poses/duerme.webp" alt="Libo dormido" /> : <img src="/assets/libo/poses/lee.webp" alt="Libo leyendo" />}
        <strong>{book.title}</strong>
      </div>
      <div className={descanso ? "r344-reloj descanso346" : "r344-reloj"}>
        <svg viewBox="0 0 32 40" width="32" aria-hidden="true" fill="#fff8d8" stroke="#674025" strokeWidth="2">
          <path d="M6 4v5q0 7 9 11-9 5-9 11v5h20v-5q0-6-9-11 9-4 9-11V4Z" />
          <path fill="#d39336" stroke="none" d="M9 10h14l-7 9zm7 16 8 8H8z" />
          <path fill="#d39336" d="M3 2h26v4H3zm0 32h26v4H3z" />
        </svg>
        <div>
          <small>{fin ? 'Fin de sesión' : timer.running ? 'Mi rato de lectura' : 'En pausa'}</small>
          <b role="timer">{fin ? '¡Listo!' : pad(Math.floor(segundos / 60)) + ':' + pad(segundos % 60)}</b>
        </div>
        <button
          type="button"
          ref={pausa}
          className="r344-pausa"
          disabled={fin}
          aria-label={timer.running ? 'Pausar' : 'Reanudar'}
          onClick={timer.running ? timer.pause : timer.start}
        >
          <svg width="20" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
            <path d={timer.running ? 'M3 2h5v16H3zm9 0h5v16h-5z' : 'M4 2v16l14-8z'} />
          </svg>
          {descanso && "Reanudar"}
        </button>
        <button type="button" className="r344-fin" disabled={fin} onClick={timer.finishGuided}>
          Terminar
        </button>
        <progress value={timer.total - timer.remaining} max={timer.total} aria-label="Tiempo de lectura transcurrido" />
      </div>
    </section>
  );
}
