// Lo común de las variantes de la estantería y de la mesita (variantesLectura.js y variantesMundos.js): las cajas, los colores y el
// cuerpo de siempre de la estantería, con las baldas a la altura de las de hoy (materials.js, BOARDS).

export const B = (x0, y0, z0, x1, y1, z1, c, extra = {}) => ({ b: [x0, y0, z0, x1, y1, z1], c, ...extra });
export const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
export const mezcla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
export const hash = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const P = { grain: 0 };
export const G = { glow: true };

export const LATON = [196, 156, 76];
export const DORADO = [222, 180, 86];
export const HIERRO = [52, 48, 54];
export const MARMOL = [232, 228, 220];
export const PLOMO = [44, 42, 50];
export const CREMA = [240, 230, 208];
export const LOMOS = [[150, 66, 52], [72, 96, 120], [118, 136, 100], [204, 158, 70], [96, 70, 98], [184, 98, 70], [226, 208, 172]];
export const PIELES = [[96, 46, 38], [44, 66, 56], [122, 82, 46], [52, 56, 84], [84, 40, 54], [150, 112, 64]];

// ── Lo común de las estanterías ──────────────────────────────────────────────────────────────────────────────────────────────

/** Las alturas de las baldas (las de materials.js, BOARDS) y el alto del cuerpo con libros. */
export const BALDAS = [0, 1.1, 2.2, 3.26];
export const CUERPO = 3.4;

/** El cuerpo de siempre: fondo, laterales y cuatro tablones con su canto claro. `fondo`: el color de detrás de los libros. */
export function cuerpo(T, { fondo = shade(T, 0.5), canto = shade(T, 1.16) } = {}) {
  const out = [B(0, 0, 0, 2, 0.14, CUERPO, fondo), B(0, 0, 0, 0.14, 1, CUERPO, T), B(1.86, 0, 0, 2, 1, CUERPO, T)];
  for (const z of BALDAS) {
    out.push(B(0.14, 0.14, z, 1.86, 1, z + 0.14, shade(T, 0.94)));
    out.push(B(0.14, 1, z + 0.02, 1.86, 1.02, z + 0.12, canto), B(0.14, 1.02, z + 0.1, 1.86, 1.03, z + 0.12, shade(canto, 1.12), P));
  }
  return out;
}

/** Libros de relleno: en el almacén, en la balda de Decorar y en las salas; en tu cuarto se quitan. */
export function relleno(semilla) {
  const out = [];
  let k = semilla * 40;
  for (const z of [0.14, 1.24, 2.34]) {
    let x = 0.2;
    while (x < 1.74) {
      const t = 0.11 + hash(k, 7) * 0.1;
      const h = 0.58 + hash(k, 8) * 0.28;
      if (x + t > 1.82) break;
      const c = LOMOS[Math.floor(hash(k, 4) * LOMOS.length)];
      out.push(B(x, 0.28, z, x + t - 0.02, 0.88, z + h, c, { adorno: true }));
      out.push(B(x + 0.01, 0.88, z + h * 0.7, x + t - 0.03, 0.885, z + h * 0.76, DORADO, { grain: 0, adorno: true }));
      x += t;
      k += 1;
    }
  }
  return out;
}
