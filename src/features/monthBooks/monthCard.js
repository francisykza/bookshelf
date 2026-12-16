// Las tarjetas de «Tu mes en libros»: 1080 × 1920, dibujadas en un lienzo con la misma instantánea que enseña la pantalla, sin capturar nada del
// DOM y con las mismas piezas que el resumen (peanas, balda, estrella y rama). La primera lleva el podio, las cifras, hasta 6 libros más y el
// recuerdo; las siguientes, hasta 9 libros y su numeración. Pedir las imágenes va aparte, con un límite por cada una: ninguna bloquea la tarjeta.
import { estacionDelMes } from '../../domain/calendario';
import { hash, spineColor } from '../../domain/books';
import { cardPlan } from '../../domain/monthSummary';
import { portadaLegible } from '../../utils/portadaLegible';

const W = 1080;
const H = 1920;
const P = 48;
const PIE = 240;
const TEXTO = 'Georgia, Lora, serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const C = {
  fondo: '#f8edd4',
  papel: '#fbf1da',
  tinta: '#38291e',
  suave: '#6b5844',
  linea: '#ad8d60',
  marco: '#9a7c4b',
  madera: '#8c5a34',
  luz: '#dbb375',
  sombra: '#4b3021',
  burdeos: '#6f2a2e',
  marfil: '#fff4d7',
  numeral: '#ffdf9d',
  numeralSombra: '#4f2d21',
};
const PLANK = 24;
const GAP = 18;
const COL_GAP = 16;
const MAX_H = 760;
const CONCURRENCIA = 6;

/** Las portadas que han fallado hace poco no se vuelven a esperar al reabrir o cambiar una casilla; Reintentar borra la lista. */
const fallidas = new Map();
const RECUERDO_FALLO = 60_000;
export const olvidarFallidas = () => fallidas.clear();

function cargarUna(url, ms, signal) {
  return new Promise((resolve) => {
    const visto = fallidas.get(url);
    if (visto && Date.now() - visto < RECUERDO_FALLO) return resolve(null);
    const image = new Image();
    let hecho = false;
    const fin = (valor) => {
      if (hecho) return;
      hecho = true;
      clearTimeout(reloj);
      signal?.removeEventListener('abort', cancelar);
      if (!valor) {
        if (!signal?.aborted) fallidas.set(url, Date.now());
        image.src = '';
      }
      resolve(valor);
    };
    const cancelar = () => fin(null);
    const reloj = setTimeout(() => fin(null), ms);
    signal?.addEventListener('abort', cancelar);
    image.crossOrigin = 'anonymous';
    image.referrerPolicy = 'no-referrer';
    image.onload = () => {
      if (image.naturalWidth < 10) return fin(null);
      if (image.decode)
        return image.decode().then(
          () => fin(image),
          () => fin(image),
        );
      return fin(image);
    };
    image.onerror = () => fin(null);
    image.src = portadaLegible(url);
    return undefined;
  });
}

/** Rellena `memo` (id del libro → imagen o null) según llegan. Cada carga tiene su tope. */
export async function cargarPortadas(libros, memo, { ms = 6000, signal } = {}) {
  const cola = libros.filter((b) => b.cover && !memo.get(b.id));
  const trabajar = async () => {
    while (cola.length && !signal?.aborted) {
      const libro = cola.shift();
      memo.set(libro.id, await cargarUna(libro.cover, ms, signal));
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCIA }, trabajar));
  return memo;
}

const PIEZAS = ['podium-first', 'podium-second', 'podium-third', 'shelf', 'star', 'rama', 'rama-oro', 'destello'];
const telaDe = (book) => hash(String(book.isbn || book.title || book.id || '')) % 6;

