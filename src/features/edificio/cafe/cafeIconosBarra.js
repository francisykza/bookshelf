// 1.247 · Los iconos de píxel de la barra (Francisco, 13-12-2026: «quiero que tenga más aspecto de videojuego»; SPEC §247.6): lo
// que se elige en cada etapa, la comanda y las etapas. Cada icono, 12 × 12 letras con su paleta (PixelArt.jsx). Dibujos propios.

import { TETERA } from './cafeIconos';

const K = '#2b1a12';
/** Una taza con su plato: `l` lo que lleva dentro, `w`/`W` la loza y `v` el vaho. */
const taza = (l, w = '#fff3da', W = '#d8bd92', v = '#f3e6ce') => ({
  paleta: { k: K, l, w, W, v, p: '#e5aa42' },
  filas: ['...v..v.....', '....v..v....', '............', '.kkkkkkkk...', '.kllllllkkk.', '.kwwwwwwk.k.', '.kwwwwwwk.k.', '.kwwwwWWkkk.', '..kwwWWk....', '..kkkkkkk...', '.pppppppppp.', '............'],
});
const granos = (b, B, l) => ({
  paleta: { k: K, b, B, l },
  filas: ['............', '...kkkk.....', '..klBkbk....', '.klBkBbbk...', '.kBBkBbbk...', '.kBkBbbkkkk.', '.kBkBbkkBllk', '..kkbbkBkBBk', '...kkkbBkBbk', '.....kbkBBbk', '.....kbkbbk.', '......kkkk..'],
});
const hoja = (v, V, n) => ({
  paleta: { k: K, v, V, n },
  filas: ['.......kkkk.', '.....kkVVVk.', '....kVVVnVk.', '...kVVVnVvk.', '..kVVVnVvvk.', '..kVVnVvvk..', '..kVnVvvvk..', '..knVvvvk...', '..nkvvkk....', '.nk.kk......', 'nk..........', '............'],
});
const botella = (t, T, e) => ({
  paleta: { k: K, w: '#fffaf0', W: '#d9cdb8', t, T, e },
  filas: ['....kkkk....', '....ktTk....', '....kkkk....', '....kwWk....', '...kwwWWk...', '..kwwwwWWk..', '..keeeeeek..', '..keeeeeek..', '..kwwwwWWk..', '..kwwwwWWk..', '..kwwwwWWk..', '..kkkkkkkk..'],
});
const tableta = (c, C) => ({
  paleta: { k: K, c, C, p: '#d99b38', P: '#f6d27e' },
  filas: ['............', '..kkkkkkkk..', '..kCCkCCck..', '..kCckCcck..', '..kkkkkkkk..', '..kCCkCCck..', '..kCckCcck..', '..kkkkkkkk..', '..kPPPPPpk..', '..kPpppppk..', '..kkkkkkkk..', '............'],
});

