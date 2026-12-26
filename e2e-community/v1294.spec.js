import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Guardar, ajustar y quitar planes independientes', async ({ page }) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9000);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', status: 'reading', pageCount: 330, currentPage: 180, trackBy: 'pages' },
        { id: 'b', title: 'Las horas azules', author: 'Vera Ríos', status: 'reading', trackBy: 'percent', currentPercent: 36.5, pageCount: null },
      ];
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, settings: { onboardingDone: true }, books, progress: { readingLog: [] } }));
    },
  });
  const app = page.locator('.plan-lector'),
    entry = page.locator('.pl-entry');
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const photo = async (n) => {
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'qa-report/v1294-plan/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await app.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  for (const name of ['Menú de accesos', 'Mi biblioteca']) await click(name);
  await page.locator('[data-book="a"]').first().click();
  await entry.click();
  if (await app.getByRole('button', { name: 'Ver de día' }).count()) await click('Ver de día');
  await expect(app.locator('.pl-result')).toContainText('195');
  await expect(app.locator('.pl-ebook')).toContainText('59,1');
  await app.locator('summary').click();
  const daily = app.locator('.pl-route .pl-row small');
  await expect(daily.first()).toContainText('59,1');
  await expect(daily.nth(1)).toContainText('63,6');
  await expect(daily.last()).toContainText('100');
  await app.locator('summary').click();
  await photo('dia');
  await expect(app.locator('.pl-boat')).toHaveCSS('animation-name', 'planSail');
  await expect(app.locator('.pl-track div')).toHaveCSS('animation-name', 'planFill');
  await click('Guardar plan');
  await expect(entry).toContainText('195');
  await expect.poll(async () => (await read()).books.find((b) => b.id === 'a').readingPlan?.end).toBe('2027-01-05');
  const sheet = page.locator('.lit-ficha');
  await sheet.getByRole('button', { name: 'Registrar lectura', exact: true }).click();
  await sheet.locator('.reading-form__input input:visible').fill('15');
  await sheet.locator('.reading-form__save:visible').click();
  await expect(entry).toContainText('Meta de hoy cumplida');
  await expect(entry).toContainText('210');
  await sheet.getByRole('button', { name: /Deshacer/ }).click();
  await expect(entry).toContainText('195');
  await expect.poll(async () => (await read()).progress.readingLog.length).toBe(0);
  await entry.click();
  if (await app.getByRole('button', { name: 'Ver de noche' }).count()) await click('Ver de noche');
  await click('7 días');
  await click('miércoles');
  await app.locator('summary').click();
  await expect(app.locator('.pl-route .pl-row')).toHaveCount(4);
  await expect(app.locator('.pl-route')).toHaveCSS('animation-name', 'planOpen');
  await photo('noche');
  await page.keyboard.press('Escape');
  await expect(app).toHaveCount(0);
  await expect(entry).toContainText('195');
  await entry.click();
  await app.locator('input').fill('2026-12-22');
  await expect(app.locator('.pl-primary')).toBeDisabled();
  await click('7 días');
  await click('miércoles');
  await click('Guardar plan');
  await expect(entry).toContainText('218');
  await page.locator('.lit-ficha').getByRole('button', { name: 'Volver' }).click();
  await page.locator('[data-book="b"]').first().click();
  await entry.click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await click('Todos los días');
  await expect(app.locator('.pl-boat')).toHaveCSS('animation-name', 'none');
  await expect(app.locator('.pl-result')).toContainText('41,1');
  await photo('digital');
  await click('Guardar plan');
  await expect(entry).toContainText('41,1');
  await entry.click();
  await click('Quitar plan');
  await click('Cancelar');
  await click('Quitar plan');
  await click('Sí, quitar el plan');
  await expect(entry).toHaveText('Mi plan de lectura');
  await expect.poll(async () => (await read()).books.find((b) => b.id === 'b').readingPlan).toBe(null);
  const state = await read();
  expect(state.books.find((b) => b.id === 'a').readingPlan.end).toBe('2026-12-29');
  expect(state.books.find((b) => b.id === 'a').currentPage).toBe(180);
  expect(state.books.find((b) => b.id === 'b').currentPercent).toBe(36.5);
  expect(state.progress.readingLog).toHaveLength(0);
});