export async function recursosPostal(mes, luz, libros, imagenes, ms, signal) {
  const estacion = estacionDelMes(Number(mes.slice(5)) - 1);
  const telas = new Set(libros.filter((b) => !imagenes.get(b.id)).map(telaDe));
  const [piezas, paisaje, fondos] = await Promise.all([
    cargarPiezas(ms),
    cargarUna('/assets/library/calendario-266/' + estacion + '-' + luz + '.webp', ms, signal),
    Promise.all([...telas].map(async (id) => [id, await cargarUna('/assets/library/mar-254/tela-' + id + '.webp', ms, signal)])),
  ]);
  return new Map([...piezas, ...fondos, ['paisaje', paisaje]]);
}
let piezasListas = null;
/** Las piezas de madera de la pantalla, las mismas en la tarjeta. Si alguna falla, se dibuja una versión sencilla en su lugar. */
export async function cargarPiezas(ms = 3000) {
  if (piezasListas) return piezasListas;
  const pares = await Promise.all(PIEZAS.map(async (id) => [id, await cargarUna(`/assets/puerto/acabado/${id}.svg`, ms)]));
  const mapa = new Map(pares);
  if (pares.every(([, img]) => img)) piezasListas = mapa;
  return mapa;
}

/** Espera a la letra de respaldo, sin depender de ella: con el tope agotado, la tarjeta sale con la del sistema. */
export function esperarFuentes(ms = 2500) {
  const pedir = Promise.all([document.fonts.load('700 56px Lora'), document.fonts.load('italic 46px Lora')]).catch(() => null);
  return Promise.race([pedir, new Promise((resolve) => setTimeout(resolve, ms))]);
}

/** Las líneas de un texto, a la mayor letra que lo deja entero; solo con el mínimo agotado se corta. */
function lineas(ctx, texto, ancho, maximo) {
  const out = [];
  let linea = '';
  for (const palabra of String(texto).split(/\s+/).filter(Boolean)) {
    const prueba = linea ? `${linea} ${palabra}` : palabra;
    if (ctx.measureText(prueba).width <= ancho) linea = prueba;
    else {
      if (linea) out.push(linea);
      linea = palabra;
    }
  }
  if (linea) out.push(linea);
  if (out.length <= maximo && !out.some((l) => ctx.measureText(l).width > ancho)) return { filas: out, cabe: true };
  const filas = out.slice(0, maximo);
  let ultima = filas[filas.length - 1] ?? '';
  while (ultima && ctx.measureText(`${ultima}…`).width > ancho) ultima = ultima.slice(0, -1);
  filas[filas.length - 1] = `${ultima.trimEnd()}…`;
  return { filas, cabe: false };
}

function ajustar(ctx, texto, ancho, maximo, font, grande, minimo) {
  let size = grande;
  let r;
  for (;;) {
    ctx.font = font(size);
    r = lineas(ctx, texto, ancho, maximo);
    if (r.cabe || size <= minimo) break;
    size -= 2;
  }
  return { size, filas: r.filas };
}

function pintar(ctx, filas, x, y, alto, { color = C.tinta, align = 'left' } = {}) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  filas.forEach((l, i) => ctx.fillText(l, x, y + i * alto));
  return filas.length * alto;
}

function escribir(ctx, texto, x, y, { font, color, align, ancho = W }) {
  ctx.font = font;
  return pintar(ctx, lineas(ctx, texto, ancho, 1).filas, x, y, 0, { color, align });
}

