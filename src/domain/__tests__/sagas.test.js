import { it, expect } from 'vitest';
import { sagaList, customSaga, sagaRoute, sagaDone, PRESET_SAGAS } from '../sagas';
const saga = customSaga({ name: 'Puerto', author: 'Alba Lago', titles: 'El faro\nEl faro 2' }, 'mar');
const base = { author: 'Alba Lago', title: 'El faro', status: 'read' };
it('no mezcla números ni autores homónimos del título', () => {
  const r = sagaRoute(saga, [
    { ...base, title: 'EL FÁRO 2' },
    { ...base, author: 'Mateo Ríos' },
  ]);
  expect(r[0].book).toBeNull();
  expect(r[1].read).toBe(true);
});
it('mantiene los ciclos anteriores y abre la edición en lectura', () => {
  const active = { ...base, status: 'reading', pastReads: [{ finishedAt: null }] };
  const [s] = sagaList([saga], [base, active, { ...base, title: 'El faro 2' }]);
  expect(s.done).toBe(2);
  expect(s.current.book).toBe(active);
  expect(s.complete).toBe(true);
  expect(s.reading).toBe(true);
});
it('reconoce una edición terminada sin duplicar el tomo', () => {
  const books = [{ ...base, status: 'want' }, base, { ...base, status: 'reading' }];
  expect(sagaDone(sagaRoute(saga, books))).toBe(1);
});
it('identifica por ISBN equivalente o por el título alternativo', () => {
  const books = [{ title: 'Traducción', isbn: '0-306-40615-2', status: 'read' }];
  expect(sagaRoute({ books: [{ title: 'Otro', isbn: '9780306406157' }] }, books)[0].read).toBe(true);
  expect(sagaRoute(PRESET_SAGAS[1], [{ title: 'Fourth Wing', status: 'read' }])[0].read).toBe(true);
});
it('distingue la precuela y sitúa antes las sagas en curso', () => {
  const list = sagaList([PRESET_SAGAS.at(-1), saga], [base]);
  expect(list[0].started).toBe(true);
  expect(list[0].current.entry.title).toBe('El faro 2');
  expect(list[1].current.entry.label).toBe('Precuela');
});
