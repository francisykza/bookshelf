import { expect, test } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { ANA } from './sobreShop';
import { alEdificio } from './entrada';
import { simularCafe } from './cafeMock';

test.use({ video: 'off' });
for (const [estacion, sinWebgl] of [
  ['primavera', false],
  ['invierno', true],
  ['verano', false],
  ['otono', false],
  ['sin', true],
]) {
  test('Fachada ' + estacion + (sinWebgl ? ' en 2D' : ' en 3D'), async ({ page }) => {
    test.setTimeout(75000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: { [ANA.id]: { inicio_elegido: true, tickets: 40 } } });
    for (const [puerta, alias, id] of [
      ['1A', 'Ana lectora', ANA.id],
      ['3B', 'Luis', '00000000-0000-4000-8000-0000000000c1'],
      ['2B', 'Mercedes de los Ríos Villalobos', '00000000-0000-4000-8000-0000000000c2'],
    ]) {
      mock.db.profiles.push({ user_id: id, alias, avatar_id: 'gato-lector', community_enabled: true });
      mock.db.edificio_vecinos.push({ user_id: id, edificio: 'edificio-1', puerta });
    }
    await mock.attach(page, ANA);
    await simularCafe(page, null);
    await page.addInitScript(
      ({ estacion, sinWebgl }) => {
        localStorage.setItem('libotown:estacion', estacion);
        localStorage.setItem('bookshelf:signs-hint-done', 'true');
        if (sinWebgl) {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (tipo, ...rest) {
            return /webgl/.test(tipo) ? null : get.call(this, tipo, ...rest);
          };
        }
      },
      { estacion, sinWebgl },
    );
    if (estacion === 'verano' || estacion === 'sin') await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const portal = await alEdificio(page);
    await expect(portal.locator('.ed-window--mine')).toBeVisible({ timeout: 18000 });
    await expect(portal.locator(sinWebgl ? '.ed-mar333' : 'canvas.calle-canvas')).toBeAttached();
    await page.waitForTimeout(3300);
    await page.screenshot({ path: 'qa-report/v1333-app/' + estacion + '-' + page.viewportSize().width + '.png' });
    await expect(portal.locator('.ed-placa--propia .ed-placa__txt')).toHaveText('Tu piso');
    await expect(portal.locator('.ed-placa--libre')).toHaveCount(3);
    await expect(portal.getByRole('button', { name: /Llamar y entrar en el piso de Mercedes/ })).toBeAttached();
    await expect(portal.locator('.ed-shop .ed-cartel__txt')).toHaveText('Café-librería');
    await expect(portal.locator('.ed-limo .ed-placa--hotel')).toBeVisible();
    expect(errores).toEqual([]);
  });
}
