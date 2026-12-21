import { describe, expect, it, vi } from 'vitest';
import { parseIsbn, ownedMatch, rankResults } from '../bookSearch';
import { filterLibrary } from '../library';
import { searchBooks } from '../../services/bookApi';

describe('Buscar una edición', () => {
  const b = { title: 'El faro', author: 'Ana Luz', isbn: '0-306-40615-2' };
  it('acepta etiquetas y guiones tipográficos, rechaza EAN de otros productos', () => {
    expect(parseIsbn('ISBN-10: 8‑4376‑0494‑x')).toBe('9788437604947');
    expect(parseIsbn('4006381333931')).toBeNull();
    expect(parseIsbn('0000000000')).toBeNull();
    expect(parseIsbn('ISBN 979-10-90636-07-1')).toBe('9791090636071');
  });
  it('busca en ambos sentidos por ISBN, título y autor', () => {
    const c = { ...b, isbn: '9780306406157' };
    expect(filterLibrary([b], { query: 'ISBN 9780306406157' })).toEqual([b]);
    expect(filterLibrary([c], { query: b.isbn })).toEqual([c]);
    expect(rankResults([{ title: 'Otra obra' }, b], { query: 'Luz Faro' })[0]).toBe(b);
    expect(ownedMatch({ title: 'El faro', author: 'Luz, Ana' }, [b])).toBe('title');
    expect(ownedMatch({ title: 'El faro', author: 'José' }, [b])).toBeNull();
    expect(ownedMatch({ editionKey: '/books/OL1M' }, [{ editionRef: { source: 'openlibrary', id: '/books/OL1M' } }])).toBe('edition');
  });
  it('evita consultas inválidas y contrasta una edición dudosa con Open Library', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ items: [{ id: 'x', volumeInfo: { title: 'Otra' } }] }))
      .mockResolvedValueOnce(Response.json({ docs: [{ key: '/works/OL1W', title: 'El faro' }] }))
      .mockResolvedValueOnce(Response.json({ key: '/books/OL1M', isbn_10: ['0306406152'], title: 'El faro' }));
    vi.stubGlobal('fetch', fetch);
    try {
      await expect(searchBooks('9780306406158')).rejects.toThrow('ISBN');
      expect(fetch).not.toHaveBeenCalled();
      expect((await searchBooks(b.isbn)).results[0]).toMatchObject({ isbn: '9780306406157', title: 'El faro' });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
