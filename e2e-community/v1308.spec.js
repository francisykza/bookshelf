import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Organizar la semana, confirmar y deshacer metas en páginas y porcentaje', async ({ page }) => {
  test.setTimeout(95000);
  page.setDefaultTimeout(9500);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      if (localStorage.getItem('bookshelf:v1')) return;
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
  const panel = page.locator('.panel--log');
  await page.locator('.plab-primary').click();
  await panel.locator('.al-week').click();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  const snap = async (name) => {
    await page.waitForTimeout(1000);
    expect(await panel.locator('.log-sheet').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: 'qa-report/v1308-plan/' + name + '-' + page.viewportSize().width + '.png' });
  };
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books.map((b) => [b.id, b.currentPage, b.currentPercent, b.readingPlan]));
  const first = panel.locator('.os-book').first();
  const original = await read();
  await snap('hoy');
  await panel.locator('.ms-organize').click();
  await expect(first).toHaveCSS('animation-name', 'os-abrir');
  await expect(panel.locator('.os-book')).toHaveCount(3);
  await expect(panel.locator('.os-book').last()).toBeDisabled();
  await expect(panel.locator('.os-labels span')).toHaveText(['Hoy', 'J 24', 'V 25', 'S 26', 'D 27', 'L 28', 'M 29']);
  await expect(panel.locator('.ml-tabs')).toBeHidden();
  await snap('semana');
  await first.click();
  const confirm = panel.getByRole('button', { name: 'Confirmar reparto' });
  await expect(panel.locator('.os-preview')).toContainText('197 de 330');
  await expect(panel.locator('.os-preview .os-days > span').first()).toHaveCSS('animation-name', 'os-repartir');
  await snap('reparto');
  await panel.getByText('Cancelar', { exact: true }).click();
  expect(await read()).toEqual(original);
  await first.click();
  await confirm.click();
  await expect(panel.locator('.os-saved svg')).toHaveCSS('animation-name', 'os-velero');
  const moved = await read();
  expect(moved[0][3].restDate).toBe('2026-12-23');
  expect(moved.slice(1)).toEqual(original.slice(1));
  await snap('guardado');
  await panel.locator('.os-undo').click();
  await expect(panel.getByText('Plan restaurado')).toBeVisible();
  expect(await read()).toEqual(original);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await expect(first).toHaveCSS('animation-name', 'none');
  await panel.locator('.os-book').nth(1).click();
  await expect(panel.locator('.os-preview')).toContainText('41,4');
  await expect(panel.locator('.os-preview .os-days > span').first()).toHaveCSS('animation-name', 'none');
  await snap('ebook');
  await confirm.click();
  await expect(panel.locator('.os-saved svg')).toHaveCSS('animation-name', 'none');
  await panel.getByText('Volver', { exact: true }).click();
  await expect(panel.locator('.ms-balance')).toContainText('1 de 2');
  await panel.locator('.log-sheet__close').click();
  await expect(panel.locator('.al-week')).toContainText('1 meta pendiente');
  // El registro se restaura desde el historial, incluso si el piso termina de cargar después.
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1200);
  await expect(page.locator('.panel-veil[data-variant="edificio"]')).toHaveAttribute('inert', '');
  await expect(panel.locator('.al-week')).toContainText('1 meta pendiente');
  await panel.locator('.al-week').click();
  await panel.locator('.ms-organize').click();
  await panel.locator('.os-book').nth(1).click();
  await panel.getByRole('button', { name: 'Deshacer reparto' }).click();
  await expect(panel.getByText('Plan restaurado')).toBeVisible();
  expect(await read()).toEqual(original);
});
