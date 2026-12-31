import { diaLector } from '../../domain/miDiaLector';
import { semanaLectora } from '../../domain/semanaLectora';

// Solo sale de la biblioteca esta señal. No viajan al edificio títulos, cifras ni fechas.
export function estadoBalcon(books, log, hoy) {
  if (!diaLector(books, log, hoy).sesiones) return 'cerrado';
  const metas = semanaLectora(books, hoy).days[0].items;
  return metas.length && metas.every((m) => m.done) ? 'barco' : 'abierto';
}
export const descripcionBalcon = {
  cerrado: 'Libro cerrado. Aún no has registrado lectura hoy.',
  abierto: 'Libro abierto. Has leído hoy.',
  barco: 'Barquito dorado. Has cumplido todas las metas de hoy.',
};

const limitar = (n) => Math.min(1, Math.max(0, n));

// Coordenadas en píxeles de la lámina de la barandilla, desde su base hacia arriba.
// Al reducir el movimiento el reloj del muelle entrega directamente el paso 16.
export function dibujarBalcon(c, x, z, estado, t, plano = false, fase = 0) {
  const r = (u, v, w, h, color) => c.rect(x + u / 40, z + v / 40, w, h, color);
  const halo = (u, v, radio, a) => c.halo(x + u / 40, z + v / 40, radio, a);
  const tinta = '#24192a',
    laton = '#bc6322',
    oro = '#ffb321',
    luz = '#fff6ab',
    verde = '#084247';
  const abrir = estado === 'cerrado' ? 0 : limitar((t - 4) / 4);
  const premio = estado === 'barco' ? limitar((t - 8) / 7) : 0;
  // Repisa de nogal y lámpara de latón con pantalla de cristal verde.
  r(9, 19, 75, 5, tinta);
  r(10, 21, 73, 2, '#ac5934');
  r(10, 23, 73, 1, '#ffb55e');
  r(12, 24, 12, 3, tinta);
  r(14, 25, 9, 2, oro);
  r(14, 26, 4, 13, tinta);
  r(15, 27, 2, 11, laton);
  r(16, 36, 9, 3, tinta);
  r(16, 37, 8, 1, oro);
  if (abrir) halo(25, 33, 23, abrir * 0.98);
  r(18, 34, 17, 6, tinta);
  r(20, 40, 13, 2, tinta);
  r(21, 37, 11, 4, '#0d5641');
  r(22, 39, 7, 1, '#92d960');
  r(19, 35, 15, 2, abrir > 0.25 ? oro : '#487851');
  if (abrir > 0.5) r(21, 33, 11, 3, luz);
  // La cubierta se despliega hacia la izquierda y deja ver el pliego.
  if (!abrir) {
    r(29, 24, 31, 16, tinta);
    r(31, 26, 27, 3, '#ffda93');
    r(30, 29, 29, 10, verde);
    r(32, 38, 24, 1, '#239382');
    r(31, 29, 2, 9, '#256866');
    r(41, 30, 8, 1, oro);
    r(39, 31, 12, 1, luz);
    for (let i = 0; i < 5; i++) {
      r(44 - i, 33, 1, 5 - i, oro);
      r(46 + i, 33, 1, 5 - i, luz);
    }
  } else {
    const ancho = Math.round(16 * abrir);
    for (let i = -ancho; i < 17; i++) {
      const h = 7 + Math.round(3 * Math.sin(Math.abs(i) * 0.19));
      r(44 + i, 24, 1, h + 3, tinta);
      r(44 + i, 25, 1, h, verde);
      r(44 + i, 27, 1, h - 2, '#d58d46');
      r(44 + i, 29, 1, h - 4, i === 0 ? '#ab5a23' : '#fff3ba');
      if (Math.abs(i) > 2 && Math.abs(i) < 14) r(44 + i, h + 23, 1, 1, '#dca461');
      if (i !== 0 && Math.abs(i) < 15) r(44 + i, h + 25, 1, 1, '#fffef1');
    }
    if (abrir < 1) r(43 - ancho, 28, 3, 7 + Math.round(10 * Math.sin(abrir * Math.PI)), verde);
    for (let i = 0; i < 14; i++) {
      const dx = Math.round(3 * Math.sin(t * 0.62 - i * 0.15) * (i / 14) ** 2);
      r(42 + dx, 28 - i, 5, 1, tinta);
      r(43 + dx, 28 - i, 3, 1, '#f03735');
      r(43 + dx, 28 - i, 1, 1, '#ff9461');
    }
  }
  if (!premio) return;
  const y = 34 + Math.round(7 * limitar((fase - .48) * 2)) + Math.round((plano ? 6 : 11) * premio + Math.sin(t * 0.42));
  halo(45, y + 5, 23, 0.94 * premio);
  for (let j = 0; j < 5; j++) {
    const u = 32 + Math.round(j * 6.4 + 3 * Math.sin(t * 0.5 + j));
    const v = 35 + Math.round((y - 35) * ((t * 0.13 + j * 0.37) % 1));
    r(u, v, 2, 2, j % 2 ? oro : luz);
  }
  const w = Math.round(premio * (plano ? 10 : 13));
  for (let i = -w; i <= w; i++) {
    const borde = Math.round(Math.abs(i) * 0.37);
    const h = Math.round((w - Math.abs(i)) * 0.44);
    r(45 + i, y + borde, 1, h + 2, laton);
    r(45 + i, y + borde + 1, 1, h + 1, i < 0 ? oro : '#ffd32f');
    r(45 + i, y + borde + h + 2, 1, 1, luz);
  }
  for (let i = 0; i < w - 2; i++) {
    r(43 - i, y + 9, 1, w - i - 2, '#ffce30');
    r(47 + i, y + 9, 1, w - i - 2, '#fff6ac');
  }
  r(45, y + 7, 1, w + 2, '#ad4b10');
  r(45, y + 7 + w, Math.max(1, Math.round(w * 0.4)), 2, '#f14d29');
}
