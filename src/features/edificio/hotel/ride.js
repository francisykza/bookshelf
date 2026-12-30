import { paleta, cielo as dibujarCielo, charcos, lluvia, matizar } from '../cielo336';
import { ambiente } from '../ambiente';
// El paseo se compone a 620 píxeles de alto. El cielo, la bahía, las casas,
// los adoquines y el muelle avanzan a velocidades distintas.
import { hash } from '../../minigames/libreria-puerto/raster';
import { muroDelMuelle } from '../puerto333';

const H = 620;
const tinta = '#160f24',
  oro = '#e09546',
  luz = '#ffdc8c',
  blanco = '#fff5c3';
const plantas = {
  primavera: ['#476934', '#ef4d84', '#ffc1b6'],
  verano: ['#26805a', '#ffb127', '#fff3b3'],
  otono: ['#89422f', '#ef6225', '#ffbd4e'],
  invierno: ['#1b6354', '#e43c4b', '#f2faff'],
};

function lienzo(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  const rect = (x, y, a, b, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  };
  const disco = (x, y, r, color) => {
    for (let j = -r; j <= r; j++) {
      const dx = Math.round(Math.sqrt(r * r - j * j));
      rect(x - dx, y + j, 2 * dx + 1, 1, color);
    }
  };
  function halo(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    rect(x - r, y - r, 2 * r, 2 * r, g);
  }
  function cielo(y, h, ...colores) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colores.forEach((v, i) => g.addColorStop(i / (colores.length - 1), v));
    rect(0, y, w, h, g);
  }
  return { canvas, c, rect, disco, halo, cielo };
}
function fondoPuerto(w) {
  const { canvas, c } = lienzo(w, 360);
  dibujarCielo(c, paleta(), 0);
  return canvas;
}
function bahia(w, x = w / 2 + 85) {
  const { canvas, rect, cielo, halo } = lienzo(w, 370);
  for (let k = 0; k < 4; k++) {
    for (let x = 0; x < w; x += 15) {
      const y = 225 + k * 16 + 17 * Math.sin(x * 0.022 + k) + hash(x, k) * 14;
      const a = ['#64416b', '#49355a', '#372c50', '#241f3f'][k];
      rect(x, y, 16, 104, a);
      rect(x + 3, y - 3, 9, 3, a);
      for (let i = 0; i < 6; i++)
        if (hash(x + i, k) > 0.4) rect(x + 2 + (i % 3) * 5, y + 4 + Math.floor(i / 3) * 6, 2, 3, hash(x + i, 5) > 0.5 ? luz : '#c67365');
    }
  }
  cielo(293, 77, '#392c50', '#122746', '#26213f');
  for (let i = 0; i < w * 2; i++) rect(hash(i, 17) * w, 293 + hash(i, 19) * 77, 1 + (i % 6), 1, i % 5 ? '#615274' : '#de8762');
  // La misma silueta escalonada, balconada y corona de latón que en la plaza.

  rect(x - 41, 289, 82, 5, tinta);
  for (const [a, y, h] of [
    [32, 220, 69],
    [25, 171, 50],
    [17, 155, 17],
    [11, 146, 11],
    [5, 140, 8],
  ]) {
    rect(x - a - 2, y, a * 2 + 4, h, tinta);
    rect(x - a, y + 1, 2 * a, h - 1, '#153048');
    for (let j = -a + 3; j < a - 2; j += 6) {
      for (let b = y + 4; b < y + h - 2; b += 7) rect(x + j, b, 4, 4, hash(j, b) > 0.36 ? luz : '#2a4357');
    }
    for (const f of [-1, -0.34, 0.34, 1]) {
      rect(x + a * f - 1, y, 2, h, '#b17f53');
      rect(x + a * f, y, 1, h, '#ffcf84');
    }
    rect(x - a - 1, y, a * 2 + 2, 2, oro);
    rect(x - a - 1, y, a * 2 + 2, 1, luz);
  }
  rect(x, 126, 1, 16, luz);
  halo(x, 127, 7, '#ff5635ee');
  rect(x - 1, 126, 3, 3, '#ff8072');
  halo(x, 155, 32, '#ffbb4240');
  rect(x - 29, 218, 58, 4, oro);
  rect(x - 29, 218, 58, 1, blanco);
  rect(x - 31, 270, 62, 18, '#c18252');
  for (let i = -25; i <= 26; i += 6) rect(x + i, 276, 4, 12, blanco);
  rect(x - 21, 274, 42, 4, '#96243b');
  rect(x - 21, 277, 42, 1, luz);
  halo(x, 280, 29, '#ffe97960');
  for (let i = 0; i < 220; i++) rect(x - 33 + hash(i, 15) * 66, 294 + hash(i, 1) * 65, 2 + (i % 4), 1, i % 3 ? '#d88252' : '#ffce77');
  return canvas;
}

