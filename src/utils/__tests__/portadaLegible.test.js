import { describe, expect, it } from 'vitest';
import { portadaLegible } from '../portadaLegible';

describe('portadaLegible (1.205)', () => {
  it('las de Google pasan por /api/portada, en https', () => {
    const g = 'http://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&fife=w600-h900';
    expect(portadaLegible(g)).toBe(`/api/portada?u=${encodeURIComponent(g.replace('http:', 'https:'))}`);
    expect(portadaLegible('https://books.googleusercontent.com/books/content?id=x')).toMatch(/^\/api\/portada\?u=https%3A%2F%2Fbooks\.googleusercontent\.com/);
  });
  it('Open Library, las propias y lo vacío, igual', () => {
    for (const u of ['https://covers.openlibrary.org/b/id/1-M.jpg', '/images/x.webp', 'data:image/png;base64,AA', '', null, undefined]) expect(portadaLegible(u)).toBe(u);
  });
});
