// Panel de la comunidad (SPEC §25.3): «Mi Perfil & Avatar». Es el único perfil y el único selector de avatar:
// se abre desde «Tu cuenta» y lo reutiliza la tablet de la sala social. Carga bajo demanda.
// 1.60 (SPEC §60): todo el panel va en el cuaderno de cuero con anillas (el mismo recurso que la ficha del libro), con
// pestañas de papel y un título por sección como en las maquetas («Tu perfil lector», «Comunidad», «Entre lectores»).
import { useEffect, useRef, useState } from 'react';
import { NotebookShell } from '../../../components/primitives';
import { ReaderAvatar } from '../../../components/avatars/ReaderAvatar';
import { PanelShell } from '../../../components/panels/PanelShell';
import { FilterBar, ModalCabecera } from '../../../components/ui';
import { useCommunity } from '../hooks/useCommunity';
import { Libo } from '../../libo/LiboRincon';
import { caducarRetratos } from '../retratos';
import { ClubTab } from './ClubTab';
import { CornerTab, ReadersTab, RoomTab } from './SocialTabs';
import { AmigosApp } from '../amigos/AmigosApp';
import { TuPerfil } from '../../perfil/TuPerfil';
import { CLUBES_VISIBLES, RINCON_VISIBLE } from '../ocultos';

/** Mensaje para cada estado en el que la comunidad aún no se puede usar. */
export function CommunityGate({ status, error, onRetry }) {
  if (status === 'off') return <p className="social-note">Esta versión no tiene la nube configurada: la comunidad necesita una cuenta.</p>;
  if (status === 'signed-out') return <p className="social-note">Para tener perfil y leer opiniones de otras personas, inicia sesión en «Tu cuenta».</p>;
  if (status === 'loading' || status === 'idle') return <p className="social-note">Abriendo tu rincón…</p>;
  if (status === 'unavailable') return <p className="social-note">La comunidad aún no está disponible en este servidor. Tu biblioteca, el calendario y el temporizador siguen funcionando igual.</p>;
  return (
    <div>
      <p className="social-error" role="alert">
        {error || 'No se ha podido abrir la comunidad.'}
      </p>
      <button type="button" className="social-btn" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  );
}

// 1.62 (SPEC §62, decisión de Francisco): tres pestañas principales (Lectores, Salón, Clubes); «Tu perfil lector» y
// «Mi rincón» son hojas propias que se abren desde tu avatar, sin perder ninguna función. Los ids de siempre se
// conservan (enlaces, historial, «Tu cuenta» → perfil).
// 1.167 (docs/qa/comunidad-amigos.md, bloque 2; Francisco, 28-11-2026: «traslades lo de amigos a comunidad manteniendo el nombre
// de comunidad»): Amigos es la primera de cuatro pestañas, con todo lo de la agenda que había en el ordenador; «Lo que ven tus
// amigos», desde tu avatar. Al abrir la Comunidad se sigue empezando en Lectores.
// 1.183 (docs/qa/app-intuitiva.md §5): Amigos tiene su propio «Añadir un amigo»; ya no manda a buscar a Lectores.
function AmigosTab({ onVisit, onSala, onPerfil }) {
  return <AmigosApp onVisitar={onVisit} onSala={onSala} onPerfil={() => onPerfil('privacidad')} />;
}

// 1.237: sin Clubes ni «Mi rincón» mientras estén ocultos (ocultos.js)
const TABS = [
  { id: 'amigos', label: 'Amigos', title: 'Tus amigos', Panel: AmigosTab },
  { id: 'lectores', label: 'Lectores', title: 'Entre lectores', Panel: ReadersTab },
  { id: 'sala', label: 'Salón', title: 'Entre lectores', Panel: RoomTab },
  { id: 'club', label: 'Clubes', title: 'Entre lectores', Panel: ClubTab },
].filter((t) => t.id !== 'club' || CLUBES_VISIBLES);
// 1.239 · «Tu perfil» (src/features/perfil/TuPerfil.jsx) sustituye a «Mi perfil y avatar» y a «Lo que ven tus amigos»: los dos
// ids se conservan (enlaces, historial, «Tu cuenta» → perfil) y abren la hoja encima de una pestaña; desde tu avatar, encima de
// la pestaña en la que estás, sin cambiarla
const OWN = [
  { id: 'perfil', debajo: 'lectores', abre: 'aspecto' },
  { id: 'amigos-ven', debajo: 'amigos', abre: 'privacidad' },
  { id: 'rincon', label: 'Mi rincón', title: 'Comunidad', Panel: CornerTab },
].filter((t) => t.id !== 'rincon' || RINCON_VISIBLE);

