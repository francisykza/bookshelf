import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Pausa, metas, marcapáginas y regreso sin alterar el historial', async ({ page }) => {
  test.setTimeout(95000);
  page.setDefaultTimeout(9500);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const plan = (start, days, unit = 'pages') => ({ start, days: days.split('').map((x) => x === '1'), unit, day: '2026-12-23', end: '2027-01-05' });
      const books = [
        {
          id: 'a',
          title: 'El faro de abril',
          author: 'Alba Lago',
          pageCount: 330,
          currentPage: 180,
          status: 'reading',
          readingPlan: plan(180, '1010111'),
        },
        {
          id: 'b',
          pausedAt: '2026-12-20',
          title: 'Las horas azules',
          author: 'Vera Ríos',
          trackBy: 'percent',
          currentPercent: 36.5,
          pageCount: null,
          status: 'reading',
          readingPlan: plan(36.5, '1111111', 'percent'),
        },
        {
          id: 'c',
          title: 'Jardín de invierno',
          author: 'Clara Sol',
          status: 'reading',
          currentPage: 230,
          pageCount: 320,
          readingPlan: plan(217, '1010101'),
        },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          settings: {
            onboardingDone: true,
            currentBookId: 'a',
            readingMarks: {
              a: {
                chapter: 'Capítulo 14',
                note: 'Clara acaba de encontrar la llave del faro. Volver a leer la última carta antes de seguir.',
                position: 'Pág. 180',
                at: '2026-12-22',
              },
            },
          },
          books,
          progress: { readingLog: [] },
        }),
      );
    },
  });
  const panel = page.locator('.panel--log'),
    modal = page.locator('dialog.pa302');
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  const click = (name) => modal.getByRole('button', { name, exact: true }).click();
  const snap = async (n) => {
    await page.waitForTimeout(850);
    await page.screenshot({ path: 'qa-report/v1302-pausa/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  await page.locator('.plab-primary').click();
  await expect(panel.locator('.al-week')).toContainText('1 meta pendiente');
  await panel.locator('.log-pick__trigger').click();
  await panel.getByText(/Lecturas en pausa/).click();
  if (await modal.locator('.night').count()) await click('Ver de día');
  await click('＋ Pausar otra lectura');
  await modal.locator('article').filter({ hasText: 'El faro de abril' }).getByText('Pausar', { exact: true }).click();
  await expect(modal).toContainText('suspenderán');
  await click('Pausar lectura');
  await expect(modal).toHaveCount(0);
  await expect.poll(async () => (await read()).books.find((b) => b.id === 'a').pausedAt).toBe('2026-12-23');
  await expect(panel).toContainText('En curso · 1');
  await panel.getByText('Mi semana', { exact: true }).click();
  await expect(panel.locator('.ms-balance')).toContainText('¡Meta cumplida!');
  await panel.getByText(/En curso ·/).click();
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'));
  await panel.getByText(/Lecturas en pausa/).click();
  if (await modal.locator('.night').count()) await click('Ver de día');
  await snap('dia');
  await expect(modal.locator('.pa-cover').first()).toHaveCSS('animation-name', 'pa-book');
  await modal.locator('article').filter({ hasText: 'Las horas' }).locator('.go').click();
  await expect(modal).toContainText('36,5');
  await click('← Volver');
  await click('Ver de noche');
  await modal.locator('article').filter({ hasText: 'El faro' }).locator('.go').click();
  await expect(modal).toContainText('Capítulo 14');
  await snap('noche');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(modal.locator('meter')).toHaveCSS('animation-name', 'none');
  await click('Retomar desde la página 180');
  await expect(modal).toHaveCount(0);
  const data = await read(),
    a = data.books.find((b) => b.id === 'a');
  expect(a.pausedAt).toBeFalsy();
  expect(a.currentPage).toBe(180);
  expect(a.readingPlan.end).toBe('2027-01-08');
  expect(data.settings.currentBookId).toBe('a');
  expect(data.progress.readingLog).toHaveLength(0);
  await expect(panel.locator('.log-pick__trigger')).toContainText('El faro');
});

test('Pausar el único ebook en la ficha y recuperarlo desde la biblioteca', async ({ page }) => {
  test.setTimeout(90000);
  page.setDefaultTimeout(9500);
  await abrirCasa(page, {
    init: () => {
      const books = [
        { id: 'a', title: 'Las horas azules', author: 'Vera Ríos', status: 'reading', trackBy: 'percent', currentPercent: 36.5, pageCount: null },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, settings: { onboardingDone: true, currentBookId: 'a' }, books, progress: { readingLog: [] } }),
      );
    },
  });
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  for (const n of ['Menú de accesos', 'Mi biblioteca']) await click(n);
  await page.locator('[data-book="a"]').first().click();
  const sheet = page.locator('.lit-ficha'),
    modal = page.locator('dialog.pa302');
  await sheet.getByText('Pausar lectura', { exact: true }).click();
  await modal.locator('.go').click();
  await expect(modal).toHaveCount(0);
  await expect(sheet.locator('.pl-entry')).toHaveCount(0);
  await expect(sheet).toContainText('En pausa · Retomar lectura');
  await sheet.getByRole('button', { name: 'Volver' }).click();
  await page
    .locator('.plab-library')
    .getByText(/Lecturas en pausa/)
    .click();
  await modal.locator('.go').click();
  await expect(modal.locator('.go')).toContainText('36,5');
  await modal.locator('.go').click();
  await expect(modal).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books[0].pausedAt)).toBeFalsy();
});
