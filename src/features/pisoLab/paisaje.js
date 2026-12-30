// Paisajes en píxeles de la capa lejana. El origen vertical es la línea del horizonte.
import { hash, noise } from '../minigames/libreria-puerto/raster';
const paletas = {
  alba: ['#efae94', '#985779', '#45647b', '#553e6a', '#fff1aa', '#bc93bc', '#8871a7', '#ffbeb7'],
  dia: ['#ffefcc', '#a25942', '#3e8274', '#305664', '#fffbdf', '#98b9ad', '#638f85', '#9edff0'],
  tarde: ['#cf8966', '#8c4352', '#475566', '#48375a', '#ffe597', '#ac7791', '#7d567d', '#e68a81'],
  noche: ['#665678', '#412f58', '#1d3153', '#171b3b', '#ffcf69', '#434779', '#303563', '#5578ab'],
};

export function paisaje(canvas, vista, hora, line, hotel, cubierto = false, estacion = '') {
  const g = canvas.getContext('2d'),
    w = canvas.width,
    c = w / 2;
  const [cal, teja, verde, tinta, luz, lejos, cerca, espuma] = paletas[hora];
  const noche = hora === 'noche',
    dia = hora === 'dia';
  const luces = [];
  function rect(x, y, a, b, color) {
    g.fillStyle = color;
    g.fillRect(Math.round(x), line + Math.round(y), a, b);
  }
  function casa(x, y, ancho, alto, n) {
    const fachada = hash(n, 12) < 0.35 ? (dia ? '#edb589' : noche ? '#55446a' : '#f29869') : cal;
    rect(x, y, ancho, alto, fachada);
    rect(x + ancho - 3, y, 3, alto, cerca);
    rect(x - 1, y, ancho + 2, 2, tinta);
    for (let j = 0; j < 4; j++) rect(x - 1 + j, y - j - 1, ancho + 2 - 2 * j, 1, estacion === 'invierno' && j >= 2 ? (noche ? '#b7c8e3' : '#f6f7fa') : j === 3 ? cal : teja);
    if (n % 3 === 0) rect(x + ancho - 5, y - 6, 2, 4, teja);
    for (let i = 2; i < ancho - 3; i += 5) {
      for (let j = 3; j < alto - 2; j += 6) {
        rect(x + i - 1, y + j - 1, 4, 5, verde);
        rect(x + i, y + j, 2, 3, hotel && !dia && hash(x + i, j) > 0.28 ? luz : tinta);
        rect(x + i - 1, y + j + 3, 4, 1, teja);
        if (j === 3 && hash(x, i) > 0.6) {
          rect(x + i - 1, y + j + 2, 4, 1, verde);
          rect(x + i, y + j + 2, 1, 1, noche ? '#bc6282' : '#ff6955');
        }
        if (vista === 'monte' && !dia && hash(x + i, y + j) > (noche ? 0.28 : 0.52)) luces.push({ x: x + i, y: y + j, paso: Math.floor(hash(n, i + j) * 4) });
      }
    }
  }
  function cipres(x, y, h) {
    for (let j = 0; j < h; j++) {
      const a = Math.round(2 * Math.sin((Math.PI * j) / h));
      rect(x - a, y - h + j, a + 1, 1, verde);
      rect(x + 1, y - h + j, a, 1, tinta);
    }
  }
  if (!cubierto && noche) {
    const mx = vista === 'hotel' ? c + 30 : c - 29;
    for (let j = -9; j <= 9; j++)
      for (let i = -9; i <= 9; i++) {
        if (i * i + j * j <= 81 && (i - 4) ** 2 + (j + 3) ** 2 > 72) rect(mx + i, -44 + j, 1, 1, '#fff2bb');
      }
  } else if (!cubierto) {
    for (let n = 0; n < 16; n++) {
      const x = n * 29,
        y = -56 + Math.floor(hash(n, 6) * 32);
      if (hotel && x < hotel.x1 && x + 28 > hotel.x0) continue;
      for (let j = 0; j < 24; j++) {
        const h = Math.max(1, Math.round((2 + noise(j * 0.14, n) * 6) * Math.sin(j * 0.13)));
        rect(x + j, y - h, 1, h, dia ? '#fff5de' : '#ffb188');
        rect(x + j, y, 1, 1, espuma);
      }
    }
    for (const [x, y] of [
      [c + 23, -42],
      [c + 33, -36],
      [c + 16, -30],
    ]) {
      rect(x - 3, y, 2, 1, luz);
      rect(x + 2, y, 2, 1, luz);
      rect(x - 1, y + 1, 3, 1, luz);
    }
  }
  if (vista === 'monte') {
    for (let x = 0; x < w; x++) {
      const p = Math.round(-25 - 12 * Math.sin((x - c) * 0.042) - noise(x * 0.11, 3) * 5);
      rect(x, p, 1, canvas.height, lejos);
      const l = p + 8 + Math.round(noise(x * 0.08, 6) * 9);
      rect(x, l, 1, canvas.height, cerca);
      if (hash(x, 3) > 0.91) cipres(x, l + 5, 7 + Math.round(hash(x, 5) * 8));
    }
    for (let fila = 0; fila < 4; fila++) {
      for (let x = -8 + (fila % 2) * 9; x < w;) {
        const ancho = 13 + Math.floor(hash(x, fila + 40) * 10);
        const y = 2 + fila * 16 - Math.round(Math.sin((x - c) * 0.042) * 11 + hash(x, fila) * 5);
        casa(x, y, ancho, 24, x + fila);
        if (hash(x, fila + 1) > 0.55) cipres(x, y + 13, 17);
        x += ancho + 1;
      }
    }
  } else if (hotel) {
    for (let x = 0; x < w; x += 13) {
      if (x + 13 > hotel.x0 && x < hotel.x1) continue;
      casa(x, -7 - Math.floor(hash(x, 4) * 3), 12, 8, x);
    }
    for (const x of [c + 14, c + 45]) {
      rect(x, -17, 1, 10, tinta);
      for (let j = 0; j < 5; j++) {
        rect(x - j, -19 + Math.floor((j * j) / 7), 1, 2, verde);
        rect(x + j, -18 + Math.floor((j * j) / 8), 1, 2, tinta);
      }
    }
    // Una barca de pesca junto al muelle, con cabina y farol.
    const x = c + 31;
    rect(x - 10, 15, 21, 2, tinta);
    rect(x - 8, 17, 17, 2, teja);
    rect(x - 7, 19, 14, 1, tinta);
    rect(x - 4, 9, 10, 6, cal);
    rect(x - 5, 8, 12, 2, tinta);
    rect(x - 2, 11, 3, 3, luz);
    rect(x + 3, 11, 2, 3, luz);
    rect(x - 5, 1, 1, 14, tinta);
    rect(x - 4, 1, 5, 2, '#ee9449');
  } else {
    // Costa recortada a un lado para dejar abierto el centro de la bahía.
    for (let x = 0; x < w; x++) {
      const punta = Math.max(0, 1 - Math.abs(x - c + 42) / 49);
      const y = -Math.round((6 + 16 * noise(x * 0.065, 7)) * punta);
      if (y < 0) {
        rect(x, y, 1, -y, lejos);
        const j = Math.round(y * 0.66 + noise(x * 0.14, 4) * 2);
        if (j < 0) rect(x, j, 1, -j, cerca);
        if (j < -4 && hash(x, 4) > 0.65) {
          rect(x, j, 2, 3, cal);
          rect(x, j - 1, 2, 1, teja);
        }
        rect(x, -1, 1, 1, espuma);
      }
    }
  }
  if (vista !== 'monte' || dia) return [];
  // Descartar los huecos que tapó otra casa o un ciprés.
  const pix = g.getImageData(0, line - 40, w, 100).data;
  const verdeVentana = parseInt(tinta.slice(3, 5), 16);
  return luces.filter(({ x, y }) => x >= 0 && x + 1 < w && y >= -40 && y < 57 && pix[((y + 40) * w + x) * 4 + 1] === verdeVentana);
}

