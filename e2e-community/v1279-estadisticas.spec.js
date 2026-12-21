import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Reto, estadísticas y calendario con relecturas y registros sin libro', async ({ page }) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(11000);
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [
        {
          id: 'a',
          title: 'La luz del puerto',
          author: 'Alba Ríos',
          status: 'read',
          pageCount: 200,
          currentPage: 200,
          finishedAt: '2026-12-17',
          pastReads: [{ finishedAt: '2026-12-10' }],
        },
        { id: 'b', title: 'La isla de cristal', author: 'Lucas Mar', status: 'reading', pageCount: 150, trackBy: 'percent', currentPercent: 20 },
      ];
      const e = {
        id: 's',
        bookId: 'a',
        date: '2026-12-17',
        unit: 'pages',
        kind: 'read',
        mode: 'page',
        active: true,
        from: 176,
        to: 200,
        pages: 24,
        delta: 24,
        total: 200,
      };
      const readingLog = [
        e,
        { ...e, id: 'p', bookId: 'b', date: '2026-12-16', unit: 'percent', mode: 'percent', from: 10, to: 20, delta: 10, pages: 0, total: 150 },
        { ...e, id: 'c', date: '2026-12-13', kind: 'correction', from: 180, to: 176, pages: 0, delta: -4, active: false },
        { ...e, id: 'z', bookId: 'quitado', date: '2026-12-15' },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 6, books, progress: { readingLog, pomodoros: [], claimed: {} }, settings: { onboardingDone: true, yearGoal: 12 } }),
      );
    },
  });
  const boton = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const foto = async (n) => {
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'qa-report/v1279-estadisticas/' + n + '-' + page.viewportSize().width + '.png' });
  };
  for (const n of ['Menú de accesos', 'Ordenador', 'Estadísticas']) await boton(n);
  const cifras = page.locator('.pc-stats .pc-tile__value');
  await expect(cifras.nth(0)).toHaveText('39');
  await expect(cifras.nth(1)).toHaveText('2');
  await expect(cifras.nth(2)).toHaveText('39');
  await foto('estadisticas');
  const volver = () => boton('Volver al escritorio');
  await volver();
  await page.getByRole('tab', { name: 'Progreso', exact: true }).click();
  await boton('Reto anual');
  await expect(page.locator('.pc-goal__pages')).toContainText('39 páginas');
  await expect(page.locator('.pc-finished li')).toHaveCount(2);
  await expect(page.locator('.pc-finished')).toContainText('Relectura 1');
  await foto('reto');
  await page.locator('.pc-finished').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await foto('relecturas');
  await volver();
  await boton('Calendario');
  const resumen = page.locator('.port-cal__summary');
  await expect(resumen).toContainText('39 páginas');
  await expect(resumen).toContainText('2 sesiones');
  await expect(page.getByText('Incluye 15 páginas estimadas.')).toBeVisible();
  await resumen.scrollIntoViewIfNeeded();
  await foto('calendario');
  await volver();
  await boton('Mi diario');
  await expect(page.locator('.pcd-week')).toHaveAttribute('aria-label', /2 de 7/);
  await volver();
  await page.getByRole('tab', { name: 'Lectura', exact: true }).click();
  await boton('Sesiones');
  await expect(page.locator('.sessions__top')).toContainText('2 días con lectura');
  await expect(page.locator('.sessions__list > li')).toHaveCount(3);
  await expect(page.locator('.sessions__list > li').last().locator('.entry-row button').first()).toBeEnabled();
});
