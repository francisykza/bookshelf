// Avatar del lector (SPEC §25.3): el MISMO componente en reseñas (40 px), listados (48 px), perfil (96 px) y
// sillones (44–64 px según el ancho). Sin avatar elegido, un medallón de papel con la inicial del alias (nunca una imagen
// generada ni una foto arbitraria).
// 1.165 (bloque 3 de docs/qa/comunidad-visita.md): con `userId`, el retrato es el busto de su personaje en un marco de píxel;
// sin personaje, Libo asomándose. Sin la migración de los personajes, los retratos ilustrados de antes.
// 1.236 · Con LiboPremium+, su retrato de gala en lugar del busto y su marco de socio (los ven todos).
import { useEffect, useState, useSyncExternalStore } from 'react';
import { avatarById } from '../../domain/avatars';
import { retratoSocio } from '../../features/premium/aspecto';
import { RETRATO_LIBO, aspectoSabido, bustoDe, oirRetratos, pedirPersonaje, personajeSabido, retratosAntiguos, vueltaRetratos } from '../../features/social/retratos';

function useRetrato(userId) {
  const inicial = () => {
    if (!userId || retratosAntiguos()) return { tipo: 'antiguo' };
    const sabido = personajeSabido(userId);
    if (sabido === null) return { tipo: 'libo' };
    return { tipo: 'cargando' };
  };
  const [retrato, setRetrato] = useState(inicial);
  const rev = useSyncExternalStore(oirRetratos, vueltaRetratos, vueltaRetratos);
  useEffect(() => {
    if (!userId) return undefined;
    let vivo = true;
    pedirPersonaje(userId).then(async (personaje) => {
      if (!vivo) return;
      if (retratosAntiguos()) return setRetrato({ tipo: 'antiguo' });
      const aspecto = aspectoSabido(userId);
      if (!personaje) return setRetrato({ tipo: 'libo', aspecto });
      try {
        const src = await bustoDe(personaje);
        if (vivo) setRetrato({ tipo: 'personaje', src, aspecto });
      } catch {
        if (vivo) setRetrato({ tipo: 'libo', aspecto });
      }
    });
    return () => {
      vivo = false;
    };
  }, [userId, rev]);
  return retrato;
}

/** El busto de un personaje que aún no se ha guardado (o null). */
function useBusto(personaje) {
  const [src, setSrc] = useState(null);
  const clave = personaje ? JSON.stringify(personaje) : null;
  useEffect(() => {
    if (!clave) return undefined;
    let vivo = true;
    bustoDe(JSON.parse(clave)).then(
      (url) => vivo && setSrc(url),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, [clave]);
  return clave ? src : null;
}

/**
 * `vista`: { retrato, marco } para enseñar una elección antes de guardarla (la ficha de LiboPremium+); si no, lo que diga el
 * servidor de ese lector.
 */
// 1.239: `personaje`, para enseñar un aspecto antes de guardarlo («Tu perfil»): su busto en vez del que dice el servidor
export function ReaderAvatar({ userId = null, avatarId, alias = '', size = 'list', className = '', decorative = false, vista = null, personaje = null }) {
  const servidor = useRetrato(userId);
  const local = useBusto(personaje);
  const base = local && servidor.tipo !== 'antiguo' ? { ...servidor, tipo: 'personaje', src: local } : servidor;
  const aspecto = vista ?? base.aspecto ?? null;
  const gala = base.tipo === 'antiguo' ? null : retratoSocio(aspecto?.retrato);
  const retrato = gala ? { tipo: 'gala', src: gala.src, gala: gala.id } : base;
  const marco = base.tipo === 'antiguo' ? null : (aspecto?.marco ?? null);
  const avatar = avatarById(avatarId);
  const label = decorative ? undefined : alias ? `Avatar de ${alias}` : avatar?.label;
  const inicial = (
    <span className="reader-avatar__initial" aria-hidden="true">
      {(alias.trim()[0] ?? '·').toUpperCase()}
    </span>
  );
  let dentro;
  if (retrato.tipo === 'personaje' || retrato.tipo === 'gala') dentro = <img src={retrato.src} alt="" width="96" height="96" decoding="async" draggable={false} />;
  else if (retrato.tipo === 'libo') dentro = <img src={RETRATO_LIBO} alt="" width="420" height="400" loading="lazy" decoding="async" draggable={false} />;
  else if (retrato.tipo === 'cargando') dentro = inicial;
  else dentro = avatar ? <img src={avatar.image} alt="" width="256" height="256" loading="lazy" decoding="async" draggable={false} /> : inicial;
  return (
    <span className={`reader-avatar ${className}`} data-size={size} data-retrato={retrato.tipo} data-gala={retrato.gala} data-marco={marco ?? undefined} role={decorative ? undefined : 'img'} aria-label={label} aria-hidden={decorative || undefined}>
      {dentro}
    </span>
  );
}
