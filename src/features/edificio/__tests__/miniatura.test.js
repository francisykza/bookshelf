// 1.171 · La librería en miniatura en la app: qué fase tienes y cómo se pone al día el piso recordado.
import { describe, expect, it } from 'vitest';
import { miniaturaAlDia, miniaturaDe } from '../miniatura';

describe('la fase', () => {
  it('la de tu inventario, o ninguna', () => {
    expect(miniaturaDe({ copias: { sillon: 2 } })).toBe(null);
    expect(miniaturaDe({ copias: { 'libreria-miniatura-tres': 1 } })).toBe('libreria-miniatura-tres');
    expect(miniaturaDe(null)).toBe(null);
  });
  it('el piso recordado se pone al día, colocada o aparcada; si no hay nada que cambiar, el mismo', () => {
    const room = {
      items: [
        { uid: 1, id: 'sillon' },
        { uid: 2, id: 'libreria-miniatura-dos', x: 1, y: 2 },
      ],
      ocultos: [{ uid: 3, id: 'libreria-miniatura-dos' }],
    };
    const al = miniaturaAlDia(room, 'libreria-miniatura-tres');
    expect(al.items[1]).toEqual({ uid: 2, id: 'libreria-miniatura-tres', x: 1, y: 2 });
    expect(al.ocultos[0].id).toBe('libreria-miniatura-tres');
    expect(al.items[0]).toBe(room.items[0]);
    expect(miniaturaAlDia(al, 'libreria-miniatura-tres')).toBe(al);
    expect(miniaturaAlDia(room, null)).toBe(room);
  });
});
