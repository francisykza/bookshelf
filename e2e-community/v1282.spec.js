import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';

test('Filtros combinados y restablecimiento de la biblioteca', async ({ page }) => {
  test.setTimeout(60000);
  page.setDefaultTimeout(7500);
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [199, 200, 399, 400].map((pageCount, i) => ({
            id: String(i),
            title: 'El faro ' + i,
            author: 'Luz Valle',
            status: 'read',
            pageCount,
            editionType: i === 3 ? 'paperback' : 'hardcover',
            language: i === 3 ? 'en' : 'es',
            rating: i === 3 ? null : 4,
            favorite: i === 2,
            quotes: [],
          })),
          settings: { onboardingDone: true },
        }),
      ),
  });
  const pulsa = (name) => page.getByRole('button', { name, exact: true }).first().click({ timeout: 10000 });
  for (const n of ['Menú de accesos', 'Mi biblioteca', 'Filtros y orden']) await pulsa(n);
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  const c = page.locator('.plab-library__count');
  await page.getByRole('combobox', { name: 'Páginas' }).selectOption('medio');
  await expect(c).toContainText('2 libros');
  await page.getByLabel('Favoritos', { exact: true }).check();
  await expect(c).toContainText('1 libro');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'qa-report/v1282/filtros-' + page.viewportSize().width + '.png' });
  await pulsa('Filtros y orden');
  await page.locator('.lit-libro[data-book="2"]').click();
  await page.locator('.lit-ficha').getByRole('button', { name: 'Volver', exact: true }).click();
  await expect(c).toContainText('1 libro');
  await pulsa('Filtros y orden');
  await expect(page.getByRole('combobox', { name: 'Páginas' })).toHaveValue('medio');
  await expect(page.getByLabel('Favoritos', { exact: true })).toBeChecked();
  await page.getByLabel('Con notas o citas', { exact: true }).check();
  await expect(c).toContainText('Ningún libro');
  await pulsa('Filtros y orden');
  await expect(page.getByText('No hay coincidencias', { exact: true })).toBeVisible();
  await pulsa('Limpiar filtros');
  await expect(c).toContainText('4 libros');
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await pulsa('Filtros y orden');
  const elegir = (name, value) => page.getByRole('combobox', { name }).selectOption(value);
  await elegir('Formato', 'paperback');
  await elegir('Idioma', 'en');
  await elegir('Valoración', 'sin');
  await expect(page.locator('.lit-libro[data-book="3"]')).toBeVisible();
  await expect(c).toContainText('1 libro');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'qa-report/v1282/noche-' + page.viewportSize().width + '.png' });
  await pulsa('Limpiar filtros');
  await expect(c).toContainText('4 libros');
});