function cubierta(ctx, book, x, y, w, h, tela) {
  if (tela) {
    ctx.drawImage(tela, x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = C.marfil;
    ctx.shadowColor = '#180e0b';
    ctx.shadowBlur = 5;
    const fuente = (n) => 'bold ' + n + 'px ' + TEXTO;
    const titulo = ajustar(ctx, book.title, w * 0.82, 3, fuente, Math.round(w * 0.115), Math.max(10, Math.floor(w * 0.075)));
    ctx.font = fuente(titulo.size);
    titulo.filas.forEach((l, i) => ctx.fillText(l, x + w / 2, y + h * 0.085 + i * titulo.size * 1.06, w * 0.82));
    if (book.author) {
      ctx.font = fuente(Math.round(w * 0.077));
      ctx.fillText(book.author.toLocaleUpperCase('es'), x + w / 2, y + h * 0.84, w * 0.82);
    }
    ctx.restore();
    return;
  }
  ctx.fillStyle = spineColor(book);
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255, 244, 215, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
  const interior = w - 36;
  const fuente = (s) => `600 ${s}px ${TEXTO}`;
  const titulo = ajustar(ctx, book.title, interior, Math.max(4, Math.floor((h * 0.68) / 30)), fuente, Math.max(26, Math.round(w / 7)), 16);
  ctx.font = fuente(titulo.size);
  pintar(ctx, titulo.filas, x + w / 2, y + 22, Math.round(titulo.size * 1.22), { color: C.marfil, align: 'center' });
  if (book.author) {
    const fa = (s) => `italic ${s}px ${TEXTO}`;
    const autor = ajustar(ctx, book.author, interior, 2, fa, Math.max(18, Math.round(w / 11)), 14);
    ctx.font = fa(autor.size);
    const alto = Math.round(autor.size * 1.2);
    pintar(ctx, autor.filas, x + w / 2, y + h - 20 - autor.filas.length * alto, alto, { color: C.marfil, align: 'center' });
  }
}

function imagenEntera(ctx, imagen, x, y, w, h) {
  const k = Math.min(w / imagen.naturalWidth, h / imagen.naturalHeight);
  const iw = imagen.naturalWidth * k;
  const ih = imagen.naturalHeight * k;
  ctx.save();
  ctx.shadowColor = 'rgba(33, 20, 9, 0.34)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 5;
  ctx.drawImage(imagen, x + (w - iw) / 2, y + h - ih, iw, ih);
  ctx.restore();
}

function portada(ctx, item, imagen, piezas, x, y, w, h) {
  if (imagen) imagenEntera(ctx, imagen, x, y, w, h);
  else cubierta(ctx, item.book, x, y, w, h, piezas.get(telaDe(item.book)));
  if (item.count > 1) {
    const t = `${item.count} lecturas`;
    ctx.font = `600 ${Math.max(22, Math.round(w / 8))}px ${SANS}`;
    const bw = Math.min(w, ctx.measureText(t).width + 20);
    const bh = Math.max(34, Math.round(w / 5.5));
    ctx.fillStyle = C.burdeos;
    ctx.fillRect(x, y + h - bh, bw, bh);
    ctx.fillStyle = C.marfil;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(t, x + 10, y + h - bh / 2, bw - 20);
  }
}

/** La retícula con la que cada portada sale más grande en ese alto. */
function encaje(n, alto) {
  const ancho = W - 2 * P;
  let mejor = null;
  for (let cols = 1; cols <= Math.min(n, 6); cols += 1) {
    const filas = Math.ceil(n / cols);
    const porAncho = ((ancho - (cols - 1) * COL_GAP) / cols) * 1.5;
    const porAlto = (alto - GAP - filas * (PLANK + GAP)) / filas;
    const h = Math.floor(Math.min(porAncho, porAlto, MAX_H));
    if (!mejor || h > mejor.h) mejor = { cols, filas, h, w: Math.round((h * 2) / 3) };
  }
  return { ...mejor, alto: mejor.filas * (mejor.h + PLANK + GAP) + GAP };
}

function espejada(ctx, img, x, y, w, h) {
  if (!img) return;
  ctx.save();
  ctx.translate(x + w, y);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, w, h);
  ctx.restore();
}

/** Un título con una rama a cada lado. */
function ramas(ctx, piezas, texto, y, alto) {
  const pieza = piezas.get('rama');
  if (!pieza) return;
  const m = ctx.measureText(texto).width / 2;
  const w = 68;
  const h = 40;
  espejada(ctx, pieza, W / 2 - m - w - 16, y + (alto - h) / 2, w, h);
  ctx.drawImage(pieza, W / 2 + m + 16, y + (alto - h) / 2, w, h);
}

