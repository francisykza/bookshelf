// El taller de la trastienda (1.133, cafe-libreria.md §16.3): cada daño con su gesto y su objeto; ninguno falla ni tiene tiempo
// límite; lo hecho no se pierde al soltar; con movimiento reducido o teclado, de una vez y bien. El mimo de cada daño (2 bien,
// 1 se podía mejorar) da las estrellas.
import { describe, expect, it } from 'vitest';
import { CLIENTES_TALLER, DANO, DANOS, HALLAZGOS, LIBROS_TALLER, PRIMER_ENCARGO, cuantosDanos, encargoDe, estrellasTaller, hallazgoDe, premioTaller } from '../cafe/cafeTaller';
import {
  CENTRO_DESGARRO,
  COSIDO,
  DESGARRO,
  ESQUINAS_TAPA,
  LIBRO_TALLER,
  PLIEGUE,
  TIRA,
  TIRA_INICIAL,
  TRAMOS_PLIEGUE,
  alturaPliegue,
  crearGestoTaller,
  esquinasDe,
  gestosDano,
  letrasTapa,
  manchasDe,
  mohoDe,
  polvoInicial,
  sobreDesgarro,
  superficieDe,
} from '../cafe/cafeTallerGestos';
import { EMBLEMA_EXLIBRIS, EXLIBRIS_PX, LETRAS_SELLO, altoExlibris, anchoSello, renglonesExlibris, vistasHechas, vistasIniciales } from '../cafe/cafeTallerPintura';
import { iconoHallazgo } from '../cafe/cafeHallazgosArte';
import { CAFE_NOMBRES } from '../cafe/cafeCatalogo';

/** Una pasada de lado a lado de la superficie a la altura `v`; `paso` en `u` cada 10 ms. */
function pasada(g, v, t0, { paso = 0.02, dir = 1 } = {}) {
  let t = t0;
  let s = g.abajo({ u: dir > 0 ? 0 : 1, v, t });
  const eventos = [...s.eventos];
  for (let u = 0; u <= 1.0001; u += paso) {
    t += 10;
    s = g.mover({ u: dir > 0 ? u : 1 - u, v, t });
    eventos.push(...s.eventos);
  }
  g.arriba();
  return { s, t, eventos };
}
function cepillar(g, { paso = 0.02, max = 10 } = {}) {
  const filas = [0.05, 0.18, 0.32, 0.45, 0.59, 0.72, 0.86, 0.97];
  let t = 0;
  let n = 0;
  let s;
  const eventos = [];
  for (let r = 0; r < max; r += 1)
    for (const v of filas) {
      const p = pasada(g, v, t + 100, { paso, dir: n % 2 ? -1 : 1 });
      ({ s, t } = p);
      eventos.push(...p.eventos);
      n += 1;
      if (s.hecho) return { s, n, eventos };
    }
  return { s, n, eventos };
}
/** Círculos pequeños (1,5 cm de radio, en metros) alrededor de un punto de las dos páginas. */
function circulos(g, m, { radio = 0.015, t0 = 0, vueltas = 8, hasta = () => false } = {}) {
  const W = LIBRO_TALLER.ancho * 2;
  const D = LIBRO_TALLER.hondo;
  let t = t0;
  let s = g.abajo({ u: m.u + radio / W, v: m.v, t });
  for (let k = 1; k <= vueltas * 16; k += 1) {
    const a = (k * Math.PI) / 8;
    t += 16;
    s = g.mover({ u: m.u + (Math.cos(a) * radio) / W, v: m.v + (Math.sin(a) * radio) / D, t });
    if (hasta(s)) break;
  }
  g.arriba();
  return { s, t };
}
const sobreElPliegue = (f, desvio = 0) => {
  // `desvio`, en metros, perpendicular al pliegue
  const W = LIBRO_TALLER.ancho * 2;
  const D = LIBRO_TALLER.hondo;
  const dx = (PLIEGUE.b[0] - PLIEGUE.a[0]) * W;
  const dy = (PLIEGUE.b[1] - PLIEGUE.a[1]) * D;
  const L = Math.hypot(dx, dy);
  return { u: PLIEGUE.a[0] + (PLIEGUE.b[0] - PLIEGUE.a[0]) * f + ((-dy / L) * desvio) / W, v: PLIEGUE.a[1] + (PLIEGUE.b[1] - PLIEGUE.a[1]) * f + ((dx / L) * desvio) / D };
};
function alisar(g, { desvio = 0, idas = 2 } = {}) {
  let t = 0;
  let s = g.abajo({ ...sobreElPliegue(0, desvio), t });
  for (let i = 0; i < idas && !s.hecho; i += 1)
    for (let k = 0; k <= 20 && !s.hecho; k += 1) {
      const f = i % 2 ? 1 - k / 20 : k / 20;
      t += 20;
      s = g.mover({ ...sobreElPliegue(f, desvio), t });
    }
  return s;
}

