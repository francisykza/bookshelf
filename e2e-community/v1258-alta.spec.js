import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';

test.use({ serviceWorkers: 'block', timezoneId: 'Europe/Madrid' });

const boton = (p, name) => p.getByRole('button', { name, exact: true });
async function foto(page, nombre) {
  const card = page.locator('.mar-ficha');
  await page.waitForTimeout(380);
  await page.screenshot({ path: 'qa-report/v1258-alta/' + nombre + '-' + page.viewportSize().width + '.png' });
  expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3);
}
async function abrir(page) {
  await page.goto('/');
  await page
    .getByRole('button', { name: /Añadir mi primer libro/ })
    .first()
    .click();
  await expect(page.locator('.mar-ficha')).toBeVisible();
}
test.beforeEach(async ({ page }) => {
  await page.route(
    (url) => url.protocol === 'https:',
    (r) => r.abort(),
  );
});
test('La luz cambia sin perder los datos manuales y se respeta el movimiento reducido', async ({ page }) => {
  const pedidos = [];
  page.on('request', (req) => {
    if (req.url().includes('/alta-258/')) pedidos.push(req.url());
  });
  await page.clock.install({ time: new Date('2026-12-15T17:59:00+01:00') });
  await abrir(page);
  const card = page.locator('.mar-ficha');
  await expect(card).toHaveAttribute('data-luz', 'dia');
  await foto(page, 'dia');
  expect(pedidos.length).toBe(0);
  await page.clock.fastForward(61000);
  await expect(card).toHaveAttribute('data-luz', 'noche');
  await card.locator('img.mar-busqueda').evaluate((img) => img.decode());
  await foto(page, 'noche');
  for (const name of ['Buscar', 'Añadir a mano', 'Importar de Goodreads']) await expect(boton(card, name)).toBeInViewport({ ratio: 1 });
  const animacion = () => card.locator('.alta-lampara').evaluate((el) => getComputedStyle(el, '::after').animationName);
  expect(await animacion()).toBe('alta-resplandor');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(animacion).toBe('none');
  await boton(card, 'Añadir a mano').click();
  const titulo = card.getByLabel('Título', { exact: true });
  await titulo.fill('El faro de abril');
  await card.getByLabel('Autoría', { exact: true }).fill('Alba Lago');
  await card.getByLabel('Páginas', { exact: true }).fill('182');
  await card.evaluate((el) => (el.scrollTop = 0));
  await foto(page, 'manual');
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  await expect(card).toHaveAttribute('data-luz', 'dia');
  await expect(titulo).toHaveValue('El faro de abril');
  await expect(card.getByLabel('Páginas', { exact: true })).toHaveValue('182');
  await page.evaluate(() => delete document.documentElement.dataset.uiTheme);
  await expect(card).toHaveAttribute('data-luz', 'noche');
  await boton(card, 'Colocar en la balda').scrollIntoViewIfNeeded();
  await foto(page, 'manual-final');
  await boton(card, 'Colocar en la balda').click();
  await expect(page.locator('.library')).toHaveAttribute('data-open', 'true');
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books.some((b) => b.title === 'El faro de abril' && b.pageCount === 182)))
    .toBe(true);
});
test('Catálogo de noche, error recuperable, elección de edición y confirmación', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-15T22:00:00+01:00') });
  await abrir(page);
  const card = page.locator('.mar-ficha');
  await card.getByRole('searchbox').fill('Mar de tinta');
  await expect(card.getByRole('alert')).toBeVisible();
  await foto(page, 'error');
  await page.route('https://openlibrary.org/search.json*', (r) =>
    r.fulfill({
      json: {
        docs: [
          { key: '/works/OL111W', title: 'Mar de tinta', author_name: ['Alba Lago'], edition_count: 2, first_publish_year: 2021 },
          { key: '/works/OL112W', title: 'El mar y la tinta', author_name: ['Luz Valle'], first_publish_year: 2019 },
        ],
      },
    }),
  );
  await page.route('https://openlibrary.org/works/OL111W.json', (r) => r.fulfill({ json: { description: 'Un verano junto al puerto.' } }));
  await page.route('https://openlibrary.org/works/OL111W/editions.json*', (r) =>
    r.fulfill({
      json: {
        entries: [218, 344].map((n, i) => ({
          key: '/books/OL' + (i + 1) + 'M',
          title: 'Mar de tinta',
          number_of_pages: n,
          publishers: [i ? 'Brisa' : 'Orilla'],
          publish_date: i ? '2024' : '2021',
          languages: [{ key: '/languages/spa' }],
        })),
      },
    }),
  );
  await boton(card, 'Reintentar').click();
  await expect(card.locator('.result')).toHaveCount(2);
  const cambiarLuz = async (luz) => {
    await page.evaluate((valor) => (document.documentElement.dataset.uiTheme = valor), luz);
    await expect(card).toHaveAttribute('data-luz', luz);
  };
  const comprobarAnimacion = async (selector, nombre) => {
    const animacion = () => card.locator(selector).evaluate((el) => getComputedStyle(el).animationName);
    await expect.poll(animacion).toBe(nombre);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(animacion).toBe('none');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  };
  await expect(card.getByRole('heading', { name: 'Resultados' })).toBeVisible();
  await foto(page, 'resultados');
  await cambiarLuz('dia');
  await foto(page, 'resultados-dia');
  await cambiarLuz('noche');
  await expect(card.getByRole('searchbox')).toHaveValue('Mar de tinta');
  await card
    .getByRole('button', { name: /Mar de tinta/i })
    .first()
    .click();
  await expect(card.locator('.edition-step .result')).toHaveCount(2);
  await comprobarAnimacion('.edition-step', 'alta-obra');
  await foto(page, 'ediciones');
  await card.getByRole('button', { name: /344/ }).click();
  await expect(card.getByLabel('Páginas', { exact: true })).toHaveValue('344');
  await comprobarAnimacion('.confirm-book__preview', 'alta-cubierta');
  await foto(page, 'confirmar');
  await cambiarLuz('dia');
  await foto(page, 'confirmar-dia');
  await cambiarLuz('noche');
  await boton(card, 'Colocar en la balda').click();
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books.some((b) => b.title === 'Mar de tinta' && b.pageCount === 344)))
    .toBe(true);
});
test('El selector de noche del piso llega al alta y se puede importar', async ({ page }) => {
  await abrirCasa(page);
  const menu = boton(page, 'Menú de accesos');
  await menu.click();
  await boton(page, 'Ver de noche').click();
  await expect(page.locator('html')).toHaveAttribute('data-ui-theme', 'noche');
  await menu.click();
  await boton(page, 'Mi biblioteca').first().click();
  await boton(page, 'Añadir libro').first().click();
  const card = page.locator('.mar-ficha');
  await expect(card).toHaveAttribute('data-luz', 'noche');
  await foto(page, 'piso');
  await boton(card, 'Importar de Goodreads').click();
  await expect(page.getByRole('heading', { name: 'Traer mis libros de Goodreads' })).toBeVisible();
});
