// Reglas puras de los libros (SPEC §5): progreso, anatomía física y etiquetas.

import { dayKey } from './dates';
import { calculateBookPhysics } from '../utils/vibeEngine';

export const STATUS = {
  reading: 'Leyendo ahora',
  want: 'Pendiente',
  read: 'Leído',
  // 1.47 (SPEC §43): dejado a medias a propósito. Conserva su página, sesiones, notas y valoración; no cuenta como
  // terminado ni da recompensas de terminar, y se puede retomar como «Leyendo» desde donde se dejó
  abandoned: 'Abandonado',
};

/**
 * Catálogo de ediciones (SPEC §5.3, 1.10.0). Cada una cambia el objeto físico en la balda, en los lomos
 * y al abrir el libro. `height` es el alto relativo al de una tapa dura; `cm` el grosor extra de las tapas.
 */
export const EDITIONS = {
  hardcover: { label: 'Tapa dura con sobrecubierta', short: 'Tapa dura', height: 1, cm: 0.5 },
  paperback: { label: 'Edición de bolsillo', short: 'Bolsillo', height: 0.94, cm: 0.12 },
  sprayed_edges: { label: 'Edición Especial Cantos Pintados', short: 'Cantos pintados', height: 1.02, cm: 0.5 },
  leatherbound: { label: 'Grimorio en Cuero y Oro', short: 'Cuero y oro', height: 1.05, cm: 0.7 },
  clothbound: { label: 'Clásico en Tela Estampada', short: 'Tela estampada', height: 0.98, cm: 0.45 },
  annotated: { label: 'Edición Anotada con Post-its', short: 'Anotada', height: 0.97, cm: 0.3 },
  kindle: { label: 'Kindle / E-Reader Tinta Electrónica', short: 'E-reader', height: 0.8, cm: 0 },
  audiobook: { label: 'Audiolibro (Estuche Acrílico + Cascos)', short: 'Audiolibro', height: 0.88, cm: 0 },
};

export const EDITION_IDS = Object.keys(EDITIONS);

/**
 * Ediciones visuales retiradas (1.54, SPEC §52.1): el e-reader rompía la coherencia de la estantería. El valor sigue
 * siendo legible en los libros antiguos (no se reescriben), pero ya no se elige ni se dibuja como dispositivo.
 */
export const RETIRED_EDITIONS = ['kindle'];
export const SELECTABLE_EDITION_IDS = EDITION_IDS.filter((k) => !RETIRED_EDITIONS.includes(k));

/** Etiquetas para los selectores (solo las ediciones que se pueden elegir). */
export const FORMATS = Object.fromEntries(SELECTABLE_EDITION_IDS.map((k) => [k, EDITIONS[k].label]));

/**
 * Apariencia con la que se dibuja un libro: la edición retirada se ve como bolsillo; una desconocida, también (el
 * fallback de siempre); el resto, la suya. Solo cambia el dibujo, nunca el dato guardado.
 */
export const visualEdition = (book) => {
  const ed = book?.editionType;
  return EDITIONS[ed] && !RETIRED_EDITIONS.includes(ed) ? ed : 'paperback';
};

/** Diseños del canto para la edición de cantos pintados. */
export const EDGE_STYLES = {
  constellations: 'Noche estrellada y oro',
  botanical: 'Enredaderas y flores',
  dragon_fire: 'Brasas y escamas ámbar',
  watercolor: 'Acuarela mediterránea',
};

/** Formatos de versiones anteriores (campo `format`) → edición actual. */
const LEGACY_FORMATS = { hardcover: 'hardcover', paperback: 'paperback', special: 'sprayed_edges', kindle: 'kindle' };

/** Objetos fabricados en la balda (sin páginas de papel): hoy solo el estuche del audiolibro. */
export const isDevice = (book) => visualEdition(book) === 'audiobook';

/** Formato de origen digital (libro electrónico o audiolibro): para el lenguaje de los resúmenes, no para el dibujo. */
export const isDigital = (book) => book.editionType === 'kindle' || book.editionType === 'audiobook';

/** Duración estimada del audiolibro (≈ 1,9 min por página) si no se ha indicado. */
export const audioHours = (book) => book.audioHours || Math.max(1, Math.round((book.pageCount || 300) * 0.032));

