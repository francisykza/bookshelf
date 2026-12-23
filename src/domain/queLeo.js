import { PRESET_SAGAS, sagaList } from './sagas';

// Los filtros acotan los candidatos. El orden de una saga se resuelve con la biblioteca completa.
export function opcionesLectura(mode, candidates, books, custom = []) {
  const pending = candidates.filter((b) => b.status === 'want');
  if (mode !== 'saga')
    return pending.filter((b) => mode !== 'breve' || (Number.isFinite(b.pageCount) && b.pageCount > 0 && b.pageCount <= 250)).map((book) => ({ book }));
  const ids = new Set(pending.map((b) => b.id));
  const result = [];
  for (const { saga, route, current, reading, started } of sagaList([...(custom ?? []), ...PRESET_SAGAS], books)) {
    if (!started || reading || !current?.book || !ids.has(current.book.id)) continue;
    const position = route.indexOf(current);
    if (position < 1 || !route[position - 1].read) continue;
    result.push({
      book: current.book,
      reason: 'Es el tomo ' + (position + 1) + ' de «' + saga.name + '». Ya leíste ' + (position === 1 ? 'el primero.' : 'los ' + position + ' anteriores.'),
    });
    ids.delete(current.book.id);
  }
  return result;
}

// El centro nuevo queda fuera de las tres portadas visibles siempre que haya alternativas.
export function otroIndice(index, count, random) {
  if (count < 2) return 0;
  const skip = count > 3 ? 2 : 1;
  return (index + skip + Math.floor(random * (count > 3 ? count - 3 : count - 1))) % count;
}

export function motivoLectura({ book, reason }, mode) {
  if (reason) return reason;
  if (mode === 'breve') return book.pageCount === 1 ? 'Tiene una página.' : 'Tiene ' + book.pageCount + ' páginas y está entre tus pendientes.';
  if (book.favorite) return 'Está entre tus favoritos y todavía lo tienes pendiente.';
  const added = new Date(book.addedAt);
  if (book.addedAt && Number.isFinite(added.getTime())) return 'Lo guardaste en ' + added.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }) + '.';
  return 'Elegido al azar entre tus libros pendientes.';
}
