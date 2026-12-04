// 1.204 · La casa crece (docs/qa/casa-crece.md): la terracita y la galería en la escena 3D de tu cuarto (interior3d.js). Francisco
// eligió «Toda la casa a la vista»: las salas están pegadas al cuarto, en la misma escena, y se va andando de una a otra. Aquí va
// solo su dibujo fijo (paredes, molduras, barandilla, toldo, guirnalda y los pasos de la pared), como cajas que interior3d.js
// junta en una sola malla con `pushBox`: no cuesta llamadas de dibujo. Los muebles de las salas los pone interior3d.js, como los
// del cuarto. Coordenadas de la escena: x a lo ancho, z hacia delante (la y del piso), y la altura; las cajas de `pushBox` son
// [x0, z0, alto0, x1, z1, alto1].
import { GRUESO, SALAS, huecoEn, salasDe } from '../edificio/salas';
import { medidas, origenSala } from '../edificio/room';

/** Hasta dónde llega cada paso (en celdas): el arco de la galería y la puerta de cristal de la terracita. */
export const ALTO_PASO = Object.freeze({ der: 2.8, frente: 2.5 });

/** El color de las paredes de cada sala (las de la galería, verde botella; la terracita, la fachada encalada). */
export const PARED_SALA = Object.freeze({ galeria: [72, 118, 90], terraza: [222, 204, 176] });

const ORO = [206, 168, 86];
const ORO_OSCURO = [150, 116, 52];
const ZOCALO = [46, 82, 62];
const ALFOMBRA = [150, 36, 42];
const FORJA = [46, 42, 48];
const PIEDRA = [176, 160, 140];
const MARCO = [228, 222, 208];
const CRISTAL = [168, 204, 214];
const LONA = [[232, 222, 196], [70, 112, 92]];
const BOMBILLA = [255, 214, 140];
const MADERA = [136, 100, 72];

/** Los escalones del arco de la galería, de abajo arriba: lo que entra cada uno desde los lados del hueco (en celdas). */
const ESCALONES_ARCO = [0.36, 0.2, 0.09];
const ALTO_ESCALON = 0.13;

/**
 * Los trozos de una pared de tu cuarto con su paso, para la lámina pintada de la pared (wallPlates, en materials.js): a los lados
 * del hueco, encima (el dintel) y, en la del arco, sus escalones. [s0, s1, alto0, alto1], como wallSegments.
 */
export function segmentosConPaso(largo, alto, hueco, pared) {
  if (!hueco) return [[0, largo, 0, alto]];
  const h = ALTO_PASO[pared];
  const out = [[0, hueco.a0, 0, alto], [hueco.a1, largo, 0, alto], [hueco.a0, hueco.a1, h, alto]];
  if (pared === 'der') {
    for (const [k, ancho] of ESCALONES_ARCO.entries()) {
      const z0 = h - (k + 1) * ALTO_ESCALON;
      const z1 = h - k * ALTO_ESCALON;
      out.push([hueco.a0, hueco.a0 + ancho, z0, z1], [hueco.a1 - ancho, hueco.a1, z0, z1]);
    }
  }
  return out.filter(([s0, s1]) => s1 - s0 > 1e-6);
}

/** Los tramos [s0, s1] de una pared de `largo` sin el hueco del paso (`hueco`: { a0, a1 } o null). */
export const tramosSin = (largo, hueco) => (hueco ? [[0, hueco.a0], [hueco.a1, largo]].filter(([a, b]) => b - a > 1e-6) : [[0, largo]]);

/** El suelo de cada sala que tiene la casa, en la escena: [{ id, x0, z0, w, d, suelo }]. */
export function suelosDeSalas(room) {
  return salasDe(room).map((id) => {
    const o = origenSala(room, id);
    const s = SALAS[id];
    return { id, x0: o.x, z0: o.z, w: s.w, d: s.d, suelo: s.suelo };
  });
}