// La llegada se puede pintar antes de que WebGL construya la geometría del hotel.
export function vistaPlaza() {
  const { canvas, c } = lienzo(160, 280);
  c.drawImage(fondoPuerto(160), 0, -62);
  c.drawImage(bahia(160, 80), 0, -62);
  const p = paleta();
  matizar(c,p);
  lluvia(c,0,p);
  return canvas;
}

function barrio(estacion) {
  const { canvas, rect, halo } = lienzo(490, 373);
  const jardin = plantas[estacion];
  for (let k = 0; k < 5; k++) {
    const x = k * 98,
      y = [150, 178, 132, 149, 179][k];
    const color = ['#ab6040', '#885262', '#c57c45', '#884535', '#a26242'][k];
    rect(x, y, 98, 373 - y, color);
    rect(x + 90, y, 8, 373 - y, '#482338');
    rect(x + 2, y, 3, 373 - y, '#e8945c');
    for (let b = y + 7; b < 357; b += 7) rect(x + 4, b, 82, 1, '#642b3533');
    rect(x + 72, y - 24, 9, 24, '#572b35');
    for (let j = 0; j < 18; j++) {
      rect(x + 18 - j, y - 18 + j, 62 + j * 2, 1, j % 4 ? '#35233a' : '#64303b');
      for (let a = 0; a < 7; a++) rect(x + 22 + a * 9 - j / 2, y - 18 + j, 2, 1, '#874241');
    }
    rect(x - 2, y, 102, 5, '#301728');
    rect(x, y + 5, 95, 2, '#eea265');
    for (let b = 276; b > y + 26; b -= 44) {
      for (let a = x + 14; a < x + 85; a += 36) {
        rect(a - 3, b - 27, 24, 31, '#4e2230');
        rect(a, b - 25, 18, 26, tinta);
        const prendida = hash(a, b) > 0.17;
        if (prendida) halo(a + 9, b - 11, 28, '#ff9b3655');
        for (const dx of [2, 10]) {
          rect(a + dx, b - 23, 6, 6, prendida ? oro : '#323954');
          rect(a + dx, b - 15, 6, 14, prendida ? luz : '#1b2842');
        }
        for (const u of [-8, 19]) rect(a + u, b - 24, 7, 24, '#243138');
        rect(a - 5, b + 1, 28, 3, '#361c2d');
        for (let j = -4; j <= 22; j += 4) rect(a + j, b - 6, 1, 8, tinta);
        rect(a - 5, b - 7, 28, 1, tinta);
        if (jardin) {
          rect(a - 3, b - 3, 21, 4, '#a24a27');
          for (let i = 0; i < 19; i++) {
            const z = b - 5 - hash(a + i, b) * 7;
            rect(a + i - 3, z, 3, b - 3 - z, jardin[0]);
            rect(a + i - 3, z, 3, 3, jardin[1 + (i % 2)]);
          }
        }
      }
    }
    // Librerías bajo toldos.
    rect(x + 4, 307, 84, 66, '#34172a');
    for (let i = 0; i < 3; i++) {
      const u = x + 9 + i * 26;
      rect(u, 312, 22, 47, '#d68945');
      for (let j = 0; j < 4; j++) {
        for (let n = 0; n < 6; n++) rect(u + 1 + n * 3, 315 + j * 10 + hash(j, n) * 2, 2, 7, ['#833534', '#3c4241', '#69333d', '#b95529'][(n + j) % 4]);
        rect(u, 322 + j * 10, 22, 2, '#381723');
      }
    }
    halo(x + 44, 334, 47, '#ffab3766');
    rect(x, 293, 93, 13, '#422139');
    for (let i = 0; i < 12; i++) {
      const col = k % 2 ? (i % 2 ? '#235055' : '#153941') : i % 2 ? '#f8c58a' : '#992338';
      rect(x + i * 8, 295, 8, 15, col);
      rect(x + i * 8 + 1, 310, 6, 2, col);
    }
    rect(x, 365, 98, 7, '#643544');
  }
  return canvas;
}

