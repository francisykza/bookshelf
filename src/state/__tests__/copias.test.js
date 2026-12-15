import { describe, expect, it } from 'vitest';
import { cantidades, comparar, resumen } from '../copias';

const libro = { id: 'a', title: 'El mar', currentPage: 84, pageCount: 120 };
const local = { books: [libro] };
describe('Comparación de bibliotecas', () => {
  it('no inventa cambios al normalizar una edición antigua', () => {
    expect(comparar(local, { books: [{ ...libro, status: 'want', rating: null, quotes: [], review: '' }] })).toEqual([]);
  });
  it('respeta el porcentaje y el orden cuenta / dispositivo', () => {
    expect(comparar({ books: [{ ...libro, trackBy: 'percent', currentPercent: 50 }] }, local)[0].detalle).toBe('50 % / pág. 84');
  });
  it('distingue ediciones con el mismo título', () => {
    expect(comparar({ books: [{ ...libro, id: 'b' }] }, local).map(d => d.detalle)).toEqual(['Solo en tu cuenta', 'Solo en este dispositivo']);
  });
  it('indica cambios sin mostrar el texto de las notas', () => {
    const cuenta = { books: [{ ...libro, quotes: [{ text: 'Nota privada' }], review: 'Reseña privada', rating: 4 }] };
    expect(comparar(cuenta, local)[0].detalle).toBe('reseña distinta · citas distintas · valoración distinta');
    expect(cantidades(resumen(cuenta))).toBe('1 libro · 0 sesiones · 1 cita');
  });
});