export const QUOTE_COLORS = {
  pink: { label: 'Rosa Emoción', hex: '#f4a3b8', ink: '#9c3354' },
  yellow: { label: 'Amarillo Idea', hex: '#f7dc6f', ink: '#8a6d0a' },
  blue: { label: 'Azul Tristeza', hex: '#9cc7ec', ink: '#2b5f8c' },
  gold: { label: 'Dorado Épico', hex: '#e8b04a', ink: '#7a4f0a' },
};


export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Color del lomo: el elegido por el usuario o el inicial determinista del motor físico (SPEC §18.2). */
export const spineColor = (book) => book.color || calculateBookPhysics(book).spineColor;

export const clampPage = (book, page) => Math.max(0, Math.min(book.pageCount || 0, Math.round(page || 0)));

/* ── Progreso por páginas o por porcentaje (SPEC §14.5, 1.20.0) ── */

/** Redondeo a `d` decimales sin arrastrar errores de coma flotante. */
export const roundTo = (value, d = 1) => Math.round(value * 10 ** d) / 10 ** d;

/** Total de páginas: entero positivo o `null` (desconocido, p. ej. un ebook sin paginación). */
export function normalizeTotal(value) {
  const n = Number(value);
  return value != null && value !== '' && Number.isFinite(n) && n >= 1 ? Math.round(n) : null;
}

export const clampPercent = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
};

/** Unidad de seguimiento: sin total siempre es porcentaje. */
export const trackUnit = (book) => (book.trackBy === 'percent' || !book.pageCount ? 'percent' : 'pages');

/** Posición actual en la unidad del libro (página o porcentaje). */
export const positionOf = (book) => (trackUnit(book) === 'percent' ? clampPercent(book.currentPercent) : book.currentPage || 0);

/** Porcentaje leído exacto (con decimales). */
export function percentRead(book) {
  if (trackUnit(book) === 'percent') return clampPercent(book.currentPercent);
  return Math.min(100, ((book.currentPage || 0) / book.pageCount) * 100);
}

/** Porcentaje entero para barras, cintas y lomos. */
export const progress = (book) => Math.min(100, Math.round(percentRead(book)));

export const isComplete = (book, position = positionOf(book)) =>
  trackUnit(book) === 'percent' ? position >= 100 : position >= book.pageCount;

/**
 * ¿Este registro TERMINA el libro? (SPEC §22.7) Transición real: antes por debajo del total válido (o del 100 %
 * en libros por porcentaje) y la posición nueva en él. Con páginas cuenta la página alcanzada, nunca el
 * porcentaje redondeado (419/420 no termina); sin páginas, el porcentaje exacto 100 (sin inventar un total).
 */
export const completesReading = (book, position) => book.status !== 'read' && !isComplete(book) && position != null && isComplete(book, position);

export const fmtNum = (value, max = 1) => value.toLocaleString('es-ES', { maximumFractionDigits: max });
export const formatPercent = (value) => `${fmtNum(roundTo(value, 1))} %`;

/** «Pág. 200 de 420» o «42,5 % leído» si el libro va por porcentaje. */
export const progressLabel = (book) =>
  trackUnit(book) === 'percent' ? `${formatPercent(percentRead(book))} leído` : `Pág. ${book.currentPage} de ${book.pageCount}`;

/**
 * Posición nueva con el campo derivado reescrito a la vez (una sola fuente de verdad por unidad) y las
 * transiciones de estado: empezar, terminar o volver a leyendo.
 */
export function withPosition(book, position, now = new Date().toISOString()) {
  const percentUnit = trackUnit(book) === 'percent';
  const patch = percentUnit
    ? { currentPercent: position, currentPage: book.pageCount ? Math.round((book.pageCount * position) / 100) : 0 }
    : { currentPage: position, currentPercent: roundTo((position / book.pageCount) * 100, 1) };
  // El primer avance del día fija la posición inicial solo para el plan de este libro.
  if (book.readingPlan && position !== positionOf(book)) {
    const day = dayKey(new Date(now));
    const unit = trackUnit(book);
    if (day !== book.readingPlan.day || unit !== book.readingPlan.unit) {
      patch.readingPlan = { ...book.readingPlan, day, unit, start: positionOf(book) };
    }
  }
  patch.updatedAt = now;
  const done = isComplete(book, position);
  if (position > 0 && book.status === 'want') Object.assign(patch, { status: 'reading', startedAt: book.startedAt || now });
  if (done && book.status !== 'read') Object.assign(patch, { status: 'read', finishedAt: now });
  if (!done && book.status === 'read') Object.assign(patch, { status: 'reading', finishedAt: null });
  return { ...book, ...patch };
}