function limusina() {
  const { canvas, rect, disco, halo } = lienzo(224, 74);
  const negro = '#0f1123',
    azul = '#272840';
  // Carrocería lacada con un filo de latón.
  rect(7, 38, 202, 25, negro);
  rect(12, 31, 188, 23, negro);
  for (let i = 0; i < 31; i++) {
    rect(28 - i * 0.38, 3 + i, 112 + i * 0.82, 1, negro);
  }
  rect(30, 2, 109, 2, oro);
  rect(32, 1, 106, 1, blanco);
  rect(29, 5, 111, 2, '#483343');
  for (const [x, w] of [
    [31, 12],
    [46, 38],
    [87, 21],
    [111, 28],
  ]) {
    rect(x, 8, w, 23, '#c2864d');
    rect(x + 1, 9, w - 2, 21, '#704234');
    rect(x + 2, 10, w - 4, 19, '#9b5b39');
    rect(x + 2, 11, 2, 17, '#eaa461');
  }
  // La lámpara, el lector con su libro abierto y el chófer.
  rect(97, 17, 1, 12, oro);
  for (let j = 0; j < 7; j++) rect(94 - j * 0.45, 12 + j, 7 + j * 0.9, 1, blanco);
  halo(97, 17, 21, '#ffb03899');
  for (const x of [59, 121]) {
    disco(x, 17, 5, '#ffb270');
    disco(x - 2, 15, 4, '#432134');
    rect(x - 5, 21, 10, 9, x === 59 ? '#f2b976' : azul);
    rect(x - 5, 11, 12, 3, x === 59 ? '#b12d48' : negro);
    rect(x - 6, 13, 14, 1, tinta);
    rect(x + 3, 17, 1, 1, tinta);
  }
  for (let j = 0; j < 6; j++) rect(63 + j, 21 + j * 0.65, 1, 6, luz);
  for (let j = 0; j < 6; j++) rect(69 + j, 24 - j * 0.85, 1, 6, blanco);
  rect(125, 24, 10, 3, negro);
  rect(133, 22, 3, 3, oro);
  rect(151, 30, 49, 2, oro);
  rect(152, 33, 45, 2, '#8e7576');
  rect(17, 32, 133, 2, luz);
  rect(16, 35, 135, 2, azul);
  rect(9, 42, 197, 2, azul);
  rect(6, 56, 205, 2, '#936244');
  rect(4, 59, 214, 3, '#c6a592');
  for (const x of [44, 85, 110, 146]) {
    rect(x, 34, 1, 22, '#674b46');
    rect(x + 3, 37, 8, 2, oro);
  }
  for (let j = 0; j < 7; j++) rect(180 + j * 3, 37, 1, 8, '#967662');
  for (const x of [38, 176]) {
    disco(x, 57, 17, negro);
    for (let j = -17; j <= 17; j++) rect(x + j, 57 - Math.sqrt(289 - j * j), 2, 2, oro);
  }
  rect(8, 44, 4, 8, '#ff522e');
  halo(10, 48, 13, '#ff2b168c');
  rect(200, 33, 8, 10, oro);
  disco(208, 38, 5, blanco);
  halo(209, 38, 16, '#ffeb8bbd');
  return canvas;
}

function calzada(w) {
  const { canvas, rect, cielo } = lienzo(w, 106);
  cielo(0, 106, '#715059', '#252237', '#604451');
  for (let y = 1; y < 105; y += 6) {
    for (let x = -(y % 4) * 4; x < w; x += 17) {
      rect(x, y, 16, 5, hash(x, y) > 0.4 ? '#29213888' : '#84627560');
      rect(x, y, 15, 1, '#c28d772f');
    }
  }
  for (let j = 0; j < 900; j++) {
    const x = hash(j, 3) * w,
      y = hash(j, 8) * 106;
    if (x % 93 < 17) rect(x, y, 2 + (j % 7), 1, j % 3 ? '#e8783d91' : '#ffd584b8');
  }
  return canvas;
}