describe('el encargo del taller', () => {
  it('las cifras aprobadas y las listas', () => {
    // 1.228: ocho daños, en el orden del banco (la tapa, el libro abierto y otra vez cerrado)
    expect(DANOS).toEqual(['polvo', 'manchas', 'arrugas', 'desgarro', 'cuadernillo', 'lomo', 'esquinas', 'dorado']);
    for (const d of DANOS) expect(DANO[d].nombre && DANO[d].objeto && DANO[d].orden && DANO[d].ayuda && DANO[d].atajo).toBeTruthy();
    expect([premioTaller(1), premioTaller(2), premioTaller(3)]).toEqual([
      { granos: 6, reputacion: 15 },
      { granos: 9, reputacion: 22 },
      { granos: 12, reputacion: 30 },
    ]);
    expect(LIBROS_TALLER).toHaveLength(16);
    expect(CLIENTES_TALLER).toHaveLength(12);
    expect(PRIMER_ENCARGO.danos).toEqual(['polvo', 'arrugas', 'dorado']);
    expect(encargoDe({ n: 1, libro: 0, quien: 0, danos: PRIMER_ENCARGO.danos, llega: '2026-11-14' })).toMatchObject({ primero: true, tapa: 'QUIJOTE' });
    expect(encargoDe(null)).toBeNull();
    // De 2 a 6 daños: más con el nivel (1.228: de 4 a 6 desde el 7)
    expect([cuantosDanos(3, 0), cuantosDanos(3, 1), cuantosDanos(5, 0), cuantosDanos(6, 1), cuantosDanos(7, 0), cuantosDanos(7, 1), cuantosDanos(8, 2), cuantosDanos(12, 1)]).toEqual([2, 3, 3, 4, 4, 5, 6, 5]);
    for (let nivel = 3; nivel <= 8; nivel += 1) for (let sem = 0; sem < 6; sem += 1) expect(cuantosDanos(nivel, sem)).toBeLessThanOrEqual(nivel >= 7 ? 6 : 4);
  });
  it('las estrellas salen del mimo: todo bien, 3; al menos la mitad, 2; si no, 1 (nunca 0)', () => {
    expect(estrellasTaller([2, 2, 2])).toBe(3);
    expect(estrellasTaller([1, 2, 2])).toBe(2);
    expect(estrellasTaller([1, 2])).toBe(2);
    expect(estrellasTaller([1, 1, 2])).toBe(1);
    expect(estrellasTaller([1, 1])).toBe(1);
    expect(estrellasTaller([])).toBe(1);
  });
  it('cada daño, sus gestos y su superficie; el lomo, la cola y luego la prensa', () => {
    expect(DANOS.flatMap(gestosDano)).toEqual(['polvo', 'manchas', 'arrugas', 'desgarro', 'coser', 'cola', 'prensa', 'esquinas', 'dorado']);
    expect(['polvo', 'manchas', 'arrugas', 'desgarro', 'coser', 'cola', 'prensa', 'esquinas', 'dorado', 'exlibris'].map(superficieDe)).toEqual(['tapa', 'pliego', 'pliego', 'pliego', 'pliego', 'tapa', null, 'tapa', 'tapa', 'pliego']);
  });
  it('las letras del título: sin los espacios, con la Ñ, y cada libro con su moho y sus manchas', () => {
    expect(letrasTapa('MOBY DICK').map((l) => l.ch).join('')).toBe('MOBYDICK');
    expect(letrasTapa('CAÑAS').map((l) => l.ch).join('')).toBe('CAÑAS');
    for (const l of letrasTapa('QUIJOTE')) expect(l.u - l.w / 2 > 0 && l.u + l.w / 2 < 1).toBe(true);
    expect(manchasDe(7)).toEqual(manchasDe(7));
    expect(manchasDe(7)).not.toEqual(manchasDe(8));
    expect(mohoDe(7)).toHaveLength(3);
    const { polvo, moho } = polvoInicial(7);
    expect(polvo.every((p) => p > 0.8)).toBe(true);
    expect(moho.filter((m) => m > 0)).toHaveLength(3);
  });
});

