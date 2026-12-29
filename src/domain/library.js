// Selectores de la biblioteca (SPEC §22.4–22.6), sin React ni red. La biblioteca completa son todos los libros
// guardados (los borrados salen del array); las lecturas activas son solo los de estado «leyendo». La librería
// parte de la biblioteca completa; el formulario para registrar lectura, de las lecturas activas.
import { isbnKey, normalizeText } from './bookSearch';
import { shelfSort } from './books';
import { normalize } from './bookPicker';

/** Estados: leyendo, pendiente, terminado y (1.47) abandonado. */
export const LIBRARY_STATUSES = ['reading', 'want', 'read', 'abandoned'];

/** Biblioteca completa: todos los ejemplares guardados. */
export const libraryBooks = (books) => books ?? [];
/** Lecturas activas: solo los ejemplares cuyo estado real es «leyendo». */
export const activeReadings = (books) => libraryBooks(books).filter((b) => b.status === 'reading' && !b.pausedAt);
export const pendingBooks = (books) => libraryBooks(books).filter((b) => b.status === 'want');
export const finishedBooks = (books) => libraryBooks(books).filter((b) => b.status === 'read');
export const abandonedBooks = (books) => libraryBooks(books).filter((b) => b.status === 'abandoned');

// El filtro normal sigue admitiendo palabras en cualquier orden. Un prefijo explícito limita el campo.
const indice = new WeakMap();
// Una consulta por campo no necesita preparar los demás ni validar miles de ISBN.
export function prepararBusqueda(book, campo = 'all') {
  let registro = indice.get(book);
  if (!registro) {
    registro = { title: undefined, author: undefined, all: undefined };
    indice.set(book, registro);
  }
  if (registro[campo] !== undefined) return registro;
  if (campo !== 'author') registro.title ??= normalizeText(book.title);
  if (campo !== 'title') registro.author ??= normalizeText(book.author);
  if (campo === 'all') {
    const isbn = book.isbn ? normalizeText(book.isbn) + ' ' + isbnKey(book.isbn) : '';
    registro.all = registro.title + ' ' + registro.author + ' ' + isbn;
  }
  return registro;
}

function consulta(query) {
  const match = /^\s*(autor|t[ií]tulo)\s*:\s*/i.exec(query);
  const field = !match ? 'all' : match[1].toLowerCase() === 'autor' ? 'author' : 'title';
  const text = match ? query.slice(match[0].length) : query;
  const isbn = !match && /\d/.test(text) ? isbnKey(text) : '';
  return { field, terms: (isbn || normalizeText(text)).split(' ').filter(Boolean), prefix: match?.[0] ?? '' };
}

export function filterLibrary(books, { status = 'all', query = '' } = {}) {
  const list = libraryBooks(books);
  const { field, terms } = consulta(query);
  if (!terms.length) return status === 'all' ? list : list.filter(b => b.status === status);
  return list.filter(b => {
    if (status !== 'all' && b.status !== status) return false;
    const value = prepararBusqueda(b, field)[field];
    for (const term of terms) if (!value.includes(term)) return false;
    return true;
  });
}

// Solo una inserción, omisión, sustitución o intercambio de dos letras contiguas.
function unaErrata(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) return unaErrata(b, a);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  return i < a.length && (a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i+2) === b.slice(i+2)));
}

// Solo al agotarse los resultados, sobre la selección ya filtrada. Nunca adivinar un número o ISBN.
export function sugerenciasBiblioteca(books, query) {
  const { field, terms, prefix } = consulta(query);
  if (terms.length > 8 || !terms.some(t => t.length >= 4) || /\d/.test(query) || /^\s*isbn\b/i.test(query)) return [];
  const propuestas = new Map();
  for (const book of books) {
    const datos = prepararBusqueda(book, field);
    const texto = datos[field];
    let falta = -1;
    for (let i=0; i<terms.length; i++) {
      if (texto.includes(terms[i])) continue;
      if (falta !== -1 || terms[i].length < 4 || terms[i].length > 40) { falta = -1; break; }
      falta = i;
    }
    if (falta === -1) continue;
    const palabras = field === 'all' ? datos.title + ' ' + datos.author : texto;
    for (const palabra of palabras.split(' ')) {
      if (palabra.length < 3 || /\d/.test(palabra) || !unaErrata(terms[falta], palabra)) continue;
      const corregida = [...terms];
      corregida[falta] = palabra;
      const clave = corregida.join(' ');
      if (propuestas.has(clave)) continue;
      const original = field === 'author' ? book.author : field === 'title' ? book.title : [book.title, book.author].join(' ');
      const palabrasOriginales = String(original).match(/[\p{L}\p{M}]+/gu) ?? [];
      corregida[falta] = palabrasOriginales.find(p => normalizeText(p) === palabra) ?? palabra;
      propuestas.set(clave, { texto: prefix + corregida.join(' '), book });
      if (propuestas.size === 3) return [...propuestas.values()];
    }
  }
  return [...propuestas.values()];
}

/**
 * Estado vacío que corresponde (o `null` si hay libros que mostrar). Mientras la cuenta o la biblioteca cargan
 * no se elige ninguno: `loading` devuelve 'loading'.
 */
export function libraryEmptyState({ total, shown, status = 'all', query = '', loading = false }) {
  if (loading) return 'loading';
  if (shown > 0) return null;
  if (total === 0) return 'library';
  if (normalize(query)) return 'search';
  return status === 'all' ? 'library' : 'filter';
}

export const EMPTY_TEXT = {
  library: 'Tu estantería espera su primera historia',
  filter: 'Todavía no tienes libros en este apartado',
  abandoned: 'No has dejado ningún libro a medias',
  search: 'No encontramos ese libro en tu biblioteca',
  loading: 'Abriendo tu biblioteca…',
};

export const SHELF_STATES = ['reading', 'read', 'want', 'abandoned'];

/** Orden de un estado en la cola de lomos. */
export const shelfQueueOrder = (s) => (x, y) => shelfSort(s)(x, y) || String(x.id).localeCompare(String(y.id));

/**
 * Orden estable de los lomos con TODA la biblioteca (1.54, SPEC §52.2): el libro de la cama primero y después los
 * estados alternados (leyendo, leído, pendiente, abandonado), cada uno en el orden de su balda de la librería (y el id como desempate). Así,
 * aunque no quepan todos, en las baldas hay libros de cada estado; nada se baraja al pintar.
 */
export function roomShelfQueue(books, currentId) {
  const lists = SHELF_STATES.map((s) => books.filter((b) => b.status === s && b.id !== currentId).sort(shelfQueueOrder(s)));
  const queue = books.filter((b) => b.id === currentId);
  for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) queue.push(l[i]);
  return queue;
}
