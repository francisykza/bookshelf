import { hash } from '../minigames/libreria-puerto/raster';
import { ambiente, escuchar } from './ambiente';

// Cénit, cielo medio y horizonte de cada franja, en los tres climas.
const tonos = {
  alba: ['#6d72b2 #f49998 #ffdb96', '#666d90 #b397ad #f4bc9e', '#444968 #9a788c #eba082'],
  dia: ['#2885c5 #67c8ed #fff2c6', '#6288a6 #a3bac7 #e6decb', '#384e72 #697f99 #c8c9cd'],
  tarde: ['#392b70 #c36185 #ffac55', '#493f76 #a85e84 #fc9c69', '#2d2955 #764870 #f58b67'],
  noche: ['#070e2c #192451 #624779', '#121931 #2c3153 #555079', '#0c1128 #212942 #404868'],
};
const mezcla = (a, b, f) => a + (b - a) * f;
export function paleta({ hora, clima } = ambiente()) {
  const nubosidad = { despejado: 0, nublado: 1, lluvia: 2 }[clima];
  const colores = tonos[hora][nubosidad].split(' ').flatMap((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)));
  const dia = { alba: 0.63, dia: 1, tarde: 0.26, noche: 0 }[hora];
  return {
    colores,
    dia: dia * (1 - nubosidad * 0.15),
    nubes: nubosidad,
    lluvia: clima === 'lluvia' ? 1 : 0,
    estrellas: hora === 'noche' ? 1 : 0,
    calido: hora === 'alba' || hora === 'tarde' ? 1 : 0,
    luces: Math.min(1, 1 - dia + nubosidad * 0.14),
  };
}
function fundir(a, b, f) {
  if (f >= 1) return b;
  const p = { colores: b.colores.map((v, i) => mezcla(a.colores[i], v, f)) };
  for (const k of ['dia', 'nubes', 'lluvia', 'estrellas', 'calido', 'luces']) p[k] = mezcla(a[k], b[k], f);
  return p;
}
export function lienzo(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
export function cielo(c, p, t, panorama = false) {
  const { width: w, height: h } = c.canvas;
  const g = c.createLinearGradient(0, 0, 0, h);
  for (let i = 0; i < 3; i++)
    g.addColorStop(
      [0, 0.56, 1][i],
      'rgb(' +
        p.colores
          .slice(i * 3, i * 3 + 3)
          .map(Math.round)
          .join(',') +
        ')',
    );
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  if (p.estrellas) {
    c.globalAlpha = p.estrellas * (1 - p.nubes * 0.48);
    c.fillStyle = '#ffefcf';
    for (let i = 0; i < w * 0.65; i++) c.fillRect(Math.floor(hash(i, 18) * w), Math.floor(hash(i, 20) * h * 0.88), 1, 1);
  }
  c.globalAlpha = 1;
  if (!panorama && p.nubes < 1.6) {
    const x = w * 0.13,
      y = h * 0.34;
    c.globalAlpha = (1 - p.nubes / 1.6) * 0.96;
    c.fillStyle = '#ffebae';
    c.beginPath();
    c.arc(x, y, h * 0.032, 0, Math.PI * 2);
    c.fill();
  }
  // Dos estratos de nubes en píxeles. Comparten la inclinación y la dirección del viento.
  for (let k = 0; k < 2; k++) {
    const n = Math.ceil(w / 40);
    for (let i = 0; i < n; i++) {
      const a = hash(i + 3, k + 1);
      const x = ((i * 43 + t * (k ? 6 : 2.5)) % (w + 120)) - 60;
      const y = h * (0.12 + hash(i + 8, k + 2) * 0.73);
      const escala = h / 340;
      const sombra = p.nubes > 1.3 ? '#282443' : p.dia > 0.43 ? '#fff5ed' : '#514163';
      const borde = p.calido > 0.5 ? '#ffa17f' : '#bccce4';
      // Bancos de varios lóbulos, con el borde inferior iluminado a contraluz.
      for (let j = 0; j < 5; j++) {
        const r = hash(i * 5 + j, k + 40);
        const xx = Math.round(x + j * 12);
        const yy = Math.round(y + (r - 0.5) * 7 * escala);
        const rx = 10 + Math.round(10 * r);
        const ry = (4 + p.nubes * 3) * escala * (0.5 + r);
        for (let u = -rx; u < rx; u += 2) {
          const radio = Math.sqrt(1 - (u / rx) ** 2) * ry;
          const base = yy + Math.round(radio * 0.55);
          const alto = Math.round(radio * 1.55);
          if (!alto) continue;
          c.globalAlpha = (0.08 + p.nubes * 0.12) * (0.6 + a * 0.4);
          c.fillStyle = sombra;
          c.fillRect(xx + u, base - alto, 2, alto);
          c.fillStyle = borde;
          c.fillRect(xx + u, base, 2, 1 + Math.round(radio * 0.2));
        }
      }
    }
  }
  c.globalAlpha = 1;
}
export function lluvia(c, t, p) {
  if (!p.lluvia) return;
  const { width: w, height: h } = c.canvas;
  c.save();
  c.strokeStyle = '#d2e7ff';
  c.lineWidth = 0.85;
  for (let k = 0; k < 2; k++) {
    c.globalAlpha = p.lluvia * (k ? 0.46 : 0.23);
    c.beginPath();
    for (let i = k; i < w * 0.72; i += 2) {
      const v = t * (k ? 410 : 240);
      const y = ((hash(i, 8) * h + v) % (h + 18)) - 12;
      const x = (((hash(i, 7) * w - v * 0.29) % w) + w) % w;
      c.moveTo(x, y);
      c.lineTo(x - (k ? 3 : 1.6), y + (k ? 10 : 5.5));
    }
    c.stroke();
  }
  c.restore();
}
export function charcos(c, p, t, y, h, agua = false) {
  if (!p.lluvia) return;
  const w = c.canvas.width;
  c.save();
  c.fillStyle = '#1d294a';
  c.globalAlpha = 0.22 * p.lluvia;
  c.fillRect(0, y, w, h);
  if (!agua) {
    for (const pos of [0.16, 0.432, 0.568, 0.84]) {
      const x = w * pos;
      const glow = c.createLinearGradient(x - w * 0.045, 0, x + w * 0.045, 0);
      glow.addColorStop(0, '#ff912500');
      glow.addColorStop(0.5, '#ffb54d');
      glow.addColorStop(1, '#ff912500');
      c.globalAlpha = p.lluvia * p.luces * 0.32;
      c.fillStyle = glow;
      c.fillRect(x - w * 0.045, y, w * 0.09, h);
      for (let j = 0; j < h; j += 2) {
        const r = hash(j, x);
        c.globalAlpha = p.lluvia * p.luces * (0.24 + 0.15 * Math.sin(t * 3 + j)) * (1 - (j / h) * 0.6);
        c.fillStyle = r > 0.45 ? '#ffc157' : '#fff1c1';
        c.fillRect(Math.floor(x - w * 0.026 * r), y + j, 1 + Math.round(w * 0.045 * r), 1);
      }
    }
  }
  for (let i = 0; i < w * 0.82; i++) {
    const col = i % 5;
    const x = w * ((col + 0.5) / 5 + (hash(i, 16) - 0.5) * 0.084);
    const v = hash(i, 28);
    c.globalAlpha = p.lluvia * (0.15 + 0.34 * p.luces) * (0.73 + 0.25 * Math.sin(t * 2 + i));
    c.fillStyle = i % 3 ? '#ffa952' : '#ffedb9';
    c.fillRect(Math.round(x), Math.round(y + v * h), 2 + (i % 8), 1);
  }
  for (let i = 0; i < w / 11; i++) {
    const fase = t * 1.35 + hash(i, 3);
    const f = fase % 1;
    const x = hash(i + Math.floor(fase), 9) * w,
      b = y + hash(i + Math.floor(fase), 14) * h;
    c.strokeStyle = '#c9e6ff';
    c.globalAlpha = p.lluvia * (1 - f) * 0.78;
    c.beginPath();
    c.ellipse(x, b, 1 + f * (agua ? 9 : 5), 0.45 + f * 1.4, 0, 0, Math.PI * 2);
    c.stroke();
    if (f < 0.25) {
      c.fillStyle = '#fff5d5';
      c.fillRect(x - 2, b - 2, 1, 1);
      c.fillRect(x + 1, b - 3, 1, 1);
    }
  }
  c.restore();
}
export function matizar(c, p) {
  c.save();
  const { width: w, height: h } = c.canvas;
  c.globalCompositeOperation = 'screen';
  c.globalAlpha = p.dia * 0.28;
  c.fillStyle = p.calido > 0.45 ? '#ffbb7d' : '#96cdeb';
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = p.estrellas * 0.1 + p.nubes * 0.035;
  c.fillStyle = '#0a163a';
  c.fillRect(0, 0, w, h);
  c.restore();
}

// El lienzo solo contiene precipitación. Las placas y los controles quedan encima.
export function atmosfera(host, actualizar, animar, conMuelle = false) {
  const gotas = lienzo(320, 640);
  gotas.setAttribute('aria-hidden', 'true');
  gotas.className = 'lluvia336';
  gotas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated';
  host.append(gotas);
  const c = gotas.getContext('2d');
  const reducido = matchMedia('(prefers-reduced-motion: reduce)');
  let previo = paleta(),
    destino = previo,
    p = previo;
  let pausado = false;
  let timer,
    ultimo = -Infinity,
    inicio = -Infinity;
  function pintar() {
    clearTimeout(timer);
    if (pausado || document.hidden) return;
    const ahora = performance.now(),
      t = reducido.matches ? 0 : ahora / 1000;
    const f = reducido.matches ? 1 : Math.min(1, (ahora - inicio) / 1200);
    p = fundir(previo, destino, f * f * (3 - 2 * f));
    const activa = animar?.(t, reducido.matches);
    gotas.hidden = !p.lluvia;
    if (p.lluvia) {
      c.clearRect(0, 0, 320, 640);
      lluvia(c, t, p);
    }
    // La lluvia mantiene su cadencia. El muelle y sus reflejos avanzan juntos cada ~220 ms.
    if (ahora - ultimo >= (conMuelle ? 215 : 180) || f < 1 || previo !== destino) {
      actualizar(p, t, reducido.matches);
      ultimo = ahora;
      if (f === 1) previo = destino;
    }
    if (!reducido.matches) timer = setTimeout(pintar, p.lluvia || f < 1 ? 60 : activa || conMuelle ? 110 : 320);
  }
  function cambiar() {
    const a = ambiente();
    gotas.dataset.hora = a.hora;
    gotas.dataset.clima = a.clima;
    previo = p;
    destino = paleta(a);
    inicio = performance.now();
    if (ultimo === -Infinity) inicio = -Infinity;
    pintar();
  }
  function reanudar() {
    ultimo = -Infinity;
    pintar();
  }
  const parar = escuchar(cambiar);
  cambiar();
  reducido.addEventListener('change', reanudar);
  document.addEventListener('visibilitychange', reanudar);
  function detener() {
    clearTimeout(timer);
    parar();
    gotas.remove();
    reducido.removeEventListener('change', reanudar);
    document.removeEventListener('visibilitychange', reanudar);
  }
  detener.pausar = (valor) => {
    if (pausado === valor) return;
    pausado = valor;
    if (valor) clearTimeout(timer);
    else reanudar();
  };
  return detener;
}

// El fondo de la alternativa 2D queda detrás de las fachadas y sus zonas táctiles.
export function fondoPlano(w, h, mascara, base) {
  const ctx = lienzo(w, h).getContext('2d', { willReadFrequently: true });
  const imagen = base.slice();
  return (p, t) => {
    cielo(ctx, p, t);
    const pix = new Uint32Array(ctx.getImageData(0, 0, w, h).data.buffer);
    for (let i = 0; i < pix.length; i++) if (mascara[i]) imagen[i] = pix[i];
    return imagen;
  };
}
