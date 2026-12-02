// 1.190 · «¿Cómo hago…?» (bloque 4 de docs/qa/app-intuitiva.md §8; Francisco, 2-12-2026, «Sí, constrúyelo»). Lo que Libo sabe
// enseñarte desde «Lo de hoy»: todo de verdad, cada cosa con el dibujo del botón al que te lleva, dónde está (`ruta`, en la
// lista) y el camino de siempre (`camino`, en su tarjeta: «La próxima vez: …»). `ir`: adónde te lleva (los destinos de Libo en
// App.jsx y PisoLabPanel.jsx); sin `ir`, está en tu piso y solo te lo señala. `ancla`: el control que señala al llegar.

/** El dibujo de cada fila: un objeto del escritorio (`atlas`, PixelIcon), una ficha del ordenador o el Libo del mapa. */
export const COMO_HAGO = Object.freeze([
  {
    id: 'amigo',
    nombre: 'Añadir un amigo',
    ruta: 'Menú › Amigos',
    camino: 'Menú › Amigos',
    icono: { atlas: 'comunidad' },
    ir: 'amigos',
    ancla: '.am-anadir__busca',
    texto: 'Escribe aquí su alias o su código. Cuando os añadís los dos, sois amigos.',
  },
  {
    id: 'edificio',
    nombre: 'Invitar a tu edificio',
    ruta: 'Al edificio › el telefonillo',
    camino: 'Al edificio › el telefonillo',
    icono: { atlas: 'edificio' },
    ir: 'edificio',
    ancla: '.ed-telefonillo',
    texto: 'Toca el telefonillo y elige «Dar una llave». A un amigo también le invitas desde Amigos.',
  },
  {
    id: 'libro',
    nombre: 'Añadir un libro',
    ruta: 'Ordenador › Libros',
    camino: 'Menú › Ordenador › Libros',
    icono: { ficha: 'anadir' },
    ir: 'anadir',
    ancla: '.index-card__search',
    texto: 'Escribe el título, el autor o el ISBN y elige tu edición.',
  },
  {
    id: 'importar',
    nombre: 'Traer tu biblioteca',
    ruta: 'Ordenador › Libros › Importar',
    camino: 'Menú › Ordenador › Libros',
    icono: { ficha: 'importar' },
    ir: 'importar',
    ancla: '.gr-drop',
    texto: 'Descarga tu biblioteca de Goodreads y elige aquí el archivo. No hace falta tu contraseña.',
  },
  {
    id: 'registrar',
    nombre: 'Apuntar lo que has leído',
    ruta: 'Abajo, «Registrar lectura»',
    camino: 'abajo, «Registrar lectura»',
    icono: { atlas: 'lectura' },
    ir: null,
    ancla: '.plab-controls .plab-primary',
    texto: 'Toca aquí y apunta por qué página vas.',
    soloLeyendo: true,
  },
  {
    id: 'decorar',
    nombre: 'Decorar tu piso',
    ruta: 'Abajo, «Decorar»',
    camino: 'abajo, «Decorar»',
    icono: { atlas: 'decorar' },
    ir: null,
    ancla: '.plab-tool[aria-label="Decorar"]',
    texto: 'Toca aquí y arrastra los muebles desde la balda de abajo.',
  },
  {
    id: 'temporizador',
    nombre: 'Poner el temporizador',
    ruta: 'Ordenador › Lectura',
    camino: 'Menú › Ordenador › Lectura',
    icono: { ficha: 'temporizador' },
    ir: 'ordenador',
    ancla: '#pp-tools-panel button[data-name="Temporizador"]',
    texto: 'Aquí está el cronómetro: tócalo para ponerlo en marcha mientras lees.',
  },
  {
    id: 'mapa',
    nombre: 'Ir a otro sitio',
    ruta: 'Arriba, Libo con su mapa',
    camino: 'arriba, junto a «Al edificio»',
    icono: { libo: true },
    ir: null,
    ancla: '.mapa-boton',
    texto: 'Toca a Libo con su mapa y elige adónde ir: el café, el hotel, el casino…',
  },
]);

/** La lista de hoy: «Apuntar lo que has leído» solo con un libro en «Leyendo» (sin él, ese botón elige una lectura). */
export const comoHagoDe = ({ leyendo = false } = {}) => COMO_HAGO.filter((c) => !c.soloLeyendo || leyendo);
