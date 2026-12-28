import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
const datos = (page) =>
  page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('bookshelf:v1'));
    return [s.books, s.progress.readingLog];
  });
async function foto(page, n) {
  await page.waitForTimeout(900);
  expect(await page.locator('.log-sheet').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: 'qa-report/v1312-app/' + n + '-' + page.viewportSize().width + '.png' });
}
test('Sesiones, metas, cambio de luz y acceso al registro sin modificar borradores', async ({ page }) => {
  page.setDefaultTimeout(11000);
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const day = '2026-12-28';
      const plan = { start: 180, day, unit: 'pages', days: Array(7).fill(true), end: '2027-01-06' };
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', pageCount: 330, currentPage: 195, status: 'reading', readingPlan: plan },
        {
          id: 'b',
          title: 'Las horas azules',
          author: 'Vera Ríos',
          trackBy: 'percent',
          pageCount: null,
          currentPercent: 38,
          status: 'reading',
          readingPlan: { ...plan, start: 36.4, end: '2027-01-17', unit: 'percent' },
        },
      ];
      const readingLog = [
        ['a', 180, 189, 12],
        ['a', 189, 195, 8],
        ['b', 36.5, 38, 5],
        ['b', 33.5, 36.5, 10],
      ].map(([bookId, from, to, minutes], i) => ({
        id: 's' + i,
        bookId,
        from,
        to,
        minutes,
        date: i === 3 ? '2026-12-27' : day,
        unit: bookId === 'a' ? 'pages' : 'percent',
        kind: 'read',
        mode: 'reached',
        delta: to - from,
        pages: bookId === 'a' ? to - from : 0,
        active: true,
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 6, settings: { onboardingDone: true, currentBookId: 'a' }, books, progress: { readingLog, pomodoros: [], claimed: {} } }),
      );
    },
  });
  await page.locator('.plab-primary').click();
  const antes = await datos(page);
  const input = page.locator('.reading-form__input input:visible');
  await input.fill('7');
  await page.locator('.al-week').click();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await foto(page, 'acceso');
  await page.locator('button.ms-balance').click();
  const panel = page.locator('.md-panel');
  await expect(panel).toContainText('25 min');
  await expect(panel).toContainText('1 de 2 metas');
  await expect(panel).toContainText('Unos 5 min');
  await expect(page.locator('.md-totals b').first()).toHaveCSS('animation-name', 'md-count');
  await expect(page.locator('.md-bar i').first()).toHaveCSS('animation-name', 'md-fill');
  await expect(page.locator('.log-dia .log-sheet__heading')).toHaveCSS('background-image', /invierno-noche/);
  await expect(page.locator('.md-next p')).toHaveCSS('color', 'rgb(71, 43, 26)');
  await foto(page, 'hoy');
  await page.locator('.md-card summary').first().click();
  await expect(page.locator('.md-detail').first()).toContainText('12 min');
  await expect(page.locator('.md-detail').first()).toHaveCSS('animation-name', 'md-page');
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  await expect(page.locator('.log-dia .log-sheet__heading')).toHaveCSS('background-image', /invierno-dia/);
  await foto(page, 'sesiones');
  await page.locator('.log-sheet__close').click();
  await expect(page.locator('button.ms-balance')).toBeFocused();
  await page.locator('.log-sheet__close').click();
  await expect(input).toHaveValue('7');
  await page.locator('.al-week').click();
  await page.locator('button.ms-balance').click();
  await page.locator('.md-next button').click();
  await expect(page.locator('.log-pick__trigger')).toContainText('Las horas azules');
  expect(await datos(page)).toEqual(antes);
});
test('Sin planes y sin actividad, movimiento reducido y días futuros', async ({ page }) => {
  page.setDefaultTimeout(10000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrirCasa(page, {
    init: () => {
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          settings: { onboardingDone: true, currentBookId: 'a' },
          books: [{ id: 'a', title: 'El faro', status: 'reading', currentPage: 10, pageCount: 100 }],
          progress: { readingLog: [], pomodoros: [], claimed: {} },
        }),
      );
    },
  });
  await page.locator('.plab-primary').click();
  await page.locator('.al-week').click();
  await page.locator('button.ms-balance').click();
  await expect(page.locator('.md-panel')).toContainText('Todavía no');
  await expect(page.locator('.md-totals b').first()).toHaveCSS('animation-name', 'none');
  await page.locator('.md-back').click();
  await page.locator('.ms-days button').nth(1).click();
  await expect(page.locator('button.ms-balance')).toHaveCount(0);
});
