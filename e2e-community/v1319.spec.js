import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { abrirCasa } from './v190-apoyo';
test.use({ video: 'off' });
test('Tu rincón deja libre el cierre, devuelve el foco y conserva la hucha', async ({ page }) => {
  await abrirCasa(page);
  const dir = 'qa-report/v1319-app';
  mkdirSync(dir, { recursive: true });
  const foto = (n) => page.screenshot({ path: dir + '/' + n + '-' + page.viewportSize().width + '.png' });
  const hucha = page.locator('button.hcp-cartel:not(.cal-cartel)').first();
  const menu = page.getByRole('button', { name: 'Menú de accesos', exact: true }).first();
  const x = page.getByRole('button', { name: 'Cerrar el menú', exact: true });
  await expect(hucha).toBeVisible();
  const saldo = await page.locator('.libo-saldo').getAttribute('data-saldo');
  await menu.click();
  await expect(x).toBeVisible();
  await expect(hucha).toBeHidden();
  await page.waitForTimeout(500);
  await foto('menu');
  expect(
    await x.evaluate((b) => {
      const r = b.getBoundingClientRect();
      return [
        [0.5, 0.5],
        [0.25, 0.25],
        [0.75, 0.25],
        [0.25, 0.75],
        [0.75, 0.75],
      ].every(([u, v]) => b.contains(document.elementFromPoint(r.x + r.width * u, r.y + r.height * v)));
    }),
  ).toBe(true);
  await x.tap();
  await expect(x).toHaveCount(0);
  await expect(hucha).toBeVisible();
  await expect(menu).toBeFocused();
  await expect(page.locator('.libo-saldo')).toHaveAttribute('data-saldo', saldo);
  await foto('piso');
  await menu.click();
  await expect(x).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(x).toHaveCount(0);
  await expect(hucha).toBeVisible();
});
