import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';

async function foto(page, n) {
  await page.waitForTimeout(1400);
  const box = await page.locator('.plab-controls').boundingBox();
  const { width, height } = page.viewportSize();
  const y = Math.max(0, box.y - 50);
  await page.screenshot({ path: 'qa-report/v1298-registro/boton-' + n + '-' + width + '.png', clip: { x: 0, y, width, height: height - y } });
  const icon = await page.locator('.plab-primary__icono').boundingBox();
  const text = await page.locator('.plab-primary__texto').boundingBox();
  expect(icon.x + icon.width).toBeLessThanOrEqual(text.x + 1);
  expect(icon.y + icon.height).toBeLessThan(height);
}
test('Portada, cambio de libro y vuelta al anterior', async ({ page }) => {
  test.setTimeout(80000);
  await abrirCasa(page, {
    init: () => {
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', pageCount: 330, currentPage: 180, status: 'reading' },
        {
          id: 'b',
          title: 'La última noche junto al puerto',
          author: 'Luna Mar',
          status: 'reading',
          pageCount: 300,
          currentPage: 90,
          cover: location.origin + '/assets/library/mar-254/tela-0.webp',
        },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, books, progress: { readingLog: [] }, settings: { onboardingDone: true, currentBookId: 'a' } }),
      );
    },
  });
  const main = page.locator('.plab-primary'),
    tapa = main.locator('.plab-tapa');
  await expect(tapa.locator('.gen-cover__title')).toHaveText('El faro de abril');
  await expect(main.locator('.plab-primary__icono')).toHaveCSS('animation-name', 'plab-giro');
  await expect.poll(() => tapa.evaluate((e) => getComputedStyle(e, '::after').animationName)).toBe('plab-reflejo');
  await foto(page, 'lectura');
  await main.click();
  await page.locator('.log-pick__trigger').click();
  await page.getByRole('option').filter({ hasText: 'La última noche' }).click();
  await page.locator('.reading-form__input input:visible').fill('10');
  await page.locator('.reading-form__save:visible').click();
  await expect(main).toContainText('La última noche');
  await expect(tapa).toHaveCount(1);
  await expect(tapa.locator('canvas')).toHaveCSS('opacity', '1');
  await expect(tapa.locator('.gen-cover')).toHaveCount(0);
  await foto(page, 'cambio');
  await page.locator('.log-toast button').click();
  await expect(tapa.locator('.gen-cover__title')).toHaveText('El faro de abril');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(main.locator('.plab-primary__icono')).toHaveCSS('animation-name', 'none');
  await expect.poll(() => tapa.evaluate((e) => getComputedStyle(e, '::after').animationName)).toBe('none');
});
test('Sin lectura, el botón abre la biblioteca', async ({ page }) => {
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          books: [{ id: 'p', title: 'Azul', author: 'Sol', status: 'pending', pageCount: 240, currentPage: 0 }],
          settings: { onboardingDone: true },
        }),
      ),
  });
  const main = page.locator('.plab-primary');
  await expect(main).toContainText('Elegir lectura');
  await expect(main.locator('.plab-elegir')).toHaveCSS('animation-name', 'plab-invitar');
  await foto(page, 'elegir');
  await main.click();
  await expect(page.locator('[data-book="p"]').first()).toBeVisible();
});
test('Sin libros, el botón abre el alta', async ({ page }) => {
  await abrirCasa(page, { init: () => localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books: [], settings: { onboardingDone: true } })) });
  const main = page.locator('.plab-primary');
  await expect(main).toContainText('Añadir libro');
  await foto(page, 'anadir');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(main.locator('.plab-elegir')).toHaveCSS('animation-name', 'none');
  await main.click();
  await expect(page.locator('.mar-ficha')).toBeVisible();
});
