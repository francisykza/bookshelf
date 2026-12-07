// 1.223 · Buscar portada: qué se encuentra y en qué orden (con Google Books y Open Library simulados), el encuadre 2:3 de la foto
// y la búsqueda semanal (solo la de su edición, solo libros sin portada, como mucho cinco al día).
import { describe, expect, it } from 'vitest';
import { buscarPortadaDeEdicion, buscarPortadas, detalleEdicion, juntarPortadas, MAX_PORTADAS, mismaObra } from '../../../services/portadas';
import { buscarSemanal, candidatos, dudosa, POR_DIA, SEMANA_MS } from '../buscarSemanal';
import { girarMarco, marcoInicial, MINIMO, moverEsquina, moverMarco, PROPORCION } from '../recorte';

const ISBN = '9788433920423';
const LIBRO = { id: 'l1', title: 'Las horas de la marea', author: 'Irene Solano', isbn: ISBN, cover: '' };
const g = (title, isbn, img, extra = {}) => ({ volumeInfo: { title, authors: ['Irene Solano'], industryIdentifiers: isbn ? [{ type: 'ISBN_13', identifier: isbn }] : [], imageLinks: img ? { thumbnail: `http://books.google.com/books/content?id=${img}&zoom=1&edge=curl` } : undefined, ...extra } });
const respuesta = (body, ok = true) => ({ ok, status: ok ? 200 : 404, headers: { get: () => 'application/json' }, json: async () => body });

/** Un fetch de mentira: por ISBN en Google, por ISBN en Open Library, por título en Google y por título en Open Library. */
function red({ googleIsbn = [], olIsbn = null, googleTitulo = [], olTitulo = [], falla = [] } = {}) {
  const pedidas = [];
  const fetcher = async (url) => {
    pedidas.push(url);
    if (falla.some((f) => url.includes(f))) throw new Error('sin red');
    if (url.includes('googleapis') && url.includes('q=isbn:')) return respuesta({ items: googleIsbn });
    if (url.includes('googleapis')) return respuesta({ items: googleTitulo });
    if (url.includes('openlibrary.org/isbn/')) return olIsbn ? respuesta(olIsbn) : respuesta({}, false);
    if (url.includes('openlibrary.org/search.json')) return respuesta({ docs: olTitulo });
    throw new Error(`inesperada ${url}`);
  };
  return { fetcher, pedidas };
}

