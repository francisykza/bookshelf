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
            { id: 'uno', title: 'El faro de abril', author: 'Alba Lago', pageCount: 300, currentPage: 130 },
            { id: 'dos', title: 'Jardín de invierno', author: 'Clara Sol', pageCount: 300, currentPage: 201 },
            { id: 'tres', title: 'Las horas azules', author: 'Vera Ríos', trackBy: 'percent', currentPercent: 36.5 },
            { id: 'pausa', title: 'En pausa', pageCount: 100, currentPage: 10, pausedAt: '2026-10-10T00:00:00Z' },
          ].map((b) => ({ ...b, status: 'reading', quotes: [] })),
          settings: { onboardingDone: true, currentBookId: 'uno' },
          progress: { readingLog: [] },
        }),
      ),
  });
}
const foto = async (page, n) => {
  await page.waitForTimeout(540);
  await page.screenshot({ path: 'qa-report/v1323-app/' + n + '-' + page.viewportSize().width + '.png' });
};
const datos = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
for (const [id, title, delta] of [
  ['dos', 'Jardín de invierno', 99],
  ['tres', 'Las horas azules', 63.5],
]) {
  test('Balda y final de ' + title, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    if (id === 'tres') await page.emulateMedia({ reducedMotion: 'reduce' });
    await inicio(page);
    const open = page.locator('.plab-cambiar');
    const box = page.locator('.balda323');
    if (id === 'dos') await foto(page, 'inicio');
    await open.tap();
    if (id === 'dos') await foto(page, 'balda');
    await expect(box.locator('.libro')).toHaveCount(3);
    await box.locator('.libro').filter({ hasText: title }).tap();
    await expect(box).toBeHidden();
    await expect(page.locator('.plab-primary__libro')).toHaveText(title);
    if (id === 'dos') await foto(page, 'cambio');
    await open.tap();
    await box.getByText('Terminar libro').tap();
    await expect(box.locator('h3')).toHaveText(title);
    await foto(page, 'fin-' + id);
    await box.getByText('Cancelar').tap();
    expect((await datos(page)).progress.readingLog).toHaveLength(0);
    await box.getByText('Terminar libro').tap();
    await box.locator('.fin').evaluate((b) => {
      b.click();
      b.click();
    });
    await expect(box).toBeHidden();
    await expect(page.locator('.review-sheet__title')).toHaveText(title);
    const state = await datos(page);
    expect(state.books.find((b) => b.id === id).status).toBe('read');
    expect(state.books.find((b) => b.id === 'uno').status).toBe('reading');
    expect(state.progress.readingLog).toHaveLength(1);
    expect(state.progress.readingLog[0]).toMatchObject({ bookId: id, delta });
    expect(errors).toEqual([]);
  });
}
test('Última página sin sumar otra sesión y registro directo con una lectura', async ({ page }) => {
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [
            { id: 'uno', title: 'El faro', pageCount: 300, currentPage: 300, status: 'reading', quotes: [] },
            { id: 'dos', title: 'La mar', pageCount: 400, currentPage: 80, status: 'reading', quotes: [] },
          ],
          settings: { onboardingDone: true, currentBookId: 'uno' },
          progress: { readingLog: [] },
        }),
      ),
  });
  const open = page.locator('.plab-cambiar');
  const box = page.locator('.balda323');
  await open.tap();
  await box.getByText('Terminar libro').tap();
  await expect(box.getByText(/sin añadir otra sesión/)).toBeVisible();
  await box.locator('.fin').tap();
  await expect(page.locator('.review-sheet__title')).toHaveText('El faro');
  const state = await datos(page);
  expect(state.progress.readingLog).toHaveLength(0);
  expect(state.books.find((b) => b.id === 'uno').status).toBe('read');
  await page.getByText('Ahora no', { exact: true }).tap();
  await expect(page.locator('.plab-primary__libro')).toHaveText('La mar');
  await expect(open).toHaveCount(0);
  await page.locator('.plab-primary').tap();
  await expect(page.locator('.log-sheet').first()).toBeVisible();
});
test('Al fallar el guardado se puede reintentar sin duplicar la lectura', async ({ page }) => {
  await inicio(page);
  await page.setViewportSize({ width: 320, height: 640 });
  const box = page.locator('.balda323');
  await page.locator('.plab-cambiar').tap();
  await foto(page, 'balda');
  await box.getByText('Terminar libro').tap();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'bookshelf:v1' && JSON.parse(v).books.some((b) => b.id === 'uno' && b.status === 'read')) {
        Storage.prototype.setItem = original;
        throw new DOMException('Prueba', 'QuotaExceededError');
      }
      return original.call(this, k, v);
    };
  });
  await box.locator('.fin').tap();
  await expect(box.getByRole('alert')).toContainText('No se pudo guardar');
  expect((await datos(page)).books.find((b) => b.id === 'uno').status).toBe('reading');
  await box.locator('.fin').tap();
  await expect(page.locator('.review-sheet__title')).toHaveText('El faro de abril');
  expect((await datos(page)).progress.readingLog).toHaveLength(1);
});