/** Cambio explícito de unidad: la posición se convierte con el total; sin total solo cabe porcentaje. */
export function withTracking(book, unit) {
  if (unit === trackUnit(book) || (unit === 'pages' && !book.pageCount)) return book;
  const pct = percentRead(book);
  if (unit === 'percent') return { ...book, trackBy: 'percent', currentPercent: roundTo(pct, 1) };
  return { ...book, trackBy: 'pages', currentPage: Math.round((book.pageCount * pct) / 100), currentPercent: roundTo(pct, 1) };
}

/* ── Valoraciones en cuartos de estrella (SPEC §14.4) ── */

/**
 * `null` = sin valorar, explícito (1.28.0, SPEC §22.8; antes `0`, que se migra al cargar); si no, de 0,25 a 5
 * en pasos de 0,25 (nunca se redondea a enteros).
 */
export function normalizeRating(value) {
  const n = Number(value);
  if (value == null || value === '' || typeof value === 'boolean' || !Number.isFinite(n) || n <= 0) return null;
  return Math.min(5, Math.max(0.25, Math.round(n * 4) / 4));
}

export const formatRating = (rating) => rating.toLocaleString('es-ES', { maximumFractionDigits: 2 });
export const ratingText = (rating) => (rating ? `${formatRating(rating)} de 5 estrellas` : 'Sin valorar');

/** Horas que faltan a tu ritmo; `null` si no hay páginas con las que calcularlo. */
export function hoursLeft(book, pagesPerHour) {
  if (trackUnit(book) === 'percent') return null;
  const left = Math.max(0, (book.pageCount || 0) - (book.currentPage || 0));
  return left / Math.max(1, pagesPerHour);
}

export function formatHours(hours) {
  if (hours <= 0) return 'terminado';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Grosor del lomo proporcional a las páginas reales (900 págs. = 5 × 180 págs.). */
export function spineWidth(pages, factor = 0.07, min = 10) {
  return Math.max(min, Math.round((pages || 180) * factor * 10) / 10);
}

/** Alto relativo por edición con una pequeña variación por libro, como en una balda real. */
export function spineHeight(book) {
  const base = EDITIONS[visualEdition(book)].height;
  // Los e-readers y los estuches son objetos fabricados: todos iguales
  if (isDevice(book)) return base;
  return base * (0.95 + (hash(book.title) % 9) / 100);
}

/**
 * Canto de las hojas según la edición: el diseño elegido en los cantos pintados, pan de oro en las
 * ediciones de cuero y tela, o `null` (papel) en el resto.
 */
export function sprayedEdge(book) {
  const ed = visualEdition(book);
  if (ed === 'sprayed_edges') return EDGE_STYLES[book.sprayedEdgeStyle] ? book.sprayedEdgeStyle : 'constellations';
  if (ed === 'leatherbound' || ed === 'clothbound') return 'gilded';
  return null;
}

export const EDGE_NAMES = { ...EDGE_STYLES, gilded: 'Pan de oro' };

export function currentBook(books, settings) {
  const chosen = books.find((b) => b.id === settings.currentBookId && b.status === 'reading' && !b.pausedAt);
  if (chosen) return chosen;
  return [...books]
    .filter((b) => b.status === 'reading' && !b.pausedAt)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];
}

/** El pendiente más antiguo sin empezar: el favorito del Michi Juez. */
export function oldestUnstarted(books) {
  return [...books]
    .filter((b) => b.status === 'want' && !positionOf(b))
    .sort((a, b) => (a.addedAt || '').localeCompare(b.addedAt || ''))[0];
}

