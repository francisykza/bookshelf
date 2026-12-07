// 1.223 · Buscar portada (Francisco, 7-12-2026, «La 1 y 2»): muchos libros se quedan sin portada porque son muy nuevos, porque
// falló algo al añadirlos o porque no están en Open Library. Aquí se vuelve a preguntar a Google Books y a Open Library:
//   · «edicion»: la portada de SU edición (mismo ISBN). Es la única que se pone sola (la búsqueda semanal).
//   · «otra»: la de otra edición de la misma obra (otro ISBN, otro idioma, bolsillo…). Solo si la eliges tú, y queda marcada.
// Los datos de una edición nunca se completan con los de otra (bookApi.js): por eso la de otra edición nunca se pone sola.
import { isbnKey, langCode, LANG_NAMES, normalizeText } from '../domain/bookSearch';
import { googleCover } from './bookApi';

const GOOGLE = 'https://www.googleapis.com/books/v1/volumes';
const OPEN_LIBRARY = 'https://openlibrary.org';
/** Como mucho, tantas para elegir: más no caben bien en una fila del móvil. */
export const MAX_PORTADAS = 9;

const olCover = (id) => `https://covers.openlibrary.org/b/id/${id}-L.jpg`;
const isbnDe = (v) => v?.industryIdentifiers?.find((i) => i.type === 'ISBN_13')?.identifier || v?.industryIdentifiers?.find((i) => i.type === 'ISBN_10')?.identifier || '';

/** «Planeta, 2019», «en inglés, 2019»… lo que distingue a esa edición. */
export function detalleEdicion({ editorial = '', anio = '', idioma = '' } = {}) {
  const lang = langCode(idioma);
  const partes = [];
  if (lang && lang !== 'es') partes.push(`en ${(LANG_NAMES[lang] ?? lang.toUpperCase()).toLowerCase()}`);
  else if (editorial) partes.push(editorial);
  if (anio) partes.push(String(anio).slice(0, 4));
  return partes.join(', ');
}

/** ¿Es la misma obra? El título buscado tiene que estar al principio del encontrado (o al revés), y el autor, si lo hay, también. */
export function mismaObra(book, titulo, autores = []) {
  const a = normalizeText(book.title);
  const b = normalizeText(titulo);
  if (!a || !b || !(b.startsWith(a) || a.startsWith(b))) return false;
  const autor = normalizeText(book.author);
  if (!autor || autor === 'autor desconocido' || !autores.length) return true;
  const apellido = autor.split(' ').pop();
  return autores.some((x) => normalizeText(x).includes(apellido));
}

async function json(fetcher, url, signal) {
  const res = await fetcher(url, { signal });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

async function googlePorIsbn(isbn, ctx) {
  const data = await json(ctx.fetcher, `${GOOGLE}?q=isbn:${isbn}&maxResults=5&printType=books`, ctx.signal);
  return (data.items ?? []).filter((it) => isbnKey(isbnDe(it.volumeInfo)) === isbn).map((it) => ({ url: googleCover(it.volumeInfo.imageLinks), origen: 'edicion', fuente: 'google' }));
}

async function openLibraryPorIsbn(isbn, ctx) {
  const res = await ctx.fetcher(`${OPEN_LIBRARY}/isbn/${isbn}.json`, { signal: ctx.signal });
  if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return [];
  const e = await res.json();
  return (e.covers ?? []).filter((c) => c > 0).slice(0, 1).map((c) => ({ url: olCover(c), origen: 'edicion', fuente: 'openlibrary' }));
}

async function googleOtras(book, isbn, ctx) {
  const autor = normalizeText(book.author) === 'autor desconocido' ? '' : book.author;
  const q = `intitle:${book.title}${autor ? ` inauthor:${autor}` : ''}`;
  const data = await json(ctx.fetcher, `${GOOGLE}?q=${encodeURIComponent(q)}&maxResults=20&printType=books`, ctx.signal);
  return (data.items ?? [])
    .map((it) => it.volumeInfo ?? {})
    .filter((v) => mismaObra(book, v.title, v.authors ?? []))
    .map((v) => {
      const suyo = isbnKey(isbnDe(v));
      return { url: googleCover(v.imageLinks), origen: isbn && suyo === isbn ? 'edicion' : 'otra', fuente: 'google', detalle: detalleEdicion({ editorial: v.publisher, anio: v.publishedDate, idioma: v.language }) };
    });
}

async function openLibraryOtras(book, ctx) {
  const autor = normalizeText(book.author) === 'autor desconocido' ? '' : book.author;
  const url = `${OPEN_LIBRARY}/search.json?title=${encodeURIComponent(book.title)}${autor ? `&author=${encodeURIComponent(autor)}` : ''}&limit=10&fields=title,author_name,cover_i,first_publish_year`;
  const data = await json(ctx.fetcher, url, ctx.signal);
  return (data.docs ?? [])
    .filter((d) => d.cover_i && mismaObra(book, d.title, d.author_name ?? []))
    .map((d) => ({ url: olCover(d.cover_i), origen: 'otra', fuente: 'openlibrary', detalle: detalleEdicion({ anio: d.first_publish_year }) }));
}

/** Junta lo encontrado: sin repetidas ni la que ya tiene, primero las de su edición, como mucho MAX_PORTADAS. */
export function juntarPortadas(listas, actual = '') {
  const vistas = new Set(actual ? [actual] : []);
  const todas = listas.flat().filter((p) => p?.url && !vistas.has(p.url) && vistas.add(p.url));
  return [...todas.filter((p) => p.origen === 'edicion'), ...todas.filter((p) => p.origen !== 'edicion')].slice(0, MAX_PORTADAS);
}

/**
 * Las portadas que hay de un libro: las de su edición (por ISBN) y las de otras ediciones de la misma obra (por título y
 * autor). Si una fuente falla se sigue con la otra; solo lanza si se aborta.
 */
export async function buscarPortadas(book, { signal, fetcher = fetch } = {}) {
  const ctx = { signal, fetcher };
  const isbn = isbnKey(book.isbn);
  const pedidas = [isbn && googlePorIsbn(isbn, ctx), isbn && openLibraryPorIsbn(isbn, ctx), googleOtras(book, isbn, ctx), openLibraryOtras(book, ctx)].filter(Boolean);
  const hechas = await Promise.allSettled(pedidas);
  if (signal?.aborted) throw new DOMException('Abortado', 'AbortError');
  return juntarPortadas(
    hechas.map((h) => (h.status === 'fulfilled' ? h.value : [])),
    book.cover,
  );
}

/** Solo la de su edición (mismo ISBN): la que la búsqueda semanal puede poner sola. Sin ISBN, nada. */
export async function buscarPortadaDeEdicion(book, { signal, fetcher = fetch } = {}) {
  const isbn = isbnKey(book.isbn);
  if (!isbn) return null;
  const ctx = { signal, fetcher };
  const hechas = await Promise.allSettled([openLibraryPorIsbn(isbn, ctx), googlePorIsbn(isbn, ctx)]);
  return juntarPortadas(hechas.map((h) => (h.status === 'fulfilled' ? h.value : [])))[0] ?? null;
}
