import { describe, expect, it } from 'vitest';
import { coincideFiltro } from '../filtrosLectura';

describe('Filtros de Mi biblioteca', () => {
  it.each([
    [199, 'corto'],
    [200, 'medio'],
    [399, 'medio'],
    [400, 'largo'],
    [null, 'sin'],
    [0, 'sin'],
    [undefined, 'sin'],
  ])('clasifica %s páginas una sola vez', (pageCount, rango) => {
    expect(['sin', 'corto', 'medio', 'largo'].filter((paginas) => coincideFiltro({ pageCount }, { paginas }))).toEqual([rango]);
  });
  it('combina favoritos, edición, idioma, notas y valoración sin redondear', () => {
    const libro = { editionType: 'hardcover', language: 'spa', rating: 4.25, favorite: true, quotes: [{ text: 'Muelle' }] };
    const f = { formato: 'hardcover', idioma: 'es', estrellas: '4', favoritos: true, notas: true };
    expect(coincideFiltro(libro, f)).toBe(true);
    for (const cambio of [
      { editionType: 'paperback' },
      { language: 'en' },
      { rating: 3.75 },
      { rating: null },
      { favorite: false },
      { quotes: [{ text: '  ' }] },
      { quotes: undefined },
    ])
      expect(coincideFiltro({ ...libro, ...cambio }, f)).toBe(false);
  });
  it('sin valorar no cuenta como una puntuación', () => {
    expect(coincideFiltro({}, {})).toBe(true);
    expect(coincideFiltro({ rating: null }, { estrellas: 'sin' })).toBe(true);
    expect(coincideFiltro({ rating: 4.75 }, { estrellas: '5' })).toBe(false);
    expect(coincideFiltro({ rating: 5 }, { estrellas: 'sin' })).toBe(false);
  });
});