describe('los gestos del taller', () => {
  it('la brocha: pasadas largas y suaves limpian la tapa; el moho pide más; soltar no pierde nada', () => {
    const g = crearGestoTaller('polvo', { semilla: 7 });
    const una = pasada(g, 0.45, 0).s;
    expect(una.hecho).toBe(false);
    expect(una.progreso).toBeGreaterThan(0);
    expect(g.estado.progreso).toBe(una.progreso);
    const { s, n, eventos } = cepillar(crearGestoTaller('polvo', { semilla: 7 }));
    expect(s.hecho).toBe(true);
    expect(s.mimo).toBe(2);
    // Tras ver la 1.133 («tarda demasiado»): unas cuatro pasadas, no diez o doce
    expect(n).toBeGreaterThanOrEqual(3);
    expect(n).toBeLessThanOrEqual(6);
    expect(eventos.filter((e) => e === 'moho')).toHaveLength(3);
    // Un soplo por cada cuarto de tapa limpia (su sonido), una sola vez cada uno y en orden
    expect(eventos.filter((e) => e.startsWith('claro:'))).toEqual(['claro:1', 'claro:2', 'claro:3']);
    expect(s.vista.polvo.every((p) => p === 0)).toBe(true);
  });
  it('a brochazos también se limpia, pero «se podía mejorar»', () => {
    const { s } = cepillar(crearGestoTaller('polvo', { semilla: 7 }), { paso: 0.12 });
    expect(s.hecho).toBe(true);
    expect(s.mimo).toBe(1);
  });
  it('la goma de miga: círculos sobre cada mancha, y después barrer las migas', () => {
    const g = crearGestoTaller('manchas', { semilla: 7 });
    let t = 0;
    let s;
    const borradas = [];
    for (const m of manchasDe(7)) {
      ({ s, t } = circulos(g, m, { t0: t, hasta: (e) => e.vista.manchas.find((x) => x.u === m.u).alfa <= 0 }));
      borradas.push(s.vista.manchas.find((x) => x.u === m.u).alfa);
    }
    expect(borradas).toEqual([0, 0, 0]);
    expect(s.fase).toBe('barrer');
    expect(s.hecho).toBe(false);
    expect(s.vista.migas.length).toBeGreaterThan(5);
    // Barrer con el canto de la mano: una pasada larga
    s = g.abajo({ u: 0.3, v: 0.5, t });
    for (let u = 0.3; u <= 0.75; u += 0.03) s = g.mover({ u, v: 0.5, t: (t += 16) });
    expect(s.hecho).toBe(true);
    expect(s.mimo).toBe(2);
    expect(s.vista.migas).toHaveLength(0);
  });
  it('frotar alrededor de las manchas en vez de encima ensucia el papel: «se podía mejorar»', () => {
    const g = crearGestoTaller('manchas', { semilla: 3 });
    let t = 0;
    for (const m of manchasDe(3)) ({ t } = circulos(g, m, { radio: m.r * 2, t0: t, vueltas: 10 }));
    let s;
    for (const m of manchasDe(3)) ({ s, t } = circulos(g, m, { t0: t, hasta: (e) => e.vista.manchas.find((x) => x.u === m.u).alfa <= 0 }));
    expect(s.fase).toBe('barrer');
    s = g.abajo({ u: 0.2, v: 0.5, t });
    for (let u = 0.2; u <= 0.7; u += 0.03) s = g.mover({ u, v: 0.5, t: (t += 16) });
    expect(s.hecho).toBe(true);
    expect(s.mimo).toBe(1);
  });
  it('la plegadera: ida y vuelta a lo largo del pliegue; centrada, bien; un poco fuera, se podía mejorar', () => {
    const ida = alisar(crearGestoTaller('arrugas'), { idas: 1 });
    expect(ida.hecho).toBe(false);
    expect(ida.vista.arruga).toBe(0.5);
    const bien = alisar(crearGestoTaller('arrugas'));
    expect(bien.hecho).toBe(true);
    expect(bien.mimo).toBe(2);
    const torcida = alisar(crearGestoTaller('arrugas'), { desvio: 0.02 });
    expect(torcida.hecho).toBe(true);
    expect(torcida.mimo).toBe(1);
    // Lejos del pliegue no alisa
    const lejos = alisar(crearGestoTaller('arrugas'), { desvio: 0.06 });
    expect(lejos.hecho).toBe(false);
    expect(lejos.vista.arruga).toBe(1);
  });
  it('1.133.2: el pliegue va por tramos; cada pasada baja a la mitad los que toca y soltar no pierde nada', () => {
    const g = crearGestoTaller('arrugas');
    // Una ida de punta a punta y se suelta: cada tramo, a la mitad (y suena cómo cede cada uno)
    let t = 0;
    let s = g.abajo({ ...sobreElPliegue(0), t });
    const ida = [];
    for (let k = 1; k <= 20; k += 1) {
      s = g.mover({ ...sobreElPliegue(k / 20), t: (t += 20) });
      ida.push(...s.eventos);
    }
    g.arriba();
    expect(g.estado.vista.tramos).toEqual(new Array(TRAMOS_PLIEGUE).fill(0.5));
    expect(g.estado.progreso).toBeCloseTo(0.49, 2);
    expect(ida.filter((e) => e.startsWith('aplana:'))).toHaveLength(TRAMOS_PLIEGUE);
    expect(ida.some((e) => e.startsWith('liso:'))).toBe(false);
    // Después de soltar, otra pasada desde la otra punta: queda plano, con una nota por tramo
    s = g.abajo({ ...sobreElPliegue(1), t: (t += 300) });
    const vuelta = [];
    for (let k = 19; k >= 0 && !s.hecho; k -= 1) {
      s = g.mover({ ...sobreElPliegue(k / 20), t: (t += 20) });
      vuelta.push(...s.eventos);
    }
    expect(s.hecho).toBe(true);
    expect(s.mimo).toBe(2);
    expect(vuelta.filter((e) => e.startsWith('liso:'))).toEqual(Array.from({ length: TRAMOS_PLIEGUE }, (_, i) => `liso:${i + 1}`));
    // Solo la mitad de arriba, ida y vuelta: esos tramos, lisos; los de abajo, sin tocar
    const medio = crearGestoTaller('arrugas');
    t = 0;
    s = medio.abajo({ ...sobreElPliegue(0), t });
    for (const f of [0.1, 0.2, 0.3, 0.4, 0.45, 0.4, 0.3, 0.2, 0.1, 0]) s = medio.mover({ ...sobreElPliegue(f), t: (t += 20) });
    expect(s.vista.tramos.slice(0, 3)).toEqual([0, 0, 0]);
    expect(s.vista.tramos.slice(4)).toEqual([1, 1, 1, 1]);
    expect(s.hecho).toBe(false);
  });
  it('1.133.2: el relieve del pliegue, una cresta sobre la línea que baja con los tramos (a la mitad, a un tercio)', () => {
    const [u, v] = [(PLIEGUE.a[0] + PLIEGUE.b[0]) / 2, (PLIEGUE.a[1] + PLIEGUE.b[1]) / 2];
    const llenos = new Array(TRAMOS_PLIEGUE).fill(1);
    const alto = alturaPliegue(llenos, u, v);
    expect(alto).toBeGreaterThan(0.004);
    expect(alturaPliegue(new Array(TRAMOS_PLIEGUE).fill(0.5), u, v)).toBeLessThan(alto * 0.4);
    expect(alturaPliegue(new Array(TRAMOS_PLIEGUE).fill(0), u, v)).toBe(0);
    expect(alturaPliegue(llenos, 0.25, 0.5)).toBe(0);
    expect(alturaPliegue(null, u, v)).toBe(0);
  });
  it('la cola: dos pasadas del pie a la cabeza bastan; cargar un tramo, sobra cola', () => {
    const g = crearGestoTaller('cola');
    let t = 0;
    let s;
    for (let n = 0; n < 2; n += 1) {
      s = g.abajo({ u: 0.08, v: 0, t });
      for (let v = 0; v <= 1.0001; v += 0.04) s = g.mover({ u: 0.08, v, t: (t += 20) });
      g.arriba();
    }
    expect(s.hecho).toBe(true);
    expect(s.mimo).toBe(2);
    // Fuera del lomo no pinta
    const fuera = crearGestoTaller('cola');
    fuera.abajo({ u: 0.6, v: 0, t: 0 });
    for (let v = 0; v <= 1; v += 0.04) s = fuera.mover({ u: 0.6, v, t: v * 500 });
    expect(s.progreso).toBe(0);
    const mucha = crearGestoTaller('cola');
    t = 0;
    s = mucha.abajo({ u: 0.08, v: 0, t });
    for (let k = 0; k < 16; k += 1) for (let v = 0; v <= 0.3; v += 0.03) s = mucha.mover({ u: 0.08, v: k % 2 ? 0.3 - v : v, t: (t += 20) });
    for (let n = 0; n < 2 && !s.hecho; n += 1) for (let v = 0; v <= 1.0001; v += 0.04) s = mucha.mover({ u: 0.08, v, t: (t += 20) });
    expect(s.hecho).toBe(true);
    expect(s.mimo).toBe(1);
  });
  it('la prensa: dos vueltas al husillo, en cualquier sentido, con un clic cada cuarto y el tope', () => {
    for (const sentido of [1, -1]) {
      const g = crearGestoTaller('prensa', { centro: { x: 200, y: 300 } });
      let s = g.abajo({ x: 260, y: 300, t: 0 });
      let clics = 0;
      const eventos = [];
      for (let k = 1; k <= 80 && !s.hecho; k += 1) {
        const a = (sentido * k * Math.PI) / 18;
        s = g.mover({ x: 200 + Math.cos(a) * 60, y: 300 + Math.sin(a) * 60, t: k * 16 });
        clics += s.eventos.filter((e) => e === 'husillo').length;
        eventos.push(...s.eventos);
      }
      expect(s.hecho).toBe(true);
      expect(s.mimo).toBe(2);
      expect(clics).toBe(8);
      expect(eventos).toContain('tope');
    }
    // Una vuelta, a medias; soltar no la pierde
    const g = crearGestoTaller('prensa', { centro: { x: 200, y: 300 } });
    let s = g.abajo({ x: 260, y: 300, t: 0 });
    for (let k = 1; k <= 36; k += 1) s = g.mover({ x: 200 + Math.cos((k * Math.PI) / 18) * 60, y: 300 + Math.sin((k * Math.PI) / 18) * 60, t: k * 16 });
    g.arriba();
    expect(g.estado.progreso).toBeCloseTo(0.5, 1);
    expect(g.estado.hecho).toBe(false);
  });
  it('el hierro y el pan de oro: apretar y mantener sobre cada letra; fuera de la letra, se podía mejorar', () => {
    const dorar = (tapa, fuera = 0) => {
      const g = crearGestoTaller('dorado', { tapa });
      let t = 0;
      let s;
      const oros = [];
      for (const l of letrasTapa(tapa)) {
        s = g.abajo({ u: l.u, v: l.v + (l.h / 2) * fuera, t });
        for (let k = 0; k < 80; k += 1) {
          s = g.paso((t += 16));
          oros.push(...s.eventos.filter((e) => e.startsWith('oro')));
          if (s.eventos.some((e) => e.startsWith('oro'))) break;
        }
        g.arriba();
        t += 300;
      }
      return { s, oros };
    };
    const bien = dorar('QUIJOTE');
    expect(bien.s.hecho).toBe(true);
    expect(bien.s.mimo).toBe(2);
    expect(bien.oros).toHaveLength(7);
    const torcido = dorar('QUIJOTE', 1.4);
    expect(torcido.s.hecho).toBe(true);
    expect(torcido.s.mimo).toBe(1);
    // A medias: soltar se queda con el oro de cada letra
    const g = crearGestoTaller('dorado', { tapa: 'RIMAS' });
    const [l] = letrasTapa('RIMAS');
    g.abajo({ u: l.u, v: l.v, t: 0 });
    g.paso(300);
    g.arriba();
    expect(g.estado.vista.oro[0]).toBeGreaterThan(0.4);
    expect(g.estado.vista.oro[0]).toBeLessThan(1);
    g.abajo({ u: l.u, v: l.v, t: 1000 });
    expect(g.paso(1400).vista.oro[0]).toBe(1);
  });
  it('el ex libris: apretar y mantener el sello en la guarda', () => {
    const g = crearGestoTaller('exlibris');
    let s = g.abajo({ u: 0.25, v: 0.6, t: 0 });
    s = g.paso(500);
    expect(s.hecho).toBe(false);
    s = g.paso(950);
    expect(s.hecho).toBe(true);
    expect(s.eventos).toContain('sellado');
    expect(s.vista.exlibris.sellado).toBe(true);
  });
  it('con movimiento reducido o teclado, cada gesto de una vez y bien', () => {
    for (const tipo of ['polvo', 'manchas', 'arrugas', 'cola', 'prensa', 'dorado', 'exlibris']) {
      const s = crearGestoTaller(tipo, { tapa: 'ODISEA', semilla: 5 }).completar();
      expect(s.hecho, tipo).toBe(true);
      expect(s.mimo, tipo).toBe(2);
      expect(s.progreso, tipo).toBe(1);
    }
  });
});

