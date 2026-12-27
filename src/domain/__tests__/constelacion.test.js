import { it, expect } from 'vitest';
import { librosDelCielo, recuerdo, mapaPrivado, asignarEstrella, sinEstrella } from '../constelacion';
const books = [
  { id: 'a', status: 'read', finishedAt: '2026-04-04' },
  { id: 'b', status: 'reading', pastReads: [{ finishedAt: '2025-12-01' }] },
  { id: 'c', status: 'read', finishedAt: null },
  { id: 'd', status: 'read', finishedAt: '2027-01-03' },
  { id: 'e', status: 'want' },
];
const eligible = librosDelCielo(books, '2026-12-27');
it('admite relecturas y libros sin fecha, excluye pendientes y finales futuros', () => {
  expect([...eligible.keys()]).toEqual(['a', 'b', 'c']);
  expect(eligible.get('b').date).toBe('2025-12-01');
  expect(eligible.get('c').date).toBeUndefined();
});
it('mantiene seis puestos sin duplicados ni libros eliminados', () => {
  expect(mapaPrivado({ slots: ['b', 'a', 'a', 'x', 'e', 'c', 'b'] }, eligible)).toEqual(['b', 'a', null, null, null, 'c']);
});
it('quita la estrella conservando el recuerdo hasta que se borra el libro', () => {
  const first = asignarEstrella(null, mapaPrivado(null, eligible), 0, 'a', '  viaje ');
  expect(asignarEstrella(first, first.slots, 1, 'a', 'otro')).toBe(first);
  const removed = asignarEstrella(first, first.slots, 0, null, '');
  expect(recuerdo(removed, 'a')).toBe('viaje');
  expect(first.slots[0]).toBe('a');
  const settings = sinEstrella({ constellation: first }, 'a');
  expect(settings.constellation.slots[0]).toBe(null);
  expect(recuerdo(settings.constellation, 'a')).toBe('');
});
it('limita el texto y permite borrarlo', () => {
  const first = asignarEstrella(null, mapaPrivado(null, eligible), 2, 'c', 'a'.repeat(280));
  expect(recuerdo(first, 'c')).toHaveLength(240);
  expect(recuerdo(asignarEstrella(first, first.slots, 2, 'c', ''), 'c')).toBe('');
});
