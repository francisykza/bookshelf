// 1.172 · La caja de cartón de cada pieza (paquetesMiniatura.js): qué cajas esperan, qué se ve hasta abrirlas y que nunca
// aparezcan cajas viejas.
import { beforeEach, describe, expect, it } from 'vitest';
import { abrirCaja, cajasPorAbrir, fasesALaVista, llegaPieza, pasoDe, PASOS } from '../paquetesMiniatura';
import { COLA, idMiniatura, PIEZAS_MINIATURA } from '../miniatura';

const UID = 'ana';

describe('las cajas de las piezas', () => {
  beforeEach(() => {
    const datos = new Map();
    globalThis.localStorage = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, String(v)), removeItem: (k) => datos.delete(k), clear: () => datos.clear() };
  });

  it('cada pieza de cada miniatura tiene su paso, con nombre', () => {
    for (const c of COLA) {
      expect(PASOS[c.serie]).toHaveLength(PIEZAS_MINIATURA);
      for (let f = 1; f <= PIEZAS_MINIATURA; f += 1) expect(pasoDe(idMiniatura(f, c.serie))).toBeTruthy();
    }
    expect(pasoDe('barco-botella-miniatura-cuatro')).toBe('Los mástiles y las velas');
    expect(pasoDe('sillon')).toBeNull();
  });

  it('lo que ya tenías al llegar la 1.172 se da por abierto: sin cajas viejas', () => {
    expect(cajasPorAbrir(UID, ['libreria-miniatura', 'casa-victoriana-miniatura-tres'])).toEqual([]);
    // Y queda apuntado: lo siguiente que llega sí espera en su caja
    llegaPieza(UID, 'casa-victoriana-miniatura-cuatro');
    expect(cajasPorAbrir(UID, ['libreria-miniatura', 'casa-victoriana-miniatura-cuatro'])).toEqual([{ id: 'casa-victoriana-miniatura-cuatro', serie: 'victoriana', fase: 4 }]);
  });

  it('una pieza llega, espera en su caja con la fase de antes a la vista, y al abrirla se ve', () => {
    cajasPorAbrir(UID, ['barco-botella-miniatura-dos']);
    llegaPieza(UID, 'barco-botella-miniatura-tres');
    const actuales = ['libreria-miniatura', 'casa-victoriana-miniatura', 'barco-botella-miniatura-tres'];
    const cajas = cajasPorAbrir(UID, actuales);
    expect(cajas.map((c) => c.id)).toEqual(['barco-botella-miniatura-tres']);
    expect(fasesALaVista(actuales, cajas)).toEqual(['libreria-miniatura', 'casa-victoriana-miniatura', 'barco-botella-miniatura-dos']);
    abrirCaja(UID, 'barco-botella-miniatura-tres');
    expect(cajasPorAbrir(UID, actuales)).toEqual([]);
  });

  it('la primera pieza de una miniatura nueva: hasta abrirla no se ve nada de ella (la vitrina la sigue tapando)', () => {
    cajasPorAbrir(UID, ['libreria-miniatura']);
    llegaPieza(UID, 'casa-victoriana-miniatura-uno');
    const actuales = ['libreria-miniatura', 'casa-victoriana-miniatura-uno'];
    const cajas = cajasPorAbrir(UID, actuales);
    expect(cajas).toEqual([{ id: 'casa-victoriana-miniatura-uno', serie: 'victoriana', fase: 1 }]);
    expect(fasesALaVista(actuales, cajas)).toEqual(['libreria-miniatura']);
  });

  it('dos piezas sin abrir esperan en orden y se abren de una en una', () => {
    llegaPieza(UID, 'libreria-miniatura-tres');
    llegaPieza(UID, 'libreria-miniatura-cuatro');
    const actuales = ['libreria-miniatura-cuatro'];
    expect(cajasPorAbrir(UID, actuales).map((c) => c.fase)).toEqual([3, 4]);
    abrirCaja(UID, 'libreria-miniatura-tres');
    const quedan = cajasPorAbrir(UID, actuales);
    expect(quedan.map((c) => c.fase)).toEqual([4]);
    expect(fasesALaVista(actuales, quedan)).toEqual(['libreria-miniatura-tres']);
  });

  it('lo que llegó en otro dispositivo se da por abierto (y lo que llegó aquí sigue esperando)', () => {
    cajasPorAbrir(UID, ['barco-botella-miniatura-dos']);
    // Aquí llega la tercera; la cuarta y la quinta llegan en el móvil
    llegaPieza(UID, 'barco-botella-miniatura-tres');
    const actuales = ['barco-botella-miniatura-cinco'];
    const cajas = cajasPorAbrir(UID, actuales);
    expect(cajas.map((c) => c.id)).toEqual(['barco-botella-miniatura-tres']);
    abrirCaja(UID, 'barco-botella-miniatura-tres');
    expect(cajasPorAbrir(UID, actuales)).toEqual([]);
    // Y si nada llegó aquí, no hay ninguna caja aunque vaya más avanzada
    cajasPorAbrir(UID, ['libreria-miniatura-dos']);
    expect(cajasPorAbrir(UID, ['libreria-miniatura'])).toEqual([]);
  });

  it('1.225 · varias piezas de golpe (Plumas de sobra): cada una en su caja, y se abren de una en una', () => {
    // La botica, empezada de cero: el servidor la monta entera y solo dice la última; lo de antes, 0
    llegaPieza(UID, idMiniatura(PIEZAS_MINIATURA, 'botica'), 0);
    const actuales = ['libreria-miniatura', idMiniatura(PIEZAS_MINIATURA, 'botica')];
    const cajas = cajasPorAbrir(UID, actuales);
    expect(cajas.map((c) => c.fase)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(cajas.every((c) => c.serie === 'botica')).toBe(true);
    // Hasta abrir la primera, de la botica no se ve nada
    expect(fasesALaVista(actuales, cajas)).toEqual(['libreria-miniatura']);
    abrirCaja(UID, idMiniatura(1, 'botica'));
    abrirCaja(UID, idMiniatura(2, 'botica'));
    const quedan = cajasPorAbrir(UID, actuales);
    expect(quedan.map((c) => c.fase)).toEqual([3, 4, 5, 6]);
    expect(fasesALaVista(actuales, quedan)).toEqual(['libreria-miniatura', idMiniatura(2, 'botica')]);
    // A mitad de otra: solo las que faltaban; y lo ya abierto no vuelve a su caja
    cajasPorAbrir(UID, ['barco-botella-miniatura-dos']);
    llegaPieza(UID, 'barco-botella-miniatura-cinco', 2);
    expect(cajasPorAbrir(UID, ['barco-botella-miniatura-cinco']).map((c) => c.fase)).toEqual([3, 4, 5]);
    abrirCaja(UID, 'barco-botella-miniatura-cinco');
    llegaPieza(UID, 'barco-botella-miniatura', 1);
    expect(cajasPorAbrir(UID, ['barco-botella-miniatura']).map((c) => c.fase)).toEqual([6]);
    // Un «desde» que no cuadra (igual o mayor que la pieza) es como no saberlo: solo esa
    llegaPieza(UID, 'casa-victoriana-miniatura-tres', 3);
    expect(cajasPorAbrir(UID, ['casa-victoriana-miniatura-tres']).map((c) => c.fase)).toEqual([3]);
  });

  it('las de cada cuenta van aparte, y sin cuenta no hay cajas', () => {
    cajasPorAbrir(UID, ['libreria-miniatura-uno']);
    llegaPieza(UID, 'libreria-miniatura-dos');
    expect(cajasPorAbrir('bruno', ['libreria-miniatura-dos'])).toEqual([]);
    expect(cajasPorAbrir(UID, ['libreria-miniatura-dos'])).toHaveLength(1);
    expect(cajasPorAbrir(null, ['libreria-miniatura-dos'])).toEqual([]);
  });
});