describe('1.133.2: el ex libris con el nombre del café', () => {
  it('la letra, el emblema y el nombre en renglones que caben (hasta tres), con sus tildes', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') expect(LETRAS_SELLO).toContain(ch);
    expect(EMBLEMA_EXLIBRIS).toHaveLength(14);
    for (const fila of EMBLEMA_EXLIBRIS) expect(fila).toHaveLength(24);
    const letras = (r) =>
      r
        .flat()
        .filter((l) => l.ch !== ' ')
        .map((l) => l.ch)
        .join('');
    for (const nombre of CAFE_NOMBRES) {
      const r = renglonesExlibris(nombre);
      expect(r.length, nombre).toBeGreaterThan(0);
      expect(r.length, nombre).toBeLessThanOrEqual(3);
      for (const ls of r) expect(anchoSello(ls), nombre).toBeLessThanOrEqual(EXLIBRIS_PX.dentro);
      // Ninguna letra se pierde
      expect(letras(r)).toBe(nombre.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase());
    }
    expect(renglonesExlibris('Taza y Lomo')).toHaveLength(1);
    expect(renglonesExlibris('La Biblioteca de Pilar')).toHaveLength(2);
    expect(letras(renglonesExlibris(null))).toBe('ELTALLER');
    expect(
      renglonesExlibris('Té y Página')
        .flat()
        .filter((l) => l.tilde === 'aguda')
        .map((l) => l.ch),
    ).toEqual(['E', 'A']);
    expect(renglonesExlibris('Año').flat()[1]).toEqual({ ch: 'N', tilde: 'virgulilla' });
    expect([altoExlibris('Taza y Lomo'), altoExlibris('La Biblioteca de Pilar')]).toEqual([43, 51]);
  });
});

