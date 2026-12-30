// Detalles arquitectónicos compartidos entre el dibujo isométrico y la calle 3D.
import { hash, rgb } from '../../minigames/libreria-puerto/raster';

const marino = [12, 49, 61],
  marfil = [255, 219, 167],
  oro = [245, 176, 76],
  bronce = [127, 73, 42];
const flores = {
  primavera: [
    [238, 77, 132],
    [255, 179, 164],
    [64, 129, 67],
  ],
  verano: [
    [255, 180, 25],
    [255, 241, 165],
    [29, 120, 76],
  ],
  otono: [
    [208, 69, 32],
    [245, 145, 32],
    [143, 68, 33],
  ],
  invierno: [
    [189, 33, 56],
    [214, 241, 250],
    [18, 87, 73],
  ],
};

// El cristal ocupa una sola cara, incluso con las baldas y el lector.
export function interior(x, z, w, h, on) {
  const estilo = Math.floor(hash(x, z) * 5);
  return (cara, a, b) => {
    if (cara !== 'front') return;
    const u = (a - x) / w,
      v = (b - z) / h;
    if (v < 0.06 || v > 0.94 || u < 0.06 || u > 0.94 || Math.abs(v - 0.74) < 0.026) return rgb(47, 32, 31);
    if (!on) return rgb(18, 44, 55);
    if (estilo === 0 && v < 0.73) {
      if (v % 0.22 < 0.045) return rgb(79, 44, 30);
      if (u % 0.13 < 0.08 && v % 0.22 < 0.16) return rgb(164, 76 + Math.floor(hash(Math.floor(u * 8), Math.floor(v * 4)) * 80), 40);
    }
    if (estilo === 1) {
      if (Math.hypot(u - 0.4, v - 0.5) < 0.136 || (v < 0.39 && u > 0.25 && u < 0.53) || (u > 0.52 && u < 0.82 && v > 0.19 && v < 0.3 + (u - 0.52) * 0.44))
        return rgb(62, 34, 32);
    }
    if (estilo === 2) {
      if (v < 0.39 && Math.abs(u - 0.5) < 0.045) return rgb(82, 51, 26);
      if (v > 0.35 && v < 0.59 && Math.abs(u - 0.5) < 0.35 - v * 0.32) return rgb(255, 244, 183);
    }
    return rgb(255, Math.round(158 + v * 54), Math.round(63 + v * 69));
  };
}

