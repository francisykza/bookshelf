import { conciliarCartas, recuperarDevuelto, desvincularCarta } from '../domain/cartasPrestamo';
import { sinViaje, viajesGuardados, historialValido } from '../domain/viajeros';
import { cambiarPausa } from '../domain/pausa';
import { sinEstrella } from '../domain/constelacion';
import { aplicarLista, limpiarProximas } from '../domain/proximas';
import { crearGuardado, motivoGuardado } from './guardadoLocal';
import { validarCopia } from './validarCopia';
// Estado de la biblioteca (SPEC §5.1): reducer puro + persistencia en localStorage + acciones.
import { cleanNote } from '../domain/monthSummary';
import { createPortal } from 'react-dom';
import { AvisoGuardado, Rescate } from './Rescate';
import { useState, useCallback, createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { logPersist, serializeState, warmSerialization } from './serialize';
import { SAMPLE_EDITIONS, sampleBook, sampleBooks, sampleReadingLog } from '../data/sampleBooks';
import { sinEjemplos } from '../domain/ejemplos';
import { clampPage, createBook, newId, normalizeRating, normalizeTotal, percentRead, roundTo, shelfSort, startReread, trackUnit, withPosition, withStatus, withTracking } from '../domain/books';
import { ajustarLog, appendEntry, planEditar, puedeRetroceder, isActive, normalizeLog, quickUpdate } from '../domain/reading';
import { dayKey, timeOfDayByClock, weekKey } from '../domain/dates';
import { EMPTY_COMPANION, applyTreasure } from '../domain/companion';
import { applyImportBatch, setImportStatus, startImport, undoImport } from '../features/imports/importService';
import { EMPTY_FIGURES, grantSeal, initialFigures, isRetired, markUnboxSeen, openBoxAttempt, openMysteryBox, withoutRetired } from '../domain/figures';

export const STORAGE_KEY = 'bookshelf:v1';

/** Ajustes propios de cada dispositivo: no viajan con la sincronización (SPEC §9ter). */
export const DEVICE_SETTINGS = ['timeOfDay', 'timeAuto', 'sound', 'sfx', 'uiVolume', 'showGuides', 'lampOn', 'candleOn'];
const pickDevice = (settings) => Object.fromEntries(DEVICE_SETTINGS.filter((k) => k in settings).map((k) => [k, settings[k]]));

const DEFAULT_SETTINGS = {
  owner: 'Lectora',
  pagesPerHour: 40,
  timeOfDay: timeOfDayByClock(),
  timeAuto: true,
  sound: true,
  viewMode: 'cover',
  pet: 'miel',
  yearGoal: 24,
  drink: 'icedTea',
  focusMinutes: 25,
  breakMinutes: 5,
  currentBookId: 'circe',
  pinnedQuote: null,
  customSagas: [],
  showGuides: false,
  sfx: true,
  lampOn: true,
  candleOn: true,
  // 1.23.0: volumen de los efectos de interfaz (preferencia del dispositivo) y significados de los colores de
  // anotación (solo los que cambie el usuario; viajan con sus ajustes)
  uiVolume: 0.25,
  quoteMeanings: {},
  // IA-1: el ambiente de la habitación toma el tono del libro que estás leyendo (se puede desactivar)
  bookVibe: true,
};

function initialState() {
  const books = sampleBooks();
  return {
    version: 6,
    books,
    settings: { ...DEFAULT_SETTINGS },
    progress: { readingLog: normalizeLog(sampleReadingLog()), pomodoros: [], claimed: {}, companion: { ...EMPTY_COMPANION }, figures: initialFigures(books) },
  };
}

/** Escribe lo guardado y anota cuánto ha tardado (para el medidor del piloto). Lanza si el almacenamiento falla. */
function store(text) {
  const started = performance.now();
  try {
    localStorage.setItem(STORAGE_KEY, text);
    logPersist({ kind: 'escribir', at: started, ms: performance.now() - started, chars: text.length, ok: true });
  } catch (error) {
    logPersist({ kind: 'escribir', at: started, ms: performance.now() - started, chars: text.length, ok: false });
    throw error;
  }
}

// No montar la biblioteca ni la nube hasta poder leer los datos del dispositivo.
export function leerBiblioteca(texto, copia = false) {
  const datos = JSON.parse(texto);
  if (copia) validarCopia(datos);
  if (!Array.isArray(datos?.books) || datos.books.some(libro => !libro || typeof libro !== 'object' || Array.isArray(libro))) throw new Error('Biblioteca ilegible');
  const objeto = valor => valor && typeof valor === 'object' && !Array.isArray(valor);
  if (datos.books.some(libro => typeof libro.title !== 'string') ||
      (datos.progress != null && !objeto(datos.progress)) || (datos.settings != null && !objeto(datos.settings)) ||
      (datos.progress?.readingLog != null && !Array.isArray(datos.progress.readingLog))) throw new Error('Biblioteca incompleta');
  return hydrate(datos);
}

function load() {
  performance.mark('piso-lab:biblioteca-inicio');
  let original;
  try {
    original = localStorage.getItem(STORAGE_KEY);
    return { original, biblioteca: original === null ? initialState() : leerBiblioteca(original) };
  } catch {
    return { original };
  } finally {
    performance.mark('piso-lab:biblioteca-fin');
  }
}

/** Pasa un estado guardado (local, de la nube o de una copia) por todas las migraciones; lanza si no lo es. */
export function hydrate(saved) {
  if (!saved || typeof saved !== 'object' || (saved.books != null && !Array.isArray(saved.books))) throw new Error('No es un estado de Libotown');
  const base = initialState();
  const v = saved.version ?? 1;
  let books = (saved.books ?? base.books).map((b) => createBook(b));
  // v3: catálogo de ediciones; los libros de ejemplo estrenan su edición de coleccionista
  if (v < 3) {
    books = books.map((b) => {
      const ed = b.source === 'sample' && SAMPLE_EDITIONS[b.id];
      if (!ed) return b;
      const next = { ...b, editionType: ed.editionType };
      if (ed.sprayedEdgeStyle) next.sprayedEdgeStyle = ed.sprayedEdgeStyle;
      if (ed.audioHours) next.audioHours = ed.audioHours;
      return next;
    });
    if (saved.books && !books.some((b) => b.id === 'alas-sangre')) books.push(sampleBook('alas-sangre'));
  }
  // v4: Booknooks de sagas; llega «Nacidos de la bruma» para estrenar su diorama emparejado
  if (v < 4 && saved.books && !books.some((b) => b.id === 'mistborn')) books.push(sampleBook('mistborn'));
  // v5: los Booknooks dejan paso a las Figuras de Coleccionista; cada pieza por encima de 3 es una caja más
  // 1.58.1: las figuras SVG provisionales salen de las selecciones activas; el inventario guardado no se toca
  const figures = withoutRetired(
    saved.progress?.figures
      ? { ...EMPTY_FIGURES, ...saved.progress.figures, pity: { ...EMPTY_FIGURES.pity, ...saved.progress.figures.pity } }
      : initialFigures(books, Math.max(0, (saved.progress?.pieces ?? 3) - 3)),
  );
  return {
    ...base,
    ...saved,
    books,
    // v6 (1.20.0): libros con total opcional, porcentaje y valoración en cuartos (normalizados en createBook)
    // y registros de lectura individuales con id (los agregados antiguos se conservan como «registrados»)
    version: 6,
    // v2: el sonido pasa a estar activado por defecto (antes se guardaba apagado al recargar)
    settings: {
      ...DEFAULT_SETTINGS,
      ...saved.settings,
      ...(saved.settings?.viajesCerrados ? { viajesCerrados: historialValido(saved.settings.viajesCerrados) } : null),
      ...(saved.settings?.viajes ? { viajes: viajesGuardados(saved.settings.viajes) } : null),
      ...(v < 2 ? { sound: true } : null),
      timeOfDay: timeOfDayByClock(),
      timeAuto: true,
    },
    progress: {
      ...base.progress,
      ...saved.progress,
      readingLog: saved.progress?.readingLog ? normalizeLog(saved.progress.readingLog) : base.progress.readingLog,
      companion: { ...EMPTY_COMPANION, ...saved.progress?.companion },
      figures,
    },
  };
}

/** Aplica la posición nueva de un libro (con sus cambios de estado). */
const placeBook = (state, id, position, now) => state.books.map((b) => (b.id === id ? withPosition(b, position, now) : b));

/** Leer hoy enciende un sello del Guardián (uno al día; las correcciones y las ediciones no). */
const sealFor = (state, entry) =>
  entry && isActive(entry) && entry.date === dayKey() ? grantSeal(state.progress.figures, entry.date, { bookId: entry.bookId }) : state.progress.figures;

/** Botones rápidos de página (ficha, cama, temporizador): agrupados en un registro por libro y día. */
function withQuick(state, id, target, source = 'quick') {
  const book = state.books.find((b) => b.id === id);
  if (!book) return state;
  const now = new Date().toISOString();
  const res = quickUpdate(book, state.progress.readingLog, target, { date: dayKey(), now, source });
  if (!res) return state;
  return {
    ...state,
    books: placeBook(state, id, res.position, now),
    progress: { ...state.progress, readingLog: res.log, figures: sealFor(state, res.entry) },
  };
}

function withoutMark(settings, id) {
  if (!settings?.readingMarks?.[id]) return settings;
  const readingMarks = { ...settings.readingMarks };
  delete readingMarks[id];
  return { ...settings, readingMarks };
}

/** Exportado solo para las pruebas de dominio (doble toque, reversión); la app usa `useLibrary`. */
// 1.212 · «El libro que lees» es el último que apuntas o eliges (Francisco, 6-12-2026: en la sala de lectura «sale siempre la
// misma aunque la cambies»): apuntar lectura de un libro, ponerlo en «Leyendo» o empezar a releerlo lo hace el libro de ahora en
// todas partes (la barra de tu piso, la mesita de la sala, «¡Sesión completada!»). Reordenar o valorar no lo cambia.
const TOCAN_LIBRO = new Set(['setPage', 'logReading', 'updateBook', 'moveBook', 'startReread']);
export function reducer(state, action) {
  const result = reducerBase(state, action);
  const next = result.books !== state.books ? limpiarProximas(result) : result;
  if (next === state || !TOCAN_LIBRO.has(action.type)) return next;
  const id = action.type === 'logReading' ? action.entry?.bookId : action.id;
  const ahora = next.books.find((b) => b.id === id);
  if (ahora?.pausedAt) {
    if (ahora.status === 'reading') return next;
    const clean = { ...ahora };
    delete clean.pausedAt;
    return { ...next, books: next.books.map(b => b === ahora ? clean : b) };
  }
  if (!ahora || ahora.status !== 'reading' || next.settings?.currentBookId === id) return next;
  const antes = state.books.find((b) => b.id === id);
  if ((action.type === 'updateBook' || action.type === 'moveBook') && antes?.status === 'reading') return next;
  return { ...next, settings: { ...next.settings, currentBookId: id } };
}

// La ventana de Deshacer puede coincidir con una edición o una sincronización.
export function lecturaIntacta(state, control) {
  return !control || (state.progress.readingLog === control.log && state.progress.figures === control.figures &&
    control.book && state.books.find(b => b.id === control.book.id) === control.book);
}

function reducerBase(state, action) {
  switch (action.type) {
    case 'pausa':
      return cambiarPausa(state, action.book);
    case 'proximas':
      return aplicarLista(state, action.change);
    case 'desvincularCarta': return desvincularCarta(state, action.loan, action.cartas);
    case 'conciliarCartas': return conciliarCartas(state, action.cartas);
    case 'recuperarDevuelto': return recuperarDevuelto(state, action.id);
    case 'addBook': {
      // 1.54 (SPEC §52.1): un libro nuevo no puede estrenar la edición visual retirada
      const book = createBook({ ...action.book, ...(action.book.editionType === 'kindle' ? { editionType: 'paperback' } : null), addedAt: new Date().toISOString() });
      return { ...state, books: [...state.books, book] };
    }
    case 'updateBook': {
      const now = new Date().toISOString();
      return {
        ...state,
        books: state.books.map((b) => {
          if (b.id !== action.id) return b;
          const next = { ...b, ...action.patch, updatedAt: now };
          if ('review' in action.patch && action.patch.review.trim() && action.patch.review !== b.review) next.reviewedAt = now;
          if (action.patch.status === 'read' && b.status !== 'read') {
            next.finishedAt = now;
            next.currentPage = b.pageCount || 0;
            next.currentPercent = 100;
          }
          if (action.patch.status === 'reading' && !b.startedAt) next.startedAt = now;
          if (action.patch.status && action.patch.status !== 'read') next.finishedAt = null;
          // Abandonar conserva página, sesiones, notas y valoración (SPEC §43); solo se anota cuándo
          if (action.patch.status && action.patch.status !== b.status) next.abandonedAt = action.patch.status === 'abandoned' ? now : null;
          if ('rating' in action.patch) next.rating = normalizeRating(action.patch.rating);
          // Total desconocido → seguimiento por porcentaje conservando lo leído; total nuevo → página ajustada
          if ('pageCount' in action.patch) {
            next.pageCount = normalizeTotal(action.patch.pageCount);
            if (!next.pageCount) Object.assign(next, { trackBy: 'percent', currentPercent: roundTo(percentRead(b), 1), currentPage: 0 });
            else if (trackUnit(next) === 'pages') next.currentPage = clampPage(next, next.currentPage);
            else next.currentPage = Math.round((next.pageCount * next.currentPercent) / 100);
          }
          return next;
        }),
      };
    }
    case 'startReread':
      return { ...state, settings: withoutMark(state.settings, action.id), books: state.books.map((b) => (b.id === action.id ? startReread(b) : b)) };
    case 'setPage':
      return withQuick(state, action.id, action.page, action.source);
    case 'setTracking':
      return { ...state, books: state.books.map((b) => (b.id === action.id ? withTracking(b, action.unit) : b)) };
    case 'moveBook': {
      // Arrastrar un libro: cambia de balda si hace falta y queda delante de `beforeId` (o al final)
      let books = state.books.map((b) => (b.id === action.id ? withStatus(b, action.status) : b));
      const moving = books.find((b) => b.id === action.id);
      if (!moving) return state;
      const row = books.filter((b) => b.status === action.status && b.id !== action.id).sort(shelfSort(action.status));
      const at = action.beforeId ? row.findIndex((b) => b.id === action.beforeId) : -1;
      row.splice(at < 0 ? row.length : at, 0, moving);
      const order = new Map(row.map((b, i) => [b.id, i]));
      books = books.map((b) => (order.has(b.id) ? { ...b, shelfOrder: order.get(b.id) } : b));
      return { ...state, books };
    }
    case 'logReading': {
      // Registro completo ya validado (ReadingEntryForm); el mismo id dos veces no duplica (doble toque)
      const { entry, position } = action;
      const readingLog = appendEntry(state.progress.readingLog, entry);
      if (readingLog === state.progress.readingLog || !state.books.some((b) => b.id === entry.bookId)) return state;
      const now = entry.createdAt || new Date().toISOString();
      return {
        ...state,
        books: position != null ? placeBook(state, entry.bookId, position, now) : state.books,
        progress: { ...state.progress, readingLog: ajustarLog(readingLog, action.ajuste), figures: sealFor(state, entry) },
      };
    }
    case 'revertLog': {
      // Deshace en memoria un registro cuyo guardado ha fallado (SPEC §22.7): quita esa entrada y devuelve el
      // libro y los sellos a como estaban antes, para no mostrar como terminada una lectura que no se guardó
      if (!lecturaIntacta(state, action.control) || !state.progress.readingLog.some((e) => e.id === action.entryId)) return state;
      return {
        ...state,
        settings: 'previo' in action && state.settings.currentBookId === action.book.id
          ? { ...state.settings, currentBookId: action.previo } : state.settings,
        books: state.books.map((b) => (b.id === action.book.id ? action.book : b)),
        progress: { ...state.progress, readingLog: ajustarLog(state.progress.readingLog.filter((e) => e.id !== action.entryId), action.original), figures: action.figures },
      };
    }
    case 'aplicarHistorial': {
      const { previo, libro, log } = action;
      if (state.progress.readingLog !== previo.log || state.books.find(b => b.id === libro.id) !== previo.libro) return state;
      return {
        ...state,
        books: previo.libro === libro ? state.books : state.books.map(b => b.id === libro.id ? libro : b),
        progress: { ...state.progress, readingLog: log },
      };
    }
    case 'minutosSesion': {
      const { entry, minutes } = action;
      const log = state.progress.readingLog;
      if (!entry?.id || entry.kind === 'correction' || !log.includes(entry) || log.filter(e => e.id === entry.id).length !== 1) return state;
      if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)) return state;
      if ((entry.minutes ?? null) === minutes) return state;
      const updated = { ...entry };
      if (minutes === null) delete updated.minutes;
      else updated.minutes = minutes;
      return { ...state, progress: { ...state.progress, readingLog: log.map(e => e === entry ? updated : e) } };
    }
    case 'editSession':
    case 'removeSession': {
      const log = state.progress.readingLog;
      const entry = log.find((e) => e.id === action.sessionId);
      if (!entry) return state;
      const book = state.books.find((b) => b.id === entry.bookId);
      if (action.type === 'removeSession') {
        if (action.retroceder && !puedeRetroceder(book, log, entry)) return state;
        return {
          ...state,
          books: action.retroceder ? placeBook(state, entry.bookId, entry.from, new Date().toISOString()) : state.books,
          progress: { ...state.progress, readingLog: log.filter((e) => e.id !== entry.id) },
        };
      }
      const res = planEditar(log, book, entry, action.text);
      if (res.error) return state;
      const books = res.position == null ? state.books : placeBook(state, entry.bookId, res.position, res.entry.editedAt);
      const readingLog = ajustarLog(ajustarLog(log, res.entry), res.ajuste);
      return { ...state, books, progress: { ...state.progress, readingLog } };
    }
    case 'sellarCarta':
    case 'abrirCarta': {
      const lista = Array.isArray(state.progress.futureLetters) ? state.progress.futureLetters : [];
      const futureLetters = action.type === 'sellarCarta'
        ? [...lista, action.carta]
        : lista.map((c) => c?.id === action.id && c.entrega <= dayKey() ? { ...c, leida: true } : c);
      return { ...state, progress: { ...state.progress, futureLetters } };
    }
    case 'setMonthNote': {
      // Favorito y frase de un mes (Fase 2): solo los escribe la persona, y un mes sin nada no ocupa sitio
      const notes = { ...state.progress.monthNotes };
      const note = cleanNote(notes[action.month], action.patch);
      if (Object.keys(note).length) notes[action.month] = note;
      else delete notes[action.month];
      return { ...state, progress: { ...state.progress, monthNotes: notes } };
    }
    // 1.184 · «Empezar con los míos»: fuera los libros de ejemplo y sus lecturas (src/domain/ejemplos.js)
    case 'quitarEjemplos':
      return sinEjemplos(state);
    case 'removeBook':
      if(state.settings.viajes?.some(v=>v.bookId===action.id && v.carta))return state;
      return {
        ...state,
        books: state.books.filter((b) => b.id !== action.id),
        // Rincón 01: si era el expuesto en la estantería, deja de serlo (se aplica el orden de sustitución de siempre)
        settings:
          state.settings.currentBookId === action.id || state.settings.roomFeaturedId === action.id
            ? {
                ...sinViaje(sinEstrella(withoutMark(state.settings, action.id), action.id), action.id),
                ...(state.settings.currentBookId === action.id ? { currentBookId: null } : null),
                ...(state.settings.roomFeaturedId === action.id ? { roomFeaturedId: null } : null),
              }
            : sinViaje(sinEstrella(withoutMark(state.settings, action.id), action.id), action.id),
      };
    case 'addQuote':
      // 1.56: un id que ya existe es un reintento del mismo guardado (no se duplica)
      if (action.quote.id && state.books.some((b) => b.id === action.id && b.quotes.some((q) => q.id === action.quote.id))) return state;
      return {
        ...state,
        books: state.books.map((b) =>
          b.id === action.id
            ? { ...b, quotes: [...b.quotes, { id: newId('q'), createdAt: new Date().toISOString(), ...action.quote }] }
            : b,
        ),
      };
    // Editar una anotación: texto, página y color (SPEC §28.7). No toca el progreso ni el registro de lectura.
    case 'updateQuote': {
      // Solo los campos que llegan (1.57: cambiar el color o la marca de un subrayado no toca su texto)
      const pick = (p) => Object.fromEntries(['text', 'page', 'color', 'comment', 'epub'].filter((k) => k in p).map((k) => [k, p[k]]));
      return {
        ...state,
        books: state.books.map((b) =>
          b.id === action.id ? { ...b, quotes: b.quotes.map((q) => (q.id === action.quoteId ? { ...q, ...pick(action.patch), editedAt: new Date().toISOString() } : q)) } : b,
        ),
      };
    }
    case 'removeQuote':
      return {
        ...state,
        books: state.books.map((b) => (b.id === action.id ? { ...b, quotes: b.quotes.filter((q) => q.id !== action.quoteId) } : b)),
      };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'pomodoro':
      return {
        ...state,
        progress: {
          ...state.progress,
          pomodoros: [...state.progress.pomodoros, { at: new Date().toISOString(), minutes: action.minutes, drink: action.drink }],
          figures: grantSeal(state.progress.figures, dayKey()),
        },
      };
    case 'claimMission': {
      const week = weekKey();
      const claimed = state.progress.claimed[week] ?? [];
      if (claimed.includes(action.id)) return state;
      return {
        ...state,
        progress: {
          ...state.progress,
          figures: { ...state.progress.figures, boxes: state.progress.figures.boxes + 1 },
          claimed: { ...state.progress.claimed, [week]: [...claimed, action.id] },
        },
      };
    }
    // Sobre lacrado del día (portátil)
    case 'companionTreasure':
      return { ...state, progress: applyTreasure(state.progress, action.treasure) };
    case 'companionSaveCard': {
      const c = { ...EMPTY_COMPANION, ...state.progress.companion };
      if (!c.pendingCard) return state;
      const cards = c.cards.includes(c.pendingCard) ? c.cards : [...c.cards, c.pendingCard];
      return { ...state, progress: { ...state.progress, companion: { ...c, cards, pendingCard: null, lastPieceUp: false } } };
    }
    // Figuras de Coleccionista (SPEC §7)
    case 'figures': {
      const fs = state.progress.figures;
      let next = fs;
      if (action.op === 'display' && fs.owned[action.id]) next = { ...fs, owned: { ...fs.owned, [action.id]: { ...fs.owned[action.id], display: action.display } } };
      if (action.op === 'guardian' && fs.owned[action.id] && !isRetired(action.id)) next = { ...fs, guardian: action.id };
      if (action.op === 'seal' && import.meta.env.DEV) next = grantSeal(fs, dayKey(), { force: true });
      if (action.op === 'path' && !isRetired(action.id)) next = { ...fs, path: action.id };
      if (action.op === 'place') {
        const placements = { ...fs.placements };
        if (action.bookId) placements[action.id] = action.bookId;
        else delete placements[action.id];
        next = { ...fs, placements };
      }
      if (action.op === 'open') next = openMysteryBox(fs, action.catalog, action.rnd).fs;
      if (action.op === 'attempt') next = openBoxAttempt(fs, action.catalog, action.rnd, action.attemptId, action.at);
      if (action.op === 'seen') next = markUnboxSeen(fs, action.attemptId);
      if (action.op === 'ack') next = { ...fs, lastReward: null, sealBox: false };
      // Libros de la saga de cada figura que tienes (la sinergia ×2 sale de aquí)
      if (action.op === 'sync') next = { ...fs, placements: action.map };
      // Lo expuesto en las baldas de la habitación (SPEC §37): cuatro posiciones { id, display } o null
      if (action.op === 'shelf' && Array.isArray(action.shelf)) next = { ...fs, shelf: action.shelf.slice(0, 4).map((s) => (s && fs.owned[s.id] && !isRetired(s.id) ? { id: s.id, display: s.display === 'unboxed' ? 'unboxed' : 'box' } : null)) };
      // Reclamar el sello de hoy si ya has leído (p. ej. si elegiste Guardián después de leer)
      if (action.op === 'today') {
        const today = dayKey();
        const read = state.progress.readingLog.some((e) => e.date === today && isActive(e)) || state.progress.pomodoros.some((p) => dayKey(new Date(p.at)) === today);
        if (read) next = grantSeal(fs, today);
      }
      return next === fs ? state : { ...state, progress: { ...state.progress, figures: next } };
    }
    // Importación de Goodreads (SPEC §52.3): por lotes, idempotente y sin tocar registros, sellos ni recompensas
    case 'importStart':
      return startImport(state, action.record);
    case 'importBatch':
      return applyImportBatch(state, action.id, action.keys);
    case 'importStatus':
      return setImportStatus(state, action.id, action.status, action.error);
    case 'importUndo':
      return undoImport(state, action.id);
    case 'reset':
      return initialState();
    // Estado completo llegado de la nube o de una copia (ya migrado); se conservan los ajustes del dispositivo
    case 'replace':
      return { ...action.state, settings: { ...action.state.settings, ...pickDevice(state.settings) } };
    default:
      return state;
  }
}

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const [inicio] = useState(load);
  const rescate = useRef(null);
  if (!inicio.biblioteca) {
    const restaurar = (texto, confirmar) => {
      const datos = leerBiblioteca(texto, true);
      if (!confirmar) return datos;
      const nueva = serializeState(datos);
      if (localStorage.getItem(STORAGE_KEY) !== inicio.original) throw new Error('El original ha cambiado');
      const clave = rescate.current ??= 'bookshelf:rescate:' + Date.now();
      if (localStorage.getItem(clave) === null) localStorage.setItem(clave, inicio.original);
      if (localStorage.getItem(clave) !== inicio.original) throw new Error('No se pudo conservar el original');
      // Al entrar de nuevo, comparar con la cuenta antes de subir la versión restaurada.
      localStorage.removeItem('bookshelf:sync');
      store(nueva);
    };
    return <Rescate original={inicio.original} restaurar={restaurar} />;
  }
  return <BibliotecaLocal inicio={inicio}>{children}</BibliotecaLocal>;
}