export function renderRide(estacion, w = 286) {
  const { canvas, c, rect, halo, disco, cielo } = lienzo(w, H);
  const fondo = fondoPuerto(w),
    puerto = bahia(w + 40),
    casas = barrio(estacion),
    coche = limusina(),
    muro = muroDelMuelle();
  const calle = calzada(w + 420);
  const centro = Math.round(w / 2);
  function pintar(t) {
    const p = paleta();
    const estado = ambiente();
    canvas.dataset.hora = estado.hora;
    canvas.dataset.clima = estado.clima;
    dibujarCielo(fondo.getContext('2d'), p, t * 3.4);
    const avance = t * t * (3 - 2 * t);
    const orilla = centro + 64 - Math.round(avance * 128);
    const dx = 16 - Math.round(avance * 30);
    c.drawImage(fondo, 0, 0);
    c.drawImage(puerto, dx - 20, 0);
    // Los focos se abren desde la corona.
    if (p.luces > 0.1)
      for (const lado of [-1, 1]) {
        for (let i = 0; i < 92; i++) {
          rect(
            centro + 85 + dx + lado * (10 + i * (0.83 + 0.14 * Math.sin(t * 3 + lado))) - i * 0.09,
            148 - i,
            1 + i * 0.18,
            1,
            'rgba(255,215,145,' + (0.34 - i * 0.0037) + ')',
          );
        }
      }
    for (let x = orilla - 490; x > -490; x -= 490) c.drawImage(casas, x, 0);
    rect(orilla, 355, w, 16, '#37253b');
    for (let x = orilla; x < w; x += 11) rect(x, 344, 2, 14, '#171725');
    rect(orilla, 344, w, 2, '#b67a5e');
    // Lectores en el paseo, detrás de la fila de farolas.
    for (const [j, pos] of [-125, -37, 43, 61, 195].entries()) {
      const x = orilla + pos;
      const abrigo = ['#49374d', '#9d3e42', '#95644c', '#2e2342', '#30253e'][j];
      rect(x - 4, 350, 3, 18, tinta);
      rect(x + 2, 350, 3, 18, tinta);
      rect(x - 5, 337, 11, 21, abrigo);
      rect(x - 6, 336, 12, 4, abrigo);
      disco(x, 332, 4, '#db925e');
      disco(x - 1, 330, 4, tinta);
      rect(x - 5, 329, 12, 2, tinta);
      rect(x - 5, 339, 2, 14, '#483042');
      if (p.lluvia) {
        rect(x + 7, 322, 1, 23, tinta);
        for (let i = 0; i < 6; i++) rect(x - 6 - i * 1.5, 320 + i, 12 + i * 3, 1, i ? abrigo : luz);
        rect(x - 14, 326, 29, 1, tinta);
      }
      if (j === 1) {
        rect(x + 4, 342, 6, 6, luz);
        rect(x + 10, 341, 3, 6, blanco);
      }
    }
    rect(0, 367, w, 12, '#946553');
    rect(0, 369, w, 2, luz);
    c.drawImage(calle, -Math.round(avance * 378), 378);
    for (let x = centro + 39 - (Math.round(avance * 238) % 119) - 119 * Math.ceil(w / 238); x < w + 15; x += 119) {
      rect(x - 1, 299, 3, 76, tinta);
      rect(x - 4, 366, 9, 10, tinta);
      rect(x - 5, 292, 11, 14, tinta);
      rect(x - 3, 294, 7, 10, blanco);
      rect(x - 7, 290, 15, 3, tinta);
      rect(x - 3, 287, 7, 4, tinta);
      rect(x - 2, 307, 5, 2, oro);
      rect(x, 309, 1, 55, '#613a35');
      rect(x - 6, 365, 13, 2, oro);
      rect(x - 1, 282, 3, 6, tinta);
      rect(x - 1, 282, 2, 2, luz);
      if (p.luces > 0.25) halo(x, 299, 26, '#ffad38ac');
    }
    charcos(c, p, t * 3.4, 378, 106);
    // Faros y suspensión. Las ruedas se apoyan siempre en la calzada.
    const x = Math.round(centro - 127 + avance * 22),
      y = 379 + Math.round(Math.sin(avance * 44) * 1.12);
    const haz = c.createLinearGradient(x + 208, 0, x + 305, 0);
    haz.addColorStop(0, '#ffdc8799');
    haz.addColorStop(1, '#ffdc8700');
    for (let i = -5; i < 21; i++) rect(x + 208 + Math.max(0, i - 3) * 3, y + 38 + i, 104, 1, haz);
    rect(x + 7, 446, 210, 8, '#100d20a0');
    halo(x + 226, 441, 30, '#ffb33f8c');
    c.drawImage(coche, x, y);
    for (const u of [x + 38, x + 176]) {
      disco(u, 437, 15, '#0e0e1a');
      disco(u, 437, 11, '#74656a');
      disco(u, 437, 10, '#191727');
      disco(u, 437, 7, oro);
      for (let a = 0; a < 6; a++) {
        const ang = (a * Math.PI) / 3 + (avance * 400) / 15;
        rect(u + 5 * Math.cos(ang) - 1, 436 + 5 * Math.sin(ang), 2, 2, '#603732');
      }
      disco(u, 437, 3, luz);
      rect(u - 2, 434, 3, 1, blanco);
    }
    // Primer plano: bolardos, cadenas, cantil y reflejos.
    const desplazamiento = Math.round(avance * 490);
    for (let a = -(desplazamiento % 160); a < w; a += 160) c.drawImage(muro, a, 484, 160, 40);
    for (let a = -(desplazamiento % 104); a < w; a += 104) {
      for (let j = 0; j < 104; j += 3) {
        const b = 470 + 11 * Math.sin((j / 104) * Math.PI);
        rect(a + j, b, 4, 3, tinta);
        rect(a + j, b, 2, 1, oro);
      }
      rect(a - 5, 465, 11, 19, tinta);
      rect(a - 7, 464, 15, 4, '#332335');
      rect(a - 6, 464, 12, 1, luz);
      rect(a - 4, 469, 2, 12, '#85513a');
    }
    cielo(524, 96, '#08132a', '#1c3761', '#07172f');
    for (let i = 0; i < w * 2; i++) {
      const a = (hash(i, 8) * w + Math.cos(i + t * 9) * 3 + w) % w,
        b = hash(i, 17) * 94;
      const reflejo = (a + desplazamiento * 0.48) % 80 < 17;
      rect(a, 526 + b, 2 + (i % 8), 1, reflejo ? (i % 2 ? '#e48845' : '#ffce87') : i % 3 ? '#385483' : '#111d3b');
    }
    charcos(c, p, t * 3.4, 524, 96, true);
    const bx = Math.round(centro + 69 - avance * 60),
      by = 562 + Math.round(2 * Math.sin(t * 11));
    halo(bx, by, 23, '#ff9e3366');
    for (let j = 0; j < 8; j++) {
      rect(bx - 14 + j, by + j, 29 - 2 * j, 1, j ? oro : blanco);
      rect(bx - j - 1, by - 9 + j, j + 1, 1, luz);
      rect(bx + 1, by - 10 + j, j + 1, 1, blanco);
    }
    for (let j = 0; j < 38; j++) rect(bx - 11 - j * 2, by + 7 + j * 0.41 + 2 * Math.sin(t * 12 + j), 1 + (j % 3), 1, j % 2 ? oro : blanco);
    for (let i = 0; i < 6; i++) rect(bx - 7 + Math.sin(i + t * 9) * 4, by + 10 + i * 3, 14 - i * 2, 1, oro);
    matizar(c, p);
    lluvia(c, t * 3.4, p);
  }
  pintar(0);
  return { canvas, pintar };
}

export function mountRide(host, { ms = 3400, onArrive = () => {}, estacion } = {}) {
  let scene, raf, start;
  function ajustar() {
    const w = Math.min(1200, Math.max(240, Math.round((H * host.clientWidth) / (host.clientHeight || H))));
    if (scene?.canvas.width === w) return;
    scene = renderRide(estacion, w);
    host.replaceChildren(scene.canvas);
  }
  ajustar();
  const preferencia = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finalizar = () => {
    if (preferencia.matches) {
      cancelAnimationFrame(raf);
      onArrive();
    }
  };
  preferencia.addEventListener('change', finalizar);
  const ro = new ResizeObserver(ajustar);
  ro.observe(host);
  function step(now) {
    start ??= now;
    const t = Math.min(1, (now - start) / ms);
    scene.pintar(t);
    if (t >= 1) onArrive();
    else raf = requestAnimationFrame(step);
  }
  raf = requestAnimationFrame(step);
  return {
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      preferencia.removeEventListener('change', finalizar);
      scene.canvas.remove();
    },
  };
}
