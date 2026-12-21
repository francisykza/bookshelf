import { useEffect, useState } from 'react';
import { client, fail } from '../social/services/community';
import { catalogoPublico } from './viajeLector';
import './compartir.css';

const tabla = 'pasaportes_lectores';

// La clave del componente cambia con la cuenta y el perfil visitado.
export function SellosCompartidos(props) {
  // Activar solo tras aplicar la migración y verificar los permisos.
  if (import.meta.env.VITE_PASAPORTE_SOCIAL !== 'true') return null;
  return <Publicacion {...props} />;
}

function Publicacion({ userId, alias, propios, miembro }) {
  const [publicados, mostrar] = useState(null);
  const [error, avisar] = useState(false);
  const [ocupado, esperar] = useState(false);
  const [intento, cargar] = useState(0);
  useEffect(() => {
    let vigente = true;
    async function consultar() {
      const sb = await client();
      const { data, error } = await sb.from(tabla).select('sellos').eq('user_id', userId).maybeSingle();
      fail(error);
      if (vigente) mostrar(data?.sellos ?? 0);
    }
    consultar().catch(() => {
      if (vigente) avisar(true);
    });
    return () => {
      vigente = false;
    };
  }, [userId, intento]);

  async function guardar(sellos) {
    esperar(true);
    avisar(false);
    try {
      const sb = await client();
      const resultado = sellos
        ? await sb.from(tabla).upsert({ user_id: userId, sellos }, { onConflict: 'user_id' }).select('sellos').single()
        : await sb.from(tabla).delete().eq('user_id', userId);
      fail(resultado.error);
      mostrar(sellos);
    } catch {
      avisar(true);
    } finally {
      esperar(false);
    }
  }

  const visibles = catalogoPublico.filter((s) => publicados & s.bit);
  if (!propios) {
    if (!visibles.length) return null;
    return (
      <details className="pas-publico">
        <summary>
          Pasaporte de {alias} · {visibles.length} {visibles.length === 1 ? 'sello' : 'sellos'}
        </summary>
        <ul>
          {visibles.map((s) => (
            <li key={s.bit}>
              <img src={s.imagen} alt="" />
              {s.nombre}
            </li>
          ))}
        </ul>
      </details>
    );
  }
  const actuales = propios.reduce((n, s) => (s.obtenido ? n | (1 << s.i) : n), 0);
  if (!miembro && !publicados) return null;
  return (
    <div className="pas-compartir">
      {error && (
        <p role="alert">
          No se pudo confirmar la visibilidad.{' '}
          <button
            type="button"
            onClick={() => {
              avisar(false);
              mostrar(null);
              cargar(intento + 1);
            }}
          >
            Reintentar
          </button>
        </p>
      )}
      {publicados !== null && (
        <>
          <p role="status">{publicados ? 'Sellos en tu perfil · ' + visibles.length : 'Tu pasaporte es privado'}</p>
          <p>La comunidad solo verá los sellos que publiques, sin libros, notas ni fechas. Actualízalos aquí cuando consigas más.</p>
          {miembro && actuales !== 0 && actuales !== publicados && (
            <button type="button" disabled={ocupado} onClick={() => guardar(actuales)}>
              {publicados ? 'Actualizar sellos' : 'Compartir sellos en mi perfil'}
            </button>
          )}
          {!actuales && !publicados && <p>Podrás compartir tu primer sello cuando lo consigas.</p>}
          {!!publicados && (
            <button type="button" disabled={ocupado} onClick={() => guardar(0)}>
              Dejar de compartir
            </button>
          )}
        </>
      )}
    </div>
  );
}
