// 1.236 · LiboPremium+, bloque 5 (Francisco, 8-12-2026, «Sí, el bloque 5»): «Tu identidad de socio», como su maqueta (el pasaporte de
// socio a la izquierda, el retrato y el marco a la derecha). Se elige el retrato (tu personaje, uno de los 4 de gala o de sus 8 de
// fantasía) y el marco (sin marco o uno de sus 8), se ve cómo queda antes de guardarlo, y al guardar lo ven
// todos en la Comunidad, Amigos, las visitas y el telefonillo. Va en la ficha de LiboPremium+ y en tu perfil de la Comunidad; solo
// con LiboPremium+. Lo guardado se queda aunque dejes el plan (los demás vuelven a ver tu busto hasta que vuelvas).
import { useEffect, useState } from 'react';
import { ReaderAvatar } from '../../components/avatars/ReaderAvatar';
import { playUiSound } from '../../audio/uiSounds';
import { refrescarRetrato } from '../social/retratos';
import { MARCOS_SOCIO, RETRATOS_SOCIO, elegirAspecto, miAspecto } from './aspecto';
import './premium.css';

const RETRATOS = [{ id: null, nombre: 'Tu personaje' }, ...RETRATOS_SOCIO];
const MARCOS = [{ id: null, nombre: 'Sin marco' }, ...MARCOS_SOCIO];

export function AspectoSocio({ userId, alias = '', className = '' }) {
  const [guardado, setGuardado] = useState(null);
  const [vista, setVista] = useState({ retrato: null, marco: null });
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    let vivo = true;
    miAspecto().then((a) => {
      if (!vivo) return;
      setGuardado(a);
      setVista(a);
    });
    return () => {
      vivo = false;
    };
  }, []);
  const cambiado = guardado && (vista.retrato !== guardado.retrato || vista.marco !== guardado.marco);
  const elegir = (cambio) => {
    playUiSound('toque');
    setAviso('');
    setVista((v) => ({ ...v, ...cambio }));
  };
  const guardar = async () => {
    setOcupado(true);
    setAviso('');
    try {
      const a = await elegirAspecto(vista);
      setGuardado(a);
      setVista(a);
      refrescarRetrato(userId);
      playUiSound('save-success');
      setAviso('Guardado. Así te ven en la Comunidad, en Amigos y en las visitas.');
    } catch {
      setAviso('No se ha podido guardar ahora. Prueba otra vez en un momento.');
    } finally {
      setOcupado(false);
    }
  };
  return (
    <section className={`prem-aspecto ${className}`.trim()} aria-labelledby="prem-aspecto-titulo">
      <h3 id="prem-aspecto-titulo" className="prem-aspecto__titulo">
        <span>Tu identidad de socio</span>
      </h3>
      <div className="prem-aspecto__cuerpo">
        {/* El pasaporte: así te ven, antes de guardarlo */}
        <figure className="prem-pasaporte">
          <ReaderAvatar userId={userId} alias={alias} size="profile" vista={vista} />
          <figcaption>Pasaporte de socio</figcaption>
        </figure>
        <div className="prem-aspecto__elige">
          <p className="prem-aspecto__rotulo" id="prem-aspecto-retrato">
            Retrato de socio
          </p>
          <div className="prem-aspecto__fila" role="radiogroup" aria-labelledby="prem-aspecto-retrato">
            {RETRATOS.map((r) => (
              <button
                key={r.id ?? 'personaje'}
                type="button"
                role="radio"
                aria-checked={vista.retrato === r.id}
                aria-label={r.nombre}
                className="prem-aspecto__opcion"
                disabled={!guardado}
                onClick={() => elegir({ retrato: r.id })}
              >
                {r.src ? (
                  <img src={r.src} alt="" draggable={false} />
                ) : (
                  <ReaderAvatar userId={userId} className="prem-aspecto__mini" vista={{ retrato: null, marco: null }} decorative />
                )}
              </button>
            ))}
          </div>
          <p className="prem-aspecto__rotulo" id="prem-aspecto-marco">
            Marco de socio
          </p>
          <div className="prem-aspecto__fila" role="radiogroup" aria-labelledby="prem-aspecto-marco">
            {MARCOS.map((m) => (
              <button
                key={m.id ?? 'sin'}
                type="button"
                role="radio"
                aria-checked={vista.marco === m.id}
                aria-label={m.nombre}
                className="prem-aspecto__opcion prem-aspecto__opcion--marco"
                disabled={!guardado}
                onClick={() => elegir({ marco: m.id })}
              >
                {m.src ? <img src={m.src} alt="" draggable={false} /> : <i className="prem-aspecto__sin" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      </div>
      <button type="button" className="prem-aspecto__guardar" disabled={!cambiado || ocupado} onClick={guardar}>
        Guardar cambios de socio
      </button>
      {aviso && (
        <p className="prem-aspecto__aviso" role="status">
          {aviso}
        </p>
      )}
    </section>
  );
}
