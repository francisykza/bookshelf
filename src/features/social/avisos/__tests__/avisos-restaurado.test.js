// 1.229 · El aviso del ordenador cuando un amigo te devuelve restaurado el libro que le mandaste: hasta verlo en tu café.
import { describe, expect, it } from 'vitest';
import { BOTONES, DESTINOS, avisosDe, fraseDe } from '../avisos';

const AHORA = Date.parse('2026-12-08T12:00:00.000Z');
const hace = (h) => new Date(AHORA - h * 3600000).toISOString();

describe('el libro que vuelve restaurado', () => {
  it('avisa de los que no has visto, con quién y qué libro, y lleva a tu café', () => {
    const lista = avisosDe({
      regalos: [{ id: 7, de: 'b', alias: 'Bruno', creado: hace(5) }],
      restaurados: [
        { id: 77, titulo: 'El dragón del muelle', por: 'u-bea', alias: 'Bea', avatar_id: 'gato-lector', hecho: hace(1), visto: false },
        { id: 76, titulo: 'Rebeca', por: 'u-bea', alias: 'Bea', hecho: hace(30), visto: true },
      ],
    });
    expect(lista.map((a) => a.id)).toEqual(['restaurado:77', 'regalo:7']);
    expect(lista[0]).toMatchObject({
      tipo: 'restaurado',
      de: 'u-bea',
      alias: 'Bea',
      avatar_id: 'gato-lector',
      titulo: 'El dragón del muelle',
      destino: 'cafe',
    });
    expect(fraseDe(lista[0])).toBe('te ha devuelto «El dragón del muelle» restaurado en su taller.');
    expect(BOTONES[DESTINOS.restaurado]).toBe('Verlo en tu café');
  });

  it('el libro que te han mandado para restaurar va delante y lleva directo al taller', () => {
    const porRestaurar = { id: 41, titulo: 'La sombra del faro', amigo: { de: 'u-bea', alias: 'Bea', avatar_id: null } };
    const lista = avisosDe({ regalos: [{ id: 7, de: 'b', alias: 'Bruno', creado: hace(1) }], porRestaurar });
    expect(lista.map((a) => a.id)).toEqual(['porRestaurar:41', 'regalo:7']);
    expect(lista[0]).toMatchObject({ tipo: 'porRestaurar', de: 'u-bea', alias: 'Bea', titulo: 'La sombra del faro', destino: 'taller' });
    expect(fraseDe(lista[0])).toBe('te ha mandado «La sombra del faro» para que se lo restaures.');
    expect(BOTONES[DESTINOS.porRestaurar]).toBe('Restaurarlo en tu taller');
    expect(avisosDe({ porRestaurar: null })).toEqual([]);
  });

  it('sin la migración (null), nada', () => {
    expect(avisosDe({ restaurados: null })).toEqual([]);
    expect(fraseDe({ tipo: 'restaurado' })).toBe('te ha devuelto un libro restaurado en su taller.');
  });
});
