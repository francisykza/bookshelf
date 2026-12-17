import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Álbum anual', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = Array.from({ length: 32 }, (_, i) => ({
        id: String(i),
        title: 'Cuaderno ' + i,
        author: 'Alba Lago',
        cover: '',
        status: 'read',
        finishedAt: '2026-' + String([3, 5, 9, 9, 11, 14, 19, 23, 25, 26, 29, 32].findIndex((x) => i < x) + 1).padStart(2, '0') + '-10T12:00:00Z',
      }));
      const readingLog = [706, 460, 910, 115, 529, 760, 1250, 890, 550, 379, 1373, 498].flatMap((total, m) => {
        const n = [16, 14, 19, 4, 13, 16, 22, 19, 15, 12, 22, 14][m];
        return Array.from({ length: n }, (_, i) => ({
          id: m + 'r' + i,
          date: '2026-' + String(m + 1).padStart(2, '0') + '-' + String(1 + (i % [12, 11, 15, 3, 10, 12, 17, 15, 11, 9, 17, 10][m])).padStart(2, '0'),
          pages: Math.floor(total / n) + (i < total % n ? 1 : 0),
          bookId: '0',
          kind: 'read',
          unit: 'pages',
          active: true,
        }));
      });
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, books, settings: { onboardingDone: true }, progress: { readingLog, pomodoros: [], claimed: {} } }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Calendario']) await page.getByRole('button', { name, exact: true }).first().click({ timeout: 8000 });
  const cal = page.locator('.port-cal');
  await expect(cal).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    document.documentElement.dataset.uiTheme = 'dia';
    window.efectos = [];
    document.addEventListener('animationstart', (e) => window.efectos.push(e.animationName));
  });
  await cal.locator('.port-cal__anual').click();
  const album = page.locator('.annual');
  const snap = async (luz) => {
    await expect(album).toHaveAttribute('data-luz', luz);
    await page.waitForTimeout(900);
    await album.screenshot({ path: 'qa-report/v1269-anual/' + luz + '-' + page.viewportSize().width + '.png' });
  };
  await expect(album.locator('.annual-sheet button')).toHaveCount(12);
  await expect(album.locator('.annual-stats b')).toHaveText(['32', '186', '8.420', '142']);
  await snap('dia');
  await album.getByLabel('Año anterior').click();
  await expect(album.locator('.annual-stats b')).toHaveText(['0', '0', '0', '0']);
  await page.waitForTimeout(450);
  await album.getByLabel('Año siguiente').click();
  await album.getByText('Abril', { exact: true }).click();
  await expect(album.locator('.annual-detail')).toContainText('Abril · 0 libros');
  await album.getByText('Ver mes ›').click();
  await expect(page.locator('.mb')).toContainText('Abril');
  await page.getByLabel('Volver al álbum').click();
  await expect(album.locator('.annual-detail')).toContainText('Abril');
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await album.getByText('Diciembre', { exact: true }).click();
  await snap('noche');
  expect(await page.evaluate(() => window.efectos)).toEqual(expect.arrayContaining(['album-pagina', 'album-sellos', 'album-levantar']));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await album.getByLabel('Año anterior').click();
  expect(await album.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(cal).toBeVisible();
});
