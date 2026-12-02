// 1.124 · Los carteles de la fachada (maqueta de Francisco del 12-11-2026): placas de madera, esmalte y latón para las
// viviendas, el rótulo colgante del café-librería y la placa azul del Gran Hotel. El marco se dibuja con CSS (placas.css)
// y los iconos son SVG de 16 × 16 en cuadrícula de píxel; el texto va siempre aparte, como texto real, para admitir
// nombres, estados y traducciones. Los usan la calle 3D (calleView.js) y la fachada 2D (facadeView.js).

import './placas.css';

const SVG = 'http://www.w3.org/2000/svg';

/** Un icono de píxel: rectángulos [x, y, ancho, alto] sobre una cuadrícula de 16 × 16, con bordes nítidos. */
function icono(nombre, rects) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', `ed-placa__icono ed-placa__icono--${nombre}`);
  for (const [x, y, w, h, tono] of rects) {
    const r = document.createElementNS(SVG, 'rect');
    r.setAttribute('x', String(x));
    r.setAttribute('y', String(y));
    r.setAttribute('width', String(w));
    r.setAttribute('height', String(h));
    if (tono) r.setAttribute('class', tono);
    svg.append(r);
  }
  return svg;
}

// La llave: anilla hueca a la izquierda, caña y dos dientes; un brillo en la anilla
const LLAVE = [
  [2, 4, 4, 1],
  [1, 5, 1, 5],
  [6, 5, 1, 5],
  [2, 10, 4, 1],
  [2, 5, 1, 1, 'luz'],
  [7, 7, 8, 2],
  [7, 7, 8, 1, 'luz'],
  [11, 9, 1, 3],
  [13, 9, 2, 2],
];
// La campanilla de recepción: botón, cúpula, filo y base
const CAMPANA = [
  [7, 2, 2, 1],
  [7, 3, 2, 1, 'luz'],
  [5, 5, 6, 1],
  [4, 6, 8, 4],
  [5, 6, 2, 2, 'luz'],
  [3, 10, 10, 1],
  [2, 12, 12, 2],
];
// La flecha hacia la izquierda
const FLECHA = [
  [5, 3, 1, 10],
  [4, 4, 1, 8],
  [3, 5, 1, 6],
  [2, 6, 1, 4],
  [1, 7, 1, 2],
  [6, 6, 9, 4],
];

const span = (clase, texto) => {
  const el = document.createElement('span');
  el.className = clase;
  if (texto != null) el.textContent = texto;
  return el;
};

/**
 * La placa de una vivienda: el número en su compartimento de nogal y, a la derecha, el estado o el nombre.
 * `tipo`: 'libre' (esmalte marfil), 'propia' (esmalte verde y la llave) o 'ajena' (el nombre real del vecino).
 * Los nombres largos se cortan con puntos suspensivos; el nombre entero va en la etiqueta accesible del botón.
 */
export function placaVivienda(numero, texto, tipo) {
  const placa = span(`ed-window__plate ed-placa ed-placa--${tipo}`);
  const num = span('ed-placa__num', numero);
  const txt = span('ed-placa__txt', texto);
  placa.append(num, txt);
  if (tipo === 'propia') placa.append(icono('llave', LLAVE));
  return placa;
}

/**
 * El rótulo colgante del café-librería y, debajo, el aviso de papel (solo si lo hay, p. ej. «Se traspasa»). 1.191: el aviso
 * puede llevar una segunda línea que diga qué es (`detalle`).
 */
export function rotuloCafe(nombre, aviso = '', detalle = '') {
  const cartel = span('ed-window__plate ed-cartel');
  const tabla = span('ed-cartel__tabla');
  tabla.append(span('ed-cartel__txt', nombre));
  cartel.append(tabla);
  if (aviso) {
    const papel = span('ed-cartel__aviso');
    papel.append(span('ed-cartel__linea', aviso));
    if (detalle) papel.append(span('ed-cartel__linea', detalle));
    cartel.append(papel);
  }
  return cartel;
}

/**
 * El cartel del bajo según lo que diga el portal (`shopBadge`): en traspaso, «Café-librería» con el aviso «Se traspasa»
 * debajo; inaugurado, el rótulo con el nombre del café, sin aviso; sin nada, «Café-librería».
 * 1.191 (bloque 5 de docs/qa/app-intuitiva.md): el aviso dice también qué es, «Puede ser tuyo» (dentro, Pilar te da las
 * llaves y le pones nombre).
 */
export function cartelDelBajo(estado = '') {
  if (!estado) return rotuloCafe('Café-librería');
  if (estado === 'Se traspasa') return rotuloCafe('Café-librería', estado, 'Puede ser tuyo');
  return rotuloCafe(estado);
}

// 1.163 · El auricular del telefonillo: la pieza del oído arriba a la izquierda, el mango en curva y la del habla abajo
const AURICULAR = [
  [2, 1, 5, 3],
  [3, 1, 3, 1, 'luz'],
  [1, 3, 3, 5],
  [2, 8, 3, 2],
  [3, 10, 4, 2],
  [6, 11, 3, 2],
  [9, 11, 5, 3],
  [10, 11, 3, 1, 'luz'],
];

/**
 * 1.163 · Lo que dice que el telefonillo se toca (Francisco, 28-11-2026: «debería tener un indicador visual de que es
 * clicable»): su lucecita ámbar, encendida sobre la rejilla, que respira despacio (parpadea mientras no lo has abierto
 * nunca en este dispositivo) y, debajo, en la pared, una plaquita de latón con el auricular (Francisco, al verla con
 * «Telefonillo» escrito: «ocupa demasiado»; el nombre va en la etiqueta accesible del botón).
 * Lo usan la calle 3D (calleView.js) y la fachada 2D (facadeView.js); los estilos, en placas.css.
 * 1.191 (bloque 5 de docs/qa/app-intuitiva.md; Francisco, 2-12-2026, eligió la maqueta A, «con su nombre»): la plaquita
 * dice «Telefonillo» junto al auricular, en el zócalo bajo el escaparate del café (bajo el telefonillo tapaba la puerta), a
 * la altura de la del buzón. El texto es para verlo; el botón ya se nombra con su etiqueta accesible.
 */
export function adornarTelefonillo(boton) {
  const luz = span('ed-telefonillo__luz');
  luz.setAttribute('aria-hidden', 'true');
  const placa = span('ed-window__plate ed-placa ed-placa--telefonillo ed-placa--nombre');
  placa.setAttribute('aria-hidden', 'true');
  placa.append(icono('auricular', AURICULAR), span('ed-placa__txt', 'Telefonillo'));
  boton.append(luz, placa);
}

/** 1.191 · La plaquita de latón «Buzón», en el zócalo bajo el buzón, a la altura de la del telefonillo; tocarla abre el buzón. */
export function placaBuzon(boton) {
  const placa = span('ed-placa ed-placa--nombre ed-placa--buzon');
  placa.setAttribute('aria-hidden', 'true');
  placa.append(span('ed-placa__txt', 'Buzón'));
  boton.append(placa);
}

/** La placa direccional del Gran Hotel: esmalte azul noche, flecha a la izquierda y campanilla. */
export function placaHotel(texto = 'Al Gran Hotel') {
  const placa = span('ed-window__plate ed-placa ed-placa--hotel');
  placa.append(icono('flecha', FLECHA), icono('campana', CAMPANA), span('ed-placa__txt', texto));
  return placa;
}
