import { meaningOf } from './quoteMeanings';

const fecha = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

// Solo se trasladan los campos visibles. Nunca se serializa el libro ni el estado de la biblioteca.
export function cuaderno(filas, meanings, opciones) {
  const grupos = new Map();
  for (const { book, quote } of filas) {
    if (!grupos.has(book.id)) grupos.set(book.id, { titulo: book.title, autor: book.author, notas: [] });
    const marca = opciones.categoria ? meaningOf(meanings, quote.color) : null;
    const dia = opciones.fecha && quote.createdAt ? new Date(quote.createdAt) : null;
    const etiqueta = marca && (marca.id && !meanings?.[marca.id]?.label?.trim() ? marca.label.replace(/^\S+\s/u, '') : marca.label);
    const meta = [opciones.pagina && quote.page != null && 'Pág. ' + quote.page, dia && Number.isFinite(dia.getTime()) && fecha.format(dia), etiqueta]
      .filter(Boolean)
      .join(' · ');
    grupos.get(book.id).notas.push({ texto: quote.text, meta, color: marca?.hex, tinta: marca?.ink });
  }
  return [...grupos.values()];
}

// El contenido de una anotación se trata como texto literal, incluso si contiene imágenes o HTML.
function literal(texto) {
  return texto.replace(/([\\`*_{}[\]()<>#!|~&>+\-=])/g, '\\$1').replace(/^(\s*\d+)\./gm, '$1\\.');
}
export function textoLibro(libro, md) {
  const fmt = md ? literal : (s) => s;
  const titulo = [libro.titulo, libro.autor].filter(Boolean).join(' — ');
  return [
    (md ? '## ' : '') + fmt(titulo),
    ...libro.notas.map(({ meta, texto }) => {
      const cabecera = meta ? (md ? '**' + fmt(meta) + '**' : meta) + '\n\n' : '';
      return cabecera + (md ? fmt(texto).replace(/\r?\n/g, '  \n') : texto);
    }),
  ].join('\n\n');
}
export function textoDiario(libros, md) {
  return (md ? '# ' : '') + 'Mi diario · Notas y citas\n\n' + libros.map((b) => textoLibro(b, md)).join('\n\n') + '\n';
}