/** Tu avatar en la cabecera: abre «Tu perfil» (1.239); con «Mi rincón» visible, un menú pequeño con los dos. */
function OwnMenu({ onOpen }) {
  const community = useCommunity({ autoload: true });
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  const profile = community.profile;
  // Escape cierra el menú esté donde esté el foco (WebKit no enfoca el botón al tocarlo); el panel no se cierra
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
      btn.current?.focus();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);
  const avatar = <ReaderAvatar userId={profile?.user_id} avatarId={profile?.avatar_id ?? null} alias={profile?.alias ?? ''} size="list" decorative />;
  if (!RINCON_VISIBLE)
    return (
      <div className="social-own">
        <button type="button" className="social-own__btn" aria-label="Tu perfil" onClick={() => onOpen('perfil')}>
          {avatar}
        </button>
      </div>
    );
  return (
    <div className="social-own" data-escape-local={open ? 'open' : undefined}>
      <button ref={btn} type="button" className="social-own__btn" aria-expanded={open} aria-haspopup="menu" aria-label="Tu perfil y tu rincón" onClick={() => setOpen((v) => !v)}>
        {avatar}
      </button>
      {open && (
        <div className="social-own__menu" role="menu" aria-label="Lo tuyo">
          {[
            ['perfil', 'Tu perfil'],
            ['rincon', 'Mi rincón'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpen(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * `tab` viene de la ubicación (historial): cambiar de pestaña sustituye la entrada; abrir lo tuyo (perfil, rincón) añade
 * una, así Atrás vuelve a la pestaña de la que venías. Sin `onTab`, la pestaña vive solo aquí (compatibilidad).
 */
export function SocialHub({ onClose, initialTab = 'lectores', timer = null, openClubId = null, onVisit = null, onTab = null, onOpenReader = null, onSala = null }) {
  // 1.237: al abrir la Comunidad, los retratos y marcos de los demás se vuelven a preguntar (por si los han cambiado)
  useEffect(() => caducarRetratos(), []);
  const valid = (id) => [...TABS, ...OWN].some((t) => t.id === id);
  const [localTab, setLocalTab] = useState(valid(initialTab) ? initialTab : 'lectores');
  const tab = onTab ? (valid(initialTab) ? initialTab : 'lectores') : localTab;
  const go = (id, push = false) => (onTab ? onTab(id, push) : setLocalTab(id));
  // Un club abierto desde «Lectores» (su tarjeta «Entrar») o desde un enlace
  const [clubId, setClubId] = useState(openClubId);
  const hoja = OWN.find((o) => o.id === tab && o.abre) ?? null;
  // «Tu perfil» abierto desde tu avatar (o desde Amigos): encima de lo que estás viendo; Atrás o la «×» lo cierran
  const [perfil, setPerfil] = useState(null);
  const current = hoja ? TABS.find((t) => t.id === hoja.debajo) : [...TABS, ...OWN].find((t) => t.id === tab);
  const own = !hoja && OWN.some((o) => o.id === tab);
  const Current = current.Panel;
  // Libo (docs/qa/libo.md, bloque 2): con la comunidad activada, en la cabecera del cuaderno; la primera vez enseña sus hojas
  const community = useCommunity({ autoload: true });
  const socio = community.status === 'ready' && community.member;
  const openClub = (id) => {
    setClubId(id);
    go('club');
  };
  return (
    <PanelShell onClose={onClose} label="Comunidad" variant="social">
      <NotebookShell className="social-hub social-notebook comunidad-px" data-tab={tab}>
        {/* Design System, Fase 3: la cabecera verde del sistema (tu retrato, «Comunidad», Libo y la «×») y las pestañas como filtros */}
        <ModalCabecera
          className="social-hub__cabecera"
          titulo={own ? current.title : 'Comunidad'}
          onCerrar={onClose}
          antes={<OwnMenu onOpen={(id) => (id === 'perfil' ? setPerfil('aspecto') : go(id, true))} />}
          despues={socio ? <Libo lugar="comunidad" capitulo="comunidad" espera=".social-hub__filtros" variante="cabecera" /> : null}
        />
        <div className="lt-modal__filtros social-hub__filtros">
          <FilterBar rol="pestanas" reparto etiqueta="Secciones de la comunidad" opciones={TABS.map((t) => ({ id: t.id, etiqueta: t.label }))} valor={own ? null : current.id} onCambiar={(id) => go(id)} />
        </div>
        {own && (
          <p className="social-own__crumb">
            <button type="button" className="link-btn" onClick={() => go('lectores')}>
              ← Entre lectores
            </button>
          </p>
        )}
        <div className="social-hub__body">
          <Current timer={timer} openClubId={clubId} onVisit={onVisit} onOpenClub={openClub} onOpenReader={onOpenReader} onSala={onSala} onGo={go} onPerfil={setPerfil} />
        </div>
        {hoja && !perfil && <TuPerfil key={hoja.id} inicial={hoja.abre} onClose={() => go(hoja.debajo)} />}
        {perfil && <TuPerfil key={perfil} inicial={perfil} onClose={() => setPerfil(null)} />}
      </NotebookShell>
    </PanelShell>
  );
}
