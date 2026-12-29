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
  await page.screenshot({ path: 'qa-report/v1317-app/' + n + '-' + page.viewportSize().width + '.png' });
}
test('Siete días, sesiones de ayer, descanso y vuelta a hoy', async ({ page }) => {
  page.setDefaultTimeout(11000);
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const day = '2026-12-29';
      const plan = { start: 195, day, unit: 'pages', days: Array(7).fill(true), end: '2027-01-06' };
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', pageCount: 380, currentPage: 207, status: 'reading', readingPlan: plan },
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
        ['a', 180, 190, 10],
        ['a', 190, 195, 5],
        ['b', 36.5, 38, 10],
        ['a', 155, 165, 12],
        ['a', 165, 173, 8],
        ['a', 173, 180, 10],
        ['a', 195, 207, 15],
      ].map(([bookId, from, to, minutes], i) => ({
        id: 's' + i,
        bookId,
        from,
        to,
        minutes,
        date: ['2026-12-28', '2026-12-28', '2026-12-28', '2026-12-23', '2026-12-24', '2026-12-26', day][i],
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
  await page.locator('button.ms-balance').click();
  const dates = page.locator('.dr-days button');
  await expect(dates).toHaveCount(7);
  await expect(dates.last()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.dr-head')).toContainText('70 min · 5 días');
  await dates.nth(5).click();
  await expect(page.locator('.dr-page')).toHaveCSS('animation-name', 'drPage');
  await expect(dates.nth(5)).toHaveCSS('animation-name', 'drSelect');
  await expect(dates.nth(5).locator('i')).toHaveCSS('animation-name', 'drBar');
  await expect(page.locator('.md-meta,.md-next')).toHaveCount(0);
  await page.locator('.md-card summary').first().click();
  await foto(page, 'semana');
  await page.locator('.sd-row:visible').last().click();
  const d = page.locator('.bl-dialog');
  await expect(d.locator('header')).toContainText('28 dic');
  await expect(d.locator('.bl-route h2')).toHaveText('Pág. 190 → 195');
  await expect(d.locator('.sd-meta')).toHaveCount(0);
  await foto(page, 'resumen');
  await d.locator('.bl-close').click();
  await page.locator('.md-card summary').last().click();
  await page.locator('.sd-row:visible').last().click();
  await expect(d.locator('.bl-stats')).toContainText('+1,5');
  await foto(page, 'ebook');
  await page.keyboard.press('Escape');
  await dates.nth(4).click();
  await expect(page.locator('.dr-empty img')).toBeVisible();
  await foto(page, 'descanso');
  const box = await page.locator('.dr-empty').boundingBox();
  const lua = await page.locator('.dr-empty img').boundingBox();
  expect(Math.abs(lua.x + lua.width / 2 - box.x - box.width / 2)).toBeLessThan(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await dates.first().click();
  await expect(page.locator('.dr-page')).toHaveCSS('animation-name', 'none');
  await expect(dates.first()).toHaveCSS('animation-name', 'none');
  await expect(dates.first().locator('i')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.md-totals')).toContainText('12 min');
  await page.getByText('Volver a hoy', { exact: true }).click();
  await expect(dates.last()).toBeFocused();
  await expect(page.locator('.md-totals')).toContainText('15 min');
  await expect(page.locator('.md-next')).toBeVisible();
  await page.locator('.log-sheet__close').click();
  await page.locator('.log-sheet__close').click();
  await expect(input).toHaveValue('7');
  expect(await datos(page)).toEqual(antes);
});
