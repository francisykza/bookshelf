import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Lista privada desde el piso y Pendientes', async ({ page }) => {
  test.setTimeout(100000);
  page.setDefaultTimeout(8500);
  await abrirCasa(page, {
    init: () => {
      if (sessionStorage.getItem('proximas')) return;
      sessionStorage.setItem('proximas', '1');
      const books = ['El faro de abril', 'Las horas azules', 'Jardín de invierno', 'Violetas de sal'].map((title, i) => ({
        title,
        author: ['Alba Lago', 'Vera Ríos', 'Clara Sol', 'Luna Vidal'][i],
        id: 'b' + i,
        status: 'want',
        pageCount: [330, 248, 320, null][i],
        currentPage: 0,
      }));
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, settings: { onboardingDone: true }, books, progress: { readingLog: [] } }));
    },
  });
  const d = page.locator('dialog.proximas'),
    lib = page.locator('.plab-library');
  const click = (name) => d.getByRole('button', { name, exact: true }).first().click();
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  const photo = async (n) => {
    await page.waitForTimeout(620);
    await page.screenshot({ path: 'qa-report/v1299-proximas/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await d.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  const enter = async () => {
    await page.locator('.plab-primary').click();
    await lib.locator('.pr-launch').click();
  };
  await enter();
  await expect(d.locator('.empty')).toHaveCount(3);
  if (await d.getByRole('button', { name: 'Ver de día' }).count()) await click('Ver de día');
  await photo('vacia');
  for (const name of ['El faro', 'Las horas', 'Jardín']) {
    await click('Añadir de Pendientes');
    if (name === 'El faro') {
      await photo('buscar');
      await d.locator('input').fill('alba');
      await expect(d.locator('.pr-result')).toHaveCount(1);
    }
    await d.locator('.pr-result').filter({ hasText: name }).click();
  }
  await expect(d.locator('article')).toHaveCount(3);
  await expect.poll(async () => (await read()).settings.nextReadingIds).toEqual(['b0', 'b1', 'b2']);
  await page.reload();
  await lib.locator('.pr-launch').click();
  await expect(d.locator('article')).toHaveCount(3);
  if (await d.getByRole('button', { name: 'Ver de día' }).count()) await click('Ver de día');
  await photo('dia');
  expect(await d.locator('.tag').evaluate((el) => el.offsetHeight)).toBeLessThan(28);
  await expect(d.locator('.tag')).toHaveCSS('animation-name', 'proximasSello');
  await expect(d.locator('.pr-shelf button').first()).toHaveCSS('animation-name', 'proximasEntrada');
  await click('Ver de noche');
  await click('Subir Las horas azules');
  await expect(d.locator('article').first()).toContainText('Las horas');
  await photo('noche');
  await click('Quitar Jardín de invierno');
  await expect(d.locator('article')).toHaveCount(2);
  await click('Deshacer');
  await click('Empezar el primero');
  await photo('confirmar');
  await click('Cancelar');
  await expect.poll(async () => (await read()).books.map((b) => b.status)).toEqual(Array(4).fill('want'));
  await click('Empezar el primero');
  await click('Confirmar lectura');
  await expect.poll(async () => (await read()).settings.currentBookId).toBe('b1');
  await expect(d.locator('article')).toHaveCount(2);
  await click('Deshacer');
  await expect(d.locator('article')).toHaveCount(3);
  await click('Cerrar lista');
  await lib.locator('[data-filtro="want"]').click();
  await expect(lib.locator('.ql-launch')).toBeVisible();
  await page.screenshot({ path: 'qa-report/v1299-proximas/acceso-' + page.viewportSize().width + '.png' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await lib.locator('.pr-launch').click();
  await expect(d.locator('.tag')).toHaveCSS('animation-name', 'none');
  await click('Empezar el primero');
  await click('Confirmar lectura');
  await click('Cerrar lista');
  await expect.poll(async () => (await read()).settings.nextReadingIds).toEqual(['b0', 'b2']);
  expect((await read()).progress.readingLog).toHaveLength(0);
  await page.reload();
  await expect(page.locator('.plab-primary')).toContainText('Las horas azules');
});
