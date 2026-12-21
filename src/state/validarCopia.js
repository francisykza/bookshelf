import { cartasValidas } from '../features/correo/cartasFuturas';

const objeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const texto = (x) => typeof x === 'string' && x.trim().length > 0;
const cantidad = (x) => Number.isSafeInteger(x) && x >= 0;
function fecha(x) {
  if (!texto(x) || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const d = new Date(x + 'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === x;
}
export class ErrorCopia extends Error {}
function exigir(ok, motivo) {
  if (!ok) throw new ErrorCopia(motivo);
}

// Validar antes de que los valores de ejemplo oculten datos ausentes.
export function validarCopia(datos) {
  exigir(
    objeto(datos) && Number.isInteger(datos.version) && datos.version >= 1 && datos.version <= 6,
    'Versión de copia desconocida. Comprueba si hay una actualización de Libotown.',
  );
  exigir(Array.isArray(datos.books) && objeto(datos.settings) && objeto(datos.progress), 'Faltan los libros, los ajustes o el progreso.');
  const libros = new Set();
  for (const b of datos.books) {
    exigir(objeto(b) && texto(b.id) && texto(b.title) && !libros.has(b.id), 'Hay un libro sin identificar o repetido.');
    libros.add(b.id);
    exigir(
      (b.author == null || typeof b.author === 'string') &&
        (b.pageCount == null || cantidad(b.pageCount)) &&
        (b.currentPage == null || (cantidad(b.currentPage) && (!b.pageCount || b.currentPage <= b.pageCount))) &&
        (b.currentPercent == null || (Number.isFinite(b.currentPercent) && b.currentPercent >= 0 && b.currentPercent <= 100)),
      'Hay un libro con datos de lectura incorrectos.',
    );
    exigir(
      b.quotes === undefined || (Array.isArray(b.quotes) && b.quotes.every((q) => objeto(q) && typeof q.text === 'string')),
      'Hay notas o citas ilegibles.',
    );
    exigir(b.pastReads === undefined || (Array.isArray(b.pastReads) && b.pastReads.every(objeto)), 'Hay relecturas ilegibles.');
  }
  const p = datos.progress;
  exigir(Array.isArray(p.readingLog), 'Falta el historial de lectura.');
  const ids = new Set();
  for (const e of p.readingLog) {
    exigir(objeto(e) && texto(e.bookId) && fecha(e.date) && cantidad(e.pages), 'Hay sesiones incompletas o con fechas incorrectas.');
    // Los agregados anteriores a v6 no tenían identificador. Se conservan las sesiones de libros eliminados.
    if (datos.version < 6 && e.id == null) continue;
    exigir(texto(e.id) && !ids.has(e.id), 'Hay una sesión sin identificar o repetida.');
    ids.add(e.id);
    const posicion = (n) => n === null || (e.unit === 'percent' ? Number.isFinite(n) && n >= 0 && n <= 100 : cantidad(n));
    exigir(
      ['read', 'correction'].includes(e.kind) &&
        ['pages', 'percent'].includes(e.unit) &&
        ['page', 'percent', 'added'].includes(e.mode) &&
        posicion(e.from) &&
        posicion(e.to) &&
        (e.delta === null || Number.isFinite(e.delta)) &&
        typeof e.active === 'boolean',
      'Hay sesiones con avances ilegibles.',
    );
  }
  for (const k of ['pomodoros', 'futureLetters']) exigir(!(k in p) || (Array.isArray(p[k]) && p[k].every(objeto)), 'El diario contiene registros ilegibles.');
  for (const k of ['monthNotes', 'claimed', 'figures', 'companion']) exigir(!(k in p) || objeto(p[k]), 'El progreso contiene datos ilegibles.');

  if (p.futureLetters) exigir(cartasValidas(p.futureLetters).length === p.futureLetters.length, 'Hay cartas al futuro ilegibles.');
  if (p.monthNotes)
    exigir(
      Object.values(p.monthNotes).every(
        (n) => objeto(n) && (n.quote == null || typeof n.quote === 'string') && (n.favorites == null || Array.isArray(n.favorites)),
      ),
      'Hay notas del mes ilegibles.',
    );
  if (p.pomodoros)
    exigir(
      p.pomodoros.every((t) => texto(t.at) && Number.isFinite(Date.parse(t.at)) && Number.isFinite(t.minutes) && t.minutes >= 0),
      'Hay tiempos de lectura ilegibles.',
    );
}
