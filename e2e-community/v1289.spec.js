import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Mis lecturas · alternar borradores, guardar, buscar y usar el teclado', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(9500);
  await page.clock.setFixedTime(new Date('2026-12-22T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', pageCount: 248, currentPage: 90, status: 'reading' },
        { id: 'c', title: 'Jardín de invierno', author: 'Inés Valdés', pageCount: 320, currentPage: 218, status: 'reading' },
        { id: 'b', title: 'Las horas azules', author: 'Vera del Mar', trackBy: 'percent', currentPercent: 42.5, status: 'reading' },
        { id: 'd', title: 'Cartas de sal', author: 'Elena Vidal', pageCount: 210, status: 'want' },
        ...Array.from({ length: 24 }, (_, i) => ({ id: 'extra' + i, title: 'Isla ' + i, status: 'want', pageCount: 110, author: 'Leo' })),
      ];
      const readingLog = ['a', 'b', 'c'].map((bookId, i) => ({
        id: 's' + i,
        bookId,
        active: true,
        kind: 'read',
        date: '2026-12-' + [22, 21, 18][i],
        unit: i === 1 ? 'percent' : 'pages',
        mode: i === 1 ? 'percent' : 'added',
        from: [80, 30, 200][i],
        to: [90, 42.5, 218][i],
        delta: [10, 12.5, 18][i],
        pages: [10, 0, 18][i],
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, settings: { onboardingDone: true, currentBookId: 'a' }, books, progress: { readingLog } }),
      );
    },
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    document.documentElement.dataset.uiTheme = 'dia';
    window.mov = [];
    document.addEventListener('animationstart', (e) => window.mov.push(e.animationName));
    document.addEventListener('transitionrun', (e) => {
      if (e.target.matches('.pp-progress i')) window.mov.push(e.propertyName);
    });
  });
  const panel = page.locator('.panel--log'),
    change = panel.locator('.log-pick__trigger'),
    options = panel.getByRole('option'),
    input = panel.locator('.reading-form__input input:visible');
  const photo = async (n) => {
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'qa-report/v1289-final/' + n + '-' + page.viewportSize().width + '.png' });
    expect(await panel.locator('.log-sheet').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  const save = () => panel.locator('.reading-form__save:visible').click();
  const log = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).progress.readingLog.map((e) => [e.bookId, e.to]));
  await page.locator('.plab-primary').click();
  await change.click();
  await expect(options).toHaveCount(3);
  await expect(options.nth(1)).toContainText('Las horas azules');
  await expect(options.nth(2)).toContainText('Hace 4 días');
  await photo('lecturas');
  await page.keyboard.press('Escape');
  await expect(change).toBeFocused();
  await input.fill('10');
  await photo('registro');
  await change.click();
  await expect(options.first()).toContainText('Borrador · +10 pág.');
  await page.keyboard.press('ArrowDown');
  await expect(options.nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await input.fill('48,5');
  await photo('digital');
  expect(await page.evaluate(() => window.mov)).toEqual(expect.arrayContaining(['ml-entrada', 'lectura-cubierta', 'width']));
  await save();
  await expect(options).toHaveCount(3);
  await photo('borrador');
  expect((await log()).at(-1)).toEqual(['b', 48.5]);
  await options.filter({ hasText: 'El faro' }).click();
  await expect(input).toHaveValue('10');
  await save();
  await expect(panel).toBeHidden();
  expect((await log()).slice(-2)).toEqual([
    ['b', 48.5],
    ['a', 100],
  ]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.plab-primary').click();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await change.click();
  await expect(options.first()).toHaveCSS('animation-name', 'none');
  await photo('noche');
  await panel.getByText('Otros libros', { exact: true }).click();
  await expect(options).toHaveCount(20);
  await panel.getByText(/Ver más/).click();
  await expect(options).toHaveCount(25);
  await panel.getByRole('searchbox').fill('Élena');
  await expect(options).toHaveCount(1);
  await photo('buscar');
  await options.first().click();
  await expect(panel.locator('.log-pick__cover')).toHaveCSS('animation-name', 'none');
  await input.fill('20');
  await save();
  await expect(panel).toBeHidden();
  expect((await log()).at(-1)).toEqual(['d', 20]);
});

test('Al terminar un libro se respeta el borrador y se aplaza la reseña', async ({ page }) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9500);
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          settings: { onboardingDone: true, currentBookId: 'a' },
          progress: { readingLog: [] },
          books: [
            { id: 'a', title: 'Libro A', status: 'reading', currentPage: 15, pageCount: 200 },
            { id: 'b', title: 'Libro B', status: 'reading', currentPage: 90, pageCount: 100 },
          ],
        }),
      ),
  });
  const p = page.locator('.panel--log'),
    input = p.locator('.reading-form__input input:visible'),
    choose = async (name) => p.getByRole('option', { name }).click();
  await page.locator('.plab-primary').click();
  await input.fill('7');
  await p.locator('.rapido-opciones button:visible').click();
  await p.getByPlaceholder('Opcional').fill('12');
  await p.locator('.log-pick__trigger').click();
  await choose(/Libro B/);
  await input.fill('10');
  await p.locator('.reading-form__save:visible').click();
  await expect(p.locator('.log-toast--inline')).toBeVisible();
  await p.getByRole('button', { name: 'Deshacer' }).click();
  await expect(p.getByRole('option')).toHaveCount(2);
  await choose(/Libro B/);
  await input.fill('10');
  await p.locator('.reading-form__save:visible').click();
  await expect(p.getByRole('option')).toHaveCount(1);
  await choose(/Libro A/);
  await expect(input).toHaveValue('7');
  await expect(p.getByPlaceholder('Opcional')).toHaveValue('12');
  await p.locator('.log-sheet__close').click();
  await p.getByText('Seguir editando').click();
  await p.locator('.reading-form__save:visible').click();
  await expect(page.locator('.review-sheet')).toContainText('Libro B');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).progress.readingLog.map((e) => [e.bookId, e.to, e.minutes || 0]))).toEqual([
    ['b', 100, 0],
    ['a', 22, 12],
  ]);
});
