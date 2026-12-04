// 1.206 · La galería, un museo de miniaturas (galeriaMuseo.js): sitios fijos que no se pisan, cada miniatura sola en el suyo, las que
// faltan tapadas y las especiales puestas en otra parte, con su peana vacía y dónde están.
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../catalog';
import { SITIOS_GALERIA, esDePeana, fasesDeSeries, libreDeSitios, nombreDeSitio, sitiosDeGaleria, tapaSitio } from '../galeriaMuseo';
import { MINIATURAS } from '../miniatura';
import { SALAS, pasoDeSala } from '../salas';
import { check, createRoom } from '../room';

const solapan = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;

describe('los sitios de la galería', () => {
  it('uno por miniatura, dentro de la galería, sin pisarse ni tapar el paso ni el pasillo del arco', () => {
    const series = SITIOS_GALERIA.map((s) => s.serie).sort();
    expect(series).toEqual([...MINIATURAS.map((c) => c.serie), 'maestro'].sort());
    const { w, d } = SALAS.galeria;
    const paso = pasoDeSala('galeria');
    for (const [i, s] of SITIOS_GALERIA.entries()) {
      expect(s.x >= 0 && s.y >= 0 && s.x + s.w <= w && s.y + s.d <= d, s.serie).toBe(true);
      expect(solapan(s, { x: paso.x0, y: paso.y0, w: paso.x1 - paso.x0, d: paso.y1 - paso.y0 }), s.serie).toBe(false);
      for (const o of SITIOS_GALERIA.slice(i + 1)) expect(solapan(s, o), `${s.serie} y ${o.serie}`).toBe(false);
      // El pasillo del arco hasta la peana del fondo (filas 3 y 4) queda libre
      if (s.serie !== 'maestro') expect(s.y + s.d <= 3 || s.y >= 5, s.serie).toBe(true);
    }
  });

  it('las grandes, en peana de 2 × 2; las de la cola, en su columna, a su ancho', () => {
    for (const s of SITIOS_GALERIA) {
      const fase = CATALOG.find((c) => c.serie === s.serie && c.miniatura === 6) ?? CATALOG.find((c) => c.id === 'maestro-miniatura');
      const ancho = s.rot % 2 ? fase.d : fase.w;
      expect(s.grande ? [s.w, s.d] : [s.w], s.serie).toEqual(s.grande ? [2, 2] : [ancho]);
    }
  });

  it('nada de suelo encima de un sitio; las especiales no se ponen sueltas', () => {
    const galeria = { ...createRoom(), sala: 'galeria', items: [] };
    expect(check(galeria, { uid: 5, id: 'mesa-baja', x: 2, y: 5, rot: 0, tono: 0 }).ok).toBe(true);
    expect(check(galeria, { uid: 5, id: 'mesa-baja', x: 2, y: 1, rot: 0, tono: 0 }).reason).toBe('peana');
    expect(check(galeria, { uid: 5, id: 'libo-bruma-miniatura', x: 2, y: 4, rot: 0, tono: 0 }).reason).toBe('su-peana');
    expect(check(galeria, { uid: 5, id: 'maestro-miniatura', x: 2, y: 4, rot: 0, tono: 0 }).reason).toBe('su-peana');
    expect(tapaSitio({ x0: 8, y0: 0, x1: 9, y1: 1 })).toBe(false);
    expect(esDePeana('casa-banos-miniatura-dos')).toBe(true);
    expect(esDePeana('libreria-miniatura')).toBe(false);
  });

  it('lo que pisaba un sitio sale de la galería (vuelve a la balda); lo demás se queda igual', () => {
    const lista = [
      { uid: 1, id: 'mesa-baja', x: 2, y: 5, rot: 0, tono: 0 },
      { uid: 2, id: 'mesa-baja', x: 2, y: 1, rot: 0, tono: 0 },
      { uid: 3, id: 'libo-bruma-miniatura', x: 2, y: 3, rot: 0, tono: 0 },
    ];
    expect(libreDeSitios(lista).map((i) => i.uid)).toEqual([1]);
    const limpia = [lista[0]];
    expect(libreDeSitios(limpia)).toBe(limpia);
  });
});

describe('lo que enseña cada sitio', () => {
  it('cada miniatura, como va; las que faltan, tapadas; la especial puesta en tu cuarto, fuera', () => {
    const tengo = fasesDeSeries({ libreria: 6, barco: 2, banos: 3, libo: 6 });
    const sitios = sitiosDeGaleria([...tengo, 'maestro-miniatura'], [{ id: 'libo-bruma-miniatura', donde: 'cuarto' }]);
    const de = (serie) => sitios.find((s) => s.serie === serie);
    expect(de('libreria')).toMatchObject({ estado: 'aqui', id: 'libreria-miniatura' });
    expect(de('barco')).toMatchObject({ estado: 'aqui' });
    expect(de('banos')).toMatchObject({ estado: 'aqui' });
    expect(de('libo')).toMatchObject({ estado: 'fuera', donde: 'cuarto' });
    expect(de('maestro')).toMatchObject({ estado: 'aqui', id: 'maestro-miniatura' });
    expect(de('bar')).toMatchObject({ estado: 'tapada', id: null });
    expect(de('arena').estado).toBe('tapada');
  });

  it('cada placa con su nombre, sin «en su pabellón»', () => {
    expect(nombreDeSitio('banos')).toBe('Casa de baños');
    expect(nombreDeSitio('libreria')).toBe('Librería');
    expect(nombreDeSitio('maestro')).toBe('El maestro y el alumno');
    for (const s of SITIOS_GALERIA) expect(nombreDeSitio(s.serie), s.serie).toBeTruthy();
  });
});
