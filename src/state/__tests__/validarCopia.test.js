import { it, expect } from 'vitest';
import { leerBiblioteca, hydrate } from '../useLibrary';
import { comparar } from '../copias';
import { ErrorCopia } from '../validarCopia';
const libro = { id: 'a', title: 'El faro', currentPage: 80, pageCount: 100 };
const e = {
  id: 's',
  date: '2026-03-01',
  bookId: 'a',
  mode: 'added',
  kind: 'read',
  from: 70,
  to: 80,
  total: 100,
  delta: 10,
  pages: 10,
  unit: 'pages',
  active: true,
};
const copia = { version: 6, books: [libro], settings: {}, progress: { readingLog: [e] } };
const abrir = (d) => leerBiblioteca(JSON.stringify(d), true);
it('reabre una exportación con ejemplos y otra sin lecturas', () => {
  const muestra = hydrate({ version: 6 });
  expect(abrir(muestra).progress.readingLog).toEqual(muestra.progress.readingLog);
  expect(abrir({ ...copia, books: [], progress: { readingLog: [] } }).progress.readingLog).toEqual([]);
});
it.each([
  { version: 7 },
  { progress: {} },
  { books: [libro, libro] },
  { books: [{ ...libro, id: '' }] },
  { books: [{ ...libro, quotes: [null] }] },
  { books: [{ ...libro, currentPage: 101 }] },
  { progress: { readingLog: [e, e] } },
  { progress: { readingLog: [null] } },
  { progress: { readingLog: [{ ...e, date: '2026-02-29' }] } },
  { progress: { readingLog: [{ ...e, unit: 'minutos' }] } },
  { progress: { readingLog: [{ ...e, pages: -1 }] } },
  { progress: { readingLog: [], monthNotes: [] } },
])('rechaza la copia dañada %j', (parche) => expect(() => abrir({ ...copia, ...parche })).toThrow(ErrorCopia));
it('conserva los agregados antiguos y las sesiones sin libro', () => {
  expect(abrir({ ...copia, version: 5, progress: { readingLog: [{ date: e.date, bookId: 'a', pages: 5 }] } }).progress.readingLog[0].pages).toBe(5);
  expect(abrir({ ...copia, books: [] }).progress.readingLog).toEqual([e]);
});
it('indica cambios con cantidades iguales y protege los textos privados', () => {
  const otra = (t) => ({
    ...copia,
    books: [{ ...libro, pastReads: [{ finishedAt: t }] }],
    progress: { readingLog: [{ ...e, date: t }], futureLetters: [{ texto: t }], monthNotes: { abril: { quote: t } } },
  });
  const r = JSON.stringify(comparar(otra('privado'), otra('otro')));
  for (const palabra of ['sesiones distintas', 'relecturas distintas', 'Cartas al futuro', 'Notas del mes']) expect(r).toContain(palabra);
  expect(r).not.toContain('privado');
});
it('respeta el sentido de los cambios y el orden indiferente de claves', () => {
  expect(comparar(copia, { ...copia, progress: { readingLog: [Object.fromEntries(Object.entries(e).reverse())] } })).toEqual([]);
  expect(comparar(copia, { ...copia, books: [{ ...libro, id: 'b' }] }, true).map((d) => d.detalle)).toEqual([
    'Se quitará de la biblioteca',
    'Se añadirá a la biblioteca',
  ]);
});

it('no descarta cartas, tiempos ni notas dañadas al abrir una copia', () => {
  for (const extra of [{ futureLetters: [{}] }, { monthNotes: { abril: null } }, { pomodoros: [{}] }])
    expect(() => abrir({ ...copia, progress: { ...copia.progress, ...extra } })).toThrow(ErrorCopia);
});
