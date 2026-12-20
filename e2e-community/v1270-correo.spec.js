import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Lúa espera, entrega y recuerda la lectura', async ({ page }) => {
  test.setTimeout(120000);
  await page.clock.setFixedTime(new Date('2025-12-17T18:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = Array.from({ length: 3 }, (_, i) => ({
        id: String(i),
        title: 'Cuaderno ' + i,
        author: 'Alba Lago',
        cover: '',
        status: 'read',
        finishedAt: '2025-11-10T12:00:00Z',
      }));
      const readingLog = Array.from({ length: 17 }, (_, i) => ({
        id: 'r' + i,
        date: '2025-11-' + String((i % 12) + 1).padStart(2, '0'),
        pages: i === 0 ? 93 : 80,
        bookId: '0',
        kind: 'read',
        unit: 'pages',
        active: true,
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, books, settings: { onboardingDone: true }, progress: { readingLog, pomodoros: [], claimed: {} } }),
      );
    },
  });
  const lua = page.locator('.lua-aviso'),
    d = page.locator('.lua-dialog'),
    salir = page.getByLabel('Volver al piso', { exact: true });
  const snap = async (n) => {
    await page.waitForTimeout(920);
    await page.screenshot({ path: 'qa-report/v1270-correo/' + n + '-' + page.viewportSize().width + '.png' });
  };
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await snap('aviso');
  await expect(lua).toBeVisible();
  await page.evaluate(() => {
    window.efectosLua = [];
    document.addEventListener('animationstart', (e) => window.efectosLua.push(e.animationName));
    window.__pisoLab().setYawForTest(0.6);
  });
  await expect(lua).toBeHidden();
  await page.evaluate(() => window.__pisoLab().setYawForTest(0));
  await expect(lua).toBeVisible();
  await lua.click();
  await snap('sobre');
  await salir.click();
  await expect(lua).toBeVisible();
  await lua.click();
  await page.getByLabel('Romper el lacre').click();
  await snap('carta');
  await expect(d.locator('section b')).toHaveText(['3', '17', '1.373', '12']);
  await d.getByText('Ver mi postal', { exact: false }).click();
  await expect(d.locator('.mb-export')).toHaveAttribute('data-estado', 'ready', { timeout: 25000 });
  await snap('postal');
  await page.getByLabel('Cerrar la vista previa').click();
  await salir.click();
  await expect(d).toHaveCount(0);
  await expect(lua).toHaveCount(0);
  await snap('leida');
  expect(await page.evaluate(() => window.efectosLua)).toEqual(expect.arrayContaining(['lua-llegada', 'lua-estrella', 'lua-sello', 'lua-papel', 'lua-salida']));
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await expect(lua).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByLabel('Menú de accesos').click();
  await page.getByRole('button', { name: 'Correo del barrio', exact: true }).click();
  await d.getByText('Noviembre', { exact: true }).click();
  await expect(d.locator('.libo-archivo article')).toBeVisible();
  expect(await d.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(d.locator('.lua-bandeja')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(d).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-01-02T18:00:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(lua).toBeVisible();
  await lua.click();
  await d.getByText('Abrir la carta', { exact: false }).click();
  await expect(d.locator('h2')).toHaveText('Tu diciembre en libros');
  await expect(d.locator('section b')).toHaveText(['0', '0', '0', '0']);
  await page.goBack();
  await expect(d).toHaveCount(0);
});