let counter = 0;
export const newId = (prefix = 'b') =>
  `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function createBook(data) {
  const now = new Date().toISOString();
  // `format` es el campo de versiones anteriores: se convierte en `editionType`
  const { format, editionType, sprayedEdgeStyle, ...rest } = data;
  const book = {
    id: newId(),
    title: 'Sin título',
    author: 'Autor desconocido',
    cover: '',
    synopsis: '',
    publishedDate: '',
    categories: [],
    pageCount: 300,
    isbn: '',
    currentPage: 0,
    status: 'want',
    rating: null,
    favorite: false,
    quotes: [],
    review: '',
    reviewedAt: null,
    addedAt: now,
    updatedAt: now,
    startedAt: null,
    finishedAt: null,
    source: 'manual',
    ...rest,
    editionType: EDITIONS[editionType] ? editionType : LEGACY_FORMATS[format] ?? 'paperback',
    sprayedEdgeStyle: EDGE_STYLES[sprayedEdgeStyle]
      ? sprayedEdgeStyle
      : Object.keys(EDGE_STYLES)[hash(rest.id || rest.title || '') % 4],
  };
  return normalizeBook(book);
}

/**
 * Contrato de datos 1.20.0 (SPEC §14.7): total positivo o `null`, unidad de seguimiento, posición
 * derivada coherente y valoración en cuartos. Es idempotente; el valor original de una valoración fuera
 * de contrato se guarda en `ratingOriginal`.
 */
export function normalizeBook(book) {
  const pageCount = normalizeTotal(book.pageCount);
  const trackBy = book.trackBy === 'percent' || !pageCount ? 'percent' : 'pages';
  const next = { ...book, pageCount, trackBy };
  if (trackBy === 'pages') {
    next.currentPage = Math.max(0, Math.min(pageCount, Math.round(Number(book.currentPage) || 0)));
    next.currentPercent = roundTo((next.currentPage / pageCount) * 100, 1);
  } else {
    const fromPages = book.currentPercent == null && pageCount ? ((Number(book.currentPage) || 0) / pageCount) * 100 : book.currentPercent;
    next.currentPercent = roundTo(clampPercent(fromPages), 1);
    next.currentPage = pageCount ? Math.round((pageCount * next.currentPercent) / 100) : 0;
  }
  const rating = normalizeRating(book.rating);
  if (rating !== book.rating && Number.isFinite(Number(book.rating)) && Number(book.rating) > 0 && book.ratingOriginal == null) next.ratingOriginal = book.rating;
  next.rating = rating;
  return next;
}

/** Portada de Open Library por ISBN (404 si no existe → portada tipográfica). */
export const isbnCover = (isbn) => (isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` : '');

export function stripHtml(text) {
  if (!text) return '';
  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Orden de cada balda: el que hayas elegido arrastrando y, si no, uno natural por estado. */
const SHELF_BASE = {
  reading: (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''),
  want: (a, b) => (a.addedAt || '').localeCompare(b.addedAt || ''),
  read: (a, b) => (b.finishedAt || '').localeCompare(a.finishedAt || ''),
  abandoned: (a, b) => (b.abandonedAt || b.updatedAt || '').localeCompare(a.abandonedAt || a.updatedAt || ''),
};

export function shelfSort(status) {
  const base = SHELF_BASE[status] ?? SHELF_BASE.want;
  return (a, b) => {
    const ao = a.shelfOrder;
    const bo = b.shelfOrder;
    if (ao != null && bo != null) return ao - bo;
    if (ao != null) return -1;
    if (bo != null) return 1;
    return base(a, b);
  };
}

/**
 * Relectura (piloto del piso, 7-11-2026): solo de un libro terminado y siempre a petición, nunca por registrar una
 * página más baja. La lectura anterior (inicio y fin) pasa a `pastReads` y se empieza desde el principio; las sesiones
 * del registro no se tocan, así que el historial se conserva entero.
 */
export function startReread(book, now = new Date().toISOString()) {
  if (book.status !== 'read') return book;
  const past = { startedAt: book.startedAt || null, finishedAt: book.finishedAt || null };
  return {
    ...book,
    ...(book.readingPlan ? { readingPlan: null } : {}),
    pastReads: [...(Array.isArray(book.pastReads) ? book.pastReads : []), past],
    status: 'reading',
    currentPage: 0,
    currentPercent: 0,
    startedAt: now,
    finishedAt: null,
    abandonedAt: null,
    updatedAt: now,
  };
}

/** En «Leyendo» y ya en la última página (o en el 100 %): se ofrece terminarlo, sin terminarlo solo. */
export const atLastPage = (book) => book.status === 'reading' && isComplete(book);

/** Cambio de balda con sus consecuencias: terminado, empezado o vuelta a pendientes. */
export function withStatus(book, status, now = new Date().toISOString()) {
  if (book.status === status) return book;
  const next = { ...book, status, updatedAt: now };
  if (status === 'read') {
    next.finishedAt = now;
    next.currentPage = book.pageCount || 0;
    next.currentPercent = 100;
  } else {
    next.finishedAt = null;
    if (book.status === 'read' && status === 'want') Object.assign(next, { currentPage: 0, currentPercent: 0 });
  }
  if (status === 'reading' && !book.startedAt) next.startedAt = now;
  // Abandonar no toca la posición; la fecha se guarda solo mientras siga abandonado
  next.abandonedAt = status === 'abandoned' ? now : null;
  return next;
}
