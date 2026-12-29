import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
async function abrir(page) {
  page.setDefaultTimeout(11000);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const plan = { start: 180, day: '2026-12-23', unit: 'pages', days: [true, false, true, false, true, true, true], end: '2027-01-02' };
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', pageCount: 340, currentPage: 180, status: 'reading', readingPlan: plan },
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
const hora = (page, m) => page.clock.setFixedTime(new Date(Date.parse('2026-12-23T12:00:00Z') + m * 60000));
async function entrar(page) {
  await abrir(page);
  await page.locator('.log-pick__trigger').click();
  await page.locator('.tr-open').click();
}
async function captura(page, name) {
  await page.waitForTimeout(1150);
  await page.screenshot({ path: 'qa-report/v1315-app/' + name + '-' + page.viewportSize().width + '.png' });
}
test('Sesión con plan, nota privada, edición y deshacer después de consultar el resumen', async ({ page }) => {
  await entrar(page);
  await page.locator('.mr-start').click();
  await expect(page.getByRole('timer')).toHaveText('20:00');
  await hora(page, 15);
  await page.locator('.mr-end').click();
  await expect(page.locator('.mr-summary')).toContainText('15 min');
  await page.locator('.reading-form__input input:visible').fill('195');
  await page.locator('.reading-form__save:visible').click();
  await page.locator('.balance-open').waitFor();
  await captura(page, 'aviso');
  await page.locator('.balance-open').click();
  await expect(page.locator('.bl-stats')).toContainText('15minutos+15páginas75 %');
  await expect(page.locator('.bl-route')).toContainText('Te faltan 5 páginas');
  await captura(page, 'resumen');
  await hora(page, 16);
  await page.locator('.balance-mark').click();
  const m = page.locator('.marca-lectura');
  await m.locator('input').fill('Capítulo 12');
  await m.locator('textarea').fill('La carta del farero');
  await m.getByText('Guardar marcapáginas').click();
  await expect(m.getByText('Marcapáginas guardado')).toBeVisible();
  await m.locator('.mcerrar').click();
  await expect(page.locator('.balance-mark')).toContainText('Capítulo 12');
  await captura(page, 'marca');
  await page.locator('.balance-mark').click();
  await expect(m.locator('textarea')).toHaveValue('La carta del farero');
  await m.getByText('Cancelar', { exact: true }).click();
  await m.locator('.mcerrar').click();
  await page.locator('.bl-close').click();
  await page.locator('.log-toast').getByText('Deshacer').click();
  await expect.poll(async () => (await datos(page))[1].length).toBe(8);
  expect((await datos(page))[0][0].currentPage).toBe(180);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).settings.readingMarks.a.chapter)).toBe('Capítulo 12');
});
test('Ebook, borrador pendiente y movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await page.locator('.reading-form__input input:visible').fill('7');
  await page.locator('.log-pick__trigger').click();
  await page.locator('.tr-open').click();
  await page.getByRole('button', { name: '10 min', exact: true }).click();
  await page.locator('.mr-start').click();
  await expect(page.locator('.mr-card')).toContainText('Las horas azules');
  await hora(page, 12);
  await expect(page.locator('.mr-summary')).toContainText('10 min');
  await page.locator('.reading-form__input input:visible').fill('39,5');
  await page.locator('.reading-form__save:visible').click();
  await page.locator('.balance-open').click();
  await expect(page.locator('.bl-stats')).toContainText('+3puntos');
  await expect(page.locator('.bl-track i')).toHaveCSS('animation-name', 'none');
  await captura(page, 'ebook');
  await page.keyboard.press('Escape');
  await expect(page.locator('.bl-dialog')).toHaveCount(0);
  await page.locator('.ml-card').filter({ hasText: 'El faro' }).click();
  await expect(page.locator('.reading-form__input input:visible')).toHaveValue('7');
});
