// 1.171 · Las misiones del día por toda la app (misionesDia.js): con sesión y la comunidad activada, cuenta en el servidor las
// que avisa cada sitio, una vez por sesión, y reparte lo que vuelve. La de leer la mira aquí: en cuanto tu registro tiene una
// lectura de hoy apuntada por ti (las de muestra de una biblioteca nueva no cuentan). Sin la migración, no hace nada.
import { useEffect } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { useCommunity } from '../social/hooks/useCommunity';
import { isActive } from '../../domain/reading';
import { missionsOf, todayKey } from './dailyMissions';
import { conectarMisiones, cumplirMision, publicarMision } from './misionesDia';
import { miniaturaAlDia } from './miniatura';
import { llegaPieza } from './paquetesMiniatura';
import { cachedMyPiso, rememberMyPiso } from './myPisoCache';
import { contarDiaria } from './service';

const contadas = new Set();
let sinMigracion = false;

export function MisionesSync() {
  const { state } = useLibrary();
  const community = useCommunity();
  const uid = community.userId;
  const activo = Boolean(community.status === 'ready' && community.member && uid);

  useEffect(() => {
    if (!activo) return undefined;
    return conectarMisiones((id) => {
      const dia = todayKey();
      if (sinMigracion || !missionsOf(dia).some((m) => m.id === id)) return;
      const clave = `${uid}:${dia}:${id}`;
      if (contadas.has(clave)) return;
      contadas.add(clave);
      contarDiaria(id, dia).then(
        (armario) => {
          // Lo que esta pestaña recuerda de tu piso, ya con la fase nueva de la miniatura (aunque no estés en él)
          if (armario.pieza) {
            // 1.172: su caja de cartón queda por abrir (paquetesMiniatura.js), aunque no estés en tu piso
            llegaPieza(uid, armario.pieza);
            const recordado = cachedMyPiso(uid);
            if (recordado?.room) rememberMyPiso(uid, { room: miniaturaAlDia(recordado.room, armario.pieza) });
          }
          publicarMision({ mision: id, dia, armario });
        },
        (e) => {
          // Sin la migración (o con la de antes, que no conoce estas misiones), no se vuelve a preguntar en esta sesión; con
          // otro fallo, esa misión se queda sin contar hasta la próxima vez que abras la app
          if (e?.code === 'unavailable' || /no es una misión/.test(e?.message ?? '')) sinMigracion = true;
        },
      );
    });
  }, [activo, uid]);

  const hoy = todayKey();
  const leyoHoy = activo && (state.progress?.readingLog ?? []).some((e) => e.date === hoy && e.source !== 'legacy' && isActive(e));
  useEffect(() => {
    if (leyoHoy) cumplirMision('leer');
  }, [leyoHoy, hoy]);
  return null;
}
