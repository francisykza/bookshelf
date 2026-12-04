// Las divisas de Libotown (Design System, Fase 1; docs/DESIGN_SYSTEM.md): su nombre, su dibujo y la línea que se lee al tocar su
// cápsula (`CurrencyPill`): cómo se gana y dónde se gasta. Las líneas solo dicen lo que la app hace de verdad. Los Libocoins y las
// Plumas son los dibujos de Francisco (recortados de su material); el grano es el del café; la estrella, la ficha, el garbanzo
// y el sello son dibujos propios de píxel, una cuadrícula de letras por fila («.» transparente).
import { GRANO } from '../../features/edificio/cafe/cafeIconos.js';

const ESTRELLA = {
  paleta: { k: '#6b3a10', a: '#f0b23e', A: '#ffe08a' },
  filas: ['....k....', '...kAk...', 'kkkkAkkkk', 'kAaaaaaak', '.kaaaaak.', '..kaaak..', '.kaaaaak.', '.kaakaak.', 'kaak.kaak', 'kkk...kkk'],
};

const FICHA = {
  paleta: { k: '#3a1a12', r: '#b8402e', w: '#f6efe2', y: '#e4b54a' },
  filas: ['..kkkkk..', '.krwrwrk.', 'krrkkkrrk', 'kwkyyykwk', 'krkyyykrk', 'kwkyyykwk', 'krrkkkrrk', '.krwrwrk.', '..kkkkk..'],
};

const GARBANZO = {
  paleta: { k: '#7a5526', b: '#e3c27a', B: '#c89a4a', l: '#f3dfa8' },
  filas: ['...kkk...', '.kkblbk..', 'kbblbbbk.', 'kbbbbBbbk', 'kbbbbbBbk', '.kbbbbBk.', '..kkkkk..'],
};

const SELLO = {
  paleta: { k: '#6b5344', w: '#f6efe2', r: '#4a6b8e', R: '#2f4a66' },
  filas: ['k.k.k.k.k', '.wwwwwww.', 'kwrrrrrwk', '.wrRRRrw.', 'kwrRwRrwk', '.wrRRRrw.', 'kwrrrrrwk', '.wwwwwww.', 'k.k.k.k.k'],
};

/** Un dibujo de Francisco en varios tamaños (`/assets/libo/<base>-{24,48,96,192}.webp`). */
const imagen = (base) => ({ base, tamanos: [24, 48, 96, 192] });

export const DIVISAS = Object.freeze({
  libocoins: {
    id: 'libocoins',
    nombre: 'Libocoins',
    titulo: 'Libocoins',
    icono: imagen('libocoin'),
    explica: 'Se ganan leyendo, con el café y con las misiones; se gastan en el almacén y en su planta de ropa.',
  },
  granos: {
    id: 'granos',
    nombre: 'granos',
    titulo: 'Granos',
    icono: GRANO,
    explica: 'La moneda del café: se ganan atendiendo y solo sirven allí, para libros y muebles del café.',
  },
  reputacion: {
    id: 'reputacion',
    nombre: 'de reputación',
    titulo: 'Reputación',
    icono: ESTRELLA,
    explica: 'Se gana atendiendo bien a cada cliente del café; al llenar la barra, el café sube de nivel.',
  },
  fichas: {
    id: 'fichas',
    nombre: 'fichas',
    titulo: 'Fichas',
    icono: FICHA,
    explica: 'Se ganan en las mesas del casino; se canjean en su caja por la ropa del casino y el conejo de la chistera.',
  },
  garbanzos: {
    id: 'garbanzos',
    nombre: 'garbanzos',
    titulo: 'Garbanzos',
    icono: GARBANZO,
    explica: 'Se dan por jugar en el casino; sirven para apostar con un amigo y para la lata de los garbanzos.',
  },
  sellos: {
    id: 'sellos',
    nombre: 'sellos',
    titulo: 'Sellos',
    icono: SELLO,
    explica: 'Eran de La estiba y la pared de premios de la Lonja, cerrada por ahora: los que tienes se guardan.',
  },
  plumas: {
    id: 'plumas',
    nombre: 'Plumas',
    titulo: 'Plumas',
    icono: imagen('plumas'),
    explica: 'Cada encargo del día de don Celestino da 10; con 90 llega una pieza de tu miniatura.',
  },
});

/** La divisa de ese id; un id que no existe es un error de programación, no algo que deba pintarse a medias. */
export function divisa(id) {
  const d = DIVISAS[id];
  if (!d) throw new Error(`Divisa desconocida: ${id}`);
  return d;
}

/**
 * La cifra con punto de millares desde 1.000 («6.313», «2.886»). `toLocaleString('es-ES')` no agrupa las cifras de cuatro
 * dígitos («6313»), y en una cápsula se leen mejor separadas. Sin decimales: las divisas son enteras.
 */
export function formatoCantidad(n) {
  const entero = Math.trunc(Number(n) || 0);
  const signo = entero < 0 ? '−' : '';
  return signo + String(Math.abs(entero)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Lo que oye un lector de pantalla en la cápsula: «6.313 Libocoins». */
export const etiquetaCantidad = (id, n) => `${formatoCantidad(n)} ${divisa(id).nombre}`;
