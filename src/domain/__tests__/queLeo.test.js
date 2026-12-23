import { it, expect } from 'vitest';
import { opcionesLectura, otroIndice, motivoLectura } from '../queLeo';
import { customSaga } from '../sagas';
const pending = (id, pageCount) => ({ id, title: 'Tomo ' + id, author: 'Clara Sol', status: 'want', pageCount });
const a = { ...pending(1, 111), status: 'read', finishedAt: '2026-01-01' },
  b = pending(2, 250),
  c = pending(3, 251);
const saga = customSaga({ name: 'Puerto', author: 'Clara Sol', titles: 'Tomo 1\nTomo 2\nTomo 3' }, 'saga1');
const next = (books, candidates = books) => opcionesLectura('saga', candidates, books, [saga]);
it('solo sugiere pendientes y exige un total conocido para lecturas breves', () => {
  const books = [a, b, c, pending(4, null), pending(5, 0), pending(6, 1)];
  expect(opcionesLectura('azar', books).length).toBe(5);
  expect(opcionesLectura('breve', books).map((o) => o.book.id)).toEqual([2, 6]);
  expect(motivoLectura({ book: { ...b, favorite: true } }, 'azar')).toContain('favoritos');
});
it('usa la biblioteca completa para seguir sagas y respeta la selección', () => {
  const result = next([a, b, c], [b]);
  expect(result.map((o) => o.book)).toEqual([b]);
  expect(result[0].reason).toContain('tomo 2');
  expect(next([a, b, c], [c])).toEqual([]);
  expect(next([a, c])).toEqual([]);
  expect(next([b, c])).toEqual([]);
  expect(next([a, { ...b, status: 'reading' }, c])).toEqual([]);
  expect(next([a, { ...b, status: 'read', finishedAt: '2026-01-02' }, c])[0].book).toEqual(c);
});
it('otra selección evita repetir las cubiertas visibles cuando hay alternativas', () => {
  for (let n = 1; n < 12; n++)
    for (let i = 0; i < n; i++)
      for (const r of [0, 0.5, 0.99999]) {
        const k = otroIndice(i, n, r);
        expect(k).toBeGreaterThanOrEqual(0);
        expect(k).toBeLessThan(n);
        if (n > 1) expect(k).not.toBe(i);
        if (n > 3) expect([(i + 1) % n, (i + n - 1) % n]).not.toContain(k);
      }
});
