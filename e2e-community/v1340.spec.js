import { expect, test } from '@playwright/test';
import { inicio } from './v1325-apoyo';
import { alEdificio } from './entrada';

test.use({ video: 'off' });
test('El cambio de día conserva la calle y el Directorio pausa el hotel', async ({ page }) => {
  test.setTimeout(110000);
  await inicio(page);
  const portal = await alEdificio(page);
  const calle = portal.locator('.calle-canvas').first();
  await expect(calle).toBeVisible({ timeout: 20000 });
  const canvas = await calle.elementHandle();
  const manana = await page.evaluate(() => new Date().setHours(24, 5, 0, 0));
  await page.clock.setFixedTime(new Date(manana));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(500);
  expect(await canvas.evaluate((e) => e.isConnected)).toBe(true);
  await portal.locator('.ed-limo').click({ timeout: 18000 });
  const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
  await expect(hotel.locator('.hotel3d-canvas')).toBeVisible({ timeout: 22000 });
  const saldo = hotel.locator('.libo-saldo');
  await expect(saldo).toBeVisible({ timeout: 12000 });
  const dibujos = () => page.evaluate(() => window.__granHotel.hotel().renders());
  await expect.poll(() => page.evaluate(() => window.__granHotel.hotel().settled())).toBe(true);
  const w = page.viewportSize().width;
  const foto = (nombre) => page.screenshot({ path: 'qa-report/v1340-app/' + nombre + '-' + w + '.png' });
  await expect.poll(dibujos, { timeout: 12000 }).toBeGreaterThan(5);
  await foto('plaza');
  const a = await saldo.boundingBox();
  const b = await hotel.locator('.gh-plaque').boundingBox();
  expect(a.y + a.height <= b.y || a.x >= b.x + b.width).toBe(true);
  const boton = hotel.getByRole('button', { name: 'Directorio' });
  await boton.click();
  const lista = hotel.getByRole('dialog', { name: 'Directorio' });
  await expect(lista).toBeVisible();
  const antes = await dibujos();
  await page.waitForTimeout(3000);
  expect(await dibujos()).toBe(antes);
  await page.keyboard.press('Escape');
  await expect(boton).toBeFocused();
  await expect.poll(dibujos).toBeGreaterThan(antes);
  await boton.click();
  await lista.getByRole('button', { name: /Vestíbulo/ }).click();
  await expect(hotel.locator('.hotel3d-canvas')).toHaveCount(0, { timeout: 15000 });
});

for (const plano of [false, true]) {
  test('Directorio durante el viaje · ' + (plano ? '2D' : '3D'), async ({ page }) => {
    test.setTimeout(80000);
    await inicio(page);
    const portal = await alEdificio(page);
    if (plano)
      await page.evaluate(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
          return /webgl/.test(tipo) ? null : get.call(this, tipo, ...args);
        };
      });
    await portal.locator('.ed-limo').click({ timeout: 18000 });
    const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
    await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 16000 });
    const lista = hotel.getByRole('dialog', { name: 'Directorio' });
    await expect(lista).toBeVisible({ timeout: 12000 });
    const lienzo = hotel.locator(plano ? '.hotel-canvas' : '.hotel3d-canvas');
    await expect(lienzo).toBeVisible();
    if (!plano) await expect.poll(() => page.evaluate(() => window.__granHotel.hotel().renders())).toBeGreaterThan(0);
    const huella = () =>
      lienzo.evaluate((canvas) => {
        const copia = document.createElement('canvas');
        copia.width = 120;
        copia.height = 200;
        const ctx = copia.getContext('2d');
        ctx.drawImage(canvas, 0, 0, 120, 200);
        return copia.toDataURL();
      });
    if (plano) {
      const antes = await huella();
      expect(antes.length).toBeGreaterThan(2000);
      await page.waitForTimeout(500);
      expect(await huella()).toBe(antes);
    }
    await page.screenshot({ path: 'qa-report/v1340-app/lista-' + (plano ? '2d-' : '3d-') + page.viewportSize().width + '.png' });
    await lista.getByRole('button', { name: 'Cerrar' }).click();
    await expect(lista).toBeHidden();
  });
}
