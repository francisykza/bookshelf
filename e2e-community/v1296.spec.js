import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Marcapáginas privado y borradores independientes', async ({ page }) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9000);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      if (sessionStorage.getItem('marca-init')) return;
      sessionStorage.setItem('marca-init', '1');
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', status: 'reading', pageCount: 330, currentPage: 180, trackBy: 'pages' },
        { id: 'b', title: 'Las horas azules', author: 'Vera Ríos', status: 'reading', trackBy: 'percent', currentPercent: 36.5, pageCount: null },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, settings: { onboardingDone: true, currentBookId: 'a' }, books, progress: { readingLog: [] } }),
      );
    },
  });
  const d = page.locator('.marca-lectura');
  const tap = (name) => d.getByRole('button', { name, exact: true }).click();
  const photo = async (label) => {
    await page.waitForTimeout(700);
    await page.screenshot({ path: 'qa-report/v1296-marca/app-' + label + '-' + page.viewportSize().width + '.png' });
    expect(await d.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  await page.locator('.plab-primary').click();
  await page.locator('.marca-link.compact').click();
  if (await d.locator('.dark .mluz').count()) await tap('Ver de día');
  await tap('Crear marcapáginas');
  await d.locator('input').fill('Capítulo 8 · La llegada');
  await d.locator('textarea').fill('Alba acaba de encontrar la llave del faro. ¿Quién dejó la carta bajo la puerta?');
  await photo('editor');
  await tap('Cambiar de libro');
  await d.locator('.meta').getByText('Las horas azules').click();
  await expect(d.locator('.meta')).toContainText('36,5');
  await tap('Cambiar de libro');
  await d.locator('.meta').getByText('El faro de abril').click();
  await expect(d.locator('textarea')).toHaveValue(/Alba/);
  await tap('Guardar marcapáginas');
  await expect(d.locator('article')).toContainText('180');
  expect(await d.evaluate((el) => el.querySelector('h3').getBoundingClientRect().right <= el.querySelector('.marca-ribbon').getBoundingClientRect().left)).toBe(true);
  await photo('dia');
  await tap('Ver de noche');
  await photo('noche');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(d.locator('.marca-ribbon')).toHaveCSS('animation-name', 'none');
  await tap('Cerrar marcapáginas');
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  expect(data.settings.readingMarks.a.note).toContain('Alba');
  expect(data.progress.readingLog).toHaveLength(0);
  // La recarga restaura el registro rápido. Cerrarlo para volver al menú del piso.
  await page.reload();
  await page.locator('.log-sheet__close').click();
  await expect(page.locator('.log-sheet')).toHaveCount(0);
  for (const name of ['Menú de accesos', 'Mi biblioteca']) await page.getByRole('button', { name, exact: true }).first().click();
  await page.locator('[data-book="a"]').first().click();
  await page.locator('.marca-link').click();
  await expect(d.locator('article')).toContainText('Alba');
  await tap('Eliminar marcapáginas');
  await tap('Eliminar');
  await expect(d.locator('article')).not.toContainText('Alba');
});
