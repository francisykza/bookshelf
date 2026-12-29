import { isDeepStrictEqual } from 'node:util';
import { test, expect } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
test.use({ video: 'off', serviceWorkers: 'block' });
test('Cuota real, copia de emergencia, reintento y recarga íntegra', async ({ page }) => {
  test.setTimeout(80000);
  const dir = 'qa-report/v1320-app';
  mkdirSync(dir, { recursive: true });
  const w = page.viewportSize().width;
  const clave = 'bookshelf:v1';
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.addInitScript((k) => {
    if (localStorage.getItem(k) !== null) return;
    const books = Array.from({ length: 3000 }, (_, i) => ({
      id: 'b' + i,
      title: 'Isla ' + i,
      author: 'Leo',
      status: 'reading',
      currentPage: 33,
      pageCount: 200,
      cover: '/lab/covers/c' + (i % 12) + '.png',
      quotes: [{ text: 'Mi nota ' + i }],
      pastReads: [],
    }));
    const readingLog = [
      {
        id: 'uno',
        bookId: 'b0',
        date: '2026-12-01',
        pages: 33,
        kind: 'read',
        mode: 'page',
        unit: 'pages',
        from: 0,
        to: 33,
        delta: 33,
        active: true,
        minutes: 20,
      },
    ];
    localStorage.setItem(k, JSON.stringify({ version: 6, books, progress: { readingLog }, settings: { onboardingDone: true } }));
  }, clave);
  await page.goto('/e2e-community/fixtures/guardado320.html');
  await expect(page.locator('output')).toHaveText('3000');
  await page.waitForTimeout(300);
  const limite = await page.evaluate((k) => {
    const { actions } = window.ensayo;
    if (!actions.persistNow()) throw Error('Falló el guardado inicial');
    window.original = localStorage.getItem(k);
    let tam = 0;
    for (let paso = 2 ** 21; paso >= 1; paso = Math.floor(paso / 2)) {
      try {
        localStorage.setItem('relleno320', 'x'.repeat(tam + paso));
        tam += paso;
      } catch (e) {
        if (e.name !== 'QuotaExceededError') throw e;
      }
    }
    actions.updateBook('b2999', { review: 'Primera versión. '.repeat(60) });
    return tam;
  }, clave);
  expect(limite).toBeGreaterThan(0);
  const aviso = page.getByRole('complementary', { name: 'Guardado local' });
  await expect(aviso).toContainText('Falta espacio');
  expect(await page.evaluate((k) => localStorage.getItem(k) === window.original, clave)).toBe(true);
  await page.evaluate(() => window.ensayo.actions.updateBook('b2999', { review: 'Mi última reseña. '.repeat(65) }));
  await page.waitForTimeout(400);
  await aviso.getByText('Reintentar').click();
  await expect(aviso).toBeVisible();
  await page.screenshot({ path: dir + '/espacio-' + w + '.png' });
  const descarga = page.waitForEvent('download');
  await aviso.getByText('Descargar copia').click();
  const texto = readFileSync(await (await descarga).path(), 'utf8');
  expect(JSON.parse(texto).books.at(-1).review).toBe('Mi última reseña. '.repeat(65));
  expect(await page.evaluate((t) => window.ensayo.leerBiblioteca(t, true).books.length, texto)).toBe(3000);
  await aviso.getByText('Minimizar aviso').click();
  await page.getByText(/Ver opciones/).click();
  await page.evaluate(() => localStorage.removeItem('relleno320'));
  if (page.viewportSize().width === 360) await aviso.getByText('Reintentar').click();
  else await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(aviso).toHaveCount(0);
  expect((await page.evaluate((k) => localStorage.getItem(k), clave)) === texto).toBe(true);
  await page.reload();
  await expect(page.locator('output')).toHaveText('3000');
  const copia = JSON.parse(texto);
  const actual = JSON.parse(await page.evaluate(() => JSON.stringify(window.ensayo.state)));
  expect(actual.books).toHaveLength(copia.books.length);
  const distinta = actual.books.findIndex((b, i) => !isDeepStrictEqual(b, copia.books[i]));
  if (distinta !== -1) expect(actual.books[distinta]).toEqual(copia.books[distinta]);
  expect(actual.progress.readingLog).toEqual(copia.progress.readingLog);
  expect(errores).toEqual([]);
});

test('Una pestaña que reintenta no pisa los cambios de otra', async ({ page, context }) => {
  const ruta = '/e2e-community/fixtures/guardado320.html';
  await page.goto(ruta);
  await expect(page.locator('output')).toBeVisible();
  await page.evaluate(() => {
    if (!window.ensayo.actions.persistNow()) throw Error();
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'bookshelf:v1' && !window.permitir) throw new DOMException('Bloqueado', 'SecurityError');
      return set.call(this, k, v);
    };
    window.ensayo.actions.updateBook(window.ensayo.state.books[0].id, { review: 'Cambios pendientes' });
  });
  const aviso = page.getByRole('complementary', { name: 'Guardado local' });
  await expect(aviso).toContainText('permisos');
  const otra = await context.newPage();
  await otra.goto(ruta);
  await expect(otra.locator('output')).toBeVisible();
  await otra.evaluate(() => window.ensayo.actions.updateBook(window.ensayo.state.books[0].id, { review: 'Versión nueva' }));
  await expect.poll(() => otra.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books[0].review)).toBe('Versión nueva');
  await page.evaluate(() => (window.permitir = true));
  await aviso.getByText('Reintentar').click();
  await expect(aviso).toContainText('otra pestaña');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books[0].review)).toBe('Versión nueva');
  const descarga = page.waitForEvent('download');
  await aviso.getByText('Descargar copia').click();
  expect(JSON.parse(readFileSync(await (await descarga).path(), 'utf8')).books[0].review).toBe('Cambios pendientes');
});
