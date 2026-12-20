import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Archivo por años, favoritos y postal sin reactivar a Lúa', async ({ page }) => {
  test.setTimeout(120000);
  await page.clock.setFixedTime(new Date('2026-12-17T18:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      if (sessionStorage.getItem('archivo-iniciado')) return;
      sessionStorage.setItem('archivo-iniciado', '1');
      let books = [],
        readingLog = [];
      for (const [month, n, pages] of [
        ['2026-11', 3, 1373],
        ['2026-10', 1, 379],
        ['2026-09', 2, 550],
        ['2026-08', 4, 890],
        ['2025-12', 2, 456],
      ]) {
        for (let i = 0; i < n; i++)
          books.push({ id: month + i, title: 'Cuaderno ' + i, author: 'Alba Lago', cover: '', status: 'read', finishedAt: month + '-10T12:00:00Z' });
        readingLog.push({ id: month, date: month + '-10', bookId: month + '0', pages, kind: 'read', unit: 'pages', active: true });
      }
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          books,
          settings: { onboardingDone: true },
          progress: {
            readingLog,
            monthNotes: {
              '2026-11': { cartaFavorita: true },
              '2026-08': { cartaFavorita: true },
              '2026-10': { favorites: ['2026-100'], quote: 'La hoja de arce' },
            },
            pomodoros: [],
            claimed: {},
          },
        }),
      );
    },
  });
  const d = page.getByRole('dialog', { name: 'Bandeja del correo' }),
    lua = page.locator('.lua-aviso');
  const entrar = async () => {
    await page.getByLabel('Menú de accesos').click();
    await page.getByRole('button', { name: /^Correo del barrio/ }).click();
    await d.getByText('De Libo', { exact: true }).click();
    await expect(d).toBeVisible();
  };
  const snap = async (n) => {
    await page.waitForTimeout(800);
    expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: 'qa-report/v1271-archivo/' + n + '-' + page.viewportSize().width + '.png' });
  };
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    window.efectos = [];
    document.addEventListener('animationstart', (e) => window.efectos.push(e.animationName));
  });
  await entrar();
  await expect(d.locator('.row')).toHaveCount(4);
  await snap('archivo');
  await d.getByText('Octubre', { exact: true }).click();
  await snap('carta');
  const star = d.getByLabel('Favorita de Octubre 2026');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await d.locator('.postal').click();
  await expect(d.locator('.mb-export')).toHaveAttribute('data-estado', 'ready', { timeout: 20000 });
  await page.getByLabel('Cerrar la vista previa').click();
  await d.locator('.back').click();
  await d.getByText('★ Favoritas').click();
  await expect(d.locator('.row')).toHaveCount(3);
  await snap('favoritas');
  expect(await page.evaluate(() => window.efectos)).toEqual(expect.arrayContaining(['libo-correspondencia', 'libo-destello', 'libo-desplegar']));
  await d.getByLabel('Año anterior').click();
  await expect(d.locator('.empty')).toBeVisible();
  await d.getByText('Todas', { exact: true }).click();
  await d.getByText('Diciembre', { exact: true }).click();
  await expect(d.locator('article')).toBeVisible();
  await expect.poll(() => page.evaluate(() => history.state?.capas?.length ?? 0)).toBeGreaterThanOrEqual(2);
  await page.goBack();
  await expect(d.locator('.year')).toContainText('2025');
  await d.getByLabel('Volver al piso').click();
  await expect(lua).toBeVisible();
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await entrar();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await d.getByText('Noviembre', { exact: true }).click();
  await expect(d.locator('article')).toBeVisible();
  expect(await d.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(d.locator('.row')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(d).toHaveCount(0);
  await expect(lua).toHaveCount(0);
});
