import { langCode } from './bookSearch';

export function coincideFiltro(b, f) {
  if (f.formato && b.editionType !== f.formato) return false;
  if (f.idioma && langCode(b.language) !== f.idioma) return false;
  if (f.favoritos && !b.favorite) return false;
  if (f.notas && !b.quotes?.some((q) => q?.text?.trim())) return false;
  if (f.estrellas === 'sin' ? b.rating > 0 : f.estrellas && !(b.rating >= Number(f.estrellas))) return false;
  const n = b.pageCount;
  if (f.paginas === 'sin') return !(n > 0);
  if (f.paginas === 'corto') return n > 0 && n < 200;
  if (f.paginas === 'medio') return n >= 200 && n < 400;
  if (f.paginas === 'largo') return n >= 400;
  return true;
}
