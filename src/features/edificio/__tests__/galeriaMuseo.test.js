// 1.206 · La galería, un museo de miniaturas (galeriaMuseo.js): sitios fijos que no se pisan, cada miniatura sola en el suyo, las que
// faltan tapadas y las especiales puestas en otra parte, con su peana vacía y dónde están.
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../catalog';
import { FIJOS_GALERIA, SITIOS_GALERIA, esDePeana, fasesDeSeries, giroDe, girarEnPeana, girosPosibles, libreDeSitios, limpiarGiros, nombreDeSitio, sitiosDeGaleria, tapaSitio } from '../galeriaMuseo';
import { empaquetar, leerPiso } from '../retirados';
import { salaComoPiso } from '../salas';
import { MINIATURAS } from '../miniatura';
import { SALAS, pasoDeSala } from '../salas';
import { check, createRoom } from '../room';

const solapan = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.d && b.y < a.y + a.d;

describe('los sitios de la galería', () => {
  it('uno por miniatura, dentro de la galería, sin pisarse ni tapar el paso ni el pasillo del arco', () => {
    const series = SITIOS_GALERIA.map((s) => s.serie).sort();
    expect(series).toEqual([...MINIATURAS.map((c) => c.serie), 'maestro', 'bosque'].sort());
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

  it('1.225 · de 12 × 10: los bancos y las plantas del museo de noche, sin pisar sitios, ni el paso, ni el pasillo', () => {
    expect([SALAS.galeria.w, SALAS.galeria.d, SALAS.galeria.muebles]).toEqual([12, 10, 40]);
    const paso = pasoDeSala('galeria');
    for (const [i, f] of FIJOS_GALERIA.entries()) {
      expect(f.x >= 0 && f.y >= 0 && f.x + f.w <= 12 && f.y + f.d <= 10, f.que).toBe(true);
      expect(solapan(f, { x: paso.x0, y: paso.y0, w: paso.x1 - paso.x0, d: paso.y1 - paso.y0 }), f.que).toBe(false);
      expect(f.y + f.d <= 3 || f.y >= 5, f.que).toBe(true);
      for (const s of SITIOS_GALERIA) expect(solapan(f, s), `${f.que} y ${s.serie}`).toBe(false);
      for (const o of FIJOS_GALERIA.slice(i + 1)) expect(solapan(f, o)).toBe(false);
      expect(tapaSitio({ x0: f.x, y0: f.y, x1: f.x + 1, y1: f.y + 1 }), f.que).toBe(true);
    }
    // El bosque bajo la lluvia, en su peana: no se pone suelto en la galería
    const galeria = { ...createRoom(), sala: 'galeria', items: [] };
    expect(esDePeana('bosque-miniatura')).toBe(true);
    expect(check(galeria, { uid: 5, id: 'bosque-miniatura', x: 2, y: 4, rot: 0, tono: 0 }).reason).toBe('su-peana');
    // Un banco no deja poner nada encima; al lado, sí
    expect(check(galeria, { uid: 5, id: 'planta-grande', x: 4, y: 6, rot: 0, tono: 0 }).reason).toBe('peana');
    expect(check(galeria, { uid: 5, id: 'planta-grande', x: 5, y: 6, rot: 0, tono: 0 }).ok).toBe(true);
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
    expect(de('bosque')).toMatchObject({ estado: 'tapada', id: null });
    // 1.225 · El bosque, en la suya en cuanto lo tienes; puesto en tu cuarto, fuera
    expect(sitiosDeGaleria(['bosque-miniatura']).find((s) => s.serie === 'bosque')).toMatchObject({ estado: 'aqui', id: 'bosque-miniatura' });
    expect(sitiosDeGaleria(['bosque-miniatura'], [{ id: 'bosque-miniatura', donde: 'cuarto' }]).find((s) => s.serie === 'bosque')).toMatchObject({ estado: 'fuera' });
  });

  it('cada placa con su nombre, sin «en su pabellón»', () => {
    expect(nombreDeSitio('banos')).toBe('Casa de baños');
    expect(nombreDeSitio('libreria')).toBe('Librería');
    expect(nombreDeSitio('maestro')).toBe('El maestro y el alumno');
    expect(nombreDeSitio('bosque')).toBe('Bosque bajo la lluvia');
    for (const s of SITIOS_GALERIA) expect(nombreDeSitio(s.serie), s.serie).toBeTruthy();
  });
});

describe('1.226 · girar cada miniatura en su peana', () => {
  it('en un sitio cuadrado, de cuarto en cuarto y en los dos sentidos; en el alargado, media vuelta', () => {
    for (const s of SITIOS_GALERIA) expect(girosPosibles(s.serie), s.serie).toEqual(s.w === s.d ? [1, 2, 3] : [2]);
    expect(girosPosibles('pilar')).toEqual([]);
    let room = { v: 1, items: [] };
    room = girarEnPeana(room, 'banos', 1);
    expect(room.giros).toEqual({ banos: 1 });
    room = girarEnPeana(room, 'bar', -1);
    expect(room.giros).toEqual({ banos: 1, bar: 3 });
    room = girarEnPeana(room, 'banos', -1);
    // De vuelta como venía: no se guarda
    expect(room.giros).toEqual({ bar: 3 });
    expect(giroDe(room, 'banos')).toBe(0);
    room = girarEnPeana(room, 'dragon', 1);
    expect(giroDe(room, 'dragon')).toBe(2);
    room = girarEnPeana(room, 'dragon', -1);
    expect(giroDe(room, 'dragon')).toBe(0);
    room = girarEnPeana(room, 'bar', 1);
    expect(room).toEqual({ v: 1, items: [] });
    // Lo que no es de la galería, igual
    expect(girarEnPeana(room, 'pilar', 1)).toBe(room);
  });

  it('solo se queda lo que cabe', () => {
    expect(limpiarGiros({ banos: 2, dragon: 1, bar: 0, barco: 4, pilar: 1, libo: '2' })).toEqual({ banos: 2 });
    expect(limpiarGiros({ dragon: 2 })).toEqual({ dragon: 2 });
    for (const malo of [null, [], 'x', {}, { dragon: 3 }]) expect(limpiarGiros(malo)).toBeNull();
  });

  it('se guarda con el piso, se lee igual y va también al decorar la galería', () => {
    const base = { v: 1, pared: 'yeso', suelo: 'tablas', items: [{ uid: 1, id: 'sillon', x: 4, y: 6, rot: 0, tono: 0 }] };
    const room = leerPiso({ ...base, giros: { banos: 1, dragon: 2, pilar: 3 } });
    expect(room.giros).toEqual({ banos: 1, dragon: 2 });
    expect(empaquetar(room)).toEqual({ ...base, giros: { banos: 1, dragon: 2 } });
    expect(empaquetar(girarEnPeana(girarEnPeana(room, 'banos', -1), 'dragon', 1))).toEqual(base);
    expect(leerPiso(base).giros).toBeUndefined();
    expect(salaComoPiso({ ...room, salas: { galeria: [] } }, 'galeria').giros).toEqual({ banos: 1, dragon: 2 });
  });
});