function BibliotecaLocal({ inicio, children }) {
  const [state, dispatch] = useReducer(reducer, inicio.biblioteca);
  const [fallo, avisar] = useState(false);
  const [escribir] = useState(() => crearGuardado(inicio.original, () => localStorage.getItem(STORAGE_KEY), store));
  const pendiente = useRef(null);
  const latest = useRef(state);
  const written = useRef(null);
  const savedUnbox = useRef(state.progress.figures?.unbox?.id ?? null);
  const guardar = useCallback(() => {
    const actual = latest.current;
    if (written.current === actual) return true;
    try {
      // Reutilizar el JSON solo mientras el estado siga siendo el mismo.
      if (pendiente.current?.estado !== actual) pendiente.current = { estado: actual, texto: serializeState(actual) };
      escribir(pendiente.current.texto);
      pendiente.current = null;
      written.current = actual;
      delete document.documentElement.dataset.bibliotecaPendiente;
      avisar(false);
      return true;
    } catch (error) {
      document.documentElement.dataset.bibliotecaPendiente = '1';
      avisar(motivoGuardado(error));
      return false;
    }
  }, [escribir]);

  useEffect(() => {
    const cambioCartas = latest.current.settings.devueltosLua !== state.settings.devueltosLua ||
      (state.settings.viajes !== latest.current.settings.viajes &&
        [state, latest.current].some(s => s.settings.viajes?.some(v => v.carta)));
    latest.current = state;
    if (state === inicio.biblioteca) return warmSerialization(state, guardar);
    const unboxId = state.progress.figures?.unbox?.id ?? null;
    if (cambioCartas || unboxId !== savedUnbox.current) {
      savedUnbox.current = unboxId;
      guardar();
      return undefined;
    }
    const id = setTimeout(guardar, 250);
    return () => clearTimeout(id);
  }, [state, inicio, guardar]);

  useEffect(() => {
    const ocultar = () => {
      if (document.visibilityState === 'hidden') guardar();
    };
    window.addEventListener('pagehide', guardar);
    document.addEventListener('visibilitychange', ocultar);
    return () => {
      window.removeEventListener('pagehide', guardar);
      document.removeEventListener('visibilitychange', ocultar);
    };
  }, [guardar]);

  useEffect(() => {
    if (!fallo) return undefined;
    const id = fallo === 'conflicto' ? null : setInterval(guardar, 15000);
    const espacioLiberado = (evento) => {
      if (evento.key && evento.key !== STORAGE_KEY && evento.newValue === null && fallo === 'espacio') guardar();
    };
    window.addEventListener('storage', espacioLiberado);
    const cerrar = (evento) => {
      if (!guardar()) {
        evento.preventDefault();
        evento.returnValue = true;
      }
    };
    window.addEventListener('beforeunload', cerrar);
    window.addEventListener('focus', guardar);
    return () => {
      clearInterval(id);
      window.removeEventListener('storage', espacioLiberado);
      window.removeEventListener('beforeunload', cerrar);
      window.removeEventListener('focus', guardar);
    };
  }, [fallo, guardar]);

  const actions = useMemo(
    () => ({
      desvincularCarta: (loan,cartas) => dispatch({type:'desvincularCarta',loan,cartas}),
      conciliarCartas: (cartas) => dispatch({type:'conciliarCartas',cartas}),
      recuperarDevuelto: (id) => dispatch({type:'recuperarDevuelto',id}),
      addBook: (book) => dispatch({ type: 'addBook', book }),
      importStart: (record) => dispatch({ type: 'importStart', record }),
      importBatch: (id, keys) => dispatch({ type: 'importBatch', id, keys }),
      importStatus: (id, status, error) => dispatch({ type: 'importStatus', id, status, error }),
      importUndo: (id) => dispatch({ type: 'importUndo', id }),
      updateBook: (id, patch) => dispatch({ type: 'updateBook', id, patch }),
      setPage: (id, page, source) => dispatch({ type: 'setPage', id, page, source }),
      setTracking: (id, unit) => dispatch({ type: 'setTracking', id, unit }),
      logReading: (entry, position, ajuste) => dispatch({ type: 'logReading', entry, position, ajuste }),
      sellarCarta: (carta) => dispatch({ type: 'sellarCarta', carta }),
      abrirCarta: (id) => dispatch({ type: 'abrirCarta', id }),
      setMonthNote: (month, patch) => dispatch({ type: 'setMonthNote', month, patch }),
      controlLectura: (id) => {
        const { books, progress } = latest.current;
        return { book: books.find(b => b.id === id), log: progress.readingLog, figures: progress.figures };
      },
      revertLog: (entryId, book, figures, original, previo, control) => dispatch({ type: 'revertLog', entryId, book, figures, original, previo, control }),
      startReread: (id) => dispatch({ type: 'startReread', id }),
      // Confirmar en disco antes de mostrar la corrección. La inversa incluye también el tramo contiguo ajustado.
      guardarHistorial: (libro, log, cambio) => {
        const actual = latest.current;
        if (actual.progress.readingLog !== log || actual.books.find(b => b.id === libro.id) !== libro) return null;
        const resultado = reducer(actual, cambio);
        if (resultado === actual) return null;
        const nuevo = resultado.books.find(b => b.id === libro.id);
        const registros = resultado.progress.readingLog;
        const aplicado = { type: 'aplicarHistorial', previo: { libro, log }, libro: nuevo, log: registros };
        const siguiente = reducer(actual, aplicado);
        escribir(serializeState(siguiente));
        latest.current = siguiente;
        dispatch(aplicado);
        return { type: 'aplicarHistorial', previo: { libro: nuevo, log: registros }, libro, log };
      },
      editSession: (sessionId, text) => dispatch({ type: 'editSession', sessionId, text }),
      removeSession: (sessionId, retroceder = false) => dispatch({ type: 'removeSession', sessionId, retroceder }),
      // Escritura inmediata tras guardar una lectura: devuelve false si el almacenamiento falla (SPEC §14.6)
      persistNow: guardar,
      removeBook: (id) => dispatch({ type: 'removeBook', id }),
      quitarEjemplos: () => dispatch({ type: 'quitarEjemplos' }),
      moveBook: (id, status, beforeId) => dispatch({ type: 'moveBook', id, status, beforeId }),
      addQuote: (id, quote) => dispatch({ type: 'addQuote', id, quote }),
      updateQuote: (id, quoteId, patch) => dispatch({ type: 'updateQuote', id, quoteId, patch }),
      removeQuote: (id, quoteId) => dispatch({ type: 'removeQuote', id, quoteId }),
      pausa: (book) => dispatch({ type: 'pausa', book }),
      // Inicio desde el piso y su inversa. Si falla el disco, la lista visible no cambia.
      guardarProximas: (change) => {
        const action = { type: 'proximas', change };
        const actual = latest.current;
        const siguiente = reducer(actual, action);
        if (siguiente === actual) return false;
        escribir(serializeState(siguiente));
        latest.current = siguiente;
        dispatch(action);
        return true;
      },
      proximas: (change) => dispatch({ type: 'proximas', change }),
      setSettings: (patch) => dispatch({ type: 'settings', patch }),
      logPomodoro: (minutes, drink) => dispatch({ type: 'pomodoro', minutes, drink }),
      claimMission: (id) => dispatch({ type: 'claimMission', id }),
      figureDisplay: (id, display) => dispatch({ type: 'figures', op: 'display', id, display }),
      setGuardian: (id) => dispatch({ type: 'figures', op: 'guardian', id }),
      simulateSeal: () => dispatch({ type: 'figures', op: 'seal' }),
      setFigurePath: (id) => dispatch({ type: 'figures', op: 'path', id }),
      placeFigure: (id, bookId) => dispatch({ type: 'figures', op: 'place', id, bookId }),
      openMysteryBox: (catalog) => dispatch({ type: 'figures', op: 'open', catalog, rnd: Array.from({ length: 8 }, Math.random) }),
      // Intento identificado e idempotente: el mismo id nunca consume otra caja ni sortea otro premio
      openBoxAttempt: (catalog, attemptId) =>
        dispatch({ type: 'figures', op: 'attempt', catalog, attemptId, at: new Date().toISOString(), rnd: Array.from({ length: 8 }, Math.random) }),
      markUnboxSeen: (attemptId) => dispatch({ type: 'figures', op: 'seen', attemptId }),
      ackFigureReward: () => dispatch({ type: 'figures', op: 'ack' }),
      syncFigureBooks: (map) => dispatch({ type: 'figures', op: 'sync', map }),
      setFigureShelf: (shelf) => dispatch({ type: 'figures', op: 'shelf', shelf }),
      claimTodaySeal: () => dispatch({ type: 'figures', op: 'today' }),
      claimTreasure: (treasure) => dispatch({ type: 'companionTreasure', treasure }),
      saveCard: () => dispatch({ type: 'companionSaveCard' }),
      reset: () => dispatch({ type: 'reset' }),
      // Persistir antes de avanzar la fecha de sincronización para no perder la versión local si no cabe.
      reemplazarGuardado: (datos) => {
        const siguiente = reducer(latest.current, { type: 'replace', state: datos });
        try {
          escribir(serializeState(siguiente));
        } catch {
          throw new Error('No hay espacio o permiso para guardar la biblioteca. Se mantiene la versión local.');
        }
        latest.current = siguiente;
        dispatch({ type: 'replace', state: siguiente });
        return siguiente;
      },
      replaceState: (state) => dispatch({ type: 'replace', state }),
    }),
    [guardar, escribir],
  );

  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <LibraryContext.Provider value={value}>{children}{fallo && createPortal(<AvisoGuardado motivo={fallo} estado={state} reintentar={guardar} />, document.body)}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary debe usarse dentro de <LibraryProvider>');
  return ctx;
}
