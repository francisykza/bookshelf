import { useState, useRef, useEffect } from 'react';
import { TarjetaRato } from './MiRato';
import './retomarRato.css';

function reloj(ms) {
  const s = Math.ceil(ms / 1000);
  return [Math.floor(s / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
const duracion = (ms) => (ms % 60000 ? reloj(ms) : ms / 60000 + ' min');
export function RetomarRato({ book, data, later, discard, restore, available, dirty }) {
  const [confirm, ask] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [confirm]);
  const total = data.time * 60000;
  return (
    <div className="mr-panel rr-panel">
      <strong>{data.finished ? 'Pendiente de registrar' : 'Sesión en pausa'} · En este dispositivo</strong>
      <TarjetaRato book={book} />
      <div className="rr-time">
        <span>
          <b>{duracion(total - data.left)}</b>leídos
        </span>
        <span>
          <b>{duracion(data.left)}</b>restantes
        </span>
        <div>
          <i style={{ width: 100 * (1 - data.left / total) + '%' }} />
        </div>
        <small>Tu sesión de {data.time} minutos</small>
      </div>
      <div className="rr-note">
        <div aria-hidden="true" className="rr-lua">
          <img src="/assets/correo/lua.webp" alt="" />
        </div>
        <div>
          <b>Lúa guardó tu sitio</b>El tiempo con la app cerrada queda fuera del reloj. Si seguiste leyendo, puedes ajustar los minutos al terminar.
        </div>
      </div>
      {confirm ? (
        <div role="alertdialog" aria-label="Descartar sesión">
          <strong>¿Descartar el tiempo de esta sesión?</strong>
          <button ref={ref} onClick={() => ask(false)}>
            Conservar sesión
          </button>
          <button onClick={discard}>Sí, descartar</button>
        </div>
      ) : (
        <>
          {available && !dirty ? (
            <>
              {!data.finished && (
                <button className="mr-end" ref={ref} onClick={() => restore(false)}>
                  Reanudar · {reloj(data.left)}
                </button>
              )}
              <button ref={data.finished ? ref : null} className={data.finished ? 'mr-end' : ''} onClick={() => restore(true)}>
                {data.finished ? 'Registrar mi avance' : 'Ya terminé de leer'}
              </button>
            </>
          ) : (
            <p>{dirty ? 'Guarda primero el borrador de este libro.' : 'Termina primero el otro temporizador.'}</p>
          )}
          <div className="rr-actions">
            <button onClick={later}>Más tarde</button>
            <button onClick={() => ask(true)}>Descartar</button>
          </div>
        </>
      )}
    </div>
  );
}
