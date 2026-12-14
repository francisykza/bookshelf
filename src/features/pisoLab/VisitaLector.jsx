// «Visitar» desde la Comunidad: abre directamente el piso actual del lector elegido, sin escenas intermedias. Es la misma visita
// en primera persona que la del edificio (`VisitaPiso`), con una barra para volver al origen y llegar a su perfil. Qué piso se
// puede ver lo decide el servidor (`piso_visita`): si no se puede, se dice sin inventar nada.
import { ChevronRight } from 'lucide-react';
import { Button, SceneBackButton } from '../../components/ui';
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { ReaderAvatar } from '../../components/avatars/ReaderAvatar';
import { caducarRetratos } from '../social/retratos';
import { PanelShell } from '../../components/panels/PanelShell';
import { doorLabel, loadEdificio, loadInventario, loadPisoVisita, puedoRegalar, regalar } from '../edificio/service';
import { abrirHoja, escucharMudanza, puertasDeAmigo } from '../edificio/vivirCon';
import { todayKey } from '../edificio/dailyMissions';
import { installPixelVars } from '../edificio/pixelUi';
import '../edificio/edificio.css';
import '../edificio/vivir-con.css';
import { useCommunity } from '../social/hooks/useCommunity';
import { PantallaCarga } from '../../ui/PantallaCarga';

// Trae Three.js: solo se descarga si de verdad hay un piso que enseñar
const VisitaPiso = lazy(() => import('./VisitaPiso'));

const TEXTO_VOLVER = { salon: 'Volver al salón', lectores: 'Volver a lectores', amigos: 'Volver a Amigos' };

// 1.166: desde Comunidad no hay libro de visitas que mostrar (eso es de vecinos); para regalar basta con saber qué te sobra
const SOCIAL_AMIGO = { visitas: [], megusta: {}, mios: [], regalos: [] };

export default function VisitaLector({ userId, from = null, onBack, onProfile }) {
  // 1.237: al entrar de visita, su retrato y su marco se vuelven a preguntar (por si los ha cambiado)
  useEffect(() => caducarRetratos(), [userId]);
  const community = useCommunity({ autoload: true });
  const [carga, setCarga] = useState({ estado: 'cargando', vecino: null });
  const [perdido, setPerdido] = useState(false);
  const cargar = useCallback(() => {
    let vivo = true;
    setCarga({ estado: 'cargando', vecino: null });
    loadPisoVisita(userId).then(
      (vecino) => vivo && setCarga({ estado: vecino ? 'listo' : 'nodisponible', vecino }),
      () => vivo && setCarga({ estado: 'error', vecino: null }),
    );
    return () => {
      vivo = false;
    };
  }, [userId]);
  useEffect(() => cargar(), [cargar]);
  // El papel de píxel de la ficha (--px-paper), como en el edificio
  useEffect(() => installPixelVars(), []);
  const { estado, vecino } = carga;
  // 1.166 (docs/qa/comunidad-amigos.md, bloque 1): a un amigo (o a un vecino) también se le regala desde aquí. Lo decide el
  // servidor; para la caja hacen falta tu inventario y tu piso (qué copias tienes libres)
  const [paraRegalo, setParaRegalo] = useState(null);
  useEffect(() => {
    if (!vecino?.user_id) return undefined;
    let vivo = true;
    puedoRegalar(vecino.user_id)
      .then((si) => (si ? Promise.all([loadInventario(), loadEdificio()]) : null))
      .then((r) => {
        if (!vivo || !r) return;
        const [inventory, edificio] = r;
        const myRoom = edificio?.vecinos?.find((v) => v.yo)?.room ?? null;
        if (inventory && myRoom) setParaRegalo({ inventory, myRoom });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [vecino?.user_id]);
  // 1.250 · «Vivir en su edificio», solo si es tu amigo y te puedes mudar (lo dice el servidor; sin la migración, no sale)
  const [puedeVivir, setPuedeVivir] = useState(false);
  useEffect(() => {
    if (!vecino?.user_id) return undefined;
    let vivo = true;
    const mirar = () =>
      puertasDeAmigo(vecino.user_id).then(
        (p) => vivo && setPuedeVivir(Boolean(p && !p.motivo)),
        () => {},
      );
    mirar();
    const dejar = escucharMudanza(mirar);
    return () => {
      vivo = false;
      dejar();
    };
  }, [vecino?.user_id]);
  const regalo = paraRegalo
    ? {
        social: SOCIAL_AMIGO,
        amigo: true,
        inventory: paraRegalo.inventory,
        myRoom: paraRegalo.myRoom,
        myId: community.userId,
        today: todayKey(),
        onFirmar: null,
        onRegalar: async (mueble, acabado) => {
          const inventory = await regalar(vecino.user_id, mueble, acabado);
          setParaRegalo((p) => (p ? { ...p, inventory } : p));
        },
      }
    : null;
  const alias = vecino?.alias ?? '';
  const cargando = alias ? `Entrando en el piso de ${alias}…` : 'Abriendo su piso…';

  return (
    <PanelShell onClose={onBack} label={alias ? `Piso de ${alias}` : 'Visita a un piso'} variant="visit">
      <div className="visita-lector" data-estado={estado}>
        {/* 1.165.1: la misma franja fina que en el edificio (1.164): volver y una ficha de papel con su retrato, su nombre y su
            puerta; aquí la ficha lleva a su perfil */}
        <header className="visita-lector__bar">
          <SceneBackButton enEsquina={false} className="ed-bar__back" onClick={onBack}>
            {TEXTO_VOLVER[from] ?? 'Volver'}
          </SceneBackButton>
          {vecino && (
            <button type="button" className="ed-bar__quien visita-lector__quien" onClick={onProfile} aria-label={`Ver el perfil de ${alias}`}>
              <ReaderAvatar userId={vecino.user_id} avatarId={vecino.avatar_id} alias={alias} size="list" decorative />
              <b>{alias}</b>
              {vecino.puerta ? <span>{doorLabel(vecino.puerta)}</span> : null}
              <ChevronRight aria-hidden="true" />
            </button>
          )}
        </header>
        {puedeVivir && (
          <Button variant="secondary" size="sm" className="mz-visita" onClick={() => abrirHoja({ tipo: 'pedir', amigo: { user_id: vecino.user_id, alias } })}>
            Vivir en su edificio
          </Button>
        )}
        {estado === 'listo' && !perdido && (
          <Suspense fallback={<PantallaCarga mensaje={cargando} />}>
            <VisitaPiso key={vecino.user_id} vecino={vecino} edificio={null} onVolver={onBack} onSin3d={() => setPerdido(true)} regalo={regalo} />
          </Suspense>
        )}
        {estado === 'cargando' && <PantallaCarga mensaje={cargando} />}
        {estado === 'error' && (
          <div className="visita-lector__aviso" role="alert">
            <p>No se ha podido abrir este piso ahora mismo.</p>
            <button type="button" onClick={cargar}>
              Reintentar
            </button>
          </div>
        )}
        {(estado === 'nodisponible' || perdido) && (
          <div className="visita-lector__aviso" role="status">
            <p>{perdido ? 'Este dispositivo no ha podido dibujar el piso.' : 'Este piso no se puede visitar ahora mismo.'}</p>
            <button type="button" onClick={onProfile}>
              Ver su perfil
            </button>
          </div>
        )}
      </div>
    </PanelShell>
  );
}
