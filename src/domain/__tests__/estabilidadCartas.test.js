import { expect, it } from 'vitest';
import { conciliarCartas, desvincularCarta } from '../cartasPrestamo';
import { historialValido } from '../viajeros';
const state = { books: [], settings: {} };
const c = { id: 'a', estado: 'activo', titulo: 'Luz', autor: 'Vera', inicio: '2026-01-01', alias: 'Clara' };
const close = { ...c, estado: 'cerrado', fin: '2026-01-03' };
it('Recupera ambos lados del cierre, sin duplicados, alias ni libros ficticios', () => {
  for (const out of [true, false]) {
    const row = { ...close, out, ejemplar: out ? 'mio' : null };
    const s = conciliarCartas(state, [row, row, c]);
    expect(s.books).toHaveLength(0);
    expect(s.settings.viajesCerrados).toHaveLength(1);
    expect(historialValido(s.settings.viajesCerrados)[0]).toMatchObject({ bookId: out ? 'mio' : 'visita-a', side: out ? 'out' : 'in' });
    expect(s.settings.viajesCerrados[0]).not.toHaveProperty('who');
    expect(conciliarCartas(s, [row])).toBe(s);
  }
});
it('El cierre remoto respeta un préstamo privado y no altera la ficha', () => {
  const b = { id: 'x', title: 'Luz', author: 'Vera', currentPage: 15 };
  const viajes = [{ id: 'privado', bookId: b.id }];
  const s = { books: [b], settings: { viajes } };
  expect(conciliarCartas(s, [c])).toBe(s);
  const end = conciliarCartas(s, [close]);
  expect(end.settings.viajes).toBe(viajes);
  expect(end.books[0]).toBe(b);
  expect(end.settings.viajesCerrados[0].bookId).toBe('x');
});
it('Una respuesta vacía, un fallo o una ficha distinta no bastan para desbloquear', () => {
  const s = conciliarCartas(state, [c]),
    loan = s.settings.viajes[0];
  expect(conciliarCartas(s, [])).toBe(s);
  expect(desvincularCarta(s, loan, null)).toBe(s);
  expect(desvincularCarta(s, loan, [c])).toBe(s);
  expect(desvincularCarta(s, { ...loan }, [])).toBe(s);
  const next = desvincularCarta(s, loan, []);
  expect(next.settings.viajes).toEqual([]);
  expect(next.settings.viajesCerrados).toEqual([]);
  expect(next.books[0].cartaLua).toBeUndefined();
  expect(next.settings.cartasDesvinculadas[0]).not.toHaveProperty('who');
});
