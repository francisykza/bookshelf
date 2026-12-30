import { expect, test } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';
import { ANA } from './sobreShop';
test.use({ video: 'off' });
for (const estacion of ['primavera', 'verano', 'otono', 'invierno', 'sin', 'reducido']) {
  test('Paseo por el puerto ' + estacion, async ({ page }) => {
    test.setTimeout(90000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    const mock = createMockSupabase({ edificio_vecinos: [] });
    mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
    await mock.attach(page, ANA);
    await page.addInitScript((estacion) => {
      localStorage.setItem('libotown:estacion', estacion);
      localStorage.setItem('bookshelf:signs-hint-done', 'true');
      if (estacion === 'sin') {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
          return /webgl/.test(tipo) ? null : get.call(this, tipo, ...args);
        };
      }
    }, estacion);
    if (estacion === 'reducido') await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const portal = await alEdificio(page);
    await portal.locator('.ed-limo').click({ timeout: 18000 });
    const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
    const viaje = hotel.locator('.gh-ride');
    if (estacion !== 'reducido') {
      await expect(viaje).toBeVisible({ timeout: 20000 });
      const captura = async (n) => page.screenshot({ path: 'qa-report/v1335-app/' + n + '-' + page.viewportSize().width + '.png' });
      await page.waitForTimeout(740);
      await captura(estacion);
      if (estacion === 'primavera') {
        await page.waitForTimeout(1150);
        await captura('bahia');
      } else if (estacion === 'otono') {
        await hotel.getByRole('button', { name: 'Directorio' }).click();
        await expect(hotel.getByRole('dialog', { name: 'Directorio' })).toBeVisible({ timeout: 12000 });
      } else {
        // Verificar el salto sin contar el tiempo de construir la plaza.
        await viaje.evaluate((el) =>
          el.addEventListener(
            'click',
            () => {
              const inicio = performance.now();
              const observador = new MutationObserver(() => {
                if (el.isConnected) return;
                window.finViaje = performance.now() - inicio;
                observador.disconnect();
              });
              observador.observe(el.parentElement, { childList: true });
            },
            { once: true },
          ),
        );
        await viaje.click({ timeout: 15000 });
        expect(await page.evaluate(() => window.finViaje)).toBeLessThan(1500);
      }
    }
    await expect(hotel.locator('canvas.hotel-canvas')).toBeVisible({ timeout: 20000 });
    await expect(viaje).toHaveCount(0);
    await expect(hotel.locator('.gh-art')).not.toHaveClass(/is-walking/);
    expect(errores).toEqual([]);
  });
}
