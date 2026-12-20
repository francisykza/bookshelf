import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Calendario · límite, ajuste entre días y borrado con marcador', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(11000);
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [{ id: 'a', title: 'El faro de abril', author: 'Alba', status: 'reading', pageCount: 100, currentPage: 90, trackBy: 'pages', quotes: [] }];
      const readingLog = [
        [0, 50],
        [50, 80],
        [80, 90],
      ].map(([from, to], i) => ({
        id: 's' + i,
        date: '2026-12-' + (13 + i),
        bookId: 'a',
        mode: i === 2 ? 'added' : 'page',
        kind: 'read',
        from,
        to,
        total: 100,
        delta: to - from,
        pages: to - from,
        unit: 'pages',
        active: true,
        source: 'form',
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, books, settings: { onboardingDone: true }, progress: { readingLog, pomodoros: [], claimed: {} } }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Calendario']) await page.getByRole('button', { name, exact: true }).first().click();
  const cal = page.locator('.port-cal');
  const dia = (n) => cal.getByRole('button', { name: new RegExp('^' + n + ' de diciembre', 'i') }).click();
  const editar = async (n) => {
    await cal.locator('.entry-row button').first().click();
    await cal.locator('.entry-row input').fill(n);
  };
  const foto = async (n) => {
    await cal.locator('.entry-row').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'qa-report/v1277-historial/' + n + '-' + page.viewportSize().width + '.png' });
  };
  const datos = () =>
    page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('bookshelf:v1'));
      return [s.books[0].currentPage, ...s.progress.readingLog.map((e) => e.pages)];
    });
  await dia(15);
  await editar('50');
  await expect(cal.getByLabel('Guardar el cambio')).toBeDisabled();
  await expect(cal.locator('.entry-row')).toContainText('hasta 20 páginas');
  await foto('limite');
  await cal.getByLabel('Cancelar la edición').click();
  await dia(13);
  await editar('60');
  await expect(cal.locator('.entry-row')).toContainText('20 páginas');
  await foto('ajuste');
  await cal.getByLabel('Guardar el cambio').click();
  await expect.poll(datos).toEqual([90, 60, 20, 10]);
  await dia(15);
  const borrar = () => cal.locator('.entry-row button').last().click();
  await borrar();
  await expect(cal.locator('.sesion-borrar')).toBeVisible();
  await foto('borrado');
  await cal.locator('.sesion-borrar').getByText('Cancelar').click();
  expect(await datos()).toEqual([90, 60, 20, 10]);
  await borrar();
  await cal.getByText('Borrar y volver a la página 80').click();
  await expect.poll(datos).toEqual([80, 60, 20]);
  await dia(14);
  await borrar();
  await cal.getByText('Borrar sin mover el marcador').click();
  await expect.poll(datos).toEqual([80, 60]);
});
