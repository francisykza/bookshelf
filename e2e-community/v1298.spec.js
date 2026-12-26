import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Accesos directos, borrador y meta de hoy', async ({ page }) => {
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
    week = panel.locator('.al-week'),
    plan = panel.locator('.al-plan'),
    input = panel.locator('.reading-form__input input:visible');
  const photo = async (n) => {
    await page.waitForTimeout(650);
    await page.screenshot({ path: 'qa-report/v1298-registro/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await panel.locator('.log-sheet').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  await page.screenshot({ path: 'qa-report/v1298-registro/piso-' + page.viewportSize().width + '.png' });
  await page.locator('.plab-primary').click();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  await expect(week).toContainText('2 metas pendientes');
  await expect(plan).toContainText('195');
  await expect(plan).toContainText('59,1');
  await expect(plan).toHaveCSS('animation-name', 'accesoEntra');
  await expect(week.locator('small')).toHaveCSS('animation-name', 'accesoCuenta');
  await photo('dia');
  await input.fill('15');
  await week.click();
  await expect(panel.locator('.ms-balance')).toContainText('1 de 3');
  await panel.locator('.log-sheet__close').click();
  await expect(input).toHaveValue('15');
  await plan.click();
  await expect(page.locator('.pl-result')).toContainText('195');
  await page.getByRole('button', { name: 'Cerrar plan' }).click();
  await expect(input).toHaveValue('15');
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await photo('noche');
  await panel.locator('.reading-form__save:visible').click();
  await expect(page.locator('.log-toast[data-meta] strong')).toHaveCSS('animation-name', 'metaDorada');
  await page.locator('.plab-primary').click();
  await expect(week).toContainText('1 meta pendiente');
  await expect(plan).toContainText('Meta cumplida');
  await photo('cumplida');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(plan).toHaveCSS('animation-name', 'none');
  await panel.locator('.log-pick__trigger').click();
  await panel.getByRole('option').filter({ hasText: 'Las horas' }).click();
  await expect(plan).toContainText('41,1');
  await plan.click();
  await page.getByRole('button', { name: 'Quitar plan', exact: true }).click();
  await page.getByRole('button', { name: 'Sí, quitar el plan' }).click();
  await expect(plan).toContainText('Crear un plan');
  await photo('crear');
  await plan.click();
  await page.getByRole('button', { name: 'Guardar plan' }).click();
  await expect(plan).not.toContainText('Crear un plan');
});
