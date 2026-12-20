import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Lúa ofrece la carta con un toque y respeta el movimiento reducido', async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrirCasa(page);
  const lua = page.locator('.lua-aviso'),
    carta = page.locator('.lua-dialog');
  await expect(lua).toBeVisible();
  const snap = async (n) => page.screenshot({ path: 'qa-report/v1273-lua/' + n + '-' + page.viewportSize().width + '.png' });
  await snap('sillon');
  await page.evaluate(() => window.__pisoLab().andarForTest(3.65, 0.8));
  await expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando)).toBe(false);
  await page.evaluate(() => window.__pisoLab().setYawForTest(0));
  await page.waitForTimeout(330);
  await expect(lua).toBeVisible();
  await snap('ventana');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    const api = window.__pisoLab(),
      ofrecer = api.ofrecerCarta;
    window.entregas = [];
    api.ofrecerCarta = () => {
      const t = ofrecer();
      window.entregas.push(t);
      return t;
    };
  });
  await lua.evaluate((el) => {
    el.click();
    el.click();
  });
  await expect(carta).toBeVisible();
  expect(await page.evaluate(() => window.entregas)).toEqual([300]);
  await page.getByLabel('Volver al piso', { exact: true }).click();
  await expect(lua).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await lua.click();
  await expect(carta).toBeVisible();
  expect(await page.evaluate(() => window.entregas)).toEqual([300, 0]);
  await page.getByLabel('Romper el lacre').click();
  await page.getByLabel('Volver al piso', { exact: true }).click();
  await expect(lua).toHaveCount(0);
});
