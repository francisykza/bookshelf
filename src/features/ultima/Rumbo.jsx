import { useEffect, useRef, useState } from 'react';
import { Sailboat } from 'lucide-react';
import './rumbo.css';

export default function Rumbo({ titulo, resumen, volver }) {
  const canvas = useRef(null),
    escena = useRef(null),
    boton = useRef(null);
  const [fase, cambiar] = useState('preparando');
  const [postal, sinGL] = useState(false);
  useEffect(() => {
    let activo = true;
    boton.current.focus();
    function alternativa() {
      if (!activo) return;
      escena.current?.cerrar();
      escena.current = null;
      sinGL(true);
      cambiar('listo');
    }
    const el = canvas.current;
    el.addEventListener('webglcontextlost', alternativa);
    import('./puerto3d')
      .then(({ montar }) => {
        if (!activo) return;
        escena.current = montar(el, () => cambiar('fin'));
        cambiar('listo');
      })
      .catch(alternativa);
    return () => {
      activo = false;
      el.removeEventListener('webglcontextlost', alternativa);
      escena.current?.cerrar();
    };
  }, []);
  const viaje = fase === 'viaje';
  function zarpar() {
    if (fase === 'preparando' || viaje) return;
    if (postal) {
      cambiar(fase === 'fin' ? 'listo' : 'fin');
      return;
    }
    cambiar('viaje');
    escena.current.zarpar();
  }
  return (
    <section className="rumbo350" aria-label="Rumbo al puerto">
      <div className="mar350" role="img" aria-label="Libo se despide del barquito de papel que Lúa acompaña hasta el Gran Hotel del Puerto">
        <canvas ref={canvas} hidden={postal} />
      </div>
      <div className="placa350">
        <small aria-live="polite">{fase === 'fin' ? 'En el puerto' : viaje ? 'Rumbo al puerto' : 'Libro terminado'}</small>
        <h2>{titulo}</h2>
        {resumen && <p>{resumen}</p>}
        <footer>
          <button ref={boton} aria-disabled={viaje || fase === 'preparando'} onClick={zarpar}>
            <Sailboat aria-hidden="true" />
            {fase === 'fin' ? (postal ? 'Inicio' : 'Revivir') : fase === 'preparando' ? 'Cargando…' : viaje ? 'En viaje' : 'Zarpar'}
          </button>
          <button onClick={volver}>Volver</button>
        </footer>
      </div>
    </section>
  );
}
