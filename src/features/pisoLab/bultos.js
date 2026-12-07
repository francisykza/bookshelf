// 1.220 · Los paquetes que van dentro de la caja grande (docs/qa/caja-grande.md; Francisco, 7-12-2026: «que cuando tengas varios
// paquetes la caja que te espera sea más grande y puedas abrirlos mas rapido»). Cada clase con su envoltorio, para distinguirlos:
// `seda` (la pieza de Olmo, con su lacre), `regalo` (papel verde y lazo dorado), `rollo` (una pared) y `carton` (un pedido).
// Cajas en coordenadas de la app (x, y hacia quien mira, z arriba), centradas en (0, 0) y apoyadas en z = 0. Sin Three.

const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
const N = { grain: 0 };
const VERDE = [79, 122, 74];
const LUNAR = [169, 199, 154];
const ORO = [214, 170, 60];
const ORO_LUZ = [245, 220, 140];
const SEDA = [244, 238, 226];
const SEDA_OSC = [218, 208, 190];
const CORDEL = [150, 98, 46];
const LACRE = [170, 50, 42];
const NOCHE = [62, 74, 112];
const CARTON = [190, 140, 86];
const PAPEL = [239, 230, 210];

/** Cuántos se ven a la vez dentro; si hay más, van entrando al sacar otros. */
export const BULTOS_A_LA_VISTA = 6;
/** Cuánto crece la caja (veces la de siempre) según los paquetes que lleva. */
export const escalaDeCaja = (n) => (n >= 5 ? 2.05 : n >= 3 ? 1.7 : 1.35);
/** La clase de envoltorio de un paquete. */
export const claseDeBulto = (p) => (p.tipo === 'pared' ? 'rollo' : p.tipo === 'pedido' ? 'carton' : p.tipo === 'regalo' || p.tipo === 'obra' || p.tipo === 'premio' ? 'regalo' : 'seda');
/** Los huecos dentro de una caja de `ancho` × `fondo`: centro y tamaño de cada uno, en dos filas como mucho. */
export function huecosDeCaja(n, ancho, fondo) {
  const filas = n >= 3 ? 2 : 1;
  const columnas = n >= 5 ? 3 : 2;
  const w = ancho / columnas;
  const d = fondo / filas;
  return Array.from({ length: filas * columnas }, (_, i) => ({ x: -ancho / 2 + w * ((i % columnas) + 0.5), y: -fondo / 2 + d * (Math.floor(i / columnas) + 0.5), w: w * 0.88, d: d * 0.86 }));
}

/** El paquete de una clase, de w × d × h. */
export function bultoDe(clase, w, d, h) {
  const x = w / 2;
  const y = d / 2;
  const u = Math.min(w, d);
  if (clase === 'regalo') {
    const out = [B(-x, -y, 0, x, y, h, VERDE)];
    for (let a = 0.02; a < w - 0.015; a += 0.04) for (let b = 0.02; b < d - 0.015; b += 0.04) out.push(B(-x + a, -y + b, h, -x + a + 0.01, -y + b + 0.01, h + 0.001, LUNAR, N));
    const c = u * 0.07;
    const l = u * 0.28;
    return [
      ...out,
      B(-c, -y - 0.002, 0, c, y + 0.002, h + 0.003, ORO, N),
      B(-x - 0.002, -c, 0, x + 0.002, c, h + 0.003, ORO, N),
      B(-l, -c * 1.3, h + 0.003, -c, c * 1.3, h + l * 0.5, ORO, N),
      B(c, -c * 1.3, h + 0.003, l, c * 1.3, h + l * 0.5, ORO, N),
      B(-l, -c * 1.3, h + l * 0.44, -l * 0.5, c * 1.3, h + l * 0.54, ORO_LUZ, N),
      B(l * 0.5, -c * 1.3, h + l * 0.44, l, c * 1.3, h + l * 0.54, ORO_LUZ, N),
      B(-c * 1.1, -c * 1.1, h + 0.003, c * 1.1, c * 1.1, h + l * 0.4, ORO_LUZ, N),
    ];
  }
  if (clase === 'rollo') {
    const r = Math.min(y, h / 2) * 0.9;
    const estrella = (k, i) => B(-x + w * k, (i % 2 ? 0.3 : -0.5) * r, r * 2, -x + w * k + 0.012, (i % 2 ? 0.3 : -0.5) * r + 0.012, r * 2 + 0.0015, ORO_LUZ, N);
    return [B(-x, -r * 0.65, 0, x, r * 0.65, r * 2, NOCHE), B(-x, -r, r * 0.35, x, r, r * 1.65, NOCHE), ...[0.12, 0.32, 0.64, 0.84].map(estrella), B(-w * 0.05, -r - 0.002, r * 0.3, w * 0.05, r + 0.002, r * 2 + 0.003, ORO, N)];
  }
  if (clase === 'carton') return [B(-x, -y, 0, x, y, h, CARTON), B(-x - 0.001, -d * 0.1, h * 0.5, x + 0.001, d * 0.1, h + 0.002, CORDEL, N), B(-x + w * 0.1, y * 0.35, h, x - w * 0.45, y * 0.85, h + 0.002, PAPEL, N)];
  const s = u * 0.14;
  return [
    B(-x, -y, 0, x, y, h * 0.85, SEDA),
    B(-x + w * 0.12, -y - 0.001, 0, -x + w * 0.2, y + 0.001, h * 0.85 + 0.002, SEDA_OSC),
    B(-0.004, -y - 0.002, 0, 0.004, y + 0.002, h * 0.85 + 0.004, CORDEL, N),
    B(-x - 0.002, -0.004, 0, x + 0.002, 0.004, h * 0.85 + 0.004, CORDEL, N),
    B(-s, -s, h * 0.85 + 0.004, s, s, h * 0.85 + 0.014, LACRE, N),
  ];
}
