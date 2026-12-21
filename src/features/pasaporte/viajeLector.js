import { dayKey } from '../../domain/dates';
import { cycles, finishDay, pagesOf } from '../../domain/monthSummary';
import { isActive } from '../../domain/reading';
import { esEjemplo } from '../../domain/ejemplos';

const bases = [
  ['Zarpar', 1, 'libros', 'mar-254/puerto', '#12616b', 'Termina tu primer libro.', 'El primer barco ya ha soltado amarras.'],
  [
    'Siete días',
    7,
    'días',
    'calendario-266/invierno-noche',
    '#3e4779',
    'Registra lecturas en siete días diferentes.',
    'Siete luces se han encendido en el muelle.',
  ],
  ['Marginalia', 1, 'notas', 'notas-263/dia', '#9e492d', 'Escribe tu primera nota o cita en un libro.', 'Entre los márgenes también empieza una historia.'],
  [
    'Mil páginas',
    1000,
    'páginas',
    'lectura-260/noche',
    '#744064',
    'Acumula 1.000 páginas en tus sesiones de lectura.',
    'Con tantas hojas, el puerto se ha llenado de barcos de papel.',
  ],
  ['Biblioteca', 25, 'libros', 'mar-254/barrio-dia', '#2b6555', 'Termina 25 libros diferentes.', 'En el barrio ya te guardan una balda entera.'],
  [
    'Cien amaneceres',
    100,
    'días',
    'pasaporte-276/puerto',
    '#9f4f29',
    'Lee en 100 días distintos. No hace falta que sean consecutivos.',
    'Cada día que lees se enciende una ventana en el Gran Hotel.',
  ],
];
// El orden forma parte del formato compartido en Supabase.
export const catalogoPublico = bases.map(([nombre, , , imagen], i) => ({ bit: 1 << i, nombre, imagen: '/assets/library/' + imagen + '.webp' }));

const porFecha = (a, b) => a.date.localeCompare(b.date);

export function viajeLector(books, log, hoy = dayKey()) {
  const propios = new Map(books.filter((b) => !esEjemplo(b)).map((b) => [b.id, b]));
  const entradas = log.filter((e) => propios.has(e.bookId) && isActive(e) && e.date <= hoy && finishDay(e.date) === e.date).sort(porFecha);
  const dias = [...new Set(entradas.map((e) => e.date))];
  const terminados = [],
    notas = [];
  let sinFecha = 0,
    notaSinFecha = false;
  for (const b of propios.values()) {
    // Cada título suma una vez, aunque ya esté en una nueva lectura.
    const finales = cycles(b)
      .map(finishDay)
      .filter((d) => !d || d <= hoy);
    if (finales.includes(null)) sinFecha++;
    else if (finales.length) terminados.push({ date: finales.sort()[0], title: b.title });
    for (const nota of b.quotes ?? []) {
      if (!nota?.text?.trim()) continue;
      const d = finishDay(nota.createdAt);
      if (!d) notaSinFecha = true;
      else if (d <= hoy) notas.push(d);
    }
  }
  terminados.sort(porFecha);
  notas.sort();
  const libros = terminados.length + sinFecha;
  // Mismo redondeo por mes que en el calendario y el álbum anual.
  let paginas = 0,
    mil = null;
  for (let i = 0; i < entradas.length;) {
    const mes = entradas[i].date.slice(0, 7);
    const grupo = [];
    while (i < entradas.length && entradas[i].date.startsWith(mes)) grupo.push(entradas[i++]);
    const total = pagesOf(grupo, propios).pages;
    if (!mil && paginas + total >= 1000) {
      let a = 1,
        b = grupo.length;
      while (a < b) {
        const medio = Math.floor((a + b) / 2);
        if (paginas + pagesOf(grupo.slice(0, medio), propios).pages >= 1000) b = medio;
        else a = medio + 1;
      }
      mil = grupo[a - 1].date;
    }
    paginas += total;
  }
  const valores = [libros, dias.length, notas.length + Number(notaSinFecha), paginas, libros, dias.length];
  const fechas = [sinFecha ? null : terminados[0]?.date, dias[6], notaSinFecha ? null : notas[0], mil, sinFecha ? null : terminados[24]?.date, dias[99]];
  const sellos = bases.map(([nombre, meta, unidad, imagen, tinta, requisito, historia], i) => ({
    i,
    nombre,
    meta,
    unidad,
    imagen: '/assets/library/' + imagen + '.webp',
    tinta,
    requisito,
    historia,
    valor: Math.min(meta, valores[i]),
    obtenido: valores[i] >= meta,
    fecha: fechas[i] ?? null,
  }));
  const proximo = sellos.filter((s) => !s.obtenido).sort((a, b) => b.valor / b.meta - a.valor / a.meta)[0];
  const hitos = [];
  if (entradas.length) hitos.push({ date: dias[0], texto: 'Primera sesión', titulo: propios.get(entradas[0].bookId).title });
  if (terminados.length) hitos.push({ ...terminados[0], texto: 'Primer libro con fecha', titulo: terminados[0].title });
  for (const i of [1, 2, 3, 4, 5])
    if (fechas[i])
      hitos.push({
        date: fechas[i],
        texto: ['', 'Siete días de lectura', 'Primera anotación', 'Mil páginas recorridas', '25 libros terminados', 'Cien días de lectura'][i],
      });
  if (terminados.length > 1) hitos.push({ date: terminados.at(-1).date, texto: 'Último libro terminado', titulo: terminados.at(-1).title });
  hitos.sort(porFecha);
  return { libros, paginas, dias: dias.length, sellos, proximo, hitos: hitos.length > 3 ? [hitos[0], ...hitos.slice(-2)] : hitos };
}
