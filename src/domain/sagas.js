import { cycles } from './monthSummary';
import { normalizeBib } from './bookMatch';
import { isbnKey } from './bookSearch';
import { fold } from './figures';

export const PRESET_SAGAS = [
  {
    id: 'mistborn',
    name: 'Nacidos de la Bruma',
    alt: 'Mistborn',
    author: 'Brandon Sanderson',
    books: [
      { n: 1, title: 'El imperio final', match: ['imperio final', 'final empire'], pages: 688, isbn: '9780765311788', year: 2006 },
      { n: 2, title: 'El Pozo de la Ascensión', match: ['pozo de la ascension', 'well of ascension'], pages: 784, isbn: '9780765316882', year: 2007 },
      { n: 3, title: 'El Héroe de las Eras', match: ['heroe de las eras', 'hero of ages'], pages: 800, isbn: '9780765316899', year: 2008 },
    ],
  },
  {
    id: 'empyrean',
    name: 'Saga Empíreo',
    alt: 'The Empyrean',
    author: 'Rebecca Yarros',
    books: [
      { n: 1, title: 'Alas de Sangre', match: ['alas de sangre', 'fourth wing'], pages: 736, isbn: '9781649374042', year: 2023 },
      { n: 2, title: 'Alas de Hierro', match: ['alas de hierro', 'iron flame'], pages: 880, isbn: '9781649374172', year: 2023 },
      { n: 3, title: 'Alas de Ónice', match: ['alas de onice', 'onyx storm'], pages: 720, isbn: '9781649374189', year: 2025 },
    ],
  },
  {
    id: 'cementerio',
    name: 'El Cementerio de los Libros Olvidados',
    author: 'Carlos Ruiz Zafón',
    books: [
      { n: 1, title: 'La Sombra del Viento', match: ['sombra del viento', 'shadow of the wind'], pages: 576, isbn: '9780143034902', year: 2001 },
      { n: 2, title: 'El Juego del Ángel', match: ['juego del angel', "angel's game"], pages: 544, isbn: '9780385528702', year: 2008 },
      { n: 3, title: 'El Prisionero del Cielo', match: ['prisionero del cielo', 'prisoner of heaven'], pages: 352, isbn: '9780062206282', year: 2011 },
      { n: 4, title: 'El Laberinto de los Espíritus', match: ['laberinto de los espiritus', 'labyrinth of the spirits'], pages: 816, isbn: '9780062668707', year: 2016 },
    ],
  },
  {
    id: 'kingkiller',
    name: 'Crónica del Asesino de Reyes',
    alt: 'The Kingkiller Chronicle',
    author: 'Patrick Rothfuss',
    books: [
      { n: 1, title: 'El Nombre del Viento', match: ['nombre del viento', 'name of the wind'], pages: 880, isbn: '9780756404741', year: 2007 },
      { n: 2, title: 'El Temor de un Hombre Sabio', match: ['temor de un hombre sabio', "wise man's fear"], pages: 1200, isbn: '9780756404734', year: 2011 },
    ],
  },
  {
    id: 'lotr',
    name: 'El Señor de los Anillos',
    alt: 'The Lord of the Rings',
    author: 'J. R. R. Tolkien',
    books: [
      { n: 0, label: 'Precuela', title: 'El Hobbit', match: ['el hobbit', 'the hobbit'], pages: 320, isbn: '9780547928227', year: 1937 },
      { n: 1, title: 'La Comunidad del Anillo', match: ['comunidad del anillo', 'fellowship of the ring'], pages: 576, isbn: '9780547928210', year: 1954 },
      { n: 2, title: 'Las Dos Torres', match: ['las dos torres', 'two towers'], pages: 448, isbn: '9780547928203', year: 1954 },
      { n: 3, title: 'El Retorno del Rey', match: ['retorno del rey', 'return of the king'], pages: 512, isbn: '9780547928197', year: 1955 },
    ],
  },
];

/** Saga propia creada por la lectora a partir de una lista de títulos. */
export function customSaga({ name, author, titles }, id) {
  return {
    id,
    custom: true,
    name: name.trim(),
    author: author.trim(),
    books: titles
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean)
      .map((title, i) => ({ n: i + 1, title, match: [fold(title)] })),
  };
}

// Las ediciones de un mismo tomo cuentan una sola vez. Una relectura puede estar en curso y ya completada.
export function sagaIndex(books) {
  const titles = new Map(), codes = new Map();
  function add(map,key,book){
    if (!key) return;
    if(!map.has(key)) map.set(key,[]);
    map.get(key).push(book);
  }
  for(const book of books){
    add(titles,normalizeBib(book.title),book);
    add(codes,isbnKey(book.isbn),book);
  }
  return {titles,codes};
}

function editions(entry,index,author){
  const code = index.codes.get(isbnKey(entry.isbn)) ?? [];
  const names = [entry.title,...(entry.match??[])].map(normalizeBib);
  const words = normalizeBib(author).split(' ').filter(w=>w.length>=3);
  const matches = names.flatMap(t=>index.titles.get(t)??[]).filter(book=>{
    const a=normalizeBib(book.author);
    return !words.length || !a || a==='autor desconocido' || words.some(w=>a.split(' ').includes(w));
  });
  return [...new Set([...code,...matches])];
}

export function findInLibrary(entry,books){
  return editions(entry,sagaIndex(books),'')[0];
}

export function sagaRoute(saga, books, index=sagaIndex(books)){
  const stops=saga.books.map(entry=>{
    const candidates=editions(entry,index,saga.author);
    const finished=candidates.find(b=>cycles(b).length);
    const book=candidates.find(b=>b.status==='reading')??finished??candidates[0]??null;
    return {entry,book,read:!!finished};
  });
  const reading=stops.findIndex(s=>s.book?.status==='reading');
  const current=reading>=0?reading:stops.findIndex(s=>!s.read);
  return stops.map((s,i)=>({...s,state:i===current?'now':s.read?'read':'next'}));
}

export const sagaDone = route => route.filter(s=>s.read).length;

export function sagaList(sagas,books) {
  const index=sagaIndex(books);
  return sagas.filter(s=>s.books?.length).map(saga=>{
    const route=sagaRoute(saga,books,index);
    const done=sagaDone(route);
    const current=route.find(s=>s.state==='now');
    const reading=current?.book?.status==='reading';
    const complete=done===route.length;
    const started=reading || (!complete && done>0);
    const owned=route.some(s=>s.book);
    const rank=reading?0:started?1:complete?2:owned||saga.custom?3:4;
    return {saga,route,done,current,reading,complete,started,rank,discover:rank===4};
  }).sort((a,b)=>a.rank-b.rank);
}
