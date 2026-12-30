import { hash, noise } from '../minigames/libreria-puerto/raster';

export function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Las dos siluetas se dibujan una sola vez. La costa opaca recorta el cielo.
export function cieloCubierto(fondo, linea, hora, clima) {
  const { width: w, height: h } = fondo;
  const canvas = lienzo(w, h);
  const ctx = canvas.getContext('2d');
  const lluvia = clima === 'lluvia';
  const [alto, bajo, sombra, borde] = {
    alba: ['#67648e', '#ffbcac', '#907b9f', '#c19bad'],
    dia: ['#567396', '#d2ddeb', '#768da9', '#a8bbce'],
    tarde: ['#45436c', '#ed998a', '#695780', '#997998'],
    noche: ['#11132c', '#534574', '#262344', '#3d3860'],
  }[hora];
  const base = lienzo(w, linea);
  const b = base.getContext('2d');
  const grad = b.createLinearGradient(0, linea - 80, 0, linea);
  grad.addColorStop(0, alto);
  grad.addColorStop(1, bajo);
  b.fillStyle = grad;
  b.fillRect(0, 0, w, linea);
  const capas = [0, 1].map((i) => {
    const nube = lienzo(w, linea);
    const c = nube.getContext('2d');
    for (let x = 0; x < w; x++) {
      const t = (2 * Math.PI * x) / w;
      const y =
        linea -
        23 -
        i * 16 +
        Math.round(7 * Math.sin(t * 5 + i * 2) + 4 * Math.cos(t * 9 + i) + 3 * Math.sin(t * 19) + noise(Math.sin(t) * 48 + 50, i + 4) * 4);
      c.fillStyle = i ? sombra : borde;
      c.fillRect(x, 0, 1, y);
      c.fillStyle = i ? alto : sombra;
      c.fillRect(x, 0, 1, y - 6 - Math.round(3 * Math.sin(t * 7)));
      c.fillStyle = i ? sombra : borde;
      c.fillRect(x, y - 2, 1, 2);
      c.fillStyle = i ? borde : bajo;
      c.fillRect(x, y, 1, 1);
    }
    return nube;
  });
  function pintar(paso) {
    ctx.drawImage(base, 0, 0);
    capas.forEach((c, i) => {
      const x = Math.floor(paso / (i ? 2 : 4)) % w;
      ctx.drawImage(c, x, 0);
      ctx.drawImage(c, x - w, 0);
    });
    ctx.drawImage(fondo, 0, 0);
    ctx.fillStyle = lluvia ? '#1e3668' : '#686184';
    ctx.globalAlpha = lluvia ? 0.32 : 0.12;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  pintar(0);
  return { canvas, pintar };
}

export function ondas(canvas, alto, banda, fases) {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#9db7d2';
  for (let f = 0; f < fases; f++) {
    for (let i = 0; i < 42; i++) {
      const r = (f + i) % fases;
      if (r === 3) continue;
      const x = Math.floor(hash(i, 17) * canvas.width);
      const y = f * banda + alto + 4 + Math.floor(hash(i, 81) * (banda - alto - 8));
      ctx.fillRect(x - r, y - 1, r * 2 + 1, 1);
      if (r) {
        ctx.fillRect(x - r - 1, y, 1, 1);
        ctx.fillRect(x + r + 1, y, 1, 1);
        ctx.fillRect(x - r, y + 1, r * 2 + 1, 1);
      }
    }
  }
}

export function precipitar(canvas, paso, cristal) {
  const { width: w, height: h } = canvas;
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, w, h);
  if (!cristal) {
    c.fillStyle = '#ceeaff99';
    for (let i = 0; i < 151; i++) {
      const t = paso * ((i % 2) + 1);
      const y = Math.floor(hash(i, 6) * h + t * 7) % h;
      const x = Math.floor(hash(i, 7) * w - ((t * 2) % w) + w) % w;
      c.fillRect(x, y, 1, 3);
      c.fillRect(x - 1, y + 3, 1, 2);
    }
    return;
  }
  // Las gotas pequeñas se unen a una vecina antes de resbalar y dejar una estela.
  for (let i = 0; i < 14; i++) {
    const t = (paso + i * 37) % 120;
    const x = 5 + Math.floor(hash(i, 11) * (w - 10));
    const inicio = 6 + Math.floor(hash(i, 12) * (h - 23));
    const y = inicio + Math.floor(Math.max(0, t - 52) ** 2 / 23);
    c.fillStyle = '#c8eaff66';
    if (t < 109) c.fillRect(x, Math.max(inicio, y - 14), 1, Math.min(14, y - inicio));
    if (t < 45) c.fillRect(x + 1, inicio - 9 + Math.floor(t / 5), 1, 2);
    if (y >= h || t > 108) continue;
    const r = t < 45 ? 1 : 2;
    c.fillStyle = '#122447bc';
    c.fillRect(x - r, y, r * 2 + 1, 2);
    c.fillRect(x - r + 1, y + 2, r * 2 - 1, 1);
    c.fillStyle = '#97c1e0cf';
    c.fillRect(x - r + 1, y - 1, r * 2 - 1, 3);
    c.fillStyle = '#fff9e2';
    c.fillRect(x - r + 1, y - 1, 1, 2);
    c.fillRect(x + 1, y + 1, 1, 1);
  }
}