describe('buscar portada', () => {
  it('primero la de su edición (por ISBN), luego las de otras ediciones, sin repetidas', async () => {
    const { fetcher } = red({
      googleIsbn: [g('Las horas de la marea', ISBN, 'A')],
      olIsbn: { covers: [-1, 555] },
      googleTitulo: [g('Las horas de la marea', ISBN, 'A'), g('Las horas de la marea', '9780000000002', 'B', { publisher: 'Bolsillo', publishedDate: '2027-03-01' }), g('The hours of the tide', '9780000000003', 'C')],
      olTitulo: [{ title: 'Las horas de la marea', author_name: ['Irene Solano'], cover_i: 777, first_publish_year: 2026 }],
    });
    const lista = await buscarPortadas(LIBRO, { fetcher });
    expect(lista.map((p) => [p.origen, p.fuente])).toEqual([
      ['edicion', 'google'],
      ['edicion', 'openlibrary'],
      ['otra', 'google'],
      ['otra', 'openlibrary'],
    ]);
    expect(lista[0].url).toMatch(/^https:\/\/books\.google\.com\/.*id=A/);
    expect(lista[0].url).not.toContain('edge=curl');
    expect(lista[1].url).toBe('https://covers.openlibrary.org/b/id/555-L.jpg');
    expect(lista[2].detalle).toBe('Bolsillo, 2027');
  });

  it('otro libro con un título parecido no cuenta; sin ISBN, solo por título; y si una fuente falla, sigue con la otra', async () => {
    const { fetcher, pedidas } = red({
      googleTitulo: [g('Las horas de la marea', '9780000000002', 'B'), g('Mareas', '9780000000004', 'D'), { volumeInfo: { title: 'Las horas de la marea', authors: ['Otra Persona'], imageLinks: { thumbnail: 'http://books.google.com/x?id=E' } } }],
      falla: ['openlibrary.org/search'],
    });
    const lista = await buscarPortadas({ ...LIBRO, isbn: '' }, { fetcher });
    expect(lista.map((p) => p.url)).toEqual([expect.stringContaining('id=B')]);
    expect(pedidas.some((u) => u.includes('isbn'))).toBe(false);
  });

  it('nada encontrado, lista vacía; la que ya tiene no se ofrece; como mucho nueve', async () => {
    expect(await buscarPortadas(LIBRO, { fetcher: red().fetcher })).toEqual([]);
    expect(juntarPortadas([[{ url: 'x', origen: 'edicion' }, { url: 'y', origen: 'otra' }]], 'x')).toEqual([{ url: 'y', origen: 'otra' }]);
    const muchas = Array.from({ length: 20 }, (_, i) => ({ url: `u${i}`, origen: i % 2 ? 'edicion' : 'otra' }));
    expect(juntarPortadas([muchas])).toHaveLength(MAX_PORTADAS);
    expect(juntarPortadas([muchas])[0].origen).toBe('edicion');
  });

  it('el detalle de cada edición y qué es la misma obra', () => {
    expect(detalleEdicion({ editorial: 'Planeta', anio: '2019-05-01', idioma: 'es' })).toBe('Planeta, 2019');
    expect(detalleEdicion({ editorial: 'Penguin', anio: 2020, idioma: 'eng' })).toBe('en inglés, 2020');
    expect(detalleEdicion({})).toBe('');
    expect(mismaObra(LIBRO, 'Las horas de la marea: novela', ['Irene Solano'])).toBe(true);
    expect(mismaObra(LIBRO, 'Las horas de la marea', ['I. Solano'])).toBe(true);
    expect(mismaObra(LIBRO, 'La marea', ['Irene Solano'])).toBe(false);
    expect(mismaObra({ ...LIBRO, author: 'Autor desconocido' }, 'Las horas de la marea', ['Quien sea'])).toBe(true);
  });

  it('la de su edición, sola: solo por ISBN', async () => {
    const { fetcher, pedidas } = red({ olIsbn: { covers: [42] }, googleTitulo: [g('Las horas de la marea', '9780000000002', 'B')] });
    expect(await buscarPortadaDeEdicion(LIBRO, { fetcher })).toMatchObject({ url: 'https://covers.openlibrary.org/b/id/42-L.jpg', origen: 'edicion' });
    expect(pedidas.every((u) => u.includes(ISBN))).toBe(true);
    expect(await buscarPortadaDeEdicion({ ...LIBRO, isbn: '' }, { fetcher })).toBeNull();
  });
});