/** Por parte y opción de la receta (`iconoOpcion`). */
const OPCION = {
  'bebida:cafe': taza('#6b3a1e'),
  'bebida:te': taza('#7fae3c', '#f2f7e2', '#bccf9a'),
  'bebida:chocolate': {
    paleta: { k: K, l: '#5a2c18', w: '#c9523f', W: '#96352a', m: '#fffaf0', p: '#e5aa42' },
    filas: ['............', '...mm.mm....', '..mmmmmm....', '.kkkkkkkk...', '.klmmllmkkk.', '.kwwwwwwk.k.', '.kwwwwwWk.k.', '.kwwwwWWkkk.', '.kwwwwWWk...', '.kkkkkkkk...', '.pppppppppp.', '............'],
  },
  'bebida:frio': {
    paleta: { k: K, h: '#e9f6ff', H: '#a9d3e8', c: '#8a5230', C: '#6b3a1e', r: '#c9302c' },
    filas: ['.......rr...', '......r.....', '.kkkkkrkkk..', '.kHHHHrHhk..', '.khhcrchhk..', '.khhcchhck..', '..kcchhck...', '..kchhcCk...', '..kchhCCk...', '..kcCCCCk...', '...kkkkk....', '............'],
  },
  'bebida:chai': taza('#d98a3a', '#b5563a', '#86382a', '#f2c97d'),
  'grano:suave': granos('#a8693a', '#c98a52', '#eab67c'),
  'grano:intenso': granos('#4a2818', '#6b3c24', '#9a6238'),
  'grano:casa': {
    paleta: { k: K, s: '#c9a468', S: '#a07c46', b: '#5a3018', B: '#8a5230', r: '#c9302c' },
    filas: ['............', '...kkkkkk...', '..kBbBbBbk..', '..kbBbBbBk..', '..kkkkkkkk..', '..ksssssSk..', '.ksssrrsSSk.', '.kssrrrrsSk.', '.ksssrrsSSk.', '.ksssssSSSk.', '..kkkkkkkk..', '............'],
  },
  'hoja:suave': hoja('#5f9a3c', '#9ccf62', '#e2f2b4'),
  'hoja:intenso': hoja('#3a2a30', '#6a4a48', '#b88a72'),
  'cacao:suave': tableta('#a8683c', '#cf9460'),
  'cacao:intenso': tableta('#4a2818', '#744024'),
  'leche:sin': {
    paleta: { k: K, w: '#e9dcc4', W: '#bfae94', r: '#c9302c' },
    filas: ['....kkkk..rr', '....kwWk.rr.', '....kkkkrr..', '....kwWrr...', '...kwwrrk...', '..kwwrrWWk..', '..kwrrwWWk..', '..krrwwWWk..', '..rrwwwWWk..', '.rrwwwwWWk..', 'rrkwwwwWWk..', '..kkkkkkkk..'],
  },
  'leche:entera': botella('#3f7fb8', '#2c5f90', '#5a9fd8'),
  'leche:avena': botella('#5f9a3c', '#437428', '#e5aa42'),
  'toque:nada': {
    paleta: { k: K, w: '#e9dcc4', W: '#bfae94' },
    filas: ['............', '............', '...kkkkkk...', '..kwwwwwwk..', '.kwwkkkkwwk.', '.kwk....kWk.', '.kwk....kWk.', '.kwwkkkkWWk.', '..kwwwwWWk..', '...kkkkkk...', '............', '............'],
  },
  'toque:canela': {
    paleta: { k: K, c: '#b8622e', C: '#e08d4c', h: '#7a3a18' },
    filas: ['.........kk.', '........kCck', '..kk...kCchk', '.kCck.kCchk.', '.khCckCchk..', '..khCCchk...', '...kCCck....', '..kCchCck...', '.kCchkhCck..', 'kCchk..khCck', 'khhk....khhk', '.kk......kk.'],
  },
  'toque:miel': {
    paleta: { k: K, m: '#f5b02e', M: '#ffd76a', n: '#d1831a', p: '#f7ebd5', t: '#a8724a' },
    filas: ['..kkkkkkkk..', '..kttttttk..', '..kkkkkkkk..', '.kMMmmmmnnk.', '.kMmmmmmmnk.', '.kppppppppk.', '.kppkmkpppk.', '.kppppkmkpk.', '.kppppppppk.', '.kMmmmmmnnk.', '..kkkkkkkk..', '............'],
  },
  'toque:nata': {
    paleta: { k: K, w: '#fffaf0', W: '#e2d2b8', r: '#d8485a' },
    filas: ['.....kk.....', '....krrk....', '....krrk....', '...kwwwwk...', '...kwwWWk...', '..kwwwwwWk..', '..kWWwwwwk..', '.kwwwwWWWWk.', '.kwwwwwwwWk.', '.kWWWwwwwWk.', '..kkkkkkkk..', '............'],
  },
  'toque:vainilla': {
    paleta: { k: K, w: '#fff6dc', W: '#f2d894', y: '#e5a93b', v: '#5f9a3c' },
    filas: ['....kkk.....', '...kwwwk....', '.kkkwWwkkk..', 'kwwkWyWkwwk.', 'kwWWyyyWWwk.', 'kwwkWyWkwwk.', '.kkkwWwkkk..', '...kwwwk....', '....kvk..kk.', '.....vk.kvk.', '.....kvkvk..', '......kkk...'],
  },
  'toque:brulee': {
    paleta: { k: K, r: '#d8502c', o: '#f08a2c', y: '#ffd24c', w: '#fff3c4' },
    filas: ['.....kk.....', '....krk.....', '....krrk.k..', '..k.krorkrk.', '.krkroorrrk.', '.krrooyoork.', '.kroyyyyork.', '.krowwyyork.', '.krowwwyork.', '..krowwork..', '...kkkkkk...', '............'],
  },
  'forma:regalar': {
    paleta: { k: K, p: '#d4a878', P: '#b08454', r: '#c9302c', R: '#f2836f' },
    filas: ['..kkk..kkk..', '.kRrkkkkrrk.', '.krrrkkrrrk.', '..kkkrrkkk..', '.kkkkrrkkkk.', '.kpppRrpPPk.', '.kRRRRrrrrk.', '.kpppRrpPPk.', '.kpppRrpPPk.', '.kpppRrpPPk.', '.kkkkkkkkkk.', '............'],
  },
  'forma:aqui': {
    paleta: { k: K, w: '#fff6dc', W: '#e0c898', l: '#a8724a', t: '#1f7a4f', r: '#c9302c' },
    filas: ['............', '.kkkk..kkkk.', 'kwwwwkkwwrWk', 'kwllwwwwlrWk', 'kwwwwwWwwrWk', 'kwllwwWwlrWk', 'kwwwwwWwwrWk', 'kwllwwWwllWk', 'kwwwwwWwwwWk', 'kttttttttttk', '.kkkkkkkkkk.', '............'],
  },
  'forma:llevar': {
    paleta: { k: K, p: '#d4a878', P: '#b08454', e: '#f7ebd5', r: '#c9302c' },
    filas: ['....kkkk....', '...k....k...', '...k....k...', '.kkkkkkkkkk.', '.kppppppPPk.', '.kppeeeepPk.', '.kpperrepPk.', '.kpperrepPk.', '.kppeeeepPk.', '.kppppppPPk.', '.kkkkkkkkkk.', '............'],
  },
};
/** El icono de una opción: `iconoOpcion('grano', 'suave', 'te')` es la hoja verde. */
export function iconoOpcion(parte, id, bebida = null) {
  if (parte === 'grano' && (bebida === 'te' || bebida === 'chai') && id !== 'casa') return OPCION[`hoja:${id}`];
  if (parte === 'grano' && bebida === 'chocolate') return OPCION[`cacao:${id}`];
  return OPCION[`${parte}:${id}`] ?? null;
}

