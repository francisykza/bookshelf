import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Búsqueda, sugerencias y filtros en una biblioteca de 5000 libros', async ({ page }) => {
  test.setTimeout(100000);
  page.setDefaultTimeout(10000);
  await abrirCasa(page, {
    init: () => {
      const books = Array.from({ length: 4998 }, (_, i) => ({ id: String(i), title: 'Isla ' + i, author: 'Leo', status: 'want', quotes: [] }));
      books.push(
        { id: 'a', title: 'La canción del puerto', author: 'Vera del Mar', isbn: '0-306-40615-2', status: 'reading', quotes: [] },
        { id: 'b', title: 'Vera y la luz', author: 'Inés Puerto', status: 'want', quotes: [] },
      );
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, settings: { onboardingDone: true }, books, progress: { readingLog: [] } }));
    },
  });
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  await click('Menú de accesos');
  await click('Mi biblioteca');
  const lib = page.locator('.plab-library'),
    input = lib.getByRole('searchbox'),
    n = lib.locator('.plab-library__count');
  const foto = async (name) => {
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'qa-report/v1290-busqueda/' + name + '-' + page.viewportSize().width + '.png' });
    expect(await lib.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  await expect(lib.locator('.lit-libro').first()).toBeVisible();
  expect(await lib.locator('.lit-libro').count()).toBeLessThan(60);
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  await input.fill('cancoin vera');
  await expect(lib.locator('.lit-sugerencias')).toBeVisible();
  await foto('errata');
  await lib.locator('.lit-sugerencias button').click();
  await expect(n).toContainText('1 libro');
  await expect(input).toHaveValue('canción vera');
  await lib.locator('[data-book="a"]').click();
  await page.locator('.lit-ficha').getByRole('button', { name: 'Volver' }).click();
  await expect(input).toHaveValue('canción vera');
  await input.fill('título: vera');
  await expect(lib.locator('[data-book="b"]')).toBeVisible();
  await input.fill('autor: vera');
  await expect(lib.locator('[data-book="a"]')).toBeVisible();
  await input.fill('ISBN 9780306406157');
  await expect(n).toContainText('1 libro');
  await expect(lib.locator('[data-book="a"]')).toBeVisible();
  await input.fill('ISBN 9780306406158');
  await expect(lib.locator('.lit-vacia__texto')).toBeVisible();
  await expect(lib.locator('.lit-sugerencias')).toHaveCount(0);
  await input.fill('autor: vera');
  await lib.locator('[data-filtro="want"]').click();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await expect(n).toContainText('Ningún');
  await foto('filtros');
  await click('Buscar sin filtros');
  await expect(input).toHaveValue('autor: vera');
  await expect(n).toContainText('1 libro');
  await click('Ver lista');
  await expect(lib.locator('.plab-row__open')).toHaveCount(1);
  await foto('autor');
  await input.clear();
  await expect(lib.locator('.plab-row__open').nth(1)).toBeVisible();
  expect(await lib.locator('.plab-row__open').count()).toBeLessThan(60);
});