/**
 * Por dónde se anda en la casa, además de tu cuarto: cada sala (sin pegarse a sus paredes) y su paso, que cruza la pared.
 * [{ x0, z0, x1, z1 }], en celdas de la escena. `margen`: lo que se separa de las paredes en tu cuarto; `dentro`, en las salas.
 */
export function zonasDeAndar(room, margen = 0.9, dentro = margen) {
  const M = medidas({ tam: room?.tam });
  const out = [];
  for (const s of suelosDeSalas(room)) {
    out.push({ x0: s.x0 + dentro, z0: s.z0 + dentro, x1: s.x0 + s.w - dentro, z1: s.z0 + s.d - dentro });
    const h = huecoEn(room, SALAS[s.id].pared);
    // El paso, un poco más estrecho que el hueco (no se roza el marco) y de un lado al otro de la pared
    if (SALAS[s.id].pared === 'der') out.push({ x0: M.w - margen - 0.05, z0: h.a0 + 0.3, x1: M.w + GRUESO + dentro + 0.05, z1: h.a1 - 0.3 });
    else out.push({ x0: h.a0 + 0.3, z0: M.d - margen - 0.05, x1: h.a1 - 0.3, z1: M.d + GRUESO + dentro + 0.05 });
  }
  return out;
}

/** La sala donde cae el punto (x, z) de la escena, o null (tu cuarto o fuera). */
export function salaEn(room, x, z) {
  return suelosDeSalas(room).find((s) => x >= s.x0 && x <= s.x0 + s.w && z >= s.z0 && z <= s.z0 + s.d) ?? null;
}

/**
 * Lo que rodea a los pasos en tu cuarto: el dintel, el arco escalonado de la galería con su moldura dorada y la puerta de
 * cristal de la terracita con sus dos hojas abiertas contra la fachada. `paredDe(p)`: la malla de esa pared; `fuera`: la de las
 * salas (las hojas abiertas caen en la terracita).
 */
