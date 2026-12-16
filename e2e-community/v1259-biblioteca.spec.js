import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test.use({ serviceWorkers: 'block' });
const boton = (p, name) => p.getByRole('button', { name, exact: true }).first();
const llegadas = (page) => page.evaluate(() => window.llegadas);
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.llegadas = [];
    document.addEventListener('animationstart', (e) => {
      if (e.animationName === 'libro-llegada') window.llegadas.push(e.target.dataset.bookId || e.target.dataset.book);
    });
  });
});
async function foto(page, nombre) {
  await page.waitForTimeout(650);
  await page.screenshot({ path: 'qa-report/v1259-biblioteca/' + nombre + '-' + page.viewportSize().width + '.png' });
}
async function agregar(page, titulo) {
  await boton(page, 'Añadir libro').click();
  await boton(page, 'Añadir a mano').click();
  await page.getByLabel('Título', { exact: true }).fill(titulo);
  await page.getByLabel('Autoría', { exact: true }).fill('Alba Lago');
  await page.getByLabel('Páginas', { exact: true }).fill('201');
  await boton(page, 'Colocar en la balda').click();
  await expect(page.locator('.mar-ficha')).toHaveCount(0);
}
function sembrar() {
  localStorage.setItem(
    'bookshelf:v1',
    JSON.stringify({
      version: 6,
      books: ['El puerto', 'El olivo', 'Estrellas', 'Azahar', 'El verano', 'Luna de sal', 'La bahía', 'Abril', 'El faro'].map((title, i) => ({
        id: String(i),
        title,
        author: 'Alba Lago',
        status: i < 3 ? 'reading' : 'want',
        pageCount: 100,
        cover: '',
      })),
      settings: { onboardingDone: true },
      progress: { readingLog: [], pomodoros: [], claimed: {} },
    }),
  );
}
test('Dos luces, una llegada, filtros y reducción de movimiento', async ({ page }) => {
  await page.route(
    (url) => url.protocol === 'https:',
    (r) => r.abort(),
  );
  await page.addInitScript(sembrar);
  await page.goto('/');
  await boton(page, 'Abrir Mi biblioteca').click();
  const mueble = page.locator('.library');
  await expect(page.locator('.lib-shelf .mar-tela').first()).toBeVisible();
  for (let hora of ['dia', 'noche']) {
    await page.evaluate((h) => (document.documentElement.dataset.uiTheme = h), hora);
    await expect(mueble).toHaveAttribute('data-luz', hora);
    await foto(page, hora);
  }
  await expect(mueble.locator('.shelf-search')).toHaveCSS('border-image-source', 'none');
  await expect(mueble.locator('.shelf-search')).toHaveCSS('background-color', /44, 34, 48/);
  expect(await llegadas(page)).toEqual([]);
  await agregar(page, 'La isla de papel');
  const libro = mueble.locator('[data-book-id]').filter({ hasText: 'La isla de papel' }).first();
  await expect(libro).toBeInViewport();
  const id = await libro.getAttribute('data-book-id');
  await expect.poll(() => llegadas(page)).toEqual([id]);
  await foto(page, 'llegada');
  await page.getByRole('radio', { name: 'Pendientes' }).click();
  const buscar = page.getByRole('searchbox', { name: 'Buscar en mi biblioteca' });
  await buscar.fill('Azahar');
  await expect(libro).toHaveCount(0);
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  await expect(buscar).toHaveValue('Azahar');
  await expect(page.getByRole('radio', { name: 'Pendientes' })).toHaveAttribute('aria-checked', 'true');
  await buscar.fill('');
  await expect(libro).toBeVisible();
  await libro.focus();
  await expect.poll(() => libro.evaluate((el) => getComputedStyle(el).translate)).toContain('-4px');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => libro.evaluate((el) => getComputedStyle(el).translate)).toBe('none');
  await agregar(page, 'El bosque azul');
  await expect(mueble.locator('[data-book-id]').filter({ hasText: 'El bosque azul' }).first()).toBeInViewport();
  expect(await llegadas(page)).toEqual([id]);
});
test('Biblioteca del piso y alta con sesión simulada', async ({ page }) => {
  await abrirCasa(page, { init: sembrar });
  const menu = boton(page, 'Menú de accesos');
  await menu.click();
  await boton(page, 'Ver de noche').click();
  await menu.click();
  await boton(page, 'Mi biblioteca').click();
  const mueble = page.locator('.plab-library');
  await expect(mueble).toHaveAttribute('data-luz', 'noche');
  await foto(page, 'piso');
  await agregar(page, 'A orillas del mar');
  await expect(mueble).toBeVisible();
  await expect.poll(() => llegadas(page)).toHaveLength(1);
  await foto(page, 'piso-alta');
  await boton(page, 'Ver lista').click();
  await expect(page.locator('.plab-row').first()).toBeVisible();
  await expect(mueble.locator('.plab-row__text strong').first()).toHaveCSS('color', 'rgb(255, 237, 207)');
  await foto(page, 'lista');
  expect(await llegadas(page)).toHaveLength(1);
});

test('Una balda virtual y un alta oculta por el filtro', async ({ page }) => {
  await page.route(
    (url) => url.protocol === 'https:',
    (r) => r.abort(),
  );
  await page.addInitScript(() =>
    localStorage.setItem(
      'bookshelf:v1',
      JSON.stringify({
        version: 6,
        books: Array.from({ length: 155 }, (_, i) => ({ id: String(i), title: 'Ejemplar ' + i, author: 'Alba', status: 'want', pageCount: 100, cover: '' })),
        settings: { onboardingDone: true },
        progress: { readingLog: [], pomodoros: [], claimed: {} },
      }),
    ),
  );
  await page.goto('/');
  await boton(page, 'Abrir Mi biblioteca').click();
  await expect(page.locator('.lib-shelf .mar-tela').first()).toBeVisible();
  await agregar(page, 'Zafiro');
  await expect.poll(() => llegadas(page)).toHaveLength(1);
  const libro = page.locator('.library [data-book-id]').filter({ hasText: 'Zafiro' }).first();
  await expect(libro).toBeInViewport();
  await page.getByRole('radio', { name: 'Leyendo' }).click();
  await agregar(page, 'Zafiro dos');
  await expect(page.getByRole('radio', { name: 'Leyendo' })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: 'Pendientes' }).click();
  await page.getByRole('searchbox', { name: 'Buscar en mi biblioteca' }).fill('Zafiro dos');
  await expect(page.locator('.lib-shelf .mar-tela').filter({ hasText: 'Zafiro dos' }).first()).toBeVisible();
  expect(await llegadas(page)).toHaveLength(1);
});
