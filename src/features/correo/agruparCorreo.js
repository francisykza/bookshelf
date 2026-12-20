import { shiftMonth } from '../../domain/monthSummary';
import { cartasValidas } from './cartasFuturas';

export function agruparCorreo(archivo, personales, { mes, hoy, mensual }) {
  const propias = cartasValidas(personales).map((c) => ({
    id: 'yo-' + c.id,
    personal: c.id,
    fecha: c.fecha,
    entrega: c.entrega,
    libro: c.libro,
    sellada: c.entrega > hoy,
    pendiente: c.entrega <= hoy && !c.leida,
  }));
  const libo = archivo.map((m) => ({
    id: 'libo-' + m.month,
    mes: m.month,
    entrega: shiftMonth(m.month, 1) + '-01',
    libros: m.finishedCount,
    pendiente: mensual && m.month === mes,
  }));
  const orden = (a, b) => a.entrega.localeCompare(b.entrega);
  const recibidas = propias.filter((c) => !c.sellada).sort((a, b) => orden(b, a));
  const disponibles = [...recibidas, ...libo];
  return {
    libo,
    recibidas,
    camino: propias.filter((c) => c.sellada).sort(orden),
    pendientes: disponibles.filter((c) => c.pendiente).sort((a, b) => Number(!!a.mes) - Number(!!b.mes) || orden(a, b)),
    leidas: disponibles.filter((c) => !c.pendiente).sort((a, b) => orden(b, a)),
  };
}
