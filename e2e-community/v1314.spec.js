import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
async function abrir(page) {
  page.setDefaultTimeout(11000);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      if (localStorage.getItem('bookshelf:v1')) return;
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
  await page.screenshot({ path: 'qa-report/v1314-app/' + name + '-' + page.viewportSize().width + '.png' });
}

const hora = (page, m) => page.clock.setFixedTime(new Date(Date.parse('2026-12-23T12:00:00Z') + m * 60000));
async function entrar(page) {
  await abrir(page);
  await page.locator('.log-pick__trigger').click();
  await page.locator('.tr-open').click();
}
async function volver(page, m) {
  await page.reload();
  await hora(page, m);
  await page.locator('.plab-primary').waitFor();
  if (await page.locator('.log-sheet').isVisible()) return;
  await page.locator('.plab-primary').click();
}
test('Recarga en marcha y en pausa, aplazar, reanudar y guardar una sola vez', async ({ page }) => {
  await entrar(page);
  const antes = await datos(page);
  await page.locator('.mr-start').click();
  await expect(page.getByRole('timer')).toHaveText('20:00');
  await hora(page, 12);
  await expect(page.getByRole('timer')).toHaveText('08:00');
  await volver(page, 42);
  await expect(page.locator('.rr-time')).toContainText('12 min');
  await foto(page, 'volver');
  await page.getByText('Más tarde', { exact: true }).click();
  await expect(page.locator('.rr-return')).toBeVisible();
  await volver(page, 44);
  await foto(page, 'acceso');
  await page.locator('.rr-return').click();
  await page.locator('.rr-panel .mr-end').click();
  await expect(page.getByRole('timer')).toHaveText('08:00');
  await hora(page, 46);
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await volver(page, 70);
  await expect(page.locator('.rr-time')).toContainText('14 min');
  await page.getByText('Ya terminé de leer').click();
  await expect(page.locator('.mr-summary')).toContainText('14 min');
  await volver(page, 80);
  await page.locator('.rr-panel .mr-end').click();
  await expect(page.locator('.mr-summary')).toContainText('14 min');
  expect(await datos(page)).toEqual(antes);
  await page.locator('.reading-form__input input:visible').fill('195');
  await page.locator('.rapido-opciones input[inputmode=numeric]:visible').fill('15');
  await page.locator('.reading-form__save:visible').click();
  await expect.poll(async () => (await datos(page))[1].length).toBe(9);
  await volver(page, 90);
  await expect(page.locator('.log-pick__trigger')).toBeVisible();
  await expect(page.locator('.rr-panel,.rr-return')).toHaveCount(0);
  expect((await datos(page))[1].filter((e) => e.minutes === 15)).toHaveLength(1);
});
test('Confirmación al descartar sin movimiento ni registro', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await entrar(page);
  await page.locator('.mr-start').click();
  await expect(page.getByRole('timer')).toHaveText('20:00');
  await volver(page, 22);
  await expect(page.locator('.rr-time i')).toHaveCSS('animation-name', 'none');
  await page.locator('.rr-actions button').last().click();
  await page.getByText('Conservar sesión').click();
  await page.locator('.rr-actions button').last().click();
  await page.getByText('Sí, descartar').click();
  await volver(page, 24);
  await expect(page.locator('.log-pick__trigger')).toBeVisible();
  await expect(page.locator('.rr-panel,.rr-return')).toHaveCount(0);
  expect((await datos(page))[1]).toHaveLength(8);
});