function tabla(ctx, piezas, x, y, w, h) {
  const pieza = piezas.get('shelf');
  if (pieza) return ctx.drawImage(pieza, x, y, w, h);
  ctx.fillStyle = C.madera;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.luz;
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = C.sombra;
  ctx.fillRect(x, y + h - 4, w, 4);
  return undefined;
}

function baldas(ctx, items, imagenes, piezas, y0, e) {
  for (let f = 0; f < e.filas; f += 1) {
    const fila = items.slice(f * e.cols, (f + 1) * e.cols);
    const y = y0 + GAP + f * (e.h + PLANK + GAP);
    const paso = e.w + COL_GAP;
    const ocupado = fila.length * e.w + (fila.length - 1) * (paso - e.w);
    const inicio = (W - ocupado) / 2;
    fila.forEach((item, i) => portada(ctx, item, imagenes.get(item.book.id), piezas, inicio + i * paso, y, e.w, e.h));
    tabla(ctx, piezas, P, y + e.h, W - 2 * P, PLANK);
  }
}

/** Ranking personal: 2–1–3, o los que haya, centrados y sin peanas vacías. Las proporciones son las de cada SVG. */
const PEANA = { first: 100 / 112, second: 76 / 112, third: 60 / 112 };
/** Centro vertical del panel frontal de cada dibujo, y tamaño del número según el alto de ese panel. */
const PANEL = { first: 53 / 100, second: 41 / 76, third: 33 / 60 };
const NUMERO = { first: 0.2, second: 0.2, third: 0.13 };
const ALTO_TAPA = { first: 1.05, second: 0.96, third: 0.96 };
const ESCENAS = {
  1: [{ puesto: 0, tipo: 'first' }],
  2: [
    { puesto: 1, tipo: 'second' },
    { puesto: 0, tipo: 'first' },
  ],
  3: [
    { puesto: 1, tipo: 'second' },
    { puesto: 0, tipo: 'first' },
    { puesto: 2, tipo: 'third' },
  ],
};
const BASE = 10;
/** Alto del conjunto: estrella + portada del primero + su peana + la base común. */
const altoPodio = (ancho) => ancho * (0.2 + ALTO_TAPA.first + PEANA.first) + BASE;