export function pintarPasos({ room, M, pushBox, linear, wallColor, paredDe, fuera }) {
  const muro = linear(wallColor);
  const madera = linear(MADERA);
  const der = huecoEn(room, 'der');
  if (der) {
    const { a0, a1 } = der;
    const h = ALTO_PASO.der;
    const p = paredDe('der');
    pushBox(p, [M.w, a0, h, M.w + GRUESO, a1, M.wallH], muro);
    // El umbral, de tablas como el suelo: sin él, entre los dos suelos se vería el cielo
    pushBox(p, [M.w - 0.01, a0, -0.02, M.w + GRUESO + 0.01, a1, 0.005], linear([120, 86, 58]));
    // El arco: tres escalones en cada esquina de arriba, como los de un arco de medio punto en píxeles
    for (const [k, ancho] of ESCALONES_ARCO.entries()) {
      const z0 = h - (k + 1) * ALTO_ESCALON;
      const z1 = h - k * ALTO_ESCALON;
      pushBox(p, [M.w, a0, z0, M.w + GRUESO, a0 + ancho, z1], muro);
      pushBox(p, [M.w, a1 - ancho, z0, M.w + GRUESO, a1, z1], muro);
    }
    // En tu cuarto, un marco de madera como el rodapié; del lado de la galería, la moldura dorada
    pushBox(p, [M.w - 0.04, a0 - 0.08, 0, M.w, a0, h], madera);
    pushBox(p, [M.w - 0.04, a1, 0, M.w, a1 + 0.08, h], madera);
    pushBox(p, [M.w - 0.04, a0 - 0.08, h, M.w, a1 + 0.08, h + 0.08], madera);
    const oro = linear(ORO);
    pushBox(fuera, [M.w + GRUESO, a0 - 0.1, 0, M.w + GRUESO + 0.04, a0, h], oro);
    pushBox(fuera, [M.w + GRUESO, a1, 0, M.w + GRUESO + 0.04, a1 + 0.1, h], oro);
    pushBox(fuera, [M.w + GRUESO, a0 - 0.1, h, M.w + GRUESO + 0.04, a1 + 0.1, h + 0.1], oro);
  }
  const frente = huecoEn(room, 'frente');
  if (frente) {
    const { a0, a1 } = frente;
    const h = ALTO_PASO.frente;
    const p = paredDe('frente');
    const marco = linear(MARCO);
    pushBox(p, [a0, M.d, h, a1, M.d + GRUESO, M.wallH], muro);
    pushBox(p, [a0, M.d - 0.02, 0, a0 + 0.07, M.d + GRUESO + 0.02, h], marco);
    pushBox(p, [a1 - 0.07, M.d - 0.02, 0, a1, M.d + GRUESO + 0.02, h], marco);
    pushBox(p, [a0, M.d - 0.02, h - 0.07, a1, M.d + GRUESO + 0.02, h], marco);
    pushBox(p, [a0, M.d - 0.01, -0.02, a1, M.d + GRUESO + 0.01, 0.03], linear(PIEDRA));
    // Las dos hojas, abiertas del todo y pegadas a la fachada, a cada lado del hueco
    const cristal = linear(CRISTAL);
    const z = M.d + GRUESO;
    const hoja = (x0, x1) => {
      pushBox(fuera, [x0, z, 0, x0 + 0.07, z + 0.05, h - 0.08], marco);
      pushBox(fuera, [x1 - 0.07, z, 0, x1, z + 0.05, h - 0.08], marco);
      pushBox(fuera, [x0, z, 0, x1, z + 0.05, 0.4], marco);
      pushBox(fuera, [x0, z, h - 0.15, x1, z + 0.05, h - 0.08], marco);
      for (const t of [1 / 3, 2 / 3]) pushBox(fuera, [x0, z, 0.4 + t * (h - 0.55) - 0.025, x1, z + 0.05, 0.4 + t * (h - 0.55) + 0.025], marco);
      pushBox(fuera, [x0 + 0.07, z + 0.015, 0.4, x1 - 0.07, z + 0.035, h - 0.15], cristal);
    };
    const ancho = (a1 - a0) / 2;
    hoja(a0 - ancho, a0);
    hoja(a1, a1 + ancho);
  }
}

/**
 * Las salas: en `solido`, sus paredes y lo fijo de cada una (la galería, verde con zócalo, molduras doradas y su alfombra roja;
 * la terracita, sin techo, con barandilla de forja, toldo y la fachada encalada); en `luz`, las bombillas de la guirnalda, que
 * dan su propia luz. Sin techo desde arriba (Decorar), como tu cuarto. Devuelve dónde van sus luces: [[x, alto, z]].
 */
