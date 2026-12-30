import { ambiente } from './ambiente';

// Una sola vecina en el barrio. La lluvia de noche se contempla desde el porche.
export function rutina(hotel, { hora, clima } = ambiente()) {
  if (hora === 'noche') return hotel ? 'cinta' : null;
  if (hotel) return null;
  return clima === 'lluvia' ? 'paseo' : 'banco';
}

const ropa = {
  primavera: ['#246d68', '#409481', '#ff9186', '#ffdb95'],
  verano: ['#246895', '#4b9db2', '#ffe8ae', '#fff1ce'],
  otono: ['#235152', '#337475', '#e59426', '#ffcc57'],
  invierno: ['#253657', '#3e597e', '#bd3846', '#ff7b5b'],
};
const tinta = '#261828',
  piel = '#ffbd85',
  sombra = '#bc6143',
  luz = '#ffe0a2',
  vino = '#8b2437',
  oro = '#ffc353';
const limite = (x) => Math.min(1, Math.max(0, x));

// El lienzo se reutiliza en el plano 3D y en las dos fachadas sin WebGL.
export function lectora(estacion) {
  const canvas = document.createElement('canvas');
  canvas.width = 80;
  canvas.height = 88;
  const c = canvas.getContext('2d');
  const [paño, sol, bufanda, borde] = ropa[estacion] || ['#185056', '#337579', '#de8927', '#ffcb59'];
  const frio = estacion === 'invierno',
    verano = estacion === 'verano';
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function oval(x, y, w, h, color) {
    for (let j = -h; j <= h; j++) {
      const r = Math.round(w * Math.sqrt(1 - (j / (h + 0.35)) ** 2));
      rect(x - r, y + j, 2 * r + 1, 1, color);
    }
  }
  function linea(x, y, u, v, r, color) {
    const n = Math.ceil(Math.max(Math.abs(x - u), Math.abs(y - v))) || 1;
    for (let i = 0; i <= n; i++) rect(x + ((u - x) * i) / n - r, y + ((v - y) * i) / n - r, 2 * r + 1, 2 * r + 1, color);
  }
  function banco() {
    for (const x of [6, 43]) {
      rect(x, 53, 4, 31, tinta);
      rect(x + 1, 53, 1, 25, '#95603e');
      rect(x - 1, 82, 6, 2, tinta);
    }
    for (const y of [51, 58, 66]) {
      rect(3, y, 47, 6, tinta);
      rect(4, y, 45, 4, '#a45737');
      rect(4, y, 44, 1, '#ffb964');
      rect(10, y + 2, 18, 1, '#cd7741');
    }
  }
  function pintar(accion, seg, fija = false) {
    c.clearRect(0, 0, 80, 88);
    const sentada = accion === 'banco',
      anda = accion === 'paseo';
    const t = fija ? (anda ? 2.95 : sentada ? 3.3 : 3.02) : seg;
    const ciclo = t % (anda ? 16 : 21);
    const a = fija ? 1 : limite(Math.min(ciclo / 0.65, ((anda ? 4.8 : 14) - ciclo) / 0.65));
    const avance = anda ? limite(ciclo / 4.8) : 0;
    if (sentada) banco();
    if (!a) return { avance, visible: false };
    c.save();
    c.globalAlpha = a;
    const paso = Math.sin(t * 6.6);
    const sube = anda ? Math.round(Math.abs(paso) * 2) : 0;
    oval(40, 84, sentada ? 28 : 17, 2, '#24132672');
    // Piernas articuladas desde la cadera. El pie libre se levanta en el retorno.
    for (const lado of [-1, 1]) {
      const z = anda ? lado * paso : lado * 0.22;
      const x = sentada ? 59 + lado * 4 : 39 + z * 13;
      const y = 81 - (anda ? Math.max(0, lado * Math.cos(t * 6.6)) * 5 : 0);
      const rodilla = sentada ? 55 + lado * 3 : 40 + z * 6 + (81 - y);
      const tela = lado === 1 ? '#574258' : '#352939';
      linea(35, sentada ? 62 : 58 - sube, rodilla, sentada ? 63 : 69, 4, tinta);
      linea(rodilla, sentada ? 63 : 69, x, y - 2, 3, tinta);
      linea(35, sentada ? 62 : 58 - sube, rodilla, sentada ? 63 : 69, 3, tela);
      linea(rodilla, sentada ? 63 : 69, x, y - 2, 2, tela);
      rect(x - 3, y - 6, 7, 9, tinta);
      rect(x - 2, y - 5, 5, 6, '#874431');
      rect(x - 3, y, 12, 4, tinta);
      rect(x - 2, y, 9, 2, '#ac6542');
      rect(x - 2, y - 5, 5, 1, oro);
    }
    c.translate(sentada ? -4 : 0, (sentada ? 6 : 0) - sube);
    if (anda) {
      linea(52, 47, 42, 9, 1, tinta);
      linea(52, 47, 42, 9, 0, oro);
      rect(41, 1, 2, 6, tinta);
      for (let i = -33; i <= 33; i++) {
        const h = Math.round(Math.sqrt(1 - (i / 34) ** 2) * 14),
          dy = Math.round(i * 0.12);
        const y = 19 - h + dy;
        const bajo = 19 + dy + Math.round(2 * Math.cos(i * 0.38));
        rect(42 + i, y, 1, bajo - y + 2, tinta);
        rect(42 + i, y + 1, 1, bajo - y, i < -12 ? '#c16b20' : i < 9 ? '#ffbf35' : '#ed9321');
        rect(42 + i, y, 1, 1, luz);
        if (i % 16 === 0) rect(42 + i, y + 1, 1, bajo - y, '#b55a1c');
      }
    }
    // Abrigo, bandolera y bufanda.
    const fin = sentada ? 59 : verano ? 57 : 68;
    for (let y = 39; y <= fin; y++) {
      const d = 9 + Math.floor((y - 39) * 0.19),
        x = 36 - d;
      rect(x - 1, y, 2 * d + 2, 1, tinta);
      rect(x + 1, y, 2 * d - 2, 1, paño);
      rect(x + 2, y, 4, 1, sol);
      rect(42, y, 1, 1, '#152c38');
    }
    rect(22, fin, 28, 2, tinta);
    for (const y of [48, 54, 60]) if (y < fin) rect(43, y, 2, 2, oro);
    linea(42, 40, 26, 55, 1, '#64322a');
    rect(17, 53, 15, 12, tinta);
    rect(18, 54, 13, 9, '#904428');
    rect(18, 54, 13, 4, '#c27a44');
    rect(24, 57, 2, 3, oro);
    const brisa = Math.round(Math.sin(t * 3) * 2);
    if (estacion === 'otono') {
      linea(33, 40, 9, 45 + brisa * 2, 2, bufanda);
      linea(33, 38, 9, 43 + brisa * 2, 0, borde);
      for (let j = 0; j < 3; j++) rect(5, 42 + brisa * 2 + j * 2, 4, 1, oro);
    } else if (!verano) {
      linea(34, 40, anda ? 12 : 24, anda ? 44 + brisa : 51, 2, bufanda);
      linea(34, 38, anda ? 12 : 24, anda ? 42 + brisa : 49, 0, borde);
    }
    // Perfil, rizos recogidos, mejilla y parpadeo.
    oval(37, 30, 11, 11, tinta);
    oval(39, 31, 9, 9, sombra);
    oval(41, 31, 7, 8, piel);
    rect(47, 32, 3, 2, piel);
    rect(44, 30, 2, t % 4.6 < 0.19 ? 1 : 3, tinta);
    rect(41, 34, 4, 1, '#ef8061');
    rect(46, 36, 2, 1, '#a34436');
    oval(34, 26, 10, 7, '#48212a');
    for (const [x, y] of [
      [26, 29],
      [25, 24],
      [29, 21],
      [34, 21],
      [39, 22],
      [43, 24],
      [30, 33],
      [34, 29],
    ]) {
      oval(x, y, 5, 4, tinta);
      oval(x, y - 1, 4, 3, '#56262a');
      rect(x - 2, y - 3, 4, 1, '#a55132');
    }
    oval(22, 27, 5, 5, tinta);
    oval(21, 26, 4, 3, '#74372a');
    rect(25, 24, 2, 5, oro);
    if (frio) {
      oval(36, 22, 11, 6, bufanda);
      rect(25, 22, 24, 4, borde);
      if (!anda) oval(34, 15, 3, 3, luz);
      const aire = t % 3.8;
      if (aire < 1.6) {
        c.globalAlpha = a * 0.72 * (1 - aire / 1.6);
        oval(52 + aire * 9, 35 - aire * 6, 2 + Math.floor(aire * 3), 2, '#d7f0ff');
        c.globalAlpha = a;
      }
    }
    if (verano && !anda) {
      oval(36, 21, 11, 6, '#d79649');
      rect(24, 22, 24, 3, vino);
      linea(18, 25 + brisa, 56, 25 - brisa, 1, '#ffda82');
    }
    if (estacion === 'primavera') {
      for (let i = 0; i < 5; i++) {
        const ang = i * 1.257 + brisa * 0.14;
        oval(27 + Math.cos(ang) * 3, 25 + Math.sin(ang) * 3, 2, 2, '#ff98af');
      }
      rect(26, 24, 3, 3, luz);
    }
    rect(26, 38, 19, 5, bufanda);
    rect(28, 38, 16, 2, borde);
    const gesto = limite(1 - Math.abs((t % 6.6) - 3.3) / 1.45);
    if (anda) {
      rect(43, 42, 13, 16, tinta);
      rect(44, 43, 11, 14, vino);
      rect(45, 43, 9, 1, luz);
      rect(47, 49, 6, 2, oro);
      rect(49, 46, 2, 3, oro);
      oval(52, 45, 2, 2, piel);
    } else {
      const cierre = sentada ? 0 : limite(((t % 6.6) - 3.4) * 1.6) * limite((6.6 - (t % 6.6)) * 2);
      const bx = 55,
        by = 55;
      for (const side of [-1, 1]) {
        const dx = side * (11 - 8 * cierre),
          dy = -6 - cierre * 6;
        linea(bx, by, bx + dx, by + dy, 2, tinta);
        linea(bx, by - 1, bx + dx, by + dy - 1, 1, vino);
        linea(bx, by - 3, bx + dx, by + dy - 3, 1, luz);
      }
      if (sentada) {
        const f = limite(((t % 6.6) - 2.6) / 1.4);
        linea(bx, by - 3, bx + 10 * Math.cos(Math.PI * f), by - 8 - 7 * Math.sin(Math.PI * f), 1, '#fff6d8');
      } else {
        const y = 47 - 15 * gesto;
        linea(42, 44, 52, y, 2, sol);
        oval(52, y, 2, 2, piel);
        linea(52, y, 56, 52, 0, '#ff4a42');
        rect(55, 56, 2, 5, vino);
      }
    }
    linea(33, 45, 37, 55, 4, tinta);
    linea(37, 55, 48, 53, 3, tinta);
    linea(33, 45, 37, 55, 3, sol);
    linea(37, 55, 48, 53, 2, sol);
    rect(46, 50, 3, 6, bufanda);
    oval(51, 52, 3, 2, piel);
    c.restore();
    return { avance, visible: true };
  }
  return { canvas, pintar };
}

export function vecina(estacion, hotel) {
  const arte = lectora(estacion);
  let anterior,
    inicio = 0,
    ultimo = -1,
    estado;
  return function actualizar(t, fija) {
    const accion = rutina(hotel);
    if (accion !== anterior) {
      inicio = t;
      anterior = accion;
      ultimo = -1;
    }
    if (!accion) return null;
    const n = fija ? -2 : Math.floor((t - inicio) * 10);
    if (n !== ultimo) {
      ultimo = n;
      const { avance, visible } = arte.pintar(accion, fija ? 0 : n / 10 + (accion === 'paseo' ? 1 : 2), fija);
      estado = {
        canvas: arte.canvas,
        accion,
        visible: visible || accion === 'banco',
        x: hotel ? 1.54 : accion === 'paseo' ? (fija ? 0 : -0.36 + avance * 1.93) : 0.93,
      };
    }
    return estado;
  };
}
