import { test, expect } from '@playwright/test';
import { inicio } from './v1325-apoyo';
import { alEdificio } from './entrada';
test.use({ video: 'off' });
for (const modo of ['normal', 'reducido', 'plano']) {
  test('Vestíbulo y llave · ' + modo, async ({ page }) => {
    test.setTimeout(110000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    const w = page.viewportSize().width;
    const foto = (n) => page.screenshot({ path: 'qa-report/v1341-app/' + n + '-' + w + '.png' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await inicio(page);
    const portal = await alEdificio(page);
    await portal.locator('.ed-limo').click({ timeout: 18000 });
    const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
    await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 16000 });
    if (modo === 'normal') await page.emulateMedia({ reducedMotion: 'no-preference' });
    if (modo === 'plano')
      await page.evaluate(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
          return /webgl/.test(tipo) ? null : get.call(this, tipo, ...args);
        };
      });
    await hotel
      .locator('.gh-dir')
      .getByRole('button', { name: /Vestíbulo/ })
      .click();
    if (modo !== 'plano') {
      const lobby = hotel.locator('.rcp');
      await expect(lobby).toHaveAttribute('data-ready', 'true', { timeout: 20000 });
      const bar = lobby.locator('.rcp-bar');
      await page.waitForTimeout(modo === 'normal' ? 1850 : 450);
      await foto(modo);
      if (modo === 'normal') {
        await page.evaluate(async () => {
          const a = await import('/src/features/edificio/ambiente.js');
          a.setHora('noche');
          a.setClima('lluvia');
        });
        await page.waitForTimeout(300);
        await foto('noche');
      }
      const n = await page.evaluate(() => window.__recepcion3d.renders());
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => window.__recepcion3d.renders())).toBe(n);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await bar.getByRole('button', { name: /Encargos/ }).click();
      await expect(lobby.locator('.gh-task')).toHaveCount(5);
      await page.waitForTimeout(850);
      await foto('encargos-' + modo);
      await lobby.getByRole('button', { name: 'Volver' }).click();
      await page.waitForTimeout(730);
      await bar.getByRole('button', { name: 'Ascensor' }).click();
      if (modo === 'normal') {
        await page.waitForTimeout(1080);
        await foto('ascensor');
      }
      await expect(lobby.locator('.rcp-cabina .gh-lift__btn')).toHaveCount(9, { timeout: 10000 });
      await lobby.getByRole('button', { name: 'Salir del ascensor' }).click();
      await page.waitForFunction(() => window.__recepcion3d.settled());
      await bar.getByRole('button', { name: /Tablón/ }).click();
    } else {
      await hotel.getByRole('tab', { name: /Tablón/ }).click({ timeout: 15000 });
    }
    const ficha = hotel.locator('.llave341');
    await expect(ficha).toContainText('145');
    await expect(ficha).toContainText('48,3');
    await expect(ficha).not.toContainText('Descanso');
    await expect(ficha).not.toContainText('En pausa');
    await ficha.getByRole('radio', { name: /Las horas/ }).check();
    await expect(ficha).toContainText('será tu lectura actual');
    await page.waitForTimeout(800);
    await foto('llave-' + modo);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).settings.currentBookId)).toBe('uno');
    await ficha.getByRole('button', { name: 'Leer en el café' }).click();
    await expect(page.locator('#gh-lect-title')).toBeAttached({ timeout: 17000 });
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).settings.currentBookId)).toBe('dos');
    expect(errores).toEqual([]);
  });
}
