import { abrirVentana } from './vuelta339';
import { dibujarBalcon } from './balcon338';
import { escuchar } from './ambiente';
import { paleta, charcos } from './cielo336';
// Las láminas se sitúan en coordenadas del edificio en ambas cámaras.
// Los rótulos interactivos y los interiores reales siguen en sus capas originales.
import { FACADE_PARTS, FLATS, alturas } from './facade';
import { hash } from '../minigames/libreria-puerto/raster';
const { BD, GROUND_H, FLOOR_H, SIGN_Y } = FACADE_PARTS;
const escala = 40;
function lamina(w, h, y, z) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * escala);
  canvas.height = Math.round(h * escala);
  const c = canvas.getContext('2d');
  function rect(x, b, a, l, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x * escala), Math.round((z + h - b) * escala) - l, a, l);
  }
  function halo(x, b, radio, fuerza) {
    const u = x * escala,
      v = (z + h - b) * escala;
    const g = c.createRadialGradient(u, v, 0, u, v, radio);
    g.addColorStop(0, '#ffb32c');
    g.addColorStop(1, '#ff8b1800');
    c.globalAlpha = fuerza;
    c.fillStyle = g;
    c.fillRect(u - radio, v - radio, 2 * radio, 2 * radio);
    c.globalAlpha = 1;
  }
  return { canvas, w, h, y, z, rect, halo, limpiar: () => c.clearRect(0, 0, canvas.width, canvas.height) };
}

const flores = {
  primavera: ['#244836', '#69953c', '#ed607e', '#ffadac'],
  verano: ['#164139', '#509140', '#fff1bb', '#f9b031'],
  otono: ['#782c29', '#bb4c20', '#ff8530', '#ffcc53'],
  invierno: ['#123543', '#306555', '#f04137', '#dae9f4'],
};

