import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Mi semana · previsión, avance, deshacer y borradores', async ({ page }) => {
  test.setTimeout(95000);
  page.setDefaultTimeout(9500);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const plan = (start, days, unit = 'pages') => ({ start, days: days.split('').map((x) => x === '1'), unit, day: '2026-12-23', end: '2027-01-05' });
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', pageCount: 330, currentPage: 180, status: 'reading', readingPlan: plan(180, '1010111') },
        {
          id: 'b',
          title: 'Las horas azules',
          author: 'Vera Ríos',
          trackBy: 'percent',
          currentPercent: 36.5,
          pageCount: null,
          status: 'reading',
          readingPlan: plan(36.5, '1111111', 'percent'),
        },
        { id: 'c', title: 'Jardín de invierno', author: 'Clara Sol', status: 'reading', currentPage: 230, pageCount: 320, readingPlan: plan(217, '1010101') },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, settings: { onboardingDone: true, currentBookId: 'a' }, books, progress: { readingLog: [] } }),
      );
    },
  });
  const panel = page.locator('.panel--log'),
    week = panel.locator('.mi-semana'),
    change = panel.locator('.log-pick__trigger'),
    pick = () => panel.getByRole('button', { name: 'Mi semana' }).click(),
    input = panel.locator('.reading-form__input input:visible'),
    cards = week.locator('.ms-book'),
    card = (name) => cards.filter({ hasText: name }),
    days = week.locator('.ms-days button'),
    save = () => panel.locator('.reading-form__save:visible').click();
  const photo = async (n) => {
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'qa-report/v1295-semana/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await panel.locator('.log-sheet').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  const log = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).progress.readingLog.map((e) => [e.bookId, e.to]));
  await page.locator('.plab-primary').click();
  await change.click();
  await pick();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  await expect(days).toHaveCount(7);
  await expect(week.locator('.ms-balance')).toContainText('1 de 3');
  await expect(card('El faro')).toContainText('195');
  await expect(card('El faro')).toContainText('59,1');
  await expect(card('Las horas')).toContainText('41,1');
  await photo('dia');
  await expect(week.locator('.ms-balance svg')).toHaveCSS('animation-name', 'ms-sail');
  await expect(cards.first()).toHaveCSS('animation-name', 'ms-open');
  await expect(week.locator('.ms-track i').first()).toHaveCSS('animation-name', 'ms-fill');
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await days.nth(2).click();
  await expect(card('El faro')).toContainText('210');
  await expect(week.locator('button.ms-book')).toHaveCount(0);
  await photo('noche');
  await days.first().click();
  await card('El faro').click();
  await input.fill('15');
  await save();
  await expect(week.locator('.ms-balance')).toContainText('2 de 3');
  await photo('avance');
  expect(await log()).toEqual([['a', 195]]);
  await panel.getByRole('button', { name: 'Deshacer' }).click();
  await expect(week.locator('.ms-balance')).toContainText('1 de 3');
  await expect.poll(log).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await days.nth(1).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveCSS('animation-name', 'none');
  await expect(week.locator('.ms-balance svg')).toHaveCSS('animation-name', 'none');
  await expect(week.locator('.ms-track i')).toHaveCSS('animation-name', 'none');
  await days.first().click();
  await card('El faro').click();
  await input.fill('7');
  await change.click();
  await pick();
  await expect(card('El faro')).toContainText('Borrador');
  await card('Las horas').click();
  await input.fill('41,1');
  await save();
  await panel.getByRole('option').filter({ hasText: 'El faro' }).click();
  await expect(input).toHaveValue('7');
  expect(await log()).toEqual([['b', 41.1]]);
});