export function animarPaisaje(canvas, vista, hora, luces, band, frames, alto) {
  const g = canvas.getContext('2d'),
    w = canvas.width;
  const [, teja, , tinta, luz, , , espuma] = paletas[hora];
  for (let f = 0; f < frames; f++) {
    const rect = (x, y, a, b, color) => {
      g.fillStyle = color;
      g.fillRect(x, f * band + alto + y, a, b);
    };
    if (vista === 'monte') {
      for (const p of luces) if (p.paso <= f && p.y >= -alto && p.y + 3 <= band - alto) rect(p.x, p.y, 2, 2, luz);
    } else if (vista === 'mar') {
      for (let x = 36; x < w; x += 72) {
        const grande = x % 144 === 108;
        const h = grande ? 19 : 12,
          y = grande ? 19 : 10;
        const vela = hora === 'noche' ? '#9aa5d2' : '#fff6d8';
        for (let j = 2; j < h; j++) {
          const a = Math.floor(j * 0.53);
          rect(x - a, y - h + j, a, 1, vela);
          rect(x + 2, y - h + j, Math.floor(a * 0.7), 1, hora === 'dia' ? '#ffd77f' : espuma);
        }
        rect(x, y - h - 1, 1, h + 1, tinta);
        rect(x + 1, y - h - 1, 5, 2, '#ff9348');
        rect(x - 9, y, 18, 2, teja);
        rect(x - 7, y + 2, 14, 1, tinta);
        rect(x - 7 + f, y + 4, 10, 1, luz);
      }
    } else {
      for (let j = 0; j < 19; j++) {
        const a = Math.floor(hash(j, f) * 9) + 2;
        const dx = Math.round(Math.sin((f * Math.PI) / 2 + j * 2) * 4);
        rect(w / 2 - 29 + dx - Math.floor(a / 2), j * 2 + 1, a, 1, j % 3 === 0 ? espuma : luz);
        if (j < 9) rect(w / 2 + 29 + dx, j * 2 + 21, Math.ceil(a * 0.52), 1, luz);
      }
    }
  }
}
