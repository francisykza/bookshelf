import { hash } from '../minigames/libreria-puerto/raster';

// El dibujo se borda en una cinta de 15 puntos de ancho, con remate en V.
const hilos = {
  primavera: ['#993557', '#e66588', '#fff1df', '#ffc146', ['   xx   ', '   xx   ', 'xx xx xx', 'xxxxxxxx', '  xoo x ', '  xoo x ', 'xxx  xxx', 'xx    xx']],
  verano: ['#075267', '#078ca5', '#ffe883', '#fffbd1', ['   x   ', ' x   x ', '  xxx  ', 'x xox x', '  xxx  ', ' x   x ', '   x   ']],
  otono: [
    '#822c22',
    '#bb4524',
    '#ffcb58',
    '#ffe498',
    ['    x    ', '   xxx   ', ' x xxx x ', 'xxxxxxxxx', ' xxxxxxx ', '  xxoxx  ', ' xxxoxxx ', '    o    ', '    o    '],
  ],
  invierno: [
    '#183561',
    '#306394',
    '#eefcff',
    '#85d7ff',
    [' x  x  x ', '  x x x  ', 'x  xxx  x', ' x xxx x ', 'xxxxoxxxx', ' x xxx x ', 'x  xxx  x', '  x x x  ', ' x  x  x '],
  ],
};
export function bordar(canvas, estacion) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 15, 22);
  const [sombra, tela, hilo, centro, patron] = hilos[estacion];
  for (let x = 0; x < 15; x++) {
    c.fillStyle = x === 0 || x === 14 ? sombra : tela;
    c.fillRect(x, 0, 1, 22 - Math.round(Math.min(x, 14 - x) * 0.55));
  }
  c.fillStyle = sombra;
  c.fillRect(0, 0, 15, 4);
  c.fillStyle = hilo;
  for (let y = 4; y < 21; y += 3) for (const x of [1, 13]) c.fillRect(x, y, 1, 2);
  patron.forEach((fila, y) =>
    [...fila].forEach((p, x) => {
      if (p === ' ') return;
      c.fillStyle = p === 'o' ? centro : hilo;
      c.fillRect(Math.floor((15 - fila.length) / 2) + x, Math.round(11 - patron.length / 2) + y, 1, 1);
    }),
  );
}

// Coordenadas de la ventana, no de la pantalla. Se reserva la izquierda del alféizar para Lúa.
export function jardin(canvas, estacion, fase, hora, clima) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 116, 122);

  const sol = estacion === 'verano',
    hielo = estacion === 'invierno',
    hoja = estacion === 'otono';
  const [oscuro, medio, claro] = hoja ? ['#84301e', '#dc5622', '#ffad36'] : hielo ? ['#123747', '#266055', '#7fada0'] : ['#245137', '#578633', '#b2ca53'];
  const flor = sol ? '#fff9cd' : hoja ? '#ffcd56' : hielo ? '#ff443b' : '#ffa6c8';
  const r = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const brisa = sol ? Math.round(2 * Math.sin((fase * Math.PI) / 12)) : 0;
  function brote(x, y, i) {
    r(x - 3, y, 7, 3, oscuro);
    r(x - 2, y - 2, 5, 4, medio);
    r(x - 2, y - 2, 3, 1, claro);
    if (i % 3 === 0) return;
    if (hielo) {
      r(x - 2, y - 3, 5, 2, '#d7efff');
      r(x + 1, y, 2, 2, flor);
      return;
    }
    r(x - 1, y - 3, 3, 6, flor);
    r(x - 3, y - 1, 7, 2, flor);
    r(x - 1, y - 1, 2, 2, sol ? '#ed941b' : '#fff6b8');
  }
  // Ramas cercanas y borde helado.
  if (hielo) {
    for (let i = 0; i < 36; i++) {
      const x = hash(i, 8) * 114;
      const a = hash(i, 3) * 18;
      r(x, 3, 2, 3 + a * 0.37, '#d0edf8');
      r(111 - a * 0.36, i, 3, 2, '#cae6ff');
      if (i % 4 === 0) r(i, a * 0.6, 2, 2, '#ffffff');
    }
    for (let i = 0; i < 5; i++) {
      const x = [12, 97, 77, 16, 105][i],
        y = [14, 14, 9, 8, 23][i];
      r(x, y, 1, 1, '#e0f6ff');
      if ((fase + 7 * i) % 24 < 3) {
        r(x - 2, y, 5, 1, '#fff');
        r(x, y - 2, 1, 5, '#fff');
      }
    }
  } else if (sol) {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 27; j++) {
        const x = 109 - j * (0.5 + i * 0.2) + (brisa * j) / 22,
          y = 8 + j * (1.9 - i * 0.34) - Math.sin(j * 0.12) * 9;
        r(x, y, 3, 4, oscuro);
        r(x, y, 2, 2, i % 2 ? claro : medio);
      }
  } else {
    for (let i = 0; i < 94; i++) {
      const x = 110 - hash(i, 4) * 42,
        y = 4 + hash(i, 8) * 40;
      if (115 - x + y < 51) brote(x, y, i);
    }
    for (let i = 0; i < 5; i++) {
      const t = (fase + i * 23) % 72;
      const x = 95 - i * 11 + 8 * Math.sin(t * 0.14 + i),
        y = t * 1.6 - 4;
      r(x, y, 2 + (i % 2), 2, hoja ? claro : flor);
      r(x + 1, y - 1, 1, 1, hoja ? medio : '#fff5ee');
    }
  }
  // Jardinera de barro vidriado.
  c.save();
  c.translate(-4, -6);
  r(73, 107, 39, 14, '#5d3026');
  r(75, 109, 35, 10, '#c57442');
  r(71, 104, 43, 6, '#713727');
  r(72, 105, 41, 3, '#eb9e57');
  r(76, 110, 2, 8, '#e9a364');
  for (let i = 0; i < 17; i++) {
    const x = 74 + i * 2.35 + brisa * (i % 3) * 0.55,
      y = 100 - 11 * hash(i, 5);
    r(x, y, 2, 105 - y, oscuro);
    brote(x, y, i);
  }
  for (let i = 0; i < 8; i++) brote(75 + i * 5, 103 - (i % 3), i * 3);
  r(88, 113, 9, 3, flor);
  r(91, 111, 3, 7, flor);
  r(92, 113, 2, 2, '#ffe58f');
  c.restore();
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = hora === 'noche' ? 0.48 : hora === 'tarde' ? 0.18 : hora === 'alba' ? 0.16 : 0;
  r(0, 0, 116, 122, hora === 'noche' ? '#172454' : hora === 'tarde' ? '#b44628' : '#bb80bd');
  c.globalAlpha = clima === 'lluvia' ? 0.24 : clima === 'nublado' ? 0.12 : 0;
  r(0, 0, 116, 122, '#24396b');
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}