export function adornos({ plantas, estacion, mia, balcon, entrada, plano = false, realce = 0 }) {
  const { TOP, SIGN_Z0, SIGN_Z1 } = alturas(plantas);
  const frente = lamina(8, TOP + 2.25, BD + 0.185, 0);
  const hierros = lamina(8, TOP + 2.25, BD + 0.49, 0);
  const cartel = lamina(8, 1.65, SIGN_Y + 0.03, SIGN_Z0 + realce - 0.04);
  const colores = flores[estacion];
  const oro = '#ffd37a',
    tinta = '#392334',
    nogal = '#774133';
  function jardinera(x, z, n, t, ancho = 24) {
    if (!colores) return;
    const [sombra, hoja, flor, luz] = colores;
    const r = hierros.rect;
    r(x, z, ancho, 7, '#572823');
    r(x + 0.04, z + 0.04, ancho - 4, 5, '#c16439');
    r(x - 0.02, z + 0.14, ancho + 2, 2, '#ee9862');
    for (let j = 0; j < ancho - 2; j += 2) {
      const u = x + (j + Math.round(1.4 * Math.sin(t * 0.38 + n + j * 0.18))) / 40;
      const v = z + 0.18 + hash(j, n) * 0.13;
      r(u, z + 0.17, 4, Math.round((v - z - 0.17) * 40) + 3, sombra);
      r(u, v, 3, 3, hoja);
      if (hash(n, j + 17) > 0.32) {
        r(u, v + 0.04, 4, 3, flor);
        r(u + 0.02, v + 0.1, 2, 2, luz);
      }
    }
  }
  function farol(x, z, brillo) {
    const r = hierros.rect;
    hierros.halo(x, z, 23, brillo * 0.63);
    r(x - 0.12, z - 0.16, 10, 14, tinta);
    r(x - 0.16, z + 0.17, 13, 2, nogal);
    r(x - 0.06, z + 0.22, 5, 3, tinta);
    r(x - 0.07, z - 0.09, 6, 9, brillo > 0.1 ? oro : '#a47441');
    if (brillo > 0.45) r(x - 0.04, z - 0.07, 3, 7, '#fff7bd');
  }
  function pintar(t) {
    const ambiente=paleta();
    const luz = (i) => (.2+.8*ambiente.luces)*Math.max(0, Math.min(1, (t - i) / 2));
    // La última luz se enciende en el paso 9. Acercar la cámara no cambia el alumbrado.
    const paso = Math.min(t, 9);
    const cambio = frente.paso !== paso || frente.luces !== ambiente.luces;
    if (cambio) {
      frente.paso = paso;
      frente.luces=ambiente.luces;
      frente.limpiar();
      cartel.limpiar();
      const r = frente.rect;
      for (let k = 0; k < plantas; k++) {
        const z = GROUND_H + k * FLOOR_H + 0.75,
          encendido = luz(2 + k);
        for (const x of [3.35, 4.2]) {
          if (encendido < 1) r(x, z, 18, 36, 'rgba(39,31,61,' + 0.84 * (1 - encendido) + ')');
          frente.halo(x + 0.225, z + 0.45, 28, 0.32 * encendido);
          r(x + 0.2, z, 2, 36, nogal);
          r(x, z + 0.6, 18, 2, nogal);
          r(x - 0.09, z - 0.075, 25, 2, '#ffe0a6');
        }
      }
      for (const x of [0.85, 7.15]) {
        r(x - 0.025, TOP + 0.55, 2, 42, nogal);
        r(x - 0.35, TOP + 1.23, 28, 2, nogal);
        frente.halo(x, TOP + 1, 36, 0.42 * luz(6));
      }
      const z = SIGN_Z1 + realce;
      for (const x of [2.67, 4, 5.33]) {
        cartel.rect(x - 0.04, z, 3, 10, tinta);
        cartel.rect(x - 0.115, z + 0.09, 10, 4, nogal);
        cartel.rect(x - 0.075, z + 0.04, 7, 2, luz(7) > 0.3 ? oro : nogal);
        cartel.halo(x, z - 0.08, 18, 0.54 * luz(7));
      }
      for (const x of [2.08, 5.76]) for (const b of [z - 0.18, z - 1.04]) cartel.rect(x, b, 4, 4, '#a85e24');
    }
    hierros.limpiar();
    const r = hierros.rect;
    for (const [i, f] of FLATS.slice(0, plantas * 2).entries()) {
      const z = f.z0 + 0.45;
      for (const [a, b] of f.wins) {
        for (const x of [a - 0.19, b + 0.12]) {
          r(x, z + 0.52, 4, 4, tinta);
          r(x + 0.02, z + 0.59, 2, 2, oro);
        }
        for (let j = 0; j < 4; j++) {
          const x = a - 0.14 + j * 0.28;
          for (let d = -3; d <= 3; d++) {
            const off = (4 - Math.abs(d)) / 40;
            r(x + 0.09 + d / 40, z + 0.24 + off, 2, 2, tinta);
            r(x + 0.09 + d / 40, z + 0.24 - off, 2, 2, tinta);
          }
        }
      }
      const lector = mia === f.puerta && (entrada?.balcon ?? balcon);
      const base = lector && plano ? z + 0.26 : z;
      const fase = lector ? entrada?.fase ?? 0 : 0;
      if (fase) abrirVentana(hierros, f.x0, base, fase);
      if (lector) dibujarBalcon(hierros, f.x0, base, lector, fase ? Math.max(t,16) : t, plano, entrada?.especial ? fase : 0);
      jardinera(f.x0 + (lector ? 0.04 : 0.23), base + 0.45, i + 3, t, lector ? 17 : 26);
      if (mia === f.puerta) {
        // Lúa en la barandilla de tu piso, junto a la llave de la placa.
        const x = f.x1 - (lector ? 0.83 : 0.97),
          y = base + 0.56;
        r(x + 0.04, y, 14, 14, tinta);
        r(x + 0.07, y + 0.03, 12, 12, '#fff0c8');
        r(x, y + 0.23, 17, 8, '#fff5dc');
        r(x + 0.05, y + 0.2, 13, 11, '#fff5dc');
        r(x + 0.1, y + 0.46, 9, 2, '#fff5dc');
        for (const u of [x, x + 0.325]) {
          r(u, y + 0.03, 4, 6, '#c6b6a2');
          r(u + 0.025, y + 0.08, 2, 4, '#fff5dc');
        }
        r(x + 0.18, y + 0.08, 3, 2, '#c74e28');
        r(x + 0.04, y + 0.17, 14, 3, '#26797d');
        for (const u of [x + 0.05, x + 0.255]) {
          r(u, y + 0.25, 5, 5, '#d58a27');
          const mira = fase ? fase > .3 && fase < .8 : lector === 'barco' && t >= 10;
          r(u + (mira ? 0 : 0.025), y + (mira ? 0.32 : 0.29), 3, fase > .16 && fase < .29 ? 1 : 4, '#271828');
          r(u + 0.04, y + (mira ? 0.37 : 0.34), 1, 1, '#ffffff');
        }
        r(x + 0.18, y + 0.21, 3, 2, '#d97f2e');
      }
    }
    jardinera(0.19, TOP + 0.03, 6, t, 44);
    jardinera(6.7, TOP + 0.03, 2, t, 44);
    jardinera(7.21, 0.16, 8, t, 24);
    if (colores)
      for (const x of [0.06, 7.82])
        for (let j = 0; j < 45; j++) {
          const u = x + 0.055 * Math.sin(j * 0.5 + t * 0.16),
            v = TOP - 0.4 - j * 0.123;
          r(u, v, 4, 6, colores[0]);
          r(u + (j % 2 ? 0.055 : -0.055), v, 4, 3, colores[1]);
          if (j % 6 === 0) r(u, v + 0.07, 3, 3, colores[2]);
        }
    farol(3.12, 1.91, luz(0));
    farol(4.88, 1.91, luz(1));
    // Insignia del portal.
    for (let i = 0; i < 5; i++) {
      r(3.76 + i * 0.025, 1.93 - i * 0.025, 20 - 2 * i, 1, oro);
      r(3.97 - i * 0.035, 2.1 - i * 0.035, 1 + i, 2, '#fff4bc');
      r(4.04, 2.12 - i * 0.035, 1 + i, 2, oro);
    }
    return cambio;
  }
  return { capas: [frente, hierros, cartel], pintar };
}

