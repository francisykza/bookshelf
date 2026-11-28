// 1.168 · Sugerencias de Lectores (docs/qa/comunidad-amigos.md, bloque 3): bajo el buscador, mientras no se busca, lectoras y
// lectores de toda la comunidad por las reseñas más valoradas (los «me gusta» de los últimos 30 días) o por el nivel de su café.
// De cada uno, su perfil, «Seguir» y, si ya le sigues, «Visitar piso». Sin la migración, o sin nadie que sugerir, no sale.
import { Coffee, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ReaderAvatar } from '../../../components/avatars/ReaderAvatar';
import { lectoresDestacados } from '../services/destacados';

const VISTAS = [
  { id: 'resenas', label: 'Reseñas más valoradas' },
  { id: 'cafes', label: 'Mejores cafés' },
];

function Dato({ vista, x }) {
  if (vista === 'cafes') {
    return (
      <small className="destacado__dato">
        <Coffee aria-hidden="true" />
        {x.cafe ? `${x.cafe} · ` : ''}nivel {x.nivel}
      </small>
    );
  }
  return (
    <small className="destacado__dato">
      <Heart aria-hidden="true" />
      {x.megusta} me gusta{x.titulo ? ` · «${x.titulo}»` : ''}
    </small>
  );
}

export function Destacados({ community, onOpenReader = null, onVisit = null, oculto = false }) {
  const { following, setFollow, userId } = community;
  const [datos, setDatos] = useState(null);
  const [vista, setVista] = useState('resenas');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    let vivo = true;
    lectoresDestacados().then(
      (d) => vivo && setDatos(d),
      () => vivo && setDatos({ resenas: [], cafes: [] }),
    );
    return () => {
      vivo = false;
    };
  }, [userId]);

  if (!datos || datos.sinMigracion) return null;
  const hay = VISTAS.filter((v) => datos[v.id].length > 0);
  if (!hay.length) return null;
  const actual = hay.some((v) => v.id === vista) ? vista : hay[0].id;
  const lista = datos[actual];

  // Lo que sigues ahora manda sobre lo que dijo el servidor al cargar (seguir desde aquí cambia el botón al momento)
  const sigo = (x) => (following ? following.includes(x.user_id) : Boolean(x.sigo));
  const seguir = async (x) => {
    setAviso('');
    try {
      await setFollow(x.user_id, true);
      setDatos((d) => ({ ...d, [actual]: d[actual].map((y) => (y.user_id === x.user_id ? { ...y, sigo: true } : y)) }));
      setAviso(`Sigues a ${x.alias}. Si te sigue, ya sois amigos.`);
    } catch (e) {
      setAviso(e?.message || 'No se ha podido seguir ahora.');
    }
  };

  return (
    <section className="readers destacados" aria-label="Lectores destacados" hidden={oculto}>
      <h3 className="social-title">Descubre lectores</h3>
      {hay.length > 1 ? (
        <div className="destacados__vistas" role="group" aria-label="Ordenar por">
          {hay.map((v) => (
            <button key={v.id} type="button" className="destacados__vista" aria-pressed={actual === v.id} onClick={() => setVista(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      ) : (
        <p className="destacados__sub">{hay[0].label}</p>
      )}
      {aviso && (
        <p className="social-note" role="status">
          {aviso}
        </p>
      )}
      {/* Con su propia clave por lista: al cambiar de lista, la tira vuelve al principio */}
      <ol key={actual} className="destacados__fila" aria-label={VISTAS.find((v) => v.id === actual).label}>
        {lista.map((x, i) => (
          <li key={x.user_id} className="destacado">
            <span className="destacado__puesto" aria-hidden="true">
              {i + 1}
            </span>
            <button type="button" className="destacado__abrir" onClick={() => onOpenReader?.(x.user_id)} disabled={!onOpenReader} aria-label={`Ver el perfil de ${x.alias}`}>
              <ReaderAvatar userId={x.user_id} avatarId={x.avatar_id} alias={x.alias ?? ''} size="profile" decorative />
              <b className="destacado__nombre">{x.alias}</b>
            </button>
            <Dato vista={actual} x={x} />
            {sigo(x) ? (
              onVisit && (
                <button type="button" className="reader-person__visit destacado__accion" onClick={() => onVisit(x.user_id)} aria-label={`Visitar el piso de ${x.alias}`}>
                  Visitar piso
                </button>
              )
            ) : (
              <button type="button" className="social-btn destacado__accion" onClick={() => seguir(x)} aria-label={`Seguir a ${x.alias}`}>
                Seguir
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
