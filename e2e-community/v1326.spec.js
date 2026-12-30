import { test, expect } from '@playwright/test';
import { inicio } from './v1325-apoyo';
test.use({ video: 'off' });
const foto = async (page, n, w) => {
  await page.waitForTimeout(550);
  await page.screenshot({ path: 'qa-report/v1326-app/' + n + '-' + w + '.png' });
};
test('Sin WebGL se puede buscar, abrir la ficha y regresar', async ({ page }) => {
  await inicio(page);
  const w = page.viewportSize().width;
  await page.evaluate(() => document.querySelector('.plab-stage canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  const aviso = page.locator('.plab-fallback');
  await aviso.getByText('Abrir Mi biblioteca').tap({ timeout: 12000 });
  const lib = page.locator('.plab-library');
  await expect(lib).toBeVisible();
  await lib.locator('input[type=search]').fill('Alba Lago');
  await expect(lib.locator('[data-book=uno]').first()).toBeVisible();
  await foto(page, 'biblioteca', w);
  await lib.locator('[data-book=uno]').first().tap();
  await expect(page.locator('.book-sheet')).toContainText('El faro de abril');
  await page.keyboard.press('Escape');
  await expect(lib).toBeVisible();
  await lib.getByRole('button', { name: 'Volver', exact: true }).first().tap();
  await expect(aviso).toBeVisible();
});
test('Giro táctil, teclado, orientación y reposo del menú', async ({ page, context }) => {
  await inicio(page);
  const { width: w, height: h } = page.viewportSize(),
    mark = page.locator('.marca325');
  await expect(mark).toBeVisible();
  const b = await mark.boundingBox(),
    cdp = await context.newCDPSession(page);
  const yaw = () => page.evaluate(() => window.__pisoLab().yaw()),
    start = await yaw();
  async function drag(x, y, dx, end = 'touchEnd') {
    for (let i = 0; i <= 10; i++)
      await cdp.send('Input.dispatchTouchEvent', { type: i ? 'touchMove' : 'touchStart', touchPoints: [{ x: x + (dx * i) / 10, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: end, touchPoints: [] });
    await page.waitForTimeout(350);
  }
  await drag(w * 0.28, h * 0.48, w * 0.4);
  expect(start - (await yaw())).toBeCloseTo(0.6, 2);
  await page.evaluate((a) => window.__pisoLab().lookTo(a), start);
  await drag(b.x + b.width / 2, b.y + 20, -w * 0.4);
  expect((await yaw()) - start).toBeCloseTo(0.6, 2);
  await expect(page.locator('.metas325')).toBeHidden();
  await page.evaluate((a) => window.__pisoLab().lookTo(a), start);
  await drag(b.x + b.width / 2, b.y + 20, 0, 'touchCancel');
  await expect(page.locator('.metas325')).toBeHidden();
  await mark.press('Enter');
  await expect(page.locator('.metas325')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: h, height: w });
  await foto(page, 'horizontal', w);
  await expect(mark).toBeVisible();
  await mark.tap();
  await expect(page.locator('.metas325')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: w, height: h });
  await foto(page, 'vertical', w);
  await page.locator('.plab-menu .plab-tool').first().tap();
  const stats = () =>
    page.evaluate(() => {
      const d = window.__pisoLab().debug().exterior;
      return [d.renders, d.waterSteps];
    });
  await page.waitForTimeout(750);
  const prev = await stats();
  await page.waitForTimeout(3000);
  expect(await stats()).toEqual(prev);
  await page.getByRole('button', { name: 'Cerrar el menú' }).tap();
  await expect(mark).toBeVisible();
  await expect.poll(async () => (await stats())[0]).toBeGreaterThan(prev[0]);
});
