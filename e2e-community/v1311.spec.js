import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
async function abrir(page) {
  page.setDefaultTimeout(11000);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const plan = { start: 180, day: '2026-12-23', unit: 'pages', days: [true, false, true, false, true, true, true], end: '2027-01-05' };
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', pageCount: 330, currentPage: 180, status: 'reading', readingPlan: plan },
        {
          id: 'b',
          title: 'Las horas azules',
          author: 'Vera Ríos',
          trackBy: 'percent',
          currentPercent: 36.5,
          pageCount: null,
          status: 'reading',
          readingPlan: { ...plan, start: 36.4, unit: 'percent', days: Array(7).fill(true), end: '2027-01-12' },
        },
      ];
      const readingLog = [18, 19, 20, 21].flatMap((d) =>
        books.map((x, i) => ({
          id: x.id + d,
          date: '2026-12-' + d,
          kind: 'read',
          bookId: x.id,
          minutes: 10,
          pages: i ? 0 : 10,
          unit: x.readingPlan.unit,
          delta: i ? 3 : 10,
        })),
      );
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 6, settings: { onboardingDone: true, currentBookId: 'a' }, books, progress: { readingLog, pomodoros: [], claimed: {} } }),
      );
    },
  });
  await page.locator('.plab-primary').click();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
}
const datos = (page) =>
  page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('bookshelf:v1'));
    return [s.books, s.progress.readingLog];
  });
async function foto(page, name) {
  await page.waitForTimeout(800);
  expect(await page.locator('.log-sheet').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: 'qa-report/v1311-app/' + name + '-' + page.viewportSize().width + '.png' });
}
test('Compara las metas, cambia a ebook y conserva el borrador sin registrar la estimación', async ({ page }) => {
  await abrir(page);
  const entrada = page.locator('.reading-form__input input:visible');
  const anterior = await datos(page);
  await entrada.fill('7');
  await page.locator('.log-pick__trigger').click();
  await foto(page, 'entrada');
  await page.locator('.tr-open').click();
  const card = page.locator('.tr-body article');
  await expect(card).toContainText('195');
  await expect(card).toContainText('59,1');
  await expect(page.locator('.tr-bar b')).toHaveCSS('animation-name', 'trFill');
  await expect(page.locator('.tr-book .log-pick__cover')).toHaveCSS('animation-name', 'trEnter');
  expect(await page.locator('.tr-clock').evaluate((el) => getComputedStyle(el, '::after').animationName)).toBe('trTick');
  await foto(page, 'papel');
  await page.getByRole('button', { name: '10 min', exact: true }).click();
  await expect(card).toContainText('39,5');
  await foto(page, 'ebook');
  await page.locator('.tr-alt').click();
  await expect(card).toContainText('190');
  await foto(page, 'parcial');
  await page.locator('.tr-go').click();
  await expect(entrada).toHaveValue('7');
  expect(await datos(page)).toEqual(anterior);
});
test('Movimiento reducido, volver y abrir el registro de otro libro', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const anterior = await datos(page);
  await page.locator('.log-pick__trigger').click();
  await page.locator('.tr-open').click();
  await expect(page.locator('.tr-bar b')).toHaveCSS('animation-name', 'none');
  await page.locator('.log-sheet__close').click();
  await expect(page.locator('.tr-open')).toBeFocused();
  await page.locator('.tr-open').click();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await page.locator('.tr-alt').click();
  await foto(page, 'noche');
  await page.locator('.tr-go').click();
  await expect(page.locator('.log-pick__trigger')).toContainText('Las horas azules');
  expect(await datos(page)).toEqual(anterior);
});

test('Sin ritmo suficiente ofrece registrar sin inventar una estimación', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [
        { id: 'uno', title: 'El faro', currentPage: 10, pageCount: 100, status: 'reading', readingPlan: { days: Array(7).fill(true), end: '2026-12-30' } },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          settings: { onboardingDone: true, currentBookId: 'uno' },
          books,
          progress: { readingLog: [], pomodoros: [], claimed: {} },
        }),
      );
    },
  });
  await page.locator('.plab-primary').click();
  await page.locator('.log-pick__trigger').click();
  await page.locator('.tr-open').click();
  await expect(page.locator('.tr-body')).toContainText('al menos dos sesiones');
  await expect(page.locator('.tr-times')).toHaveCount(0);
  await page.locator('.tr-alt').click();
  await expect(page.locator('.log-pick__trigger')).toContainText('El faro');
});
