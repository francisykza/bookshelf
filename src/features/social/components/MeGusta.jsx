// 1.168 · El «me gusta» de una reseña pública (docs/qa/comunidad-amigos.md, bloque 3): uno por persona, nunca en la tuya (ahí
// solo se ve cuántos tiene) ni en la de una cuenta borrada. Sin la migración, o si la reseña no se puede ver, no sale nada.
// Los de las reseñas que se ven a la vez se piden juntos (`pedirMeGusta`).
import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { darMeGusta, meGustaSabido, pedirMeGusta } from '../services/destacados';

export function MeGusta({ reviewId, alias = '', mine = false, className = '' }) {
  const [estado, setEstado] = useState(() => meGustaSabido(reviewId) ?? undefined);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    let vivo = true;
    pedirMeGusta(reviewId).then((r) => vivo && setEstado(r));
    return () => {
      vivo = false;
    };
  }, [reviewId]);

  if (!estado) return null;
  const { total, mio } = estado;
  const cifra = `${total} me gusta`;

  if (mine) {
    return (
      <span className={`me-gusta me-gusta--mia ${className}`} aria-label={total ? `Tu reseña tiene ${cifra}` : 'Tu reseña aún no tiene ningún «me gusta»'}>
        <Heart aria-hidden="true" />
        <span>{total}</span>
      </span>
    );
  }

  const cambiar = async () => {
    if (ocupado) return;
    const antes = estado;
    const dar = !mio;
    setOcupado(true);
    setAviso('');
    // Se ve al momento; si el servidor dice que no, vuelve como estaba y lo explica
    setEstado({ total: Math.max(0, total + (dar ? 1 : -1)), mio: dar });
    try {
      setEstado(await darMeGusta(reviewId, dar));
    } catch (e) {
      setEstado(antes);
      setAviso(e?.message || 'No se ha podido ahora.');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <span className={`me-gusta-caja ${className}`}>
      <button
        type="button"
        className={`me-gusta${mio ? ' me-gusta--dado' : ''}`}
        aria-pressed={mio}
        aria-label={`Me gusta la reseña${alias ? ` de ${alias}` : ''} · ${cifra}`}
        onClick={cambiar}
        disabled={ocupado}
      >
        <Heart aria-hidden="true" />
        <span>Me gusta</span>
        <b>{total}</b>
      </button>
      {aviso && (
        <small className="me-gusta__aviso" role="status">
          {aviso}
        </small>
      )}
    </span>
  );
}
