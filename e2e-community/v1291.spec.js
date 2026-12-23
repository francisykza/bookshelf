import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Ritmo lector del ordenador', async ({ page }) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9000);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = ['El faro de abril', 'Las horas azules', 'Jardín de invierno'].map((title, i) => ({
        title,
        author: 'Alba Lago',
        id: 'libro' + i,
        status: 'reading',
        trackBy: i === 1 ? 'percent' : 'pages',
        ...(i === 1 ? { pageCount: null, currentPercent: 80 } : { pageCount: 600, currentPage: 340 }),
      }));
      const readingLog = [];
      const add = (i, b, p, m) => {
        const percent = b === 1;
        const delta = percent ? 5 : p;
        readingLog.push({
          id: 's' + readingLog.length,
          bookId: books[b].id,
          kind: 'read',
          active: true,
          date: new Date(Date.UTC(2026, 11, 23 - i)).toISOString().slice(0, 10),
          unit: percent ? 'percent' : 'pages',
          mode: percent ? 'percent' : 'page',
          delta,
          from: 0,
          to: delta,
          pages: percent ? 0 : p,
          minutes: m,
        });
      };
      for (let i = 0; i < 28; i++) {
        const k = (30 - i) % 7,
          w = Math.floor(i / 7);
        if (w >= [3, 2, 3, 1, 2, 3, 4][k]) continue;
        let b = (k + w) % 3;
        add(i, b, 12 + ((i * 7 + 3) % 22), i % 9 === 0 ? null : 18 + ((i * 11) % 32));
        if (k === 6 || i % 13 === 1) add(i, (b + 2) % 3, 17 + (i % 18), 14 + (i % 25));
      }
      add(40, 0, 20, 10);
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 6, books, progress: { readingLog, pomodoros: [], claimed: {} }, settings: { onboardingDone: true } }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Estadísticas']) await page.getByRole('button', { name, exact: true }).first().click();
  const app = page.locator('.pc-ritmo');
  const button = (name) => app.getByRole('button', { name, exact: true });
  const photo = async (n) => {
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'qa-report/v1291-estadisticas/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await app.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  if (await button('Cambiar al modo diurno').count()) await button('Cambiar al modo diurno').click();
  await photo('dia');
  await expect(app.locator('.rl-chart i').first()).toHaveCSS('animation-name', 'ritmoRise');
  await expect(app.locator('.rl-detail')).toHaveCSS('animation-name', 'ritmoSlide');
  const luz = () => app.locator('.rl-chart [aria-pressed=true] i').evaluate((el) => getComputedStyle(el, '::after').animationName);
  expect(await luz()).toBe('ritmoLight');
  await expect(app.locator('.rl-kpis strong')).toHaveText(['18 / 28', '387', '10 h 51 min']);
  await button('Ver las 8 sesiones').click();
  await expect(app.locator('article')).toHaveCount(8);
  await button('Ver menos').click();
  await app.locator('.rl-detail').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await photo('detalle');
  await button('Cambiar al modo nocturno').click();
  await button('Minutos').click();
  await app.locator('header').evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await photo('noche');
  await button('7 días').click();
  await app.locator('.rl-chart button').nth(2).click();
  await expect(app.locator('.rl-detail')).toContainText('Sin tiempo');
  await button('Sesiones').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button('12 semanas').click();
  await expect(app.locator('.rl-kpis strong').first()).toHaveText('19 / 84');
  await expect(app.locator('.rl-chart i').first()).toHaveCSS('animation-name', 'none');
  await expect(app.locator('.rl-detail')).toHaveCSS('animation-name', 'none');
  expect(await luz()).toBe('none');
  await expect(page.locator('.pc-stats .pc-tiles')).toBeVisible();
});
