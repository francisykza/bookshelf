// 1.171 · Las misiones del día por toda la app (misionesDia.js): con sesión y la comunidad activada, cuenta en el servidor las
// que avisa cada sitio, una vez por sesión, y reparte lo que vuelve. La de leer la mira aquí: en cuanto tu registro tiene una
// lectura de hoy apuntada por ti (las de muestra de una biblioteca nueva no cuentan). Sin la migración, no hace nada.
// 1.209 · Y cobra lo que se gana leyendo: 10 Libocoins el primer día que lees y 40 por libro terminado (hasta 3 por semana).
import { useEffect } from 'react';
import { useLibrary } from '../../state/useLibrary';
import { useCommunity } from '../social/hooks/useCommunity';
import { isActive } from '../../domain/reading';
import { missionsOf, todayKey } from './dailyMissions';
import { conectarMisiones, cumplirMision, idsDeHoy, publicarMision } from './misionesDia';
import { faseDe, miniaturaAlDia, serieDe } from './miniatura';
import { llegaPieza } from './paquetesMiniatura';
import { cachedMyPiso, rememberMyPiso } from './myPisoCache';
import { cobrarLectura, cobrarLibro, contarDiaria, loadArmario } from './service';
import { isInWeek, weekKey } from '../../domain/dates';

const contadas = new Set();
// 1.250 · Lo que el servidor ya tenía contado al empezar (uid:dia → promesa de sus ids): eso no se vuelve a contar ni lo anuncia
// otra vez don Celestino (Francisco, 13-12-2026: «las notificaciones de celestino se repiten aunque ya hayan salido una vez»).
// Vale también para lo que hiciste en otro dispositivo. Sin respuesta, se cuenta como siempre
const yaHechas = new Map();
function hechasAntes(uid, dia) {
  const clave = `${uid}:${dia}`;
  if (!yaHechas.has(clave)) {
    yaHechas.set(
      clave,
      loadArmario(dia).then(
        (a) => new Set(a?.hechas ?? []),
        () => {
          yaHechas.delete(clave);
          return new Set();
        },
      ),
    );
  }
  return yaHechas.get(clave);
}
let sinMigracion = false;
// 1.209 · Lo que se gana leyendo (piso_cobrar_lectura / piso_cobrar_libro): una vez por sesión cada cosa; sin la migración, nada
const cobradas = new Set();
let sinLeyendo = false;
function cobrar(clave, pedir) {
  if (sinLeyendo || cobradas.has(clave)) return;
  cobradas.add(clave);
  // El saldo nuevo lo publica el servicio y Libo celebra lo ganado (saldo.js)
  pedir().catch((e) => {
    if (e?.code === 'unavailable') sinLeyendo = true;
  });
}

export function MisionesSync() {
  const { state } = useLibrary();
  const community = useCommunity();
  const uid = community.userId;
  const activo = Boolean(community.status === 'ready' && community.member && uid);

  // 1.217 · Tus tres de hoy pueden llevar el encargo que cambiaste: se pregunta al empezar (loadArmario las apunta)
  useEffect(() => {
    if (activo) hechasAntes(uid, todayKey());
  }, [activo, uid]);
  useEffect(() => {
    if (!activo) return undefined;
    return conectarMisiones(async (id) => {
      const dia = todayKey();
      if (sinMigracion || !idsDeHoy(dia, missionsOf(dia).map((m) => m.id)).includes(id)) return;
      const clave = `${uid}:${dia}:${id}`;
      if (contadas.has(clave)) return;
      contadas.add(clave);
      if ((await hechasAntes(uid, dia)).has(id)) return;
      contarDiaria(id, dia).then(
        (armario) => {
          // Lo que esta pestaña recuerda de tu piso, ya con la fase nueva de la miniatura (aunque no estés en él)
          if (armario.pieza) {
            // 1.172: su caja de cartón queda por abrir (paquetesMiniatura.js), aunque no estés en tu piso
            // 1.225: con lo que tenías de esa miniatura en tu piso recordado, si llegan varias, cada una en su caja
            const recordado = cachedMyPiso(uid);
            const antes = recordado?.room?.items?.find((i) => serieDe(i.id) === serieDe(armario.pieza));
            llegaPieza(uid, armario.pieza, antes ? faseDe(antes.id) : null);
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
  // 1.209 · Leer da Libocoins: el primer día que apuntas lectura, y cada libro que terminas esta semana (hasta 3, lo cuenta el servidor)
  useEffect(() => {
    if (leyoHoy) cobrar(uid + ':leer:' + hoy, () => cobrarLectura(hoy));
  }, [leyoHoy, hoy, uid]);
  const semana = weekKey();
  const terminados = activo
    ? state.books
        .filter((b) => b.status === 'read' && isInWeek(b.finishedAt, semana) && /^[A-Za-z0-9_-]{1,64}$/.test(String(b.id)))
        .map((b) => b.id)
        .join(',')
    : '';
  useEffect(() => {
    for (const id of terminados ? terminados.split(',') : []) cobrar(uid + ':libro:' + id, () => cobrarLibro(id, semana));
  }, [terminados, semana, uid]);
  return null;
}