export function pintarSalas({ room, M, pushBox, linear, solido, luz, arriba = false }) {
  const H = M.wallH;
  const terraza = salasDe(room).includes('terraza');
  // La fachada encalada, por fuera de la pared de delante: se ve desde la terracita
  if (terraza) {
    const cal = linear(PARED_SALA.terraza);
    for (const [s0, s1] of tramosSin(M.w, huecoEn(room, 'frente'))) pushBox(solido, [s0, M.d + GRUESO, 0, s1, M.d + GRUESO + 0.02, H], cal);
    pushBox(solido, [-GRUESO, M.d + GRUESO, H, M.w + GRUESO, M.d + GRUESO + 0.25, H + 0.12], linear(PIEDRA));
  }
  const luces = [];
  for (const s of suelosDeSalas(room)) {
    if (s.id === 'galeria') galeria(s);
    else terracita(s);
  }
  return luces;

  function galeria({ x0, z0, w, d }) {
    const x1 = x0 + w;
    const z1 = z0 + d;
    const verde = linear(PARED_SALA.galeria);
    const zocalo = linear(ZOCALO);
    const oro = linear(ORO);
    const oroOscuro = linear(ORO_OSCURO);
    pushBox(solido, [x0 - GRUESO, z0 - GRUESO, 0, x1 + GRUESO, z0, H], verde);
    pushBox(solido, [x1, z0, 0, x1 + GRUESO, z1, H], verde);
    pushBox(solido, [x0 - GRUESO, z1, 0, x1 + GRUESO, z1 + GRUESO, H], verde);
    // 1.205 · La pared que comparte con tu cuarto, verde también de este lado (antes se veía la de tu cuarto por detrás, de otro
    // color, y lo colgado en ella asomaba): a los lados del arco, encima y en sus escalones
    const arco = huecoEn(room, 'der');
    const cara = (za, zb, y0, y1) => pushBox(solido, [x0, z0 + za, y0, x0 + 0.02, z0 + zb, y1], verde);
    for (const [a, b] of tramosSin(d, arco)) cara(a, b, 0, H);
    if (arco) {
      cara(arco.a0, arco.a1, ALTO_PASO.der, H);
      for (const [k, ancho] of ESCALONES_ARCO.entries()) {
        const y0 = ALTO_PASO.der - (k + 1) * ALTO_ESCALON;
        const y1 = ALTO_PASO.der - k * ALTO_ESCALON;
        cara(arco.a0, arco.a0 + ancho, y0, y1);
        cara(arco.a1 - ancho, arco.a1, y0, y1);
      }
    }
    if (!arriba) {
      pushBox(solido, [x0 - GRUESO, z0 - GRUESO, H, x1 + GRUESO, z1 + GRUESO, H + 0.1], linear([214, 200, 160]));
      // Las lámparas de techo, de latón, con seis velas: alumbran la galería (1.205: dos, a lo largo, en la de 9 × 9)
      const laton = linear(ORO);
      const lamparas = w >= 8 ? [x0 + w / 3, x0 + (2 * w) / 3] : [(x0 + x1) / 2];
      for (const cx of lamparas) lampara(cx, (z0 + z1) / 2, laton);
    }
    function lampara(cx, cz, laton) {
      pushBox(solido, [cx - 0.02, cz - 0.02, H - 0.7, cx + 0.02, cz + 0.02, H], laton);
      pushBox(solido, [cx - 0.5, cz - 0.03, H - 0.78, cx + 0.5, cz + 0.03, H - 0.72], laton);
      pushBox(solido, [cx - 0.03, cz - 0.5, H - 0.78, cx + 0.03, cz + 0.5, H - 0.72], laton);
      pushBox(solido, [cx - 0.12, cz - 0.12, H - 0.86, cx + 0.12, cz + 0.12, H - 0.7], linear(ORO_OSCURO));
      for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.35, 0.35], [-0.35, -0.35]]) {
        pushBox(solido, [cx + dx - 0.05, cz + dz - 0.05, H - 0.8, cx + dx + 0.05, cz + dz + 0.05, H - 0.76], laton);
        pushBox(luz, [cx + dx - 0.03, cz + dz - 0.03, H - 0.76, cx + dx + 0.03, cz + dz + 0.03, H - 0.6], linear(BOMBILLA));
      }
      luces.push([cx, H - 0.9, cz]);
    }
    // El zócalo (hasta un metro), con su listón dorado, en las cuatro paredes; en la del arco, a sus lados
    const hueco = huecoEn(room, 'der');
    const lados = [
      [x0, z0, x1, z0 + 0.04],
      [x1 - 0.04, z0, x1, z1],
      [x0, z1 - 0.04, x1, z1],
      ...tramosSin(d, hueco && { a0: hueco.a0 - 0.1, a1: hueco.a1 + 0.1 }).map(([a, b]) => [x0, z0 + a, x0 + 0.04, z0 + b]),
    ];
    for (const [a, b, c, e] of lados) {
      pushBox(solido, [a, b, 0, c, e, 1], zocalo);
      // El listón sobresale un poco por todos lados (lo que entra en la pared no se ve)
      pushBox(solido, [a - 0.02, b - 0.02, 0.96, c + 0.02, e + 0.02, 1.04], oro);
      // Cornisa dorada
      pushBox(solido, [a, b, H - 0.14, c, e, H - 0.04], oro);
      pushBox(solido, [a, b, H - 0.04, c, e, H], oroOscuro);
    }
    // Los marcos dorados de la pared: tres paneles en la del fondo de la sala, uno en cada pared corta
    const panel = (box) => {
      const [a, b, c, e, f, g] = box;
      const t = 0.05;
      if (c - a < e - b) {
        pushBox(solido, [a, b, f, c, e, f + t], oro);
        pushBox(solido, [a, b, g - t, c, e, g], oro);
        pushBox(solido, [a, b, f, c, b + t, g], oro);
        pushBox(solido, [a, e - t, f, c, e, g], oro);
      } else {
        pushBox(solido, [a, b, f, c, e, f + t], oro);
        pushBox(solido, [a, b, g - t, c, e, g], oro);
        pushBox(solido, [a, b, f, a + t, e, g], oro);
        pushBox(solido, [c - t, b, f, c, e, g], oro);
      }
    };
    const tercio = d / 3;
    for (let k = 0; k < 3; k += 1) panel([x1 - 0.03, z0 + k * tercio + 0.35, x1, z0 + (k + 1) * tercio - 0.35, 1.45, 3.4]);
    // En las paredes cortas, uno; si son largas (1.205), dos
    const partes = w >= 8 ? 2 : 1;
    for (let k = 0; k < partes; k += 1) {
      const a = x0 + (k * w) / partes + 0.5;
      const b = x0 + ((k + 1) * w) / partes - 0.5;
      panel([a, z0, b, z0 + 0.03, 1.45, 3.4]);
      panel([a, z1 - 0.03, b, z1, 1.45, 3.4]);
    }
    // Y en la del arco, a cada lado si hay sitio
    for (const [a, b] of tramosSin(d, arco)) if (b - a >= 2) panel([x0 + 0.02, z0 + a + 0.35, x0 + 0.05, z0 + b - 0.35, 1.45, 3.4]);
    // La alfombra roja, del arco hacia el fondo (1.205; antes, a lo largo de la sala), con su orla dorada
    const [ca, cb] = arco ? [arco.a0, arco.a1] : [d / 2 - 1, d / 2 + 1];
    pushBox(solido, [x0 + 0.02, z0 + ca + 0.12, 0, x1 - 0.42, z0 + cb - 0.12, 0.012], oroOscuro);
    pushBox(solido, [x0 + 0.02, z0 + ca + 0.2, 0, x1 - 0.5, z0 + cb - 0.2, 0.016], linear(ALFOMBRA));
  }

  function terracita({ x0, z0, w, d }) {
    const x1 = x0 + w;
    const z1 = z0 + d;
    const forja = linear(FORJA);
    const piedra = linear(PIEDRA);
    // La barandilla: bordillo de piedra, dos pasamanos y barrotes; en cada tramo de una celda, un cuadrado de forja en medio
    const lados = [
      { a: [x0 - 0.12, z0, x0, z1 + 0.12], largo: d, punto: (t) => [x0 - 0.06, z0 + t] },
      { a: [x1, z0, x1 + 0.12, z1 + 0.12], largo: d, punto: (t) => [x1 + 0.06, z0 + t] },
      { a: [x0 - 0.12, z1, x1 + 0.12, z1 + 0.12], largo: w, punto: (t) => [x0 + t, z1 + 0.06] },
    ];
    for (const { a, largo, punto } of lados) {
      const [ax, az, bx, bz] = a;
      pushBox(solido, [ax, az, 0, bx, bz, 0.16], piedra);
      pushBox(solido, [ax + 0.02, az, 0.16, bx - 0.02, bz, 0.2], forja);
      pushBox(solido, [ax, az, 1.02, bx, bz, 1.1], forja);
      pushBox(solido, [ax + 0.03, az, 0.6, bx - 0.03, bz, 0.63], forja);
      for (let t = 0.125; t < largo; t += 0.25) {
        const [px, pz] = punto(t);
        pushBox(solido, [px - 0.015, pz - 0.015, 0.2, px + 0.015, pz + 0.015, 1.02], forja);
      }
      for (let t = 0.5; t < largo; t += 1) {
        const [px, pz] = punto(t);
        const r = 0.12;
        pushBox(solido, [px - r, pz - r, 0.7, px + r, pz + r, 0.73], forja);
        pushBox(solido, [px - r, pz - r, 0.92, px + r, pz + r, 0.95], forja);
      }
    }
    // El toldo de rayas, del dintel hacia fuera y bajando, en cuatro escalones; y su faldón ondulado
    const alto = 3.15;
    const vuelo = 1.4;
    pushBox(solido, [x0, z0, alto, x1, z0 + 0.08, alto + 0.08], forja);
    const raya = 0.5;
    for (let k = 0; k < 4; k += 1) {
      const zA = z0 + (k * vuelo) / 4;
      const zB = z0 + ((k + 1) * vuelo) / 4;
      const h = alto - k * 0.1;
      for (let x = x0, n = 0; x < x1 - 1e-6; x += raya, n += 1) pushBox(solido, [x, zA, h - 0.04, Math.min(x1, x + raya), zB, h], linear(LONA[n % 2]));
    }
    const fin = z0 + vuelo;
    for (let x = x0, n = 0; x < x1 - 1e-6; x += raya / 2, n += 1) pushBox(solido, [x, fin - 0.03, alto - 0.3 - (n % 2 ? 0 : 0.08) - 0.12, Math.min(x1, x + raya / 2), fin, alto - 0.3], linear(LONA[Math.floor(n / 2) % 2]));
    // La guirnalda: dos postes de forja en las esquinas de fuera y tres cables con bombillas, que cuelgan un poco
    const poste = 2.85;
    pushBox(solido, [x0 - 0.1, z1 + 0.02, 1.1, x0 - 0.02, z1 + 0.1, poste], forja);
    pushBox(solido, [x1 + 0.02, z1 + 0.02, 1.1, x1 + 0.1, z1 + 0.1, poste], forja);
    const cable = (a, b, n) => {
      const pts = Array.from({ length: n + 1 }, (_, k) => {
        const t = k / n;
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - 0.35 * 4 * t * (1 - t)];
      });
      for (let k = 0; k < n; k += 1) {
        const [p, q] = [pts[k], pts[k + 1]];
        const zc = (p[2] + q[2]) / 2;
        pushBox(solido, [Math.min(p[0], q[0]) - 0.01, Math.min(p[1], q[1]) - 0.01, zc - 0.01, Math.max(p[0], q[0]) + 0.01, Math.max(p[1], q[1]) + 0.01, zc + 0.01], forja);
        if (k % 2 === 1) pushBox(luz, [q[0] - 0.045, q[1] - 0.045, q[2] - 0.14, q[0] + 0.045, q[1] + 0.045, q[2] - 0.05], linear(BOMBILLA));
      }
    };
    const arriba0 = alto - 0.05;
    cable([x0 - 0.06, z1 + 0.06, poste], [x1 + 0.06, z1 + 0.06, poste], 20);
    luces.push([(x0 + x1) / 2, 2.4, (z0 + z1) / 2]);
    cable([x0 + 0.05, z0 + 0.05, arriba0], [x0 - 0.06, z1 + 0.06, poste], 12);
    cable([x1 - 0.05, z0 + 0.05, arriba0], [x1 + 0.06, z1 + 0.06, poste], 12);
  }
}
