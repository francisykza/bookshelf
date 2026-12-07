// 1.158 · Los iconos de «Lo de hoy», la tarjeta de Libo (docs/qa/libo-lo-de-hoy.md). Dibujados aquí a mano, píxel a píxel
// (Francisco, 27-11-2026: «que los iconos sean más originales»; nunca de una librería), en una rejilla de 11 × 11 con la
// tinta del kit de píxel del edificio (pixelUi.js): madera, papel, salvia, terracota y latón. Cada fila es una cadena: un
// carácter por píxel y «.» para el hueco.

/** La tinta: la misma paleta que INK en pixelUi.js, más un marrón casi negro para el dorso de los naipes. */
export const TINTA = {
  o: '#3b2618',
  w: '#8a5a38',
  l: '#c8946a',
  W: '#6b4329',
  p: '#fbf3df',
  h: '#fffaf0',
  s: '#e3cfa6',
  g: '#5c6a48',
  G: '#83946a',
  D: '#46523a',
  r: '#b4644d',
  R: '#d98b6a',
  y: '#c98a1c',
  Y: '#f0c35a',
  a: '#ffb43c',
  A: '#ffe9a0',
  // 1.221 · Para la ruleta de colores: azul y violeta
  b: '#4f7fae',
  v: '#7b5a9e',
  // 1.221 · El corcho en la pared: el brillo del mango del pincel y los verdes de la hiedra
  B: '#86afd9',
  e: '#4f8a3c',
  E: '#86bd5c',
  f: '#2f5a2a',
};