const LIBRO = {
  paleta: { k: K, r: '#c9302c', R: '#f2836f', w: '#fff6dc', W: '#e0c898', y: '#ffd24c' },
  filas: ['..kkkkkkkk..', '.krRRRRRRrk.', '.krRyyyyRrk.', '.krRRRRRRrk.', '.krRRyyRRrk.', '.krRyyyyRrk.', '.krRRyyRRrk.', '.krRRRRRRrk.', '.krrrrrrrrk.', '.kwwwwwWWWk.', '.krrrrrrrrk.', '..kkkkkkkk..'],
};
const GOTA = {
  paleta: { k: K, a: '#8a5230', A: '#c98a52', l: '#f2c99a' },
  filas: ['.....kk.....', '....kAAk....', '....kAAk....', '...kAAaak...', '...kAAaak...', '..klAAaaak..', '.klAAAaaaak.', '.klAAAaaaak.', '.kAAAaaaaak.', '..kAaaaaak..', '...kkkkkk...', '............'],
};
const BRILLO = {
  paleta: { k: K, y: '#ffd24c', w: '#fff6dc', o: '#e5a23c' },
  filas: ['.....kk.....', '....kwyk....', '....kwyk....', '...kwyyok...', '.kkwyyyyokk.', 'kwwyyyyyyook', 'kyyyyyyyoook', '.kkyyyyookk.', '...kyyok....', '....kyok....', '....kyok....', '.....kk.....'],
};
/** Las etapas de la taza: lo elegido si ya lo hay; si no, lo que se elige ahí. */
export function iconoEtapa(id, receta = {}) {
  if (id === 'extraer') return receta.bebida === 'te' || receta.bebida === 'chai' ? TETERA : GOTA;
  if (receta[id] != null) return iconoOpcion(id, receta[id], receta.bebida);
  return { bebida: OPCION['bebida:cafe'], grano: iconoOpcion('grano', 'suave', receta.bebida), leche: OPCION['leche:entera'], toque: BRILLO }[id];
}
export const ICONO_LIBRO = LIBRO;

