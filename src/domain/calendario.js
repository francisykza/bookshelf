import { fmtNum, roundTo } from './books';
import { isActive } from './reading';

export function estacionDelMes(mes) {
  return ['invierno', 'primavera', 'verano', 'otono'][Math.floor(((mes + 1) % 12) / 3)];
}

export const sesionesTexto = (n) => (n === 1 ? '1 sesión' : n + ' sesiones');

// Cada grupo representa un libro. No sumar porcentajes entre libros ni confundir una posición con un avance.
export function lecturasDelDia(grupos) {
  let sesiones = 0,
    paginas = 0;
  const porcentajes = [];
  for (const { book, entries } of grupos) {
    const lecturas = entries.filter(isActive);
    sesiones += lecturas.length;
    paginas += lecturas.reduce((n, e) => n + (e.pages || 0), 0);
    const digitales = lecturas.filter((e) => e.unit === 'percent' && e.to != null);
    if (!digitales.length) continue;
    const incrementos = digitales.map((e) => e.delta ?? (e.from == null ? null : e.to - e.from));
    const conocido = incrementos.every((n) => n != null && n > 0);
    const valor = fmtNum(
      conocido
        ? roundTo(
            incrementos.reduce((a, b) => a + b, 0),
            1,
          )
        : digitales.at(-1).to,
    );
    porcentajes.push({
      id: book.id,
      texto: (conocido ? '+' : '→') + valor + '%',
      detalle: book.title + (conocido ? ' +' : ' hasta el ') + valor + ' %',
    });
  }
  const detalle = [sesionesTexto(sesiones)];
  if (paginas) detalle.push(paginas + (paginas === 1 ? ' página' : ' páginas'));
  detalle.push(...porcentajes.map((p) => p.detalle));
  return { sesiones, paginas, porcentajes, detalle: detalle.join(' · ') };
}