// ── 1.228: la segunda tanda (Francisco, 8-12-2026, «Sí, así»; §16.8) ──
const W2 = LIBRO_TALLER.ancho * 2;
const D2 = LIBRO_TALLER.hondo;
/** Arrastrar de un punto a otro (en u y v de la superficie) a pasitos, apretando y soltando al final. */
function arrastre(g, de, a, { pasos = 20, t0 = 0, soltar = true } = {}) {
  let t = t0;
  let s = g.abajo({ ...de, t });
  const eventos = [...s.eventos];
  for (let k = 1; k <= pasos; k += 1) {
    t += 16;
    s = g.mover({ u: de.u + ((a.u - de.u) * k) / pasos, v: de.v + ((a.v - de.v) * k) / pasos, t });
    eventos.push(...s.eventos);
  }
  if (soltar) {
    s = g.arriba();
    eventos.push(...s.eventos);
  }
  return { s, t, eventos };
}
/** Un punto de la tira puesta: `f` de 0 a 1 a lo largo (con sus puntas) y `d` m de lado. */
function enTira(f, d = 0) {
  const [ax, ay, bx, by] = [DESGARRO.a[0] * W2, DESGARRO.a[1] * D2, DESGARRO.b[0] * W2, DESGARRO.b[1] * D2];
  const L = Math.hypot(bx - ax, by - ay);
  const [ex, ey] = [(bx - ax) / L, (by - ay) / L];
  const [cx, cy] = [CENTRO_DESGARRO.u * W2, CENTRO_DESGARRO.v * D2];
  const s = (f - 0.5) * TIRA.largo * 0.98;
  return { u: (cx + ex * s - ey * d) / W2, v: (cy + ey * s + ex * d) / D2 };
}