function podio(ctx, entradas, imagenes, piezas, y0, ancho) {
  const escena = ESCENAS[entradas.length];
  const total = escena.length * ancho;
  const inicio = (W - total) / 2;
  const base = y0 + altoPodio(ancho) - BASE;
  escena.forEach((p, i) => {
    const x = inicio + i * ancho;
    const alto = ancho * PEANA[p.tipo];
    const arriba = base - alto;
    const tapaH = ancho * ALTO_TAPA[p.tipo];
    const tapaW = (tapaH * 2) / 3;
    const item = entradas[p.puesto];
    const pieza = piezas.get(`podium-${p.tipo}`);
    if (pieza) ctx.drawImage(pieza, x, arriba, ancho, alto);
    else {
      ctx.fillStyle = C.madera;
      ctx.fillRect(x, arriba, ancho, alto);
      ctx.fillStyle = C.luz;
      ctx.fillRect(x, arriba, ancho, 7);
    }
    // La portada, delante: su base pisa la cara superior de la peana
    const apoyo = (ancho * 6) / 112;
    portada(ctx, item, imagenes.get(item.book.id), piezas, x + (ancho - tapaW) / 2, arriba + apoyo - tapaH, tapaW, tapaH);
    const numero = String(p.puesto + 1);
    ctx.font = `700 ${Math.round(ancho * NUMERO[p.tipo])}px Lora, Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const caja = ctx.measureText(numero);
    const linea = arriba + alto * PANEL[p.tipo] + (caja.actualBoundingBoxAscent - caja.actualBoundingBoxDescent) / 2;
    ctx.fillStyle = C.numeralSombra;
    ctx.fillText(numero, x + ancho / 2 + 2, linea + 3);
    ctx.fillStyle = C.numeral;
    ctx.fillText(numero, x + ancho / 2, linea);
    const oro = piezas.get('rama-oro');
    if (oro) {
      const fs2 = Math.round(ancho * NUMERO[p.tipo]);
      const hw = caja.width / 2 + fs2 * 0.1;
      const oy = arriba + alto * PANEL[p.tipo] - fs2 * 0.55;
      ctx.drawImage(oro, x + ancho / 2 - hw - fs2 * 0.6, oy, fs2 * 0.6, fs2 * 1.1);
      espejada(ctx, oro, x + ancho / 2 + hw, oy, fs2 * 0.6, fs2 * 1.1);
    }
    if (p.puesto === 0 && piezas.get('star')) {
      const e = Math.round(ancho * 0.16);
      const dw = e * 3;
      if (piezas.get('destello'))
        ctx.drawImage(piezas.get('destello'), x + (ancho - dw) / 2, arriba + apoyo - tapaH - e - 8 + (e - dw * 0.32) / 2, dw, dw * 0.32);
      ctx.drawImage(piezas.get('star'), x + (ancho - e) / 2, arriba + apoyo - tapaH - e - 8, e, e);
    }
  });
  ctx.fillStyle = C.madera;
  ctx.fillRect(inicio - 12, base, total + 24, BASE);
  ctx.fillStyle = C.luz;
  ctx.fillRect(inicio - 12, base, total + 24, 3);
  ctx.fillStyle = C.sombra;
  ctx.fillRect(inicio - 12, base + BASE - 3, total + 24, 3);
}

const DIA = { tinta: '#47291e', oro: '#98522e', linea: '#bd8a4c', papel: '#fff1d2', centro: '#fff9ea', borde: '#f2d5a5', titulo: '#742d31' };
const NOCHE = { tinta: '#ffebca', oro: '#ecc680', linea: '#c6a062', papel: '#332938', centro: '#473447', borde: '#211d30', titulo: '#ffdb96' };

function postal(ctx, color, paisaje, etiqueta, mes, n, total) {
  const fondo = ctx.createRadialGradient(540, 950, 0, 540, 950, 1130);
  fondo.addColorStop(0, color.centro);
  fondo.addColorStop(1, color.borde);
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = color.linea;
  ctx.lineWidth = 3;
  for (const i of [24, 36]) ctx.strokeRect(i, i, W - 2 * i, H - 2 * i);
  ctx.fillStyle = '#324159';
  ctx.fillRect(45, 45, 990, 396);
  if (paisaje) ctx.drawImage(paisaje, 45, 45, 990, 396);
  const sombra = ctx.createLinearGradient(0, 175, 0, 441);
  sombra.addColorStop(0, '#1c102500');
  sombra.addColorStop(1, '#1c1025c4');
  ctx.fillStyle = sombra;
  ctx.fillRect(45, 175, 990, 266);
  ctx.save();
  ctx.shadowBlur = 10;
  ctx.shadowColor = '#180d12';
  ctx.shadowOffsetY = 5;
  ctx.font = 'bold 86px ' + TEXTO;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.marfil;
  ctx.fillText(etiqueta, 540, 335, 936);
  ctx.restore();
  ctx.fillStyle = color.linea;
  ctx.fillRect(45, 438, 990, 5);
  ctx.fillStyle = C.burdeos;
  ctx.beginPath();
  ctx.moveTo(237, 411);
  ctx.lineTo(843, 411);
  ctx.lineTo(818, 450);
  ctx.lineTo(843, 489);
  ctx.lineTo(237, 489);
  ctx.lineTo(262, 450);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = C.marfil;
  ctx.font = 'bold 33px ' + TEXTO;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '5px';
  ctx.fillText('MI MES EN LIBROS', 540, 451, 525);
  ctx.restore();
  const [year, num] = mes.split('-');
  ctx.fillStyle = color.linea;
  ctx.fillRect(72, 1698, 936, 3);
  escribir(ctx, 'Libotown', 74, 1730, { font: 'bold 64px ' + TEXTO, color: color.titulo });
  escribir(ctx, 'POSTALES DEL BARRIO', 75, 1810, { font: '30px ' + TEXTO, color: color.oro });
  if (total > 1) escribir(ctx, n + ' / ' + total, 550, 1773, { font: 'bold 32px ' + TEXTO, color: color.oro, align: 'center', ancho: 144 });
  ctx.strokeStyle = color.oro;
  for (let i = 0; i < 3; i++) {
    const y = 1763 + i * 19;
    ctx.beginPath();
    ctx.moveTo(626, y);
    for (let j = 0; j < 5; j++) {
      const x = 626 + j * 54;
      ctx.quadraticCurveTo(x + 27, y + (j % 2 ? 17 : -17), x + 54, y);
    }
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(902, 1772);
  ctx.rotate(-0.22);
  ctx.fillStyle = color.papel;
  for (const r of [92, 84]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = color.oro;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 25px ' + TEXTO;
  ctx.fillText('N.º', 0, -43);
  ctx.font = 'bold 56px ' + TEXTO;
  ctx.fillText(num, 0, 1);
  ctx.font = 'bold 28px ' + TEXTO;
  ctx.fillText(year, 0, 47);
  ctx.restore();
}

const ALTO_CIFRAS = 148;
function cifras(ctx, s, y, color) {
  const col = 234;
  ctx.fillStyle = color.linea;
  ctx.fillRect(72, y + ALTO_CIFRAS - 2, 936, 2);
  [
    [s.finishedCount, 'libro'],
    [s.sessions, 'sesión'],
    [s.pages, 'página'],
    [s.days, 'día'],
  ].forEach(([valor, nombre], i) => {
    const x = 72 + col * i;
    if (i) {
      ctx.fillStyle = color.linea;
      ctx.fillRect(x, y + 3, 2, 109);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color.tinta;
    ctx.font = 'bold 76px ' + TEXTO;
    ctx.fillText(valor.toLocaleString('es-ES'), x + col / 2, y + 39, col - 12);
    ctx.fillStyle = color.oro;
    ctx.font = '41px ' + TEXTO;
    ctx.fillText(valor === 1 ? nombre : nombre === 'sesión' ? 'sesiones' : nombre + 's', x + col / 2, y + 96, col - 8);
  });
}

const FRASE = { ancho: 804, fuente: (s) => 'italic ' + s + 'px ' + TEXTO };
function medirFrase(ctx, texto) {
  const r = ajustar(ctx, '«' + texto + '»', FRASE.ancho, 5, FRASE.fuente, 52, 28);
  const linea = Math.round(r.size * 1.24);
  return { ...r, linea, alto: r.filas.length * linea };
}

const ALTO_TITULO = 82;
const ALTO_RESTO = 66;

/** Devuelve un lienzo por tarjeta, con lo que haya en `imagenes` (id → imagen o null) y `piezas`. */
export function dibujarMes({ summary, etiqueta, imagenes, piezas = new Map(), conFavoritos = true, conFrase = true, luz = 'dia' }) {
  const enPodio = conFavoritos ? summary.podium : [];
  const resto = conFavoritos ? summary.rest : summary.finished;
  const texto = conFrase ? summary.quote.trim() : '';
  const paginas = cardPlan(resto, enPodio.length > 0);
  return paginas.map((items, k) => {
    const lienzo = document.createElement('canvas');
    lienzo.width = W;
    lienzo.height = H;
    const ctx = lienzo.getContext('2d');
    const color = luz === 'noche' ? NOCHE : DIA;
    postal(ctx, color, piezas.get('paisaje'), etiqueta, summary.month, k + 1, paginas.length);
    const y0 = 510;
    if (k > 0) {
      const sitio = H - PIE - y0;
      const e = encaje(items.length, sitio);
      baldas(ctx, items, imagenes, piezas, y0 + (sitio - e.alto) / 2, e);
      return lienzo;
    }
    const sinLibros = summary.finished.length === 0;
    const medida = texto ? medirFrase(ctx, texto) : null;
    const hayPodio = enPodio.length > 0;
    const nota = summary.unknown ? 52 : 0;
    const fijos = (hayPodio ? ALTO_TITULO : 0) + ALTO_CIFRAS + nota + (items.length ? ALTO_RESTO : 0) + (medida?.alto ?? 0);
    const sitio = H - PIE - y0 - fijos;
    const bloques = (hayPodio ? 1 : 0) + (items.length ? 1 : 0) + (sinLibros ? 1 : 0) + 1 + (medida ? 1 : 0);
    const margen = 16 * (bloques + 1);
    let ancho = 0;
    let e = null;
    if (hayPodio) {
      const reservaResto = items.length ? Math.min(400, (sitio - margen) * 0.38) : 0;
      ancho = Math.min(enPodio.length === 1 ? 335 : 270, (sitio - margen - reservaResto - BASE) / (altoPodio(1) - BASE));
      if (items.length) e = encaje(items.length, sitio - margen - altoPodio(ancho));
    } else if (items.length) e = encaje(items.length, sitio - margen);
    const central = (hayPodio ? altoPodio(ancho) : 0) + (e?.alto ?? (sinLibros ? Math.min(460, sitio * 0.6) : 0));
    const salto = Math.max(12, (sitio - central) / (bloques + 1));
    let y = y0 + salto * 0.5;
    cifras(ctx, summary, y, color);
    y += ALTO_CIFRAS;
    if (summary.unknown) {
      escribir(ctx, 'Solo incluye los avances convertibles a páginas', W / 2, y + 10, {
        font: `28px ${SANS}`,
        color: color.oro,
        align: 'center',
        ancho: W - 2 * P,
      });
      y += nota;
    }
    y += salto;
    if (hayPodio) {
      escribir(ctx, 'Mis favoritos', W / 2, y, { font: `700 56px ${TEXTO}`, color: color.titulo, align: 'center', ancho: W - 2 * P });
      ramas(ctx, piezas, 'Mis favoritos', y, 56);
      y += ALTO_TITULO;
      podio(ctx, enPodio, imagenes, piezas, y, ancho);
      y += altoPodio(ancho) + salto;
    }
    if (sinLibros) {
      const alto = central;
      ctx.fillStyle = C.papel;
      ctx.fillRect(P, y, W - 2 * P, alto);
      const fuente = (s) => `600 ${s}px ${TEXTO}`;
      const r = ajustar(ctx, summary.hasActivity ? 'Este mes has seguido avanzando' : 'Un mes tranquilo', W - 2 * P - 80, 3, fuente, 72, 40);
      ctx.font = fuente(r.size);
      const linea = Math.round(r.size * 1.22);
      pintar(ctx, r.filas, W / 2, y + (alto - r.filas.length * linea) / 2, linea, { color: color.titulo, align: 'center' });
      y += alto + salto;
    }
    if (e) {
      escribir(ctx, hayPodio ? 'También me acompañaron' : 'Libros terminados', W / 2, y, {
        font: `700 40px ${TEXTO}`,
        color: color.titulo,
        align: 'center',
        ancho: W - 2 * P,
      });
      ramas(ctx, piezas, hayPodio ? 'También me acompañaron' : 'Libros terminados', y, 40);
      y += ALTO_RESTO;
      baldas(ctx, items, imagenes, piezas, y, e);
      y += e.alto + salto;
    }
    if (medida) {
      ctx.font = FRASE.fuente(medida.size);
      ctx.fillStyle = color.tinta;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      medida.filas.forEach((l, i) => ctx.fillText(l, W / 2, y + i * medida.linea, FRASE.ancho));
    }
    return lienzo;
  });
}