// Sillería del cantil. La primera hilada sobresale y la última se oscurece junto al agua.
export function muroDelMuelle() {
  const lienzo = document.createElement('canvas');
  lienzo.width = 160;
  lienzo.height = 16;
  const c = lienzo.getContext('2d');
  function trazo(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  trazo(0, 0, 160, 16, '#231f32');
  for (let fila = 0; fila < 3; fila++) {
    const y = [0, 5, 11][fila];
    const tonos = [
      ['#b28b76', '#a58070', '#957367'],
      ['#64515a', '#735b5a', '#675059'],
      ['#393748', '#463b49', '#443848'],
    ][fila];
    for (let i = -1; i < 8; i++) {
      const x = i * 20 + (fila === 1 ? 10 : 0);
      trazo(x, y, 19, fila === 1 ? 5 : 4, tonos[(i + fila + 2) % 3]);
      trazo(x + 1, y, 18, 1, ['#edc094', '#906c61', '#524655'][fila]);
      trazo(x, y + 1, 1, 3, '#493847');
      for (let j = 0; j < 5; j++) trazo(x + 2 + Math.floor(hash(i + 8, j) * 15), y + 1 + (j % 3), 2, 1, j % 2 ? '#2a192737' : '#ffe6b921');
    }
  }
  // Anillas de amarre de hierro con un filo de luz de los faroles.
  for (const x of [30, 130]) {
    trazo(x - 3, 3, 7, 5, '#302332');
    trazo(x - 1, 3, 3, 2, '#b88851');
    trazo(x - 3, 6, 7, 2, '#211d29');
    trazo(x - 3, 12, 7, 2, '#211d29');
    for (const lado of [-4, 3]) trazo(x + lado, 7, 2, 6, '#211d29');
    trazo(x - 3, 7, 5, 1, '#e7b572');
    trazo(x - 4, 8, 1, 3, '#b98959');
    trazo(x + 1, 12, 2, 1, '#956947');
  }
  trazo(0, 14, 160, 2, '#111f36a0');
  return lienzo;
}

export function marDelPuerto(plano = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const c = canvas.getContext('2d');
  const fondo = c.createLinearGradient(0, 0, 0, 192);
  fondo.addColorStop(0, '#1f3961');
  fondo.addColorStop(0.4, '#102847');
  fondo.addColorStop(1, '#193d59');
  function pintar(t) {
    c.fillStyle = fondo;
    c.fillRect(0, 0, 384, 192);
    for (let j = 0; j < 1250; j++) {
      const x = hash(j, 3) * 384,
        y = hash(j, 4) * 192;
      const v = Math.sin(x * 0.29 + y * 0.86 + t * 0.32);
      c.fillStyle = v > 0.68 ? '#365d85' : v < -0.5 ? '#0c2242' : '#204572';
      c.fillRect(Math.floor(x + v * 2), y | 0, 2 + (j % 8), 1);
    }
    for (const centro of [54, 114, 156, 195, 231, 283, 333]) {
      for (let j = 0; j < 116; j++) {
        const y = Math.floor(hash(j, centro) * 132),
          f = Math.sin(t * 0.43 + j * 14 + centro);
        c.globalAlpha = (1 - y / 155) * (0.65 + 0.33 * f);
        c.fillStyle = j % 3 === 0 ? '#ffe79d' : '#ed914c';
        c.fillRect(Math.floor(centro + f * 6 + (hash(centro, j) - 0.5) * 16), y, 2 + (j % 7), 1);
      }
    }
    c.globalAlpha = 1;
    if (!plano) {
      for (let j = 0; j < 12; j++) {
        c.fillStyle = 'rgba(6,15,34,' + (0.88 - j * 0.07) + ')';
        c.fillRect(0, j, 384, 1);
      }
    }
    charcos(c,paleta(),t*.22,0,plano?192:105,true);
    const x = Math.round(192 + 21 * Math.sin(t * 0.037)),
      y = (plano ? 50 : 21) + Math.round(1.6 * Math.sin(t * 0.29));
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i === 0 ? '#fffbd1' : '#ed932f';
      c.fillRect(x - 7 + i, y + i, 15 - 2 * i, 1);
      c.fillStyle = '#ffde71';
      c.fillRect(x - 1 - i, y - 6 + i, i + 1, 1);
      c.fillStyle = '#fff7c0';
      c.fillRect(x + 1, y - 7 + i, i + 1, 1);
    }
    for (let j = 0; j < 9; j++) {
      c.fillStyle = (j + t) % 4 === 0 ? '#ffe990' : '#ba763c';
      c.fillRect(x - 9 - j * 2, y + 4 + Math.round(2 * Math.sin(j + t * 0.2)), 1, 1);
    }
    c.fillStyle = '#ffb846';
    c.fillRect(x - 4, y + 6, 10, 1);
  }
  return { canvas, pintar };
}

// Un único reloj de baja frecuencia. El último estado también sirve de vista estática.
export function animarPuerto(dibujar, entrada) {
  const movimiento = matchMedia('(prefers-reduced-motion: reduce)');
  let paso = 0,
    timer;
  function pintar() {
    clearTimeout(timer);
    if (document.hidden) return;
    dibujar(movimiento.matches ? 16 : paso++);
    if (!movimiento.matches) timer = setTimeout(pintar, 220);
  }
  if (entrada) entrada.pintar = () => dibujar(movimiento.matches ? 16 : Math.max(0, paso - 1), true);
  const parar = escuchar(pintar);
  pintar();
  document.addEventListener('visibilitychange', pintar);
  movimiento.addEventListener('change', pintar);
  return () => {
    parar();
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', pintar);
    movimiento.removeEventListener('change', pintar);
  };
}