export const ICONOS = {
  // El casino: dos naipes verdes (uno de dorso) y dos fichas delante
  casino: ['.oooooooo.......', '.oGgGgGgo.......', '.ogGgoooooooo...', '.oGgGogGGGGGo...', '.ogGgogGGGGGo...', '.oGgGogGGYGGo...', '.ogGgogGYyYGo...', '.oGgGogYyyyYo...', '.ogGgogGYyYGo...', '.oGgGogGGYGGo...', '.ogGgogGGGGGo...', '.ooooogGG.ooooo.', '.....ogGGohrhrho', '.....ooooooooooo', '.........oDhDhDo', '..........ooooo.'],
  // El buzón verde del portal con una carta lacrada asomando
  buzon: ['...oooooo..', '..ophhhpo..', '..oprRrpo..', '.oooooooooo', 'oGGGGGGGGGo', 'oGggggggggo', 'oGgDDDDDggo', 'oGggggggggo', 'oDDDDDDDDDo', 'ooooooooooo', '....oWo....'],
  // Lo que sigues, de oferta: el sillón con su etiqueta de precio colgando
  rebaja: ['.......oo..', '......oYo..', '.ooooooyo..', 'orRRRRoYYo.', 'orrrrroyyyo', 'orrrrrooooo', 'oooooooooo.', 'oRRRRRRRRo.', 'orrrrrrrro.', 'oooooooooo.', '.oW....oW..'],
  // Lo nuevo del almacén: la caja de madera con un destello
  nuevo: ['........A..', '.......AaA.', '........A..', 'oooooooo...', 'olllllllo..', 'oooooooooo.', 'owwlwwwlwo.', 'owwlwwwlwo.', 'oooooooooo.', 'owwlwwwlwo.', 'oooooooooo.'],
  // 1.221 · Los cuatro de la maqueta de Francisco, redibujados en 16 × 16 con más detalle; los demás siguen en 11 × 11
  // El café: la taza en su plato, con el vapor
  cafe: ['.....h...h......', '....h...h.......', '.....h...h......', '....h...h.......', '................', '.ooooooooooo....', '.oWWWWWWWWWoooo.', '.ophhhhhhhho..o.', '.ophhhhhhhho..o.', '.ophhhhhhhhoooo.', '.opppppppppo....', '..ooooooooo.....', 'ooooooooooooooo.', 'ossssssssssssso.', '.ooooooooooooo..', '................'],
  // Las misiones del día: el pergamino con sus renglones y la pluma de latón
  misiones: ['..............oo', '.oooooooooooooYo', '.owwwwwwwwwwoYyo', '.oooooooooooYyo.', '..ohppppppoYyo..', '..ohssssssYyo...', '..ohpppppoyo....', '..ohsssssyoo....', '..ohppppoopo....', '..ohssssWspo....', '..ohpppppppo....', '..ohsssspppo....', '..ohpppppppo....', '.oooooooooooo...', '.owwwwwwwwwwo...', '.oooooooooooo...'],
  // La ruleta de la semana: la rueda de seis colores con su flecha de latón
  ruleta: ['......oooo......', '......oYYo......', '.....oooooo.....', '...oowwwwwwoo...', '..oowaaarrrwoo..', '..owaaaarrrrwo..', '.owvaaaarrrrYwo.', '.owvvaaarrrYYwo.', '.owvvvvyyYYYYwo.', '.owvvvvyyYYYYwo.', '.owvvbbbGGGYYwo.', '.owvbbbbGGGGYwo.', '..owbbbbGGGGwo..', '..oowbbbGGGwoo..', '...oowwwwwwoo...', '.....oooooo.....'],
  // 1.221 · La idea de Libo: una bombilla encendida con su rosca
  idea: ['a...ooo...a', '...oAAAo...', '..oAAYYYo..', 'a.oAYYYYo.a', '..oYYYYYo..', '...oYYYo...', '...oyyyo...', '...owwwo...', '...oyyyo...', '...owwwo...', '....ooo....'],
  // Lo hecho: una marca de visto
  hecho: ['...........', '.........oo', '........oGo', '.......oGo.', 'oo....oGo..', 'oGo..oGo...', '.oGooGo....', '..oGGo.....', '...oo......', '...........', '...........'],
  // 1.221 · El mapa de Libotown (la maqueta de Francisco del 7-12-2026): la brújula de latón de la cabecera (16 × 16), la casita
  // dorada de tu piso y el icono de cada sitio elegido (11 × 11): la puerta de los vecinos, el hotel, la caja del almacén y una ficha
  brujula: ['......oooo......', '......oYYo......', '....oooooooo....', '...oyYYYYYYyo...', '..oyYhhhhhhYyo..', '.oyYhhhhhhrrYyo.', '.oYhhhhhhrrrhYo.', '.oYhhhhhrrrhhYo.', '.oYhhhhoorhhhYo.', '.oYhhhbbohhhhYo.', '.oYhhbbbhhhhhYo.', '.oyYhbbhhhhhYyo.', '..oyYhhhhhhYyo..', '...oyYYYYYYyo...', '....oooooooo....', '................'],
  casa: ['.....o.....', '....oAo....', '...oAAYo...', '..oAYYYyo..', '.oAYYYYYyo.', 'ooooooooooo', '.oYYYYYYyo.', '.oYoooYYyo.', '.oYowoYYyo.', '.oYowoYYyo.', '.ooooooooo.'],
  puerta: ['...ooooo...', '..oWWWWWo..', '.oWwwwwwWo.', '.oWwlllwWo.', '.oWwlllwWo.', '.oWwllYwWo.', '.oWwlllwWo.', '.oWwlllwWo.', '.oWwwwwwWo.', 'ooooooooooo', 'ossssssssso'],
  hotel: ['.....o.....', '....ooo....', '...oYYYo...', '..ooooooo..', '..oYbYbYo..', '..oYYYYYo..', '.ooooooooo.', '.oYbYbYbYo.', '.oYYYYYYYo.', '.oYYowoYYo.', 'ooooooooooo'],
  caja: ['...........', '.ooooooooo.', '.olllYlllo.', '.olllYlllo.', 'ooooooooooo', 'owwwwYwwwwo', 'owwwwYwwwwo', 'owwwwwwwwwo', 'owwsssswwwo', 'owwwwwwwwwo', 'ooooooooooo'],
  // 1.221 · La pared del corcho (scratchpad pared-px): el aplique de latón (20 × 16), el sobre de las recibidas (16 × 12), el pincel de
  // «Diseñar» y la balda con la maceta de hiedra (32 × 40). No todos son cuadrados: IconoPixel usa el ancho y el alto de cada uno
  aplique: ['.......oooooo.......', '......oyYAAYyo......', '......oyYYYYyo......', '.......ooYyoo.......', '........oYyo........', '.......ooYyoo.......', '.......oAYYyo.......', '......oAYYYYyo......', '.....oAYYYYYYyo.....', '....oAYYYYYYYYyo....', '...oAYYYYYYYYYYyo...', '..oAYYYYYYYYYYYYyo..', '.oyyyyyyyyyyyyyyyyo.', '.oooooooAAAAooooooo.', '........hAAh........', '.........hh.........'],
  sobre: ['oooooooooooooooo', 'oohhhhhhhhhhhhoo', 'opohhhhhhhhhhopo', 'oppohhhhhhhhoppo', 'opppohhhhhhopppo', 'oppppohhhhoppppo', 'opppppohhopppppo', 'oppppppooppppppo', 'oppppppppppppppo', 'oppppppppppppppo', 'osssssssssssssso', 'oooooooooooooooo'],
  pincel: ['............oBo.', '...........oBbo.', '..........oBbbo.', '.........oBbbo..', '........oBbbo...', '.......oBbbo....', '......oBbbo.....', '.....oAbbo......', '....oAYyo.......', '...oAYyo........', '..oRYyo.........', '.oRrro..........', 'oRrro...........', 'orro............', 'roo.............', 'o...............'],
  hiedra: ['........oeo.oeo.................', '.......oeEfoeEfo................', '......oeofoeofoo................', '.....oeEfoeEfooeo...............', '......ofooofooeEfo..............', '.....o.ooeoooeofoo..............', '....oeooeEfoeEfooeo.............', '...oeEfoofooofooeEfo............', '...oofoeoooeoooeofoo............', '..oeooeEfoeEfoeEfooeo...........', '.oeEfoofooofooofooeEfo..........', '..ofoRReeRRRRRRRRRoeoeo.........', '...ooffeEfRRRRRRRfefeEfo........', '...ooffffrrrrrrrrfofffo.........', '..oeeffRRRRRRRReefofoo..........', '.oeEfffRRRRRRReeEffo............', '..offffRRRRRRRRffffoo...........', '...ooffeeRRRRRrrofofeo..........', '....ofeEffRRRRrroofeEfo.........', 'oooooffffRRRRRrroofofooooooo....', 'lleleffllllllllleeffllllllllo...', 'weEffffwwwwwwwweeEffwwwwwwwwo...', 'WWfWfWfWWWWWWWWWffffWWWWWWWWo...', 'ooooffeeooooooooooffeewwwooo....', '...ofeEffo.......offeEfWo.......', '..o.offfo.......ooffffWo........', '.oeofofo.......oeoffWWo.........', 'oeEffffo......oeEffWWo..........', '.ofofofo.o.....ofofWo...........', '..oofoeooeo.....oofoeo..........', '...ofeEfeEfo.....ofeEfo.........', '..ofooffofo.....oofofo..........', '...ooeofoo.....oeofoo...........', '...oeEffo.....oeEffo............', '....ofofoo.....ofofo............', '.....oofoeo.....o.o.............', '......ofeEfo....................', '......ofofo.....................', '......ofoo......................', '.......o........................'],
  // 1.221 · El editor del corcho: el cuaderno del menú, con su espiral y su cinta, y el sobre lacrado del aviso de Recibidas
  cuaderno: ['...oooooooooooo.', '...owwwwwwrrwpo.', '.oooWwwwwwrrwpo.', '...owwwwwwrrwpo.', '...owwwwwwoowpo.', '.oooWwwwwwwwwpo.', '...owpppppwwwpo.', '...owpooopwwwpo.', '.oooWpppppwwwpo.', '...owwwwwwwwwpo.', '...owwwwwwwwwpo.', '.oooWwwwwwwwwpo.', '...owwwwwwwwwpo.', '...oWWWWWWWWWso.', '...oooooooooooo.', '................'],
  lacre: ['oooooooooooooooo', 'oohhhhhhhhhhhhoo', 'opohhhhhhhhhhopo', 'oppohhhhhhhhoppo', 'opppohhhhhhopppo', 'oppppohoohoppppo', 'opppppoRropppppo', 'opppporrrroppppo', 'oppppporropppppo', 'oppppppooppppppo', 'osssssssssssssso', 'oooooooooooooooo'],
  ficha: ['...ooooo...', '.oorrhrroo.', '.orrrrrrro.', 'orrooooorro', 'ohroYYYorho', 'orroYAYorro', 'ohroYYYorho', 'orrooooorro', '.orrrrrrro.', '.oorrhrroo.', '...ooooo...'],
};

/** Un icono como trazos de SVG, uno por color: [{ color, d }] (cada píxel, un cuadrado de 1 × 1). */
export function trazos(nombre) {
  const filas = ICONOS[nombre];
  if (!filas) return [];
  const porColor = new Map();
  filas.forEach((fila, y) => {
    [...fila].forEach((c, x) => {
      if (c === '.' || !TINTA[c]) return;
      porColor.set(c, `${porColor.get(c) ?? ''}M${x} ${y}h1v1h-1z`);
    });
  });
  return [...porColor].map(([c, d]) => ({ color: TINTA[c], d }));
}
