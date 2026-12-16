import { expect, it } from 'vitest';
import { buscarResenas, indiceResenas } from '../resenas';

const libros = [
  { id: '1', title: 'El café', author: 'Ángela Ríos', review: 'Aún recuerdo\n  el último tren.', finishedAt: '2026-03-01' },
  { id: '2', title: 'Azahar', review: 'Viento en el puerto', finishedAt: '2026-10-12' },
  { id: '3', title: 'Sin reseña', review: '  ' },
  { id: '4', title: 'Sin fecha', review: 'El faro' },
];
const indice = indiceResenas(libros);
it('ordena sin cambiar los libros, omite textos vacíos y deja los que no tienen fecha al final', () => {
  expect(buscarResenas(indice, '  ').map((x) => x.libro.id)).toEqual(['2', '1', '4']);
  expect(libros[0].id).toBe('1');
  expect(libros[0].review).toContain('\n');
});
it('mantiene los acentos al resaltar título, autor y frase', () => {
  expect(buscarResenas(indice, 'CAFE')[0].titulo.marca).toBe('café');
  expect(buscarResenas(indice, 'angela   rios')[0].autor.marca).toBe('Ángela Ríos');
  expect(buscarResenas(indice, 'recuerdo el ultimo')[0].resena.marca).toBe('recuerdo el último');
});
it('encuentra al final de una reseña sin incluir todo el texto anterior', () => {
  const origen = indiceResenas([{ review: 'El puerto. '.repeat(500) + '🚢 Un cafe\u0301 junto al mar.' }]);
  const { antes, marca, despues } = buscarResenas(origen, 'café')[0].resena;
  expect(antes.length).toBeLessThan(32);
  expect(marca).toBe('café');
  expect(despues).toBe(' junto al mar.');
});
it('busca signos literales sin interpretar expresiones ni mezclar campos', () => {
  expect(buscarResenas(indice, '.*')).toEqual([]);
  expect(buscarResenas(indice, 'café Ángela')).toEqual([]);
  expect(buscarResenas(indiceResenas([]), '')).toEqual([]);
});
