import { useEffect, useRef } from 'react';
import './relojLibo.css';
import './luzLectura.css';
import './cincoMas.css';
export function RelojLibo({ timer, book, volver, foco, cambiarFoco }) {
  const pausa = useRef(null);
  useEffect(() => {
    pausa.current?.focus({ preventScroll: true });
  }, []);
  const segundos = Math.ceil(timer.remaining / 1000);
  const fin = timer.guide.finished;
  const descanso = !timer.running && !fin;
  const pad = (n) => String(n).padStart(2, '0');
  return (
    <section className="r344" data-foco={foco || undefined} aria-label={(descanso ? 'En pausa con Libo · ' : 'Leyendo con Libo · ') + book.title}>
      <button hidden={foco} className="r344-volver" type="button" onClick={volver}>
        ‹ Volver al reloj
      </button>
      <div className="r344-plano">
        {descanso ? <img src="/assets/libo/poses/duerme.webp" alt="Libo dormido" /> : <img src="/assets/libo/poses/lee.webp" alt="Libo leyendo" />}
        <strong>{book.title}</strong>
      </div>
      {timer.canExtend && (
        <button type="button" className="cinco349" aria-label="Añadir cinco minutos" onClick={() => {
          timer.extendGuided();
          pausa.current?.focus({ preventScroll: true });
        }}>
          <svg aria-hidden="true" viewBox="0 0 40 40">
            <path fill="#e9a43b" stroke="#97571e" d="M8 31Q6 16 21 9l-1 5 5-7 11-4q0 12-6 17l-7 1 4 2Q19 30 8 31Z"/>
            <path fill="#ffc956" d="M9 29Q11 16 20 12l-1 5 7-9 8-3Z"/>
            <path d="M4 36 31 9" stroke="#92521a" strokeWidth="2" strokeLinecap="round"/>
            <path fill="#bb781d" d="m8 3 1 5 5 1-5 1-1 5-1-5-5-1 5-1Zm23 22 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>
          </svg>
          +5 min
        </button>
      )}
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
          {descanso && !foco && "Reanudar"}
        </button>
        <button type="button" hidden={foco} className="r344-fin" disabled={fin} onClick={timer.finishGuided}>
          Terminar
        </button>
        <button type="button" className="luz348" disabled={fin} aria-label={foco ? 'Mostrar controles' : 'Luz de lectura'} onClick={cambiarFoco}>
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            {foco ? <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/> :
              <path d="M7 3h10l4 10H3L7 3Zm5 10v8m-5 0h10m0-8v4"/>}
          </svg>
          {!foco && 'Luz de lectura'}
        </button>
        <progress value={timer.total - timer.remaining} max={timer.total} aria-label="Tiempo de lectura transcurrido" />
      </div>
    </section>
  );
}
