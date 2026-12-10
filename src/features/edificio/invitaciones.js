// 1.243 · Las invitaciones de un amigo (la mesa para dos del casino, recorrer el almacén, leer juntos en la sala), también en tu
// piso 3D: Francisco, 10-12-2026, «Sí, constrúyela» a la maqueta de qa-report/invitacion-propuesta/. Las mismas tres consultas
// que la nota del edificio (EdificioPanel), cada 20 s y al volver a la app; aquí, en una lista con lo que Libo necesita para
// anunciarlas (su tarjeta de invitación) y para dejarlas en «Lo de hoy» si eliges «Luego».
import { useEffect, useMemo, useRef, useState } from 'react';
import { dayKey } from '../../domain/dates';
import { almacenAmigos, escucharMesas, loadCasino, salaCitas } from './service';
import { mesasQueEsperan } from './hotel/veintiuna';

const MIRAR_MS = 20000;
// La sala del almacén a la que te unes al llegar (la lee Almacen.jsx, que la reexporta)
export const UNIRSE_KEY = 'bookshelf:almacen-unirse';

/** Deja apuntada la sala del amigo para que el almacén te una a ella al llegar. */
export function unirseAlAlmacen(sala) {
  try {
    sessionStorage.setItem(UNIRSE_KEY, sala);
  } catch {
    /* sin almacenamiento: se entra igualmente y se acepta desde «Con un amigo» */
  }
}
const alias = (x) => x?.alias || 'Tu amigo';

/** Las invitaciones que te esperan, cada una con su clave (la misma que la nota del edificio), quién y adónde lleva. */
export function invitacionesDe({ mesas = [], visitas = [], citas = [] } = {}) {
  const lista = [];
  for (const m of mesasQueEsperan(mesas)) {
    const invita = m.estado === 'invitada';
    lista.push({
      clave: `${m.id}:${m.estado}`,
      tipo: 'casino',
      amigo: alias(m.amigo),
      a: invita ? 'la mesa para dos del casino' : 'vuestra mesa para dos del casino',
      cuando: invita ? 'hoy, cuando quieras' : 'te toca a ti',
      gracia: invita ? 'El crupier ya ha barajado; tu mano te espera.' : 'Tu amigo ya ha jugado; ahora vas tú.',
      titulo: invita ? `${alias(m.amigo)} te invita al casino` : `Te toca en la mesa con ${alias(m.amigo)}`,
      boton: 'Ir al casino',
      ir: 'casino',
      icono: 'casino',
    });
  }
  for (const v of visitas) {
    if (v.estado !== 'invitada') continue;
    lista.push({
      clave: `almacen:${v.sala}`,
      tipo: 'almacen',
      sala: v.sala,
      amigo: alias(v),
      a: 'recorrer el almacén de muebles',
      cuando: 'ahora, juntos',
      gracia: 'Cada uno con su carrito. Yo no toco nada, prometido.',
      titulo: `${alias(v)} te invita al almacén`,
      boton: 'Ir al almacén',
      ir: `almacen-amigo:${v.sala}`,
      icono: 'hotel',
    });
  }
  for (const c of citas) {
    lista.push({
      clave: `sala:${c.cita}`,
      tipo: 'sala',
      amigo: alias(c),
      a: 'leer juntos en la sala de lectura',
      cuando: `${c.dentro > 0 ? `dentro de ${c.dentro} min` : 'ahora'} · ${c.minutos} min`,
      gracia: 'Te guardo el sitio en el sillón de al lado.',
      titulo: `${alias(c)} te invita a leer juntos`,
      boton: 'Ir a la sala',
      ir: 'sala',
      icono: 'lacre',
    });
  }
  return lista;
}

/** Lo que Libo cuenta al llegar una invitación: su tarjeta, con «Ir a…» y «Luego». */
export function anuncioDeInvitacion(inv) {
  return {
    id: `invitacion:${inv.clave}`,
    tipo: 'invitacion',
    invitacion: inv,
    pose: 'saluda',
    partes: ['¡Te invitan!'],
    albaran: {
      titulo: 'Invitación',
      marca: null,
      sello: null,
      lineas: [
        ['De', inv.amigo],
        ['A', inv.a],
        ['Cuándo', inv.cuando],
      ],
    },
    gracia: `${inv.gracia} Si ahora no puedes, te lo recuerdo en «Lo de hoy».`,
    boton: inv.boton,
    cerrar: 'Luego',
  };
}

/** Su ficha en «Lo de hoy» (como los avisos de sugerencias.js: icono, dato en corto y gracia). */
export const avisoDeInvitacion = (inv) => ({
  id: `invitacion:${inv.clave}`,
  partes: [`${inv.titulo}.`],
  ir: inv.ir,
  boton: inv.boton,
  icono: inv.icono,
  titulo: inv.titulo,
  gracia: inv.cuando.charAt(0).toUpperCase() + inv.cuando.slice(1),
  invitacion: inv,
});

/** Las invitaciones de ahora, mientras `activo` (tu piso de inicio, con cuenta). Lo que falle o falte por migrar, se calla. */
export function useInvitaciones(activo) {
  const [datos, setDatos] = useState({ mesas: [], visitas: [], citas: [] });
  const mirar = useRef(null);
  useEffect(() => (activo ? escucharMesas(() => mirar.current?.()) : undefined), [activo]);
  useEffect(() => {
    if (!activo) return undefined;
    let vivo = true;
    // Sin la migración de una de ellas, se deja de preguntar por esa
    const parado = { almacen: false, sala: false };
    const poner = (k, v) => vivo && setDatos((d) => ({ ...d, [k]: v }));
    const una = () => {
      if (document.hidden) return;
      loadCasino(dayKey()).then((c) => poner('mesas', c?.mesas ?? []), () => {});
      if (!parado.almacen)
        almacenAmigos().then(
          (a) => {
            if (a === null) parado.almacen = true;
            poner('visitas', a?.invitaciones ?? []);
          },
          () => {},
        );
      if (!parado.sala)
        salaCitas().then(
          (r) => {
            if (r === null) parado.sala = true;
            poner('citas', (r?.invitaciones ?? []).map((c) => ({ ...c, dentro: Math.max(0, Math.round((c.empieza - r.ahora) / 60000)) })));
          },
          () => {},
        );
    };
    mirar.current = una;
    una();
    const t = setInterval(una, MIRAR_MS);
    document.addEventListener('visibilitychange', una);
    return () => {
      vivo = false;
      mirar.current = null;
      clearInterval(t);
      document.removeEventListener('visibilitychange', una);
    };
  }, [activo]);
  return useMemo(() => (activo ? invitacionesDe(datos) : []), [activo, datos]);
}
