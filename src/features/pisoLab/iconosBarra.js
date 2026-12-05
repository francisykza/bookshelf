// 1.203 · Los iconos de la barra de tu habitación (Francisco, 4-12-2026, con su maqueta: «me gustaría que los menus de la pagina
// principal en tu habitación se vean asi»): dibujos de píxel a color, como los de su maqueta, para las baldosas de Estantería,
// Decorar y Menú. Una cuadrícula de letras por fila («.» transparente), para `Pixeles` de src/components/ui/.

// La estantería de madera oscura con dos baldas de libros finos de colores
export const ESTANTERIA = {
  paleta: { k: '#2b1a12', f: '#5c3a24', F: '#76502f', d: '#3a2418', g: '#4a6b4e', r: '#a84a3b', b: '#4f6d7a', c: '#e8d8b8', p: '#6b4256', t: '#5e7a6a', y: '#c99746' },
  filas: [
    'kkkkkkkkkkkkkk',
    'kFFFFFFFFFFFFk',
    'kfddddddddddfk',
    'kfgdbcdpbdrcfk',
    'kfgrbcgpbtrcfk',
    'kfgrbcgpbtrcfk',
    'kfgrbcgpbtrcfk',
    'kFFFFFFFFFFFFk',
    'kfddddddddddfk',
    'kftbdpcrgdbyfk',
    'kftbgpcrgybyfk',
    'kftbgpcrgybyfk',
    'kftbgpcrgybyfk',
    'kFFFFFFFFFFFFk',
    'kkkkkkkkkkkkkk',
  ],
};

// El pincel: el mango oscuro en diagonal, la virola y la punta ancha de color tostado
export const PINCEL = {
  paleta: { k: '#2b1a12', h: '#8c5835', H: '#a86d45', m: '#c89f5d', t: '#5a3a24', T: '#43291a', a: '#e5a94c', c: '#f6efe2' },
  filas: [
    '...........kk.',
    '..........kHhk',
    '.........kHhk.',
    '........kHhk..',
    '.......kHhk...',
    '......kHhk....',
    '.....kmmk.....',
    '....kttTk.....',
    '...ktttTk.....',
    '..kttttTk.....',
    '.kttttTk......',
    '.kaatTk.......',
    '.kcaTk........',
    '.kkkk.........',
  ],
};

// La agenda de cuero marrón con el lomo morado, la costura y la correa con su broche
export const AGENDA = {
  paleta: { k: '#2b1a12', s: '#5e3a4c', S: '#4e2f3e', b: '#6b4256', B: '#83546b', d: '#4e2f3e', c: '#c9a073', y: '#d9a54c', p: '#efe2c8' },
  filas: [
    'kkkkkkkkkkkkkk.',
    'kSsBBBBBBBBBBk.',
    'kSsbcbcbcbcbbk.',
    'kSsbbbbbbbbbck.',
    'kSsbbbbbbbbbbk.',
    'kSsbbbbbbbbbckk',
    'kSsbbbbbbbbkddk',
    'kSsbbbbbbbbkyyk',
    'kSsbbbbbbbbkddk',
    'kSsbbbbbbbbbckk',
    'kSsbbbbbbbbbbk.',
    'kSsbbbbbbbbbck.',
    'kSsppppppppppk.',
    'kkkkkkkkkkkkkk.',
  ],
};

// 1.206 · Los atajos a cada habitación (Francisco, 4-12-2026: «ocupan mucho espacio quiero que se vean más organicos y sutiles»):
// un dibujo por sitio en la plaquita de madera colgada arriba a la derecha. Tu cuarto, el sillón rojo; la terracita, el limonero
// en su maceta; la galería, una miniatura en su urna sobre la peana, entre dos postes con su cordón.
export const SALA_CUARTO = {
  paleta: { k: '#2b1d16', r: '#b0453a', R: '#8a3028', l: '#d06a50', w: '#5a3a22' },
  filas: [
    '..............',
    '...kkkkkkkk...',
    '..krllllllrk..',
    '..krrrrrrrrk..',
    '..krrrrrrrrk..',
    'kkkrrrrrrrrkkk',
    'krlkRRRRRRklrk',
    'krrkllllllkrrk',
    'krrkrrrrrrkrrk',
    'krrkkkkkkkkrrk',
    'kRRRRRRRRRRRRk',
    'kkkkkkkkkkkkkk',
    '.kwk......kwk.',
    '.kkk......kkk.',
  ],
};

export const SALA_TERRAZA = {
  paleta: { k: '#2b1d16', g: '#4f8a4a', G: '#3a6a3a', y: '#e8c840', t: '#6b4c3a', p: '#c0603a', P: '#8a4028' },
  filas: [
    '.....kkkk.....',
    '...kkggggkk...',
    '..kggyggGggk..',
    '.kgGgggggyggk.',
    '.kggggGgggggk.',
    '.kgyggggggGgk.',
    '..kgGggyggGk..',
    '...kkGgGgkk...',
    '......tt......',
    '......tt......',
    '...kkkkkkkk...',
    '...kppppppk...',
    '....kPPPPk....',
    '....kkkkkk....',
  ],
};

export const SALA_GALERIA = {
  paleta: { k: '#2b1d16', o: '#d0a040', O: '#9a7028', c: '#bfe0e8', w: '#f4f0e0', y: '#c89038', m: '#4f8a6a', M: '#3a6a52', r: '#b0453a' },
  filas: [
    '......kk......',
    '.....kook.....',
    '....kooook....',
    '....kcwyck....',
    '....kcyyck....',
    '....kcyyck....',
    '...kkooookk...',
    '.o..kMmmMk..o.',
    '.orrkMmmMkrro.',
    '.o..kMmmMk..o.',
    '.o..kMmmMk..o.',
    '.o.kkkkkkkk.o.',
    'oo.kOOOOOOk.oo',
    '...kkkkkkkk...',
  ],
};

// 1.211 · El HUD de tu piso, variante B: «Registrar lectura» lleva un libro abierto con una pluma que escribe en la página de la
// derecha. Desde la 1.211.1, 14 × 14 (a 28 px, 2 px por píxel) y con la paleta común de los cuatro iconos del dock
// (Francisco, 5-12-2026): contorno #2B1A12 y tonos cálidos apagados, sin negro puro; páginas crema, tapas de cuero y pluma en miel
export const LIBRO_PLUMA = {
  paleta: { k: '#2b1a12', p: '#f6efe2', P: '#d8c29d', l: '#b09372', c: '#6e4427', q: '#e5a94c', Q: '#b98232', n: '#2b1a12', g: '#3b281e' },
  filas: [
    '............kk',
    '...........kqk',
    '..........kqqk',
    '..........kqQk',
    '.........kqqk.',
    '.........kqQk.',
    '.kkkk...kqQkk.',
    'kppppkkkknpppk',
    'kplllpPPpgllpk',
    'kpppppPPpppppk',
    'kplllpPPplllpk',
    'kppppkPPkppppk',
    'kccccckkccccck',
    '.kkkkk..kkkkk.',
  ],
};