describe('1.228: la página rasgada, el cuadernillo y las esquinas', () => {
  it('la página rasgada: llevar la tira hasta la rotura, una pasada de engrudo y asentarla con el dedo', () => {
    const g = crearGestoTaller('desgarro', { semilla: 7 });
    expect(g.estado.fase).toBe('colocar');
    // Soltada lejos, se queda donde cae (nada falla)
    let r = arrastre(g, TIRA_INICIAL, { u: TIRA_INICIAL.u - 0.05, v: TIRA_INICIAL.v });
    expect(r.eventos).toContain('tiraCoge');
    expect(r.eventos).toContain('tiraSuelta');
    expect(r.s.fase).toBe('colocar');
    // Sobre la rotura, encaja
    const ahora = g.estado.vista.tira;
    r = arrastre(g, ahora, CENTRO_DESGARRO);
    expect(r.eventos).toContain('tiraPosa');
    expect(r.s.fase).toBe('pincelar');
    expect(r.s.vista.puesta).toBe(true);
    expect(r.s.progreso).toBeCloseTo(0.3, 5);
    // Una pasada de punta a punta con el pincel
    r = arrastre(g, enTira(0), enTira(1), { pasos: 30 });
    expect(r.eventos.filter((e) => e.startsWith('engrudo:'))).toHaveLength(6);
    expect(r.eventos).toContain('engrudado');
    expect(r.s.fase).toBe('asentar');
    // Y el dedo, a lo largo
    r = arrastre(g, enTira(1), enTira(0), { pasos: 30 });
    expect(r.eventos).toContain('asentado');
    expect(r.s.hecho).toBe(true);
    expect(r.s.mimo).toBe(2);
    expect(r.s.vista.asentada).toBe(1);
  });
  it('la tira un poco torcida o con engrudo de más: «se podía mejorar»', () => {
    const torcida = crearGestoTaller('desgarro', { semilla: 7 });
    arrastre(torcida, TIRA_INICIAL, { u: CENTRO_DESGARRO.u, v: CENTRO_DESGARRO.v + 0.03 / D2 });
    expect(torcida.estado.fase).toBe('pincelar');
    arrastre(torcida, enTira(0), enTira(1), { pasos: 30 });
    expect(arrastre(torcida, enTira(0), enTira(1), { pasos: 30 }).s.mimo).toBe(1);
    const cargada = crearGestoTaller('desgarro', { semilla: 7 });
    arrastre(cargada, TIRA_INICIAL, CENTRO_DESGARRO);
    // Un tramo a vueltas, una y otra vez: sobra engrudo
    for (let k = 0; k < 4; k += 1) arrastre(cargada, enTira(0.02), enTira(0.16), { pasos: 8 });
    let s = arrastre(cargada, enTira(0), enTira(1), { pasos: 30 }).s;
    expect(s.fase).toBe('asentar');
    s = arrastre(cargada, enTira(0), enTira(1), { pasos: 30 }).s;
    expect(s.hecho).toBe(true);
    expect(s.mimo).toBe(1);
  });
  it('la tira, de cerca: sus puntas también cuentan y lejos de ella no', () => {
    expect(sobreDesgarro(enTira(0).u, enTira(0).v).s).toBeCloseTo(0.01, 2);
    expect(sobreDesgarro(enTira(1).u, enTira(1).v).s).toBeCloseTo(0.99, 2);
    expect(Math.abs(sobreDesgarro(enTira(0.5, 0.01).u, enTira(0.5, 0.01).v).d)).toBeCloseTo(0.01, 4);
  });

  /** Pasar la aguja por el agujero `k`, llegando y saliendo por fuera del pliegue (sin rozar los demás). */
  function puntada(g, k, t0) {
    const fuera = { u: COSIDO.u + 0.12, v: COSIDO.v[k] };
    let t = t0;
    let s = g.abajo({ ...fuera, t });
    const eventos = [...s.eventos];
    for (const p of [{ u: COSIDO.u + 0.05, v: COSIDO.v[k] }, { u: COSIDO.u, v: COSIDO.v[k] }, { u: COSIDO.u - 0.03, v: COSIDO.v[k] }]) {
      t += 20;
      s = g.mover({ ...p, t });
      eventos.push(...s.eventos);
    }
    g.arriba();
    return { s, t, eventos };
  }
  it('el cuadernillo: la aguja por los cinco agujeros en orden y tirar del hilo', () => {
    const g = crearGestoTaller('coser', { semilla: 3 });
    let t = 0;
    const eventos = [];
    for (const k of [0, 1, 2, 3, 4]) {
      const r = puntada(g, k, t);
      t = r.t;
      eventos.push(...r.eventos);
    }
    expect(eventos.filter((e) => e.startsWith('puntada:'))).toEqual(['puntada:1', 'puntada:2', 'puntada:3', 'puntada:4', 'puntada:5']);
    expect(eventos).toContain('cosido');
    expect(g.estado.fase).toBe('tirar');
    expect(g.estado.hecho).toBe(false);
    // Tirar del hilo (seguir arrastrando tras el último agujero ya cuenta): cada cuarto, la cuerda más tensa; al final, tensa
    const r = arrastre(g, { u: 0.6, v: 0.8 }, { u: 0.6 + 0.07 / W2, v: 0.8 }, { t0: t });
    expect([...eventos, ...r.eventos].filter((e) => e.startsWith('tira:'))).toEqual(['tira:1', 'tira:2', 'tira:3']);
    expect(r.eventos).toContain('tensado');
    expect(r.s.hecho).toBe(true);
    expect(r.s.mimo).toBe(2);
    // De abajo arriba también es en orden
    const h = crearGestoTaller('coser', { semilla: 3 });
    for (const k of [4, 3, 2, 1, 0]) t = puntada(h, k, t).t;
    expect(arrastre(h, { u: 0.6, v: 0.5 }, { u: 0.6, v: 0.5 + 0.07 / D2 }).s.mimo).toBe(2);
  });
  it('saltándose agujeros, la costura queda floja: «se podía mejorar» (con un salto, aún bien)', () => {
    const g = crearGestoTaller('coser', { semilla: 3 });
    let t = 0;
    for (const k of [0, 2, 4, 1, 3]) t = puntada(g, k, t).t;
    expect(arrastre(g, { u: 0.6, v: 0.8 }, { u: 0.6 + 0.07 / W2, v: 0.8 }).s.mimo).toBe(1);
    const h = crearGestoTaller('coser', { semilla: 3 });
    for (const k of [0, 1, 3, 4, 2]) t = puntada(h, k, t).t;
    expect(arrastre(h, { u: 0.6, v: 0.8 }, { u: 0.6 + 0.07 / W2, v: 0.8 }).s.mimo).toBe(1);
    const u = crearGestoTaller('coser', { semilla: 3 });
    for (const k of [1, 2, 3, 4, 0]) t = puntada(u, k, t).t;
    expect(arrastre(u, { u: 0.6, v: 0.8 }, { u: 0.6 + 0.07 / W2, v: 0.8 }).s.mimo).toBe(2);
  });

  /** Doblar la piel de una esquina: desde la punta hacia dentro, en diagonal (o torcida `giro` rad). */
  function doblar(g, c, { giro = 0, largo = 0.05, t0 = 0 } = {}) {
    const W = LIBRO_TALLER.ancho;
    const D = LIBRO_TALLER.hondo;
    const [cu, cv] = ESQUINAS_TAPA[c];
    const de = { u: cu - (cu ? 0.03 : -0.03), v: cv - (cv ? 0.03 : -0.03) };
    const bis = [(0.5 - cu) * W, (0.5 - cv) * D];
    const n = Math.hypot(...bis);
    const [x, y] = [bis[0] / n, bis[1] / n];
    const [rx, ry] = [x * Math.cos(giro) - y * Math.sin(giro), x * Math.sin(giro) + y * Math.cos(giro)];
    return arrastre(g, de, { u: de.u + (rx * largo) / W, v: de.v + (ry * largo) / D }, { t0 });
  }
  const conDos = [...Array(40).keys()].find((k) => esquinasDe(k).length === 2);
  const conUna = [...Array(40).keys()].find((k) => esquinasDe(k).length === 1);
  it('las esquinas: una o las dos, según el libro; la piel se dobla en diagonal desde la punta', () => {
    expect(conDos).toBeDefined();
    expect(conUna).toBeDefined();
    expect(esquinasDe(conDos)).toEqual(['arriba', 'abajo']);
    const g = crearGestoTaller('esquinas', { semilla: conDos });
    let r = doblar(g, 'arriba');
    expect(r.eventos).toContain('piel');
    expect(r.eventos).toContain('esquina:1');
    expect(r.s.hecho).toBe(false);
    expect(r.s.progreso).toBeCloseTo(0.5, 5);
    // Soltar a medias no pierde lo doblado
    r = doblar(g, 'abajo', { largo: 0.02 });
    const media = r.s.vista.esquinas.find((e) => e.c === 'abajo').piel;
    expect(media).toBeGreaterThan(0.3);
    expect(media).toBeLessThan(1);
    r = doblar(g, 'abajo');
    expect(r.eventos).toContain('esquina:2');
    expect(r.s.hecho).toBe(true);
    expect(r.s.mimo).toBe(2);
  });
  it('doblada torcida (lejos de la diagonal), «se podía mejorar»; un poco, aún bien', () => {
    const g = crearGestoTaller('esquinas', { semilla: conUna });
    const c = esquinasDe(conUna)[0];
    expect(doblar(g, c, { giro: 0.7, largo: 0.09 }).s).toMatchObject({ hecho: true, mimo: 1 });
    const h = crearGestoTaller('esquinas', { semilla: conUna });
    expect(doblar(h, c, { giro: 0.2 }).s).toMatchObject({ hecho: true, mimo: 2 });
  });
  it('con movimiento reducido o teclado, los tres de una vez y bien', () => {
    for (const tipo of ['desgarro', 'coser', 'esquinas']) {
      const s = crearGestoTaller(tipo, { semilla: 5 }).completar();
      expect(s, tipo).toMatchObject({ hecho: true, mimo: 2, progreso: 1 });
    }
    expect(crearGestoTaller('desgarro').completar().eventos).toContain('asentado');
    expect(crearGestoTaller('coser').completar().vista.tension).toBe(1);
  });
  it('lo que se ve: cada daño nuevo, solo si el libro lo trae; hecho, las esquinas con su piel', () => {
    const e = { n: 4, libro: 2, danos: ['desgarro', 'cuadernillo', 'esquinas'] };
    const ini = vistasIniciales(e);
    expect(ini.desgarro).toMatchObject({ puesta: false, fase: 'colocar', asentada: 0 });
    expect(ini.coser.puntadas).toEqual([false, false, false, false, false]);
    expect(ini.esquinas.esquinas.every((x) => x.piel === 0)).toBe(true);
    const sin = vistasIniciales({ n: 4, libro: 2, danos: ['polvo'] });
    expect([sin.desgarro, sin.coser, sin.esquinas]).toEqual([null, null, null]);
    const fin = vistasHechas(e);
    expect(fin.esquinas.esquinas.every((x) => x.piel === 1)).toBe(true);
    expect([fin.desgarro, fin.coser]).toEqual([null, null]);
    for (const d of ['desgarro', 'cuadernillo', 'esquinas']) expect(DANO[d].nombre && DANO[d].objeto && DANO[d].orden && DANO[d].ayuda && DANO[d].atajo && DANO[d].bien && DANO[d].mejor).toBeTruthy();
  });
});

