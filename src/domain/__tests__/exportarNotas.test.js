import { it, expect } from 'vitest';
import { cuaderno, textoDiario } from '../exportarNotas';
const book = { id: 'privado', title: 'Mar', author: 'Alba', isbn: 'no exportar' };
const quote = { text: 'Luz\nSal', color: 'pink', page: 12, createdAt: '2026-01-03T12:00:00Z' };
const opciones = { pagina: true, fecha: true, categoria: true };
it('agrupa por ejemplar sin mezclar obras homónimas ni atributos privados', () => {
  const data = cuaderno(
    [
      { book, quote },
      { book: { ...book, id: 'otro' }, quote },
      { book, quote },
    ],
    {},
    opciones,
  );
  expect(data.map((b) => b.notas.length)).toEqual([2, 1]);
  expect(JSON.stringify(data)).not.toMatch(/privado|no exportar/);
});
it('mantiene saltos de línea y omite metadatos excluidos', () => {
  const data = cuaderno([{ book, quote }], {}, {});
  expect(textoDiario(data, false)).toBe('Mi diario · Notas y citas\n\nMar — Alba\n\nLuz\nSal\n');
  expect(data[0].notas[0].color).toBeUndefined();
});
it('incluye la etiqueta personalizada sin inventar fechas ni páginas', () => {
  const data = cuaderno([{ book, quote: { ...quote, createdAt: 'mal', page: null } }], { pink: { label: 'Mi color' } }, opciones);
  expect(data[0].notas[0].meta).toBe('Mi color');
});
it('las notas no crean imágenes ni etiquetas activas en Markdown', () => {
  const data = cuaderno([{ book, quote: { ...quote, text: '![foto](ruta) <img>' } }], {}, opciones);
  expect(textoDiario(data, true)).not.toMatch(/!\[|<img>/);
  expect(textoDiario(data, false)).toContain('![foto](ruta) <img>');
});
