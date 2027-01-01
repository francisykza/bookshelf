import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test.use({ video: 'off' });
async function abrir(page) {
  test.setTimeout(100000);
  page.on('pageerror', (e) => {
    throw e;
  });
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
  await page.getByLabel('Menú de accesos').click();
  await page.waitForTimeout(720);
  await foto(page, 'rincon');
  await page.getByLabel('Cerrar el menú').click();
  await page.waitForTimeout(550);
  await foto(page, 'barra');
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
  await page.screenshot({ path: 'qa-report/v1344-app/' + name + '-' + page.viewportSize().width + '.png' });
}

const hora = (page, m) => page.clock.setFixedTime(new Date(Date.parse('2026-12-23T12:00:00Z') + m * 60000));
async function entrar(page) {
  await abrir(page);
  await page.locator('.log-pick__trigger').click();
  await page.locator('.tr-open').click();
}
test('Pausar, terminar antes y confirmar una sola sesión con minutos editables', async ({ page }) => {
  await entrar(page);
  const antes = await datos(page);
  await foto(page, 'inicio');
  await page.locator('.mr-start').click();
  await foto(page, 'reloj');
  await page.locator('.mr-libo').click();
  await page.waitForTimeout(950);
  await foto(page, 'libo');
  await expect(page.locator('canvas[data-libo344]')).toBeAttached();
  await expect(page.getByRole('timer')).toHaveText('20:00');
  await hora(page, 5);
  await expect(page.getByRole('timer')).toHaveText('15:00');
  await foto(page, 'leyendo');
  await page.waitForTimeout(6200);
  await foto(page, 'pagina');
  await page.getByRole('button', { name: 'Pausar', exact: true }).click();
  await hora(page, 12);
  await expect(page.getByRole('timer')).toHaveText('15:00');
  await foto(page, 'pausa');
  await page.locator('.r344-volver').click();
  await expect(page.getByRole('timer')).toHaveText('15:00');
  await page.locator('.mr-libo').click();
  await page.getByRole('button', { name: 'Reanudar' }).click();
  await hora(page, 22);
  await expect(page.getByRole('timer')).toHaveText('05:00');
  await page.locator('.r344-fin').click();
  await page.waitForTimeout(680);
  await page.screenshot({ path: 'qa-report/v1344-app/fin-' + page.viewportSize().width + '.png' });
  await expect(page.locator('.mr-summary')).toContainText('15 min');
  const minutos = page.locator('.rapido-opciones input[inputmode=numeric]:visible');
  await expect(minutos).toHaveValue('15');
  const campo = page.locator('.reading-form__input input:visible');
  await expect(campo).toHaveValue('');
  expect(await datos(page)).toEqual(antes);
  await campo.fill('195');
  await foto(page, 'registro');
  await minutos.fill('14');
  await page.locator('.reading-form__save:visible').click();
  await expect.poll(async () => (await datos(page))[1].length).toBe(9);
  const [books, log] = await datos(page);
  expect(books[0].currentPage).toBe(195);
  expect(log.find((e) => e.minutes === 14)).toMatchObject({ bookId: 'a', pages: 15 });
});
test('Fin automático en ebook, borrador ajeno intacto y movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await page.locator('.reading-form__input input:visible').fill('7');
  await page.locator('.log-pick__trigger').click();
  await page.locator('.tr-open').click();
  await expect(page.locator('.mr-warning')).toBeVisible();
  await page.getByRole('button', { name: '10 min', exact: true }).click();
  await page.locator('.mr-start').click();
  await foto(page, 'reloj');
  await page.locator('.mr-libo').click();
  await page.waitForTimeout(950);
  await foto(page, 'libo');
  await expect(page.locator('canvas[data-libo344]')).toBeAttached();
  await expect(page.locator('.r344')).toHaveAttribute('aria-label', /Las horas azules/);
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await foto(page, 'ebook');
  await hora(page, 12);
  await expect(page.locator('.mr-summary')).toContainText('10 min');
  await expect(page.locator('.mr-summary')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.log-pick__trigger')).toContainText('Las horas azules');
  expect((await datos(page))[1]).toHaveLength(8);
  await page.locator('.reading-form__input input:visible').fill('39,5');
  await page.locator('.reading-form__save:visible').click();
  await expect.poll(async () => (await datos(page))[1].length).toBe(9);
  expect((await datos(page))[0][1].currentPercent).toBe(39.5);
  await page.locator('.ml-card').filter({ hasText: 'El faro' }).click();
  await expect(page.locator('.reading-form__input input:visible')).toHaveValue('7');
});

test('Recuperar tras recargar en compañía de Libo', async ({ page }) => {
  await entrar(page);
  const antes = await datos(page);
  await page.locator('.mr-start').click();
  await page.locator('.mr-libo').click();
  await hora(page, 12);
  await expect(page.getByRole('timer')).toHaveText('08:00');
  await page.reload();
  await hora(page, 42);
  await page.locator('.plab-primary').waitFor();
  if (!(await page.locator('.log-sheet').isVisible())) await page.locator('.plab-primary').click();
  await expect(page.locator('.rr-time')).toContainText('12 min');
  await page.locator('.rr-panel .mr-end').click();
  await page.locator('.mr-libo').click();
  await expect(page.getByRole('timer')).toHaveText('08:00');
  expect(await datos(page)).toEqual(antes);
});
