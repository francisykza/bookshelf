import { test, expect } from '@playwright/test';
import { inicio } from './v1325-apoyo';
test.use({ video: 'off' });

test('Hora del dispositivo, regreso al piso y selección manual', async ({ page }) => {
  test.setTimeout(80000);
  await inicio(page);
  const hora = () => page.evaluate(() => window.__pisoLab().debug().hora);
  const cambiar = async (label) => {
    await page.locator('.plab-menu .plab-tool').first().tap();
    const box = page.locator('.rincon322 .cajon');
    await box.getByText('Luz', { exact: true }).tap();
    await box.getByText(label, { exact: true }).tap();
    await expect(box).toBeHidden();
  };
  const reloj = async (h, m = 0) => {
    const ms = await page.evaluate(([h, m]) => new Date().setHours(h, m, 0, 0), [h, m]);
    await page.clock.setFixedTime(new Date(ms));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  };
  await reloj(5, 59);
  expect(await hora()).toBe('tarde');
  await cambiar('Automático · Hora local');
  await expect.poll(hora).toBe('noche');
  for (const [h, luz] of [[6, 'alba'], [9, 'dia'], [18, 'tarde'], [21, 'noche']]) {
    await reloj(h);
    await expect.poll(hora).toBe(luz);
  }
  expect(await page.evaluate(() => localStorage.getItem('libotown:luzAutomatica'))).toBe('1');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await cambiar('Amanecer');
  await expect.poll(hora).toBe('alba');
  await reloj(12);
  expect(await hora()).toBe('alba');
  expect(await page.evaluate(() => window.__pisoLab().debug().transicionLuz)).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem('libotown:luzAutomatica'))).toBeNull();
});
