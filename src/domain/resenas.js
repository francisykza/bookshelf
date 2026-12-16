import { normalize } from './bookPicker';

import { campo, fragmento } from './fragmentos';

export function indiceResenas(libros) {
  return libros
    .filter((libro) => libro.review?.trim())
    .sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))
    .map((libro) => ({ libro, titulo: campo(libro.title), autor: campo(libro.author), resena: campo(libro.review) }));
}

export function buscarResenas(indice, texto) {
  const q = normalize(texto);
  return indice
    .filter(({ titulo, autor, resena }) => !q || [titulo, autor, resena].some((c) => c.clave.includes(q)))
    .map(({ libro, titulo, autor, resena }) => ({
      libro,
      titulo: fragmento(titulo, q),
      autor: fragmento(autor, q),
      resena: fragmento(resena, q, true),
    }));
}
