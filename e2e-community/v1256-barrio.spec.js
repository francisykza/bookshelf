import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://**', (route) => route.abort());
});
for (const [hora, luz, siguiente] of [
  ['17', 'dia', 'noche'],
  ['06', 'noche', 'dia'],
]) {
  test('El barrio cambia de ' + luz + ' a ' + siguiente + ' sin recargar', async ({ page }) => {
    const fondos = { dia: 'barrio-dia.webp', noche: 'ficha-255/barrio.webp' };
    const pedidos = [];
    page.on('request', (req) => {
      if (req.url().includes('barrio')) pedidos.push(req.url());
    });
    await page.clock.install({ time: new Date('2026-12-15T' + hora + ':59:00+01:00') });
    await page.goto('/');
    const vista = page.locator('.barrio-vista');
    const escena = page.locator('.barrio-entrada');
    await expect(escena).toHaveAttribute('data-luz', luz);
    await expect(vista).toHaveCSS('background-image', new RegExp(fondos[luz]));
    await expect(page.getByRole('button', { name: /Añadir mi primer libro/ })).toBeInViewport();
    await expect(page.locator('.barrio-velero')).toHaveCSS('animation-name', 'oleaje-barrio');
    await expect(page.locator('.barrio-ventanas').first()).toHaveCSS('display', luz === 'dia' ? 'none' : 'block');
    await page.waitForTimeout(1250);
    expect(pedidos.some((p) => p.includes(fondos[siguiente]))).toBe(false);
    await page.screenshot({ path: 'qa-report/v1256-barrio/' + luz + '-' + page.viewportSize().width + '.png' });
    await page.clock.fastForward(61000);
    await expect(escena).toHaveAttribute('data-luz', siguiente);
    await expect(vista).toHaveCSS('background-image', new RegExp(fondos[siguiente]));
    await page.evaluate((t) => {
      document.documentElement.dataset.uiTheme = t;
    }, luz);
    await expect(vista).toHaveCSS('background-image', new RegExp(fondos[luz]));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.barrio-velero')).toHaveCSS('animation-name', 'none');
    await expect(page.locator('.barrio-reflejo')).toHaveCSS('animation-name', 'none');
    await page
      .getByRole('button', { name: /Libo, el gato/ })
      .first()
      .click();
    await expect(page.getByRole('button', { name: /Ajustes de Libo/ }).first()).toBeVisible();
  });
}
