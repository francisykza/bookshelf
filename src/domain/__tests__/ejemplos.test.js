// 1.184 · Los libros de ejemplo (docs/qa/app-intuitiva.md §6): «Empezar con los míos» quita solo los de ejemplo y lo que se
// apuntó de ellos, nunca nada tuyo.
import { describe, expect, it } from 'vitest';
import { sampleBooks, sampleReadingLog } from '../../data/sampleBooks';
import { reducer } from '../../state/useLibrary';
import { cuantosEjemplos, dejarEjemplos, ejemplosDejados, EJEMPLOS_KEY, sinEjemplos } from '../ejemplos';

const mio = { id: 'mio-1', title: 'Mi libro', source: 'manual' };
const estado = () => {
  const books = [...sampleBooks(), mio];
  return {
    books,
    progress: { readingLog: [...sampleReadingLog(), { bookId: mio.id, date: '2026-11-30', pages: 20 }], racha: 3 },
    settings: { currentBookId: books[0].id, roomFeaturedId: books[1].id, tema: 'dia' },
  };
};

describe('los libros de ejemplo', () => {
  it('se cuentan los de ejemplo, no los tuyos', () => {
    expect(cuantosEjemplos(estado().books)).toBe(sampleBooks().length);
    expect(cuantosEjemplos([mio])).toBe(0);
    expect(cuantosEjemplos(undefined)).toBe(0);
  });

  it('quitarlos deja tus libros, tus lecturas y tus ajustes', () => {
    const antes = estado();
    expect(antes.progress.readingLog.length).toBeGreaterThan(1);
    const despues = sinEjemplos(antes);
    expect(despues.books).toEqual([mio]);
    expect(despues.progress.readingLog).toEqual([{ bookId: mio.id, date: '2026-11-30', pages: 20 }]);
    expect(despues.progress.racha).toBe(3);
    expect(despues.settings).toEqual({ currentBookId: null, roomFeaturedId: null, tema: 'dia' });
  });

  it('la acción de la biblioteca hace lo mismo', () => {
    expect(reducer(estado(), { type: 'quitarEjemplos' }).books).toEqual([mio]);
  });

  it('si lees uno tuyo, se sigue leyendo; sin ejemplos, no cambia nada', () => {
    const antes = { ...estado(), settings: { currentBookId: mio.id } };
    expect(sinEjemplos(antes).settings.currentBookId).toBe(mio.id);
    const limpio = sinEjemplos(antes);
    expect(sinEjemplos(limpio)).toBe(limpio);
  });

  it('«Dejarlos por ahora» se recuerda en el dispositivo; sin almacenamiento, no rompe', () => {
    const m = new Map();
    const storage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
    expect(ejemplosDejados(storage)).toBe(false);
    dejarEjemplos(storage);
    expect(m.get(EJEMPLOS_KEY)).toBe('1');
    expect(ejemplosDejados(storage)).toBe(true);
    const roto = {
      getItem: () => {
        throw new Error('no');
      },
      setItem: () => {
        throw new Error('no');
      },
    };
    expect(ejemplosDejados(roto)).toBe(false);
    expect(() => dejarEjemplos(roto)).not.toThrow();
  });
});
