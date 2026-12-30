import { expect, test } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';
import { ANA } from './sobreShop';
test.use({ video: 'off' });
for (const estacion of ['primavera', 'verano', 'otono', 'invierno', 'sin']) {
  test('Gran Hotel con estación ' + estacion, async ({ page }) => {
    test.setTimeout(100000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    const mock = createMockSupabase({ edificio_vecinos: [] });
    mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
    await mock.attach(page, ANA);
    const plano = estacion === 'sin';
    await page.addInitScript(
      ({ estacion, plano }) => {
        localStorage.setItem('libotown:estacion', estacion);
        localStorage.setItem('bookshelf:signs-hint-done', 'true');
        if (plano) {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
            return /webgl/.test(tipo) ? null : get.call(this, tipo, ...args);
          };
        }
      },
      { estacion, plano },
    );
    const animado = estacion === 'primavera';
    if (!animado) await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const portal = await alEdificio(page);
    await portal.locator('.ed-limo').click({ timeout: 18000 });
    const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
    await expect(hotel.locator('canvas.hotel-canvas')).toBeVisible({ timeout: 32000 });
    await expect(hotel.locator('.hotel3d-canvas')).toHaveCount(plano ? 0 : 1);
    await expect(hotel.locator('.gh-art')).not.toHaveClass(/is-walking/, { timeout: 15000 });
    await page.waitForTimeout(animado ? 1800 : 550);
    const shot = async (n) => page.screenshot({ path: 'qa-report/v1334-app/' + n + '-' + page.viewportSize().width + '.png' });
    await shot(estacion);
    const distancia = () => page.evaluate(() => window.__granHotel.hotel().where().y);
    const inicio = plano ? null : await distancia();
    await hotel.getByRole('button', { name: 'Directorio' }).click();
    const lista = hotel.getByRole('dialog', { name: 'Directorio' });
    await lista.getByRole('button', { name: /salón de baile/i }).click();
    await expect(hotel.locator('.gh-plaque h3')).toHaveText('Salón de baile');
    if (animado) {
      await expect.poll(distancia).toBeLessThan(inicio - 1);
      await page.waitForTimeout(250);
      await shot('baile');
    }
    await page.keyboard.press('Escape');
    await expect(hotel.locator('.gh-plaque h3')).toHaveText('Gran Hotel del Puerto');
    if (!plano) await expect.poll(distancia).toBeCloseTo(inicio, 3);
    expect(errores).toEqual([]);
  });
}
