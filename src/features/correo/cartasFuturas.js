import { dayKey, parseDay } from '../../domain/dates';

export function entregaDesde(dia, meses) {
  const fecha = parseDay(dia);
  const destino = new Date(fecha.getFullYear(), fecha.getMonth() + meses + 1, 0);
  destino.setDate(Math.min(fecha.getDate(), destino.getDate()));
  return dayKey(destino);
}

export function cartasValidas(lista) {
  return Array.isArray(lista)
    ? lista.filter(
        (c) =>
          c &&
          typeof c.id === 'string' &&
          typeof c.texto === 'string' &&
          c.texto.trim() &&
          typeof c.libro === 'string' &&
          [c.fecha, c.entrega].every((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && dayKey(parseDay(d)) === d),
      )
    : [];
}
export function siguienteCarta(lista, hoy) {
  return cartasValidas(lista)
    .filter((c) => !c.leida && c.entrega <= hoy)
    .sort((a, b) => a.entrega.localeCompare(b.entrega))[0];
}
