// 1.183 · La hoja del enlace de amigo: «Ana te invita a ser amigos», con su retrato, «Añadir a Ana» y «Ahora no». Se carga aparte
// (AmigoHandler va en el arranque). Una hoja de papel desde abajo, con el papel de la Comunidad; Escape y Atrás la cierran como
// «Ahora no»; el foco entra en ella y vuelve a donde estaba al cerrarla.
import { useEffect, useRef, useState } from 'react';
import { ReaderAvatar } from '../../../components/avatars/ReaderAvatar';
import { useAtras } from '../../../hooks/useAtras';
import './hojaAmigo.css';

export default function HojaAmigo({ persona, onAnadir, onAhoraNo }) {
  const ref = useRef(null);
  const [anadiendo, setAnadiendo] = useState(false);
  const [error, setError] = useState('');
  useAtras(true, onAhoraNo);

  useEffect(() => {
    const antes = document.activeElement;
    ref.current?.querySelector('h2')?.focus();
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onAhoraNo();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      antes?.focus?.({ preventScroll: true });
    };
  }, [onAhoraNo]);

  const alias = persona.alias ?? 'Alguien';
  return (
    <div className="comunidad-px am-velo ha-velo" onClick={(e) => e.target === e.currentTarget && !anadiendo && onAhoraNo()}>
      <section ref={ref} className="ha-hoja" role="dialog" aria-modal="true" aria-labelledby="ha-titulo" data-escape-local="open">
        <span className="ha-cara">
          <ReaderAvatar userId={persona.user_id} avatarId={persona.avatar_id} alias={alias} size="profile" decorative />
        </span>
        <h2 id="ha-titulo" tabIndex={-1}>
          {alias} te invita a ser amigos
        </h2>
        <p>Al añadirle, veréis qué leéis, os podréis regalar cosas y visitar vuestros pisos.</p>
        {error && (
          <p className="ha-error" role="alert">
            {error}
          </p>
        )}
        <div className="ha-acciones">
          <button
            type="button"
            className="am-btn am-btn--tinta"
            disabled={anadiendo}
            onClick={async () => {
              setAnadiendo(true);
              setError('');
              try {
                await onAnadir();
              } catch (e) {
                setError(e.message || 'No se ha podido añadir ahora. Prueba otra vez.');
                setAnadiendo(false);
              }
            }}
          >
            {anadiendo ? 'Añadiendo…' : `Añadir a ${alias}`}
          </button>
          <button type="button" className="am-btn am-btn--papel" disabled={anadiendo} onClick={onAhoraNo}>
            Ahora no
          </button>
        </div>
      </section>
    </div>
  );
}