export function ornamentos(r, td, estacion, glow) {
  const bloque = (x, y, z, w, d, h, c, brilla = false) => {
    if (brilla) r.setId(glow);
    r.box(x, td + y, z, x + w, td + y + d, z + h, c, { grain: 0, step: 0.05 });
    if (brilla) r.setId(0);
  };
  // Pórtico con jambas estriadas y puertas de cristal en abanico.
  for (const x of [1.32, 3.55, 6.35, 8.52]) {
    bloque(x, 0.31, 0.05, 0.14, 0.12, 2.32, marino);
    bloque(x + 0.04, 0.44, 0.12, 0.05, 0.04, 2.11, oro, true);
  }
  for (let i = 0; i < 5; i++) {
    bloque(3.64 + i * 0.67, 0.38, 0.06, 0.053, 0.04, 1.93, bronce);
  }
  for (const lado of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      bloque(4.95 + lado * (0.14 + j * 0.13), 0.42, 1.06 + j * 0.12, 0.13, 0.04, 0.13, bronce);
    }
    bloque(4.97 + lado * 0.12, 0.44, 0.63, 0.055, 0.05, 0.41, oro, true);
  }
  for (let j = 0; j < 16; j++) bloque(2.6 + j * 0.3, 1.98, 2.1, 0.297, 0.035, 0.23, j % 2 ? [149, 29, 44] : [109, 16, 34]);
  bloque(2.54, 2.02, 2.31, 4.92, 0.055, 0.053, oro, true);
  bloque(2.54, 2.02, 2.09, 4.92, 0.055, 0.04, oro, true);
  // Cartel enmarcado y barquito de papel.
  for (const z of [2.44, 4.75]) bloque(1.47, 0.39, z, 7.06, 0.04, 0.055, oro, true);
  for (const x of [1.47, 8.47]) bloque(x, 0.39, 2.45, 0.06, 0.04, 2.36, oro, true);
  bloque(4.25, 0.4, 4.59, 1.5, 0.06, 0.63, marino);
  for (let i = 0; i < 5; i++) {
    bloque(4.57 - 0.06 * i, 0.48, 4.63 + 0.05 * i, 0.86 + 0.12 * i, 0.05, 0.052, oro, true);
    bloque(4.92 - 0.07 * i, 0.48, 5.15 - 0.064 * i, 0.07 + i * 0.07, 0.05, 0.067, marfil, true);
    bloque(5.04, 0.48, 5.18 - 0.064 * i, 0.07 + i * 0.07, 0.05, 0.067, oro, true);
  }
  // Ritmo de las pilastras, balconada del salón y corona escalonada.
  for (const x of [0, 3.33, 6.67, 10]) {
    for (const dx of [-0.25, 0.17]) bloque(x + dx, 0.015, 5.15, 0.082, 0.105, 24.62, [203, 153, 100], true);
    for (const z of [5.15, 15.95, 19.5, 29.3]) {
      bloque(x - 0.28, 0.14, z, 0.56, 0.07, 0.29, [197, 151, 108], true);
      bloque(x - 0.29, 0.22, z + 0.24, 0.58, 0.04, 0.055, oro, true);
    }
  }
  bloque(-0.28, 0.69, 16.27, 10.56, 0.055, 0.2, marino);
  bloque(-0.28, 0.75, 16.4, 10.56, 0.05, 0.06, oro, true);
  for (let j = 0; j < 4; j++) {
    const w = [4.4, 3.58, 2.55, 1.57][j],
      y = [-1.82, -2.05, -2.36, -2.65][j];
    const z = [40.86, 42.15, 43.53, 44.92][j];
    bloque(5 - w / 2, y, z, w, 0.16, 0.17, oro, true);
    bloque(5 - w / 2, y, z - 0.18, w, 0.14, 0.17, bronce);
  }
  for (const x of [1.43, 5, 8.57]) bloque(x - 0.1, -0.95, 30.1, 0.2, 0.08, 6.6, marfil, true);
  for (const x of [3.12, 4.38, 5.51, 6.77]) bloque(x, -1.89, 37.25, 0.12, 0.08, 3.45, oro, true);
  // Crestería luminosa, con las aletas adelantadas para que se vean desde la plaza.
  for (let j = -4; j <= 4; j++) {
    const altura = 7.65 - Math.abs(j) * 1.12;
    bloque(4.79 + j * 0.45, -1.21, 36.64, 0.42, 0.18, altura, bronce);
    bloque(4.86 + j * 0.45, -1.01, 36.64, 0.28, 0.05, altura - 0.2, j % 2 ? oro : marfil, true);
    bloque(4.77 + j * 0.45, -0.99, 36.64 + altura, 0.47, 0.06, 0.24, oro, true);
  }
  bloque(4.935, -2.16, 45, 0.13, 0.06, 7.63, oro, true);
  for (const x of [0.1, 3.54, 6.32, 9.78]) {
    bloque(x, 0.82, 16.47, 0.18, 0.16, 0.89, bronce);
    bloque(x - 0.06, 0.82, 17.36, 0.3, 0.22, 0.59, marfil, true);
    bloque(x - 0.1, 0.82, 17.95, 0.38, 0.26, 0.12, bronce);
  }
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = 5 + lado * (3.34 - i * 0.041);
      bloque(x, 0.46, 4.52 - i * 0.08, 0.075, 0.04, 0.082, oro, true);
      bloque(x, 0.46, 2.67 + i * 0.08, 0.075, 0.04, 0.082, oro, true);
    }
  }
  // Jardineras, con una única combinación por estación en los tres niveles.
  const paleta = flores[estacion];
  if (!paleta) return;
  function jardinera(x, y, z, w) {
    bloque(x, y, z, w, 0.25, 0.32, marino);
    bloque(x - 0.025, y, z + 0.27, w + 0.05, 0.27, 0.055, oro, true);
    for (let i = 0; i < 10; i++) {
      const u = x + (i * w) / 10,
        v = z + 0.45 + hash(i, x) * 0.37;
      bloque(u, y + 0.02, z + 0.31, w / 9, 0.2, v - z - 0.09, paleta[2]);
      bloque(u, y + 0.18, v + 0.08, w / 9, 0.1, 0.21, paleta[i % 2], true);
      bloque(u - 0.035, y + 0.22, v - 0.055, w / 8, 0.075, 0.14, paleta[2], true);
      if (i % 3 === 0) bloque(u + 0.03, y + 0.28, v - 0.022, w / 12, 0.05, 0.14, paleta[(i + 1) % 2], true);
    }
  }
  for (const x of [2.35, 6.86]) jardinera(x, 1.33, 0.03, 0.82);
  for (const x of [0.1, 2.35, 6.28, 8.55]) jardinera(x, 0.76, 16.54, 1.35);
  for (const x of [0.25, 3, 5.8, 8.4]) jardinera(x, 0.1, 30.04, 1.4);
  for (const x of [0.8, 9.2]) {
    bloque(x, -0.25, 30, 0.12, 0.12, 2.81, bronce, true);
    for (const lado of [-1, 1])
      for (let i = 0; i < 5; i++) {
        bloque(x + lado * 0.17 * i, -0.15, 32.63 + 0.45 * Math.sin(i * 0.9), 0.2, 0.13, 0.43, paleta[2], true);
        bloque(x + lado * 0.12 * i, -0.15, 32.63 + 0.22 * i, 0.14, 0.12, 0.3, paleta[2], true);
      }
  }
}
