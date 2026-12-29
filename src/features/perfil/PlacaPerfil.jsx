// 1.239 · La placa de «Tu perfil» arriba del Menú de tu piso (maqueta 2 de Francisco): latón con tornillos, tu retrato centrado en su
// marco, tu alias y para qué sirve; la cinta «Nuevo» hasta la primera vez que lo abres. Solo aspecto: la abre el Menú (`run`).
import { ReaderAvatar } from '../../components/avatars/ReaderAvatar';
import { useCommunity } from '../social/hooks/useCommunity';
import { perfilVisto } from './perfilVisto';
import './tu-perfil.css';

export function PlacaPerfil({ userId, compacto }) {
  const { profile } = useCommunity({ autoload: true });
  const alias = profile?.alias?.trim() ?? '';
  if (compacto) return <>
    <ReaderAvatar userId={userId} alias={alias} avatarId={profile?.avatar_id} size="list" decorative />
    <b>{alias || 'Tu perfil'}</b>{!perfilVisto() && <small>Nuevo</small>} ›
  </>;
  return (
    <span className="perfil-menu">
      {!perfilVisto() && <span className="perfil-menu__cinta">Nuevo</span>}
      <span className="perfil-menu__marco">
        <ReaderAvatar userId={userId} alias={alias} size="list" className="perfil-menu__retrato" decorative />
      </span>
      <span className="perfil-menu__texto">
        <b>{alias || 'Tu perfil'}</b>
        <small>Tu perfil: aspecto, nombre y privacidad</small>
      </span>
      <span className="perfil-menu__ir" aria-hidden="true">
        ›
      </span>
    </span>
  );
}
