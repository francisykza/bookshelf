import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Registro desde el piso, tiempo, porcentaje y deshacer una sesión intercalada', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(11000);
  await page.clock.setFixedTime(new Date('2026-12-21T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [
        { id: '4', title: 'El faro de abril', author: 'Alba Lago', pageCount: 240, currentPage: 95, status: 'reading' },
        { id: '5', title: 'La luz del puerto', author: 'Luna Mar', status: 'reading', pageCount: 300, currentPage: 90 },
      ];
      const e = {
        id: 'a',
        bookId: '5',
        unit: 'pages',
        kind: 'read',
        mode: 'page',
        active: true,
        from: 0,
        to: 50,
        date: '2026-12-18',
        pages: 50,
        delta: 50,
        total: 300,
      };
      const readingLog = [e, { ...e, id: 'b', date: '2026-12-20', from: 50, to: 90, pages: 40, delta: 40 }];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 6, books, progress: { readingLog, pomodoros: [], claimed: {} }, settings: { onboardingDone: true, currentBookId: '4' } }),
      );
    },
  });
  const panel = page.locator('.panel--log');
  const boton = (name) => panel.getByRole('button', { name, exact: true }).click();
  const abrir = async () => {
    await page.locator('.plab-primary').click();
    await expect(panel).toBeVisible();
  };
  const local = () =>
    page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('bookshelf:v1'));
      return [s.settings.currentBookId, s.books[0].currentPage, ...s.progress.readingLog.map((e) => [e.pages, e.minutes ?? 0])];
    });
  const foto = async (n) => {
    await page.waitForTimeout(540);
    await page.screenshot({ path: 'qa-report/v1280-rapido/' + n + '-' + page.viewportSize().width + '.png' });
  };
  const undo = page.locator('.log-toast').getByRole('button', { name: 'Deshacer' });
  await page.evaluate(() => {
    window.gestosRapidos = [];
    document.addEventListener('transitionrun', (e) => {
      if (e.target.matches('.plab-primary__barra i, .plab-primary__icono')) window.gestosRapidos.push(e.propertyName);
    });
    document.addEventListener('animationstart', (e) => window.gestosRapidos.push(e.animationName));
  });
  await foto('piso');
  await page.locator('.plab-controls').screenshot({ path: 'qa-report/v1280-rapido/barra-' + page.viewportSize().width + '.png' });
  await abrir();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  const antes = await local();
  await boton('Sumar 25 páginas');
  await expect(panel.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
  await foto('avance');
  await boton('Guardar lectura');
  await expect(undo).toBeVisible();
  await foto('guardado');
  await expect(page.locator('.plab-primary__pct')).toHaveText('50 %');
  await foto('puerto');
  expect(await page.evaluate(() => window.gestosRapidos)).toEqual(expect.arrayContaining(['abrir-cuaderno', 'estampar-avance', 'faro-puerto', 'estrella-puerto', 'scale']));
  expect(await local()).toEqual(['4', 120, [50, 0], [40, 0], [25, 0]]);
  await undo.click();
  await expect.poll(local).toEqual(antes);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => (window.gestosRapidos = []));
  await abrir();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await panel.getByText('%', { exact: true }).first().click();
  await boton('Sumar 5 puntos porcentuales');
  await expect(panel.locator('.reading-form__input input:visible')).toHaveValue('44,6');
  await panel.locator('.rapido-opciones button:visible').click();
  await panel.getByPlaceholder('Opcional').fill('1441');
  await expect(panel.locator('.reading-form__save:visible')).toBeDisabled();
  await panel.getByPlaceholder('Opcional').fill('20');
  await foto('porcentaje');
  await boton('Guardar lectura');
  await expect.poll(local).toEqual(['4', 107, [50, 0], [40, 0], [12, 20]]);
  await undo.click();
  await expect.poll(local).toEqual(antes);
  await abrir();
  expect(await page.evaluate(() => window.gestosRapidos.filter((v) => ['scale', 'faro-puerto', 'estrella-puerto'].includes(v)))).toEqual([]);
  await panel.locator('.log-pick__trigger').click();
  await panel.getByRole('option', { name: /La luz del puerto/ }).click();
  await panel.getByText('Voy por', { exact: true }).last().click();
  await panel.locator('.reading-form__input input:visible').fill('60');
  await panel.locator('.rapido-opciones button:visible').click();
  await panel.locator('input[type=date]:visible').fill('2026-12-19');
  await panel.locator('input[placeholder=Opcional]:visible').fill('15');
  await expect(panel.locator('form:visible')).toContainText('30 páginas');
  await boton('Guardar lectura');
  await expect.poll(local).toEqual(['5', 95, [50, 0], [30, 0], [10, 15]]);
  await undo.click();
  await expect.poll(local).toEqual(antes);
});

test('El faro permite empezar una biblioteca vacía', async ({ page }) => {
  await abrirCasa(page, {
    init: () => localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 6, books: [], settings: { onboardingDone: true } })),
  });
  const principal = page.locator('.plab-primary');
  await expect(principal).toContainText('Añade tu primer libro');
  await expect(principal.locator('.plab-primary__barra')).toHaveCount(0);
  await page.locator('.plab-controls').screenshot({ path: 'qa-report/v1280-rapido/vacia-' + page.viewportSize().width + '.png' });
});
