import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Lúa mantiene su escala en la ventana y abre el correo de cerca', async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrirCasa(page);
  const lua = page.locator('.lua-aviso');
  await expect(lua).toBeVisible();
  let anterior = 0;
  for (const [nombre, z] of [
    ['sillon', 0],
    ['medio', 4],
    ['cerca', 2],
    ['ventana', 0.8],
  ]) {
    if (z) {
      await page.evaluate((z) => window.__pisoLab().andarForTest(3.65, z), z);
      await expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando)).toBe(false);
      await page.evaluate(() => window.__pisoLab().setYawForTest(0));
    }
    await page.waitForTimeout(330);
    await expect(lua).toBeVisible();
    const caja = await lua.boundingBox();
    expect(caja.width).toBeGreaterThan(anterior);
    anterior = caja.width;
    await page.screenshot({ path: 'qa-report/v1272-lua/' + nombre + '-' + page.viewportSize().width + '.png' });
  }
  await lua.click();
  await expect(page.locator('.lua-dialog')).toBeVisible();
  await page.getByLabel('Volver al piso', { exact: true }).click();
  await expect(lua).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await lua.click();
  await page.getByLabel('Romper el lacre').click();
  await page.getByLabel('Volver al piso', { exact: true }).click();
  await expect(page.locator('.lua-dialog')).toHaveCount(0);
  await expect(lua).toHaveCount(0);
});
