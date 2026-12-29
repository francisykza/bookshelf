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
  await page.screenshot({ path: 'qa-report/v1318-app/' + n + '-' + page.viewportSize().width + '.png' });
}
async function abrir(page, ebook) {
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
        ['a', 190, 195, undefined],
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
  await dates.nth(5).click();
  const card = page.locator('.md-card').nth(ebook ? 1 : 0);
  await card.locator('summary').click();
  await card.locator('.sd-row').last().click();
  await page.locator('.ts-open').click();
  return antes;
}
test('Añadir, corregir, quitar y deshacer los minutos de ayer', async ({ page }) => {
  const antes = await abrir(page, false);
  const field = page.locator('#ts-min');
  await expect(field).toHaveValue('');
  await expect(page.locator('.ts-save')).toBeDisabled();
  await page.locator('.ts-quick button').first().click();
  await expect(page.locator('.ts-totals')).toContainText('65 → 70 min');
  await expect(page.locator('.ts-totals')).toContainText('20 → 25 min');
  await foto(page, 'tiempo');
  await page.locator('.ts-save').click();
  await expect(page.locator('.ts-saved')).toBeVisible();
  const expected = structuredClone(antes);
  expected[1].find((e) => e.id === 's1').minutes = 5;
  expect(await datos(page)).toEqual(expected);
  await foto(page, 'guardado');
  await page.locator('.ts-open').click();
  await expect(field).toHaveValue('5');
  await page.getByLabel('Sumar un minuto').click();
  await expect(field).toHaveValue('6');
  await field.fill('1441');
  await expect(page.locator('.ts-save')).toBeDisabled();
  await field.fill('12');
  await page.locator('.ts-save').click();
  await expect(page.locator('.bl-stats')).toContainText('12 min');
  await page.locator('.ts-saved button').click();
  await expect(page.locator('.bl-stats')).toContainText('5 min');
  expect(await datos(page)).toEqual(expected);
  await page.locator('.ts-open').click();
  await page.locator('.ts-remove').click();
  await foto(page, 'quitar');
  await page.getByText('Conservar tiempo').click();
  await expect(field).toHaveValue('5');
  await page.locator('.ts-remove').click();
  await page.locator('.ts-save').click();
  await expect(page.locator('.ts-open')).toHaveText('Añadir minutos');
  expect(await datos(page)).toEqual(antes);
  await page.locator('.ts-saved button').click();
  await page.locator('.bl-close').click();
  await expect(page.locator('.dr-head')).toContainText('70 min');
  await expect(page.locator('.md-totals')).toContainText('25 min');
  expect(await datos(page)).toEqual(expected);
});
test('Ebook, movimiento reducido y fallo de escritura con reintento', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const antes = await abrir(page, true);
  await page.locator('#ts-min').fill('15');
  await expect(page.locator('.ts-arc')).toHaveCSS('transition-property', 'none');
  await foto(page, 'ebook');
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    window.restaurar = () => (Storage.prototype.setItem = original);
    Storage.prototype.setItem = function (k, v) {
      if (k === 'bookshelf:v1') throw new Error('Prueba');
      return original.call(this, k, v);
    };
  });
  await page.locator('.ts-save').click();
  await expect(page.locator('.ts-editor [role=alert]')).toBeVisible();
  await expect(page.locator('#ts-min')).toHaveValue('15');
  expect(await datos(page)).toEqual(antes);
  await page.evaluate(() => window.restaurar());
  await page.locator('.ts-save').click();
  await expect(page.locator('.ts-saved')).toBeVisible();
  await expect(page.locator('.ts-saved')).toHaveCSS('animation-name', 'none');
  await page.locator('.ts-saved button').click();
  expect(await datos(page)).toEqual(antes);
  await page.locator('.ts-open').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#ts-min')).toHaveCount(0);
  await expect(page.locator('.ts-open')).toBeVisible();
});
