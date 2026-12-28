import { createBook } from './books';
import { normalize } from './bookPicker';
import { cerrarViaje, fechaValida } from './viajeros';

export const abierta = (c) => ['activo', 'devolucion'].includes(c.estado);
export const avisoPlazo = (c) => c.estado === 'activo' && (c.out ? c.prorroga === 'pedida' : ['aceptada', 'denegada'].includes(c.prorroga));
export const avisoCarta = (c) => avisoPlazo(c) || (c.out ? c.estado === 'devolucion' : c.estado === 'pendiente');
export const mismoLibro = (b, c) => normalize(b.title) === normalize(c.titulo) && normalize(b.author) === normalize(c.autor);
export function datosCarta(book, draft, mensaje) {
  return {
    para: draft.personId,
    ejemplar: book.id,
    titulo: book.title,
    autor: book.author || '',
    paginas: book.pageCount || null,
    vence: draft.due || null,
    mensaje: mensaje.trim(),
  };
}
// Solo enlazamos un cierre entrante por título si hay un único ejemplar propio.
function ejemplarCerrado(books, c) {
  if (c.out) return c.ejemplar;
  const temporal = books.find((b) => b.cartaLua === c.id);
  if (temporal) return temporal.id;
  const matches = books.filter((b) => !b.cartaLua && mismoLibro(b, c));
  return matches.length === 1 ? matches[0].id : 'visita-' + c.id;
}

// Una ausencia nunca equivale a una devolución. Solo libera la ficha revisada por el lector.
export function desvincularCarta(state, loan, cartas) {
  const { settings, books } = state;
  if (!loan?.carta || !settings.viajes?.includes(loan) || !Array.isArray(cartas) || cartas.some((c) => c.id === loan.carta)) return state;
  const book = books.find((b) => b.id === loan.bookId);
  const local = { ...book };
  delete local.cartaLua;
  return {
    ...state,
    books: book?.cartaLua === loan.carta ? books.map((b) => b === book ? local : b) : books,
    settings: {
      ...settings,
      viajes: settings.viajes.filter((v) => v !== loan),
      cartasDesvinculadas: [{ id: loan.id, bookId: loan.bookId, from: loan.from, due: loan.due, side: loan.side }, ...(settings.cartasDesvinculadas ?? [])],
    },
  };
}

// La respuesta completa permite recuperar una aceptación tras perder la conexión.
// Nunca se aplica un objeto remoto como parche de un libro local.
export function conciliarCartas(state, cartas) {
  let { books, settings } = state;
  let loans = settings.viajes ?? [],
    history = settings.viajesCerrados ?? [],
    archive = settings.devueltosLua ?? [];
  let changed = false;
  const closed = new Set(history.map((h) => h.id));
  for (const c of cartas) {
    const v = loans.find((l) => l.carta === c.id);
    if (v && abierta(c) && c.vence && v.due !== c.vence && (v.revision ?? 0) <= (c.revision ?? 0)) {
      loans = loans.map((l) => (l === v ? { ...l, due: c.vence, revision: c.revision } : l));
      changed = true;
    }
    if (c.estado !== 'cerrado' || !c.id || !fechaValida(c.fin)) continue;
    const id = 'lua-' + c.id;
    if (!v && closed.has(id)) continue;
    const viaje = v ?? { id, bookId: ejemplarCerrado(books, c), side: c.out ? 'out' : 'in', from: c.inicio };
    if (!viaje.bookId || !fechaValida(viaje.from) || c.fin < viaje.from) continue;
    const book = books.find((b) => b.id === viaje.bookId);
    if (v) loans = loans.filter((l) => l !== v);
    if (!closed.has(viaje.id)) {
      history = [cerrarViaje(viaje, c.fin, 'clasico'), ...history];
      closed.add(viaje.id);
    }
    if (book?.cartaLua === c.id) {
      archive = [book, ...archive.filter((b) => b.id !== book.id)];
      books = books.filter((b) => b !== book);
      for (const key of ['currentBookId', 'roomFeaturedId']) if (settings[key] === book.id) settings = { ...settings, [key]: null };
    }
    changed = true;
  }
  for (const c of cartas) {
    if (!abierta(c) || loans.some((l) => l.carta === c.id) || closed.has('lua-' + c.id)) continue;
    let b = c.out ? books.find((x) => x.id === c.ejemplar) : books.find((x) => x.cartaLua === c.id) || books.find((x) => !x.cartaLua && mismoLibro(x, c));
    if (!b && !c.out) {
      b = createBook({ id: 'visita-' + c.id, title: c.titulo, author: c.autor, pageCount: c.paginas, cartaLua: c.id });
      books = [b, ...books];
    }
    if (!b || loans.some((l) => l.bookId === b.id)) continue;
    loans = [
      {
        id: 'lua-' + c.id,
        carta: c.id,
        revision: c.revision,
        bookId: b.id,
        from: c.inicio,
        due: c.vence || '',
        side: c.out ? 'out' : 'in',
        who: c.alias || 'Lector',
      },
      ...loans,
    ];
    changed = true;
  }
  return changed ? { ...state, books, settings: { ...settings, viajes: loans, viajesCerrados: history, devueltosLua: archive } } : state;
}
export function recuperarDevuelto(state, id) {
  const rows = state.settings.devueltosLua ?? [],
    book = rows.find((b) => b.id === id);
  if (!book || state.books.some((b) => b.id === id || mismoLibro(b, { titulo: book.title, autor: book.author || '' }))) return state;
  const copy = { ...book };
  delete copy.cartaLua;
  return { ...state, books: [copy, ...state.books], settings: { ...state.settings, devueltosLua: rows.filter((b) => b.id !== id) } };
}