describe('el encuadre de la foto', () => {
  it('empieza con el mayor 2:3 que cabe, al 86 %, centrado', () => {
    const m = marcoInicial(1200, 1600);
    expect(m.w / m.h).toBeCloseTo(PROPORCION);
    expect(m.h).toBeCloseTo(1600 * 0.86);
    expect(m.x + m.w / 2).toBeCloseTo(600);
    const ancha = marcoInicial(1600, 900);
    expect(ancha.h).toBeLessThanOrEqual(900);
  });

  it('se mueve sin salirse de la foto', () => {
    const m = marcoInicial(1000, 1000);
    expect(moverMarco(m, -5000, -5000, 1000, 1000)).toMatchObject({ x: 0, y: 0 });
    const lejos = moverMarco(m, 5000, 5000, 1000, 1000);
    expect(lejos.x + lejos.w).toBeCloseTo(1000);
    expect(lejos.y + lejos.h).toBeCloseTo(1000);
  });

  it('una esquina agranda o encoge sin perder la proporción, con la contraria quieta y sin bajar del mínimo', () => {
    const m = { x: 300, y: 300, w: 200, h: 300 };
    const grande = moverEsquina(m, 'se', 100, 0, 2000, 2000);
    expect([grande.x, grande.y, grande.w, grande.h]).toEqual([300, 300, 300, 450]);
    const chica = moverEsquina(m, 'ni', 1000, 1000, 2000, 2000);
    expect(chica.w).toBe(MINIMO);
    expect(chica.x + chica.w).toBe(500);
    expect(chica.y + chica.h).toBe(600);
    const tope = moverEsquina(m, 'ne', 5000, 0, 2000, 2000);
    expect(tope.y).toBeGreaterThanOrEqual(0);
    expect(tope.x + tope.w).toBeLessThanOrEqual(2000);
    expect(tope.w / tope.h).toBeCloseTo(PROPORCION);
  });

  it('al girar la foto, el marco vuelve a caber', () => {
    const m = girarMarco(marcoInicial(1600, 900), 1600, 900);
    expect(m.x).toBeGreaterThanOrEqual(0);
    expect(m.y).toBeGreaterThanOrEqual(0);
    expect(m.x + m.w).toBeLessThanOrEqual(900 + 1e-6);
    expect(m.y + m.h).toBeLessThanOrEqual(1600 + 1e-6);
  });
});

describe('la búsqueda semanal', () => {
  const memoria = () => {
    const datos = {};
    return { getItem: (k) => datos[k] ?? null, setItem: (k, v) => (datos[k] = v), datos };
  };
  const ahora = Date.parse('2026-12-07T12:00:00Z');
  const libro = (i, extra) => ({ id: `b${i}`, title: `Libro ${i}`, isbn: ISBN, cover: '', ...extra });

  it('solo libros con ISBN, sin portada puesta a mano y con la portada dudosa; los no buscados, primero', () => {
    const books = [libro(1), libro(2, { isbn: '' }), libro(3, { coverOrigen: 'foto', cover: 'x' }), libro(4, { cover: 'https://books.google.com/a' }), libro(5, { cover: `https://covers.openlibrary.org/b/isbn/${ISBN}-L.jpg?default=false` }), libro(6)];
    expect(dudosa(books[4])).toBe(true);
    const buscadas = { b1: new Date(ahora - SEMANA_MS - 1).toISOString(), b6: new Date(ahora - 1000).toISOString() };
    expect(candidatos(books, buscadas, ahora).map((b) => b.id)).toEqual(['b5', 'b1']);
  });

  it('pone solo lo que de verdad carga, como mucho cinco al día, y no vuelve a mirar hasta dentro de una semana', async () => {
    const storage = memoria();
    const books = Array.from({ length: 8 }, (_, i) => libro(i));
    const buscados = [];
    const puestas = await buscarSemanal(books, {
      storage,
      ahora,
      sinPortada: async () => true,
      carga: async (url) => !url.includes('rota'),
      buscar: async (b) => {
        buscados.push(b.id);
        return b.id === 'b1' ? { url: 'https://covers.openlibrary.org/b/id/1-L.jpg' } : b.id === 'b2' ? { url: 'rota' } : null;
      },
    });
    expect(buscados).toHaveLength(POR_DIA);
    expect(puestas).toEqual([{ id: 'b1', title: 'Libro 1', cover: 'https://covers.openlibrary.org/b/id/1-L.jpg' }]);
    const otra = await buscarSemanal(books, { storage, ahora: ahora + 1000, sinPortada: async () => true, carga: async () => true, buscar: async (b) => (buscados.push(b.id), null) });
    expect(otra).toEqual([]);
    expect(buscados.slice(POR_DIA)).toEqual(['b5', 'b6', 'b7']);
  });
});
