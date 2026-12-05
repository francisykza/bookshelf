// 1.203 · Los iconos de la barra de tu habitación (Francisco, 4-12-2026, con su maqueta: «me gustaría que los menus de la pagina
// principal en tu habitación se vean asi»): dibujos de píxel a color, como los de su maqueta, para las baldosas de Estantería,
// Decorar y Menú. Una cuadrícula de letras por fila («.» transparente), para `Pixeles` de src/components/ui/.

// La estantería de madera oscura con dos baldas de libros finos de colores
export const ESTANTERIA = {
  paleta: { k: '#2b1d16', f: '#5a3a22', F: '#7a5030', d: '#241610', g: '#4f8a4a', r: '#b0453a', b: '#3d6ea8', c: '#e8d8b0', p: '#7b4f9e', t: '#3f8f8a', y: '#d0a040' },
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
  paleta: { k: '#2b1d16', h: '#4a3428', H: '#6b4c3a', m: '#b8b0a0', t: '#a0703c', T: '#7a5028' },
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
    '.ktttTk.......',
    '.kttTk........',
    '.kkkk.........',
  ],
};

// La agenda de cuero marrón con el lomo morado, la costura y la correa con su broche
export const AGENDA = {
  paleta: { k: '#2b1d16', s: '#5a3a6e', S: '#7a5590', b: '#8a5a3a', B: '#a8724a', d: '#6b4228', c: '#c89a6a', y: '#d8a83c' },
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
    'kSsddddddddddk.',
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

// 1.211 · El HUD de tu piso, variante B: «Registrar lectura» lleva un libro abierto con una pluma blanca que escribe en la página
// de la derecha (el plumín, dorado). 16 × 16, para dibujarlo a 32 px
export const LIBRO_PLUMA = {
  paleta: { k: '#2b1d16', p: '#fbf3df', P: '#dcc69a', l: '#a88a63', c: '#9a4630', q: '#fffaf0', Q: '#c9b99c', n: '#3b281e', g: '#d99b38' },
  filas: [
    '..............kk',
    '.............kqk',
    '............kqqk',
    '............kqQk',
    '...........kqqk.',
    '...........kqQk.',
    '..........kqqk..',
    '.kkkkk....kqQkk.',
    'kpppppkkkkpkpppk',
    'kplllppPPppnpppk',
    'kppppppPPppgllpk',
    'kplllppPPppppppk',
    'kppppppPPpplllpk',
    'kpppppkPPkpppppk',
    'kcccccckkcccccck',
    '.kkkkkk..kkkkkk.',
  ],
};