/** La llama de la racha. */
export const LLAMA = OPCION['toque:brulee'];
/** La reputación del cobro: la corona del local. */
export const CORONA = {
  paleta: { k: K, y: '#f6c76b', Y: '#ffe2a2', o: '#ce8c26', r: '#c9302c', g: '#1f9a5f' },
  filas: ['.....kk.....', '....kYyk....', 'kk..kyyk..kk', 'kYkkYyyokkYk', 'kYyYyyyoyyok', 'kYyyyyyyyyok', 'kYyyyyyyyook', 'kYrryggyrrok', 'kYyyyyyyyook', 'kkkkkkkkkkkk', '.kYyyyyyook.', '.kkkkkkkkkk.'],
};

/** 1.248 · Las cuatro piezas de «Mejoras del local» (16 × 16). */
export const ICONO_MEJORA = {
  tetera_cobre: {
    paleta: { k: K, c: '#b8623a', C: '#e2915c', L: '#ffc793', d: '#7c3a22', l: '#e5aa42', v: '#fff6dc', f: '#f07a2c', F: '#ffd24c', n: '#5a4036' },
    filas: ['....kkkkkkk.....', '...klllllllk....', '..kl.......lk...', '..kl..kkk..lk...', '..k..klLlk..k...', '....kkkkkkk.....', 'kk.kCLCCCccdk...', 'kCkCLLCCCcccdk..', '.kCCLCCCCccccdk.', '.kcCLCCCCccccdk.', '..kCCCCCCccccdk.', '..kCCCCCcccccdk.', '...kcccccccddk..', '....kkkkkkkkk...', '..kknnfnFnfnnkk.', '..kkkkkkkkkkkkk.'],
  },
  espumador_laton: {
    paleta: { k: K, y: '#e5aa42', Y: '#ffe2a2', o: '#b87a24', s: '#d5dbe0', S: '#8f9aa5', w: '#ffffff', n: '#7a4a2c' },
    filas: ['kkkkkkk.........', 'kYYYYYyk..kk....', 'kyyyyyykkknnk...', 'kyooooyYYynnk...', 'kyyyyyykkknnk...', 'kkkkksSk..kk....', '....ksSk........', '....ksSk..w..w..', '.....ksSk..w..w.', '.....ksSkkkkkk..', '......kswwwwwkk.', '......kYwwwyykok', '.....kYYyyyyok.k', '.....kYyyyyyokok', '.....kyyyyyookk.', '......kkkkkkk...'],
  },
  sello_lacre: {
    paleta: { k: K, n: '#8a5230', N: '#c98a52', d: '#5a3020', y: '#e5aa42', Y: '#ffe2a2', r: '#b3202c', R: '#f05a52', m: '#741420', o: '#b87a24' },
    filas: ['..........kkkk..', '.........kNNndk.', '.........kNnndk.', '........kNnndk..', '.......kNnndk...', '......kNnndk....', '.....kyYyok.....', '....kYYyyyk.....', '...kyYyyyk......', '...kkyyykkkk....', '..kRRkkkrrrrkk..', '.kRRrmmmmrrrrrk.', '.kRrmrRRrmrrrmk.', '.krrrmmmmrrrmmk.', '..kkrrrrrrmmkk..', '....kkkkkkkk....'],
  },
  molinillo_artesanal: {
    paleta: { k: K, y: '#e5aa42', Y: '#ffe2a2', o: '#b87a24', n: '#9a5c34', N: '#c98a52', d: '#6a3a22', s: '#c3cad0', r: '#c9302c', b: '#3a1e10' },
    filas: ['..kkk...........', '.krrrk..........', '..kskkkkkkk.....', '..kssssssssk....', '...kkkkkkssk....', '...kbbbkbssbk...', '..kYYyyyyyyok...', '...kYyyyyyok....', '....kkyyykk.....', '..kkkkkkkkkkkk..', '..kNNnnnnnnndk..', '..kNkkkkkkkkdk..', '..kNkddYyddkdk..', '..kNkkkkkkkkdk..', '.kYYyyyyyyyyook.', '.kkkkkkkkkkkkkk.'],
  },
};
