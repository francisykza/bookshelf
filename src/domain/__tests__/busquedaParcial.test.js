import { test, expect } from 'vitest';
import { filterLibrary, prepararBusqueda, sugerenciasBiblioteca } from '../library';
test('buscar por campo prepara solo los datos necesarios y conserva el ISBN y las sugerencias', () => {
  let lecturas = 0;
  const libro = {
    title: 'La canción del puerto',
    author: 'Vera del Mar',
    get isbn() {
      lecturas++;
      return '0-306-40615-2';
    },
  };
  const lista = [libro];
  expect(filterLibrary(lista, { query: 'autor: véra' })).toHaveLength(1);
  expect(filterLibrary(lista, { query: 'título: vera' })).toHaveLength(0);
  expect(sugerenciasBiblioteca(lista, 'título: cancoin')).toHaveLength(1);
  expect(lecturas).toBe(0);
  expect(filterLibrary(lista, { query: 'ISBN 9780306406157' })).toHaveLength(1);
  expect(lecturas).toBeGreaterThan(0);
  const total = lecturas;
  expect(prepararBusqueda(libro).title).toBe('la cancion del puerto');
  expect(filterLibrary(lista, { query: 'vera puerto' })).toHaveLength(1);
  expect(lecturas).toBe(total);
});
