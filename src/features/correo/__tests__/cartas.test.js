import { expect, it } from 'vitest';
import { mesesConCarta, cleanNote } from '../../../domain/monthSummary';
import { cartaDelMes } from '../cartas';
it('doce cartas distintas con la estación y el año de lectura', () => {
  const cartas = Array.from({ length: 12 }, (_, i) => cartaDelMes('2026-' + String(i + 1).padStart(2, '0')));
  expect(new Set(cartas.map((c) => c.mensaje)).size).toBe(12);
  expect(cartas[9].etiqueta).toBe('Octubre 2026');
  expect(cartas[11].imagen).toContain('invierno');
});
it('las estrellas son independientes del podio y del recuerdo', () => {
  const nota = { favorites: ['b', 'a'], quote: 'La hoja de arce' };
  const favorita = cleanNote(nota, { cartaFavorita: true });
  expect(cleanNote(favorita, { cartaFavorita: false })).toEqual(nota);
  expect(cleanNote(favorita, { favorites: [], quote: '' })).toEqual({ cartaFavorita: true });
  expect(cleanNote({ favorite: 'b' }, { cartaFavorita: true })).toEqual({ favorites: ['b'], cartaFavorita: true });
});
it('incluye meses con actividad y favoritas sin lecturas, excluye correcciones, fechas imposibles y meses en curso', () => {
  const books = [{ id: 'a', status: 'read', finishedAt: '2026-12-12', pastReads: [{ finishedAt: '2025-10-12' }, { finishedAt: '2025-10-15' }] }];
  const log = ['2026-02-30', '2026-03-01', '2026-04-04', '2026-05-04'].map((date, i) => ({
    date,
    bookId: i === 3 ? 'b' : 'a',
    kind: i === 1 ? 'correction' : 'read',
    pages: 7,
  }));
  const notes = { '2025-01': { cartaFavorita: true }, '2027-01': { cartaFavorita: true } };
  const lista = mesesConCarta({ books, log, notes }, '2026-11');
  expect(lista.map((m) => m.month)).toEqual(['2026-11', '2026-04', '2025-10', '2025-01']);
  expect(lista[1].pages).toBe(7);
  expect(lista[2].finishedCount).toBe(2);
});
