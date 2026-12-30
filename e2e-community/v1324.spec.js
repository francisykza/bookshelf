import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test.use({ video: 'off' });
async function inicio(page) {
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [
            { id: 'dos', title: 'Jardín de invierno', author: 'Clara Sol', pageCount: 256 },
            { id: 'uno', title: 'El faro de abril', author: 'Alba Lago', pageCount: 320 },
            { id: 'tres', title: 'Las horas azules', author: 'Vera Ríos', trackBy: 'percent' },
            { id: 'cuatro', title: 'Otro pendiente', pageCount: 90 },
            { id: 'cinco', title: 'Ya leído', status: 'read', pageCount: 120 },
          ].map((b) => ({ status: 'want', quotes: [], ...b })),
          settings: { onboardingDone: true, nextReadingIds: ['uno', 'dos', 'tres'] },
          progress: { readingLog: [] },
        }),
      ),
  });
}
const foto = async (page, n) => {
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'qa-report/v1324-app/' + n + '-' + page.viewportSize().width + '.png' });
};
const datos = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
test('Elegir desde la lista, empezar y deshacer en el mismo orden', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await inicio(page);
  const button = page.locator('.plab-cola'),
    box = page.locator('.elegir324');
  await foto(page, 'inicio');
  await expect(button).toContainText('El faro de abril');
  await button.tap();
  await foto(page, 'lista');
  await expect(box.locator('.libro')).toHaveCount(3);
  await box.locator('.libro').nth(1).tap();
  await foto(page, 'elegir');
  await expect(box.locator('h2')).toHaveText('Jardín de invierno');
  expect((await datos(page)).settings.nextReadingIds).toEqual(['uno', 'dos', 'tres']);
  await box.locator('.empezar').evaluate((b) => {
    b.click();
    b.click();
  });
  await expect(page.locator('.aviso324')).toBeVisible();
  await foto(page, 'empezar');
  const s = await datos(page);
  expect(s.settings.nextReadingIds).toEqual(['uno', 'tres']);
  expect(s.settings.currentBookId).toBe('dos');
  expect(s.books.find((b) => b.id === 'dos').status).toBe('reading');
  expect(s.progress.readingLog).toHaveLength(0);
  const libo = page.locator('.libo-rincon[data-variante="barra"]');
  if (await libo.isVisible()) {
    const rect = await libo.boundingBox();
    expect(rect.y + rect.height).toBeLessThanOrEqual((await page.locator('.aviso324').boundingBox()).y);
  }
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'bookshelf:v1' && JSON.parse(v).settings.nextReadingIds.length === 3) {
        Storage.prototype.setItem = original;
        throw new DOMException('Prueba', 'QuotaExceededError');
      }
      return original.call(this, k, v);
    };
  });
  await page.locator('.aviso324 button').tap();
  await expect(page.locator('.aviso324')).toContainText('No se pudo guardar');
  expect((await datos(page)).settings.currentBookId).toBe('dos');
  await page.locator('.aviso324 button').tap();
  await expect(button).toBeVisible();
  const undone = await datos(page);
  expect(undone.settings.nextReadingIds).toEqual(['uno', 'dos', 'tres']);
  expect(undone.books.find((b) => b.id === 'dos').status).toBe('want');
  await button.tap();
  await box.locator('.todos').tap();
  await expect(page.locator('[data-book="cuatro"]')).toBeVisible();
  await expect(page.locator('[data-book="cinco"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
test('Cerrar, movimiento reducido y reintentar un inicio sin espacio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await inicio(page);
  if (page.viewportSize().width === 360) await page.setViewportSize({ width: 320, height: 640 });
  const button = page.locator('.plab-cola'),
    box = page.locator('.elegir324');
  await button.tap();
  await foto(page, 'reducido');
  await expect(box).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
  await button.tap();
  await box.locator('.libro').last().tap();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'bookshelf:v1' && JSON.parse(v).settings.currentBookId === 'tres') {
        Storage.prototype.setItem = original;
        throw new DOMException('Prueba', 'QuotaExceededError');
      }
      return original.call(this, k, v);
    };
  });
  await box.locator('.empezar').tap();
  await expect(box.getByRole('alert')).toBeVisible();
  expect((await datos(page)).settings.nextReadingIds).toEqual(['uno', 'dos', 'tres']);
  await box.locator('.empezar').tap();
  await expect(page.locator('.aviso324')).toBeVisible();
  await page.locator('.plab-primary').tap();
  await expect(page.locator('.log-sheet')).toBeVisible();
});

test('Sin lista abre la biblioteca como antes', async ({ page }) => {
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [{ id: 'uno', title: 'El faro', status: 'want', quotes: [] }],
          settings: { onboardingDone: true },
          progress: { readingLog: [] },
        }),
      ),
  });
  await expect(page.locator('.plab-cola')).toHaveCount(0);
  await page.locator('.plab-primary').tap();
  await expect(page.locator('[data-book="uno"]')).toBeVisible();
});
