import { useEffect, useMemo, useState } from 'react';
import { parseDay, weekKey } from '../../domain/dates';
import { missionStatus } from '../../domain/missions';
import { MISION_TICKETS } from '../edificio/economy';
import { loadInventario } from '../edificio/service';

const frases = {
  pages: 'Has leído 150 páginas.',
  quotes: 'Has guardado dos citas.',
  pomodoro: 'Has completado dos sesiones de lectura.',
  finish: 'Has terminado un libro.',
  review: 'Has escrito una reseña.',
};

export function premiosCarta(state, hoy, inv) {
  const fecha = parseDay(hoy),
    semana = weekKey(fecha);
  if (!inv?.tienda || !Array.isArray(inv.reclamadas)) return [];
  return missionStatus(state, fecha)
    .filter((m) => m.done && !inv.reclamadas.includes('mision:' + m.id + ':' + semana))
    .map((m) => m.id);
}

export function useCartaHotel(uid, inventario, state, hoy, abierta) {
  const semana = weekKey(parseDay(hoy));
  const clave = 'bookshelf:correo:' + uid + ':hotel:';
  const [revision, guardar] = useState(null);
  const [vistos, ver] = useState({});
  const [, actualizar] = useState(0);
  const vigente = revision?.uid === uid && revision.base === inventario && revision.semana === semana;
  const inv = vigente ? revision.inv : inventario;
  const ids = useMemo(() => (uid ? premiosCarta(state, hoy, inv) : []), [uid, state, hoy, inv]);
  const firma = ids.join(',');
  useEffect(() => {
    if (!uid || !inventario?.tienda) return;
    let vivo = true,
      turno = 0;
    async function comprobar() {
      const n = ++turno;
      const inv = await loadInventario().catch(() => null);
      if (vivo && n === turno && inv) guardar({ uid, base: inventario, semana, inv });
    }
    function sincronizar(e) {
      if (e.key?.startsWith(clave)) actualizar((c) => c + 1);
    }
    function volver() {
      if (!document.hidden) comprobar();
    }
    if (abierta) comprobar();
    window.addEventListener('storage', sincronizar);
    document.addEventListener('visibilitychange', volver);
    return () => {
      vivo = false;
      window.removeEventListener('storage', sincronizar);
      document.removeEventListener('visibilitychange', volver);
    };
  }, [uid, clave, inventario, semana, abierta]);
  useEffect(() => {
    if (!abierta || !firma || !uid) return;
    const marcas = {};
    for (const id of firma.split(',')) {
      marcas[clave + id] = semana;
      try {
        localStorage.setItem(clave + id, semana);
      } catch {
        /* Acuse en memoria */
      }
    }
    ver((antes) => ({ ...antes, ...marcas }));
  }, [abierta, clave, semana, firma, uid]);
  const nueva = ids.some((id) => {
    if (vistos[clave + id] === semana) return false;
    try {
      return localStorage.getItem(clave + id) !== semana;
    } catch {
      return true;
    }
  });
  return { nueva, total: ids.length * MISION_TICKETS, texto: ids.length === 1 ? frases[ids[0]] : 'Has completado ' + ids.length + ' encargos.' };
}
