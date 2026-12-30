import { test, expect } from '@playwright/test';
import { inicio } from './v1325-apoyo';
test.use({ video: 'off' });
const foto = async (page, n) => {
  await page.waitForTimeout(540);
  await page.screenshot({ path: 'qa-report/v1325-app/' + n + '-' + page.viewportSize().width + '.png' });
};
test('Metas de hoy, páginas, porcentaje y registro del libro elegido', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await inicio(page);
  const mark = page.locator('.marca325'),
    box = page.locator('.metas325');
  await foto(page, 'piso');

  await expect(mark).toBeVisible();
  await expect(mark).toContainText('48,3');
  await mark.tap();
  await foto(page, 'metas');
  await expect(box.locator('.fila')).toHaveCount(3);
  await expect(box.locator('.fila').first()).toContainText('El faro');
  await expect(box.locator('.fila').nth(1)).toContainText('41,1');
  await expect(box.locator('.fila').last()).toContainText('Meta cumplida');
  await box.locator('.fila').nth(1).tap();
  await expect(page.locator('.log-sheet')).toContainText('Las horas azules');
  await page.locator('.log-sheet__close').first().tap();
  await expect(box).toBeVisible();
  await box.locator('.week').tap();
  await expect(page.getByText('Mi semana', { exact: true }).first()).toBeVisible();
  expect(errors).toEqual([]);
});
test('Proyección al girar, al acercarse y al volver', async ({ page }) => {
  await inicio(page);
  const mark = page.locator('.marca325');
  await expect(mark).toBeVisible();
  const start = await mark.boundingBox();
  const yaw = await page.evaluate(() => window.__pisoLab().yaw());
  const turn = (angle) => page.evaluate((v) => window.__pisoLab().lookTo(v), angle);

  const trace = await page.evaluate(() => {
    const a = window.__pisoLab(),
      start = a.yaw();
    const results = [];
    for (const d of [-0.2, -0.1, 0.1, 0.2, ...a.yawRange()]) {
      a.lookTo(Math.abs(d) > 0.2 ? d : start + d);
      const el = document.querySelector('.marca325');
      results.push([a.yaw(), el.hidden, el.getBoundingClientRect().x, a.metaLibro('uno')?.x]);
    }
    a.lookTo(start);
    return results;
  });
  await turn(-0.2);
  await expect(mark).toHaveAttribute('data-side', 'above');
  await foto(page, 'giro');
  expect(trace.some(([, hidden, x]) => !hidden && Math.abs(start.x - x) > 4)).toBe(true);
  const out = trace.find(([, hidden]) => hidden);
  expect(out).toBeTruthy();
  await turn(out[0]);
  await expect(mark).toBeHidden();
  await turn(yaw);
  await expect(mark).toBeVisible();
  await page.evaluate(() => window.__pisoLab().leanToBook(true));
  await expect(mark).toBeHidden();
  await page.evaluate(() => window.__pisoLab().leanToBook(false));
  await expect(mark).toBeVisible();
  const point = await page.evaluate(() => window.__pisoLab().screenOf('libro'));
  await page.touchscreen.tap(point.x, point.y);
  await expect(page.locator('.log-sheet')).toContainText('El faro de abril');
  await page.locator('.log-sheet__close').first().tap();
  await expect(mark).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mark.tap();
  await expect(page.locator('.metas325')).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Escape');
  await expect(mark).toBeVisible();
});
test('Guardar la meta del ebook actualiza el piso y respeta el libro anterior', async ({ page }) => {
  await inicio(page);
  if (page.viewportSize().width === 360) await page.setViewportSize({ width: 320, height: 640 });
  const mark = page.locator('.marca325'),
    box = page.locator('.metas325');
  await expect(mark).toBeVisible();
  await foto(page, 'compacto');
  await mark.tap();
  await box.locator('.fila').nth(1).tap();
  await page.locator('.reading-form__input input:visible').fill('41,1');
  await page.locator('.reading-form__save:visible').tap();
  await expect(box).toBeVisible();
  await expect(box.locator('header')).toContainText('2 DE 3');
  await box.locator('.cerrar').tap();
  await expect(mark).toContainText('Meta cumplida');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  expect(saved.books.find((b) => b.id === 'uno').currentPage).toBe(130);
  expect(saved.progress.readingLog).toHaveLength(1);
  expect(saved.progress.readingLog[0]).toMatchObject({ bookId: 'dos', to: 41.1 });
  await page.locator('.plab-cambiar').tap();
  await page.locator('.balda323 .libro').filter({ hasText: 'Descanso' }).tap();
  await expect(page.locator('.balda323')).toBeHidden();
  await expect(mark).toHaveCount(0);
});
