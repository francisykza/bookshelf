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
  await page.screenshot({ path: 'qa-report/v1316-app/' + n + '-' + page.viewportSize().width + '.png' });
}
test('Resúmenes en páginas y ebook, navegación y borrador', async ({ page }) => {
  page.setDefaultTimeout(11000);
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const day = '2026-12-28';
      const plan = { start: 180, day, unit: 'pages', days: Array(7).fill(true), end: '2027-01-06' };
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', pageCount: 380, currentPage: 195, status: 'reading', readingPlan: plan },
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
  await page.locator('button.ms-balance').click();
  const first = page.locator('.md-card').filter({ hasText: 'El faro' });
  await first.locator('summary').click();
  await expect(first.locator('.sd-row')).toHaveCount(2);
  await expect(first.locator('.sd-row span:first-child').first()).toHaveCSS('animation-name', 'sdSello');
  await foto(page, 'dia');
  await first.locator('.sd-row').last().click();
  const d = page.locator('.bl-dialog');
  await expect(d.locator('.bl-route h2')).toHaveText('Pág. 190 → 195');
  await expect(d.locator('.bl-stats')).toContainText('5 min');
  await expect(d.locator('.sd-meta')).toContainText('Te faltan 5 páginas');
  await expect(d.locator('.sd-track i').last()).toHaveCSS('animation-name', 'sdOro');
  await foto(page, 'detalle');
  await d.getByText('Sesión 1', { exact: true }).click();
  await expect(d.locator('.bl-route h2')).toHaveText('Pág. 180 → 190');
  await expect(d.locator('.sd-track i').first()).toHaveAttribute('data-active', 'true');
  await expect(d.locator('.sd-meta')).toContainText('Te faltan 5 páginas');
  await d.locator('.bl-close').click();
  await expect(first.locator('.sd-row').last()).toBeFocused();
  await first.locator('summary').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const second = page.locator('.md-card').filter({ hasText: 'Las horas' });
  await second.locator('summary').click();
  await expect(second.locator('.sd-row span').first()).toHaveCSS('animation-name', 'none');
  await second.locator('.sd-row').click();
  await expect(d.locator('.bl-stats')).toContainText('+1,5');
  await expect(d.locator('.sd-track i')).toHaveCSS('animation-name', 'none');
  await foto(page, 'ebook');
  await page.keyboard.press('Escape');
  await expect(d).toHaveCount(0);
  await page.locator('.log-sheet__close').click();
  await page.locator('.log-sheet__close').click();
  await expect(input).toHaveValue('7');
  expect(await datos(page)).toEqual(antes);
});
test('Sesiones discontinuas sin plan ni minutos y sin alterar el registro', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [{ id: 'a', title: 'El faro', pageCount: 300, currentPage: 70, status: 'reading' }];
      const readingLog = [
        [45, 55],
        [60, 70],
      ].map(([from, to], i) => ({ id: 's' + i, bookId: 'a', date: '2026-12-28', kind: 'read', from, to, pages: 10, unit: 'pages', delta: 10, active: true }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 6, settings: { onboardingDone: true, currentBookId: 'a' }, books, progress: { readingLog, pomodoros: [], claimed: {} } }),
      );
    },
  });
  await page.locator('.plab-primary').click();
  const antes = await datos(page);
  await page.locator('.al-week').click();
  await page.locator('button.ms-balance').click();
  await page.locator('.md-card summary').click();
  await page.locator('.sd-row').first().click();
  await expect(page.locator('.bl-stats')).toContainText('Sin tiempo');
  await expect(page.locator('.sd-meta,.sd-track,.balance-open')).toHaveCount(0);
  await page.goBack();
  await expect(page.locator('.bl-dialog')).toHaveCount(0);
  await expect(page.locator('.sd-row').first()).toBeVisible();
  expect(await datos(page)).toEqual(antes);
});