describe('1.228: los hallazgos', () => {
  it('doce, con su dibujo de 12 × 12 y lo que cuentan', () => {
    expect(HALLAZGOS).toHaveLength(12);
    expect(new Set(HALLAZGOS.map((h) => h.id)).size).toBe(12);
    expect(HALLAZGOS.map((h) => h.nombre)).toEqual([
      'Una flor prensada',
      'Un billete de tranvía',
      'Una postal del puerto',
      'Una carta sin abrir',
      'Una foto en sepia',
      'Una entrada de teatro',
      'Un trébol de cuatro hojas',
      'Un sello antiguo',
      'Un marcapáginas de cuero',
      'Una hoja de otoño',
      'Una receta escrita a mano',
      'Un mapa dibujado',
    ]);
    for (const h of HALLAZGOS) {
      expect(h.dice.length).toBeGreaterThan(10);
      const ic = iconoHallazgo(h.id);
      expect(ic, h.id).toBeTruthy();
      expect(ic.filas).toHaveLength(12);
      for (const f of ic.filas) {
        expect(f, h.id).toHaveLength(12);
        for (const ch of f) expect(ch === '.' || Boolean(ic.paleta[ch]), `${h.id}: ${ch}`).toBe(true);
      }
    }
    expect(hallazgoDe(3)).toMatchObject({ k: 3, id: 'carta' });
    expect([hallazgoDe(12), hallazgoDe(null), hallazgoDe(undefined)]).toEqual([null, null, null]);
  });
});
