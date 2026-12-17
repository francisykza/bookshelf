import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Calendario de lectura', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [
        ['El faro de abril', 'Alba Lago', 'A veces volver a casa es reconocer una luz en la distancia.', 'pink', 82],
        ['Luna de sal', 'Luz Valle', 'Buscar la receta que la abuela dejó entre las páginas del atlas.', 'yellow', 116],
        ['El olivo', 'Clara Ríos', 'El verano se marchó en el último tren de la tarde.', 'pink', 65],
      ].map(([title, author, text, color, num], i) => ({
        id: String(i),
        title,
        author,
        quotes: [{ id: 'q' + i, text, color, page: num, createdAt: '2026-12-' + (15 - i) + 'T12:00:00Z' }],
        pageCount: 240,
        currentPage: 140,
        trackBy: 'pages',
        cover: '',
        status: 'reading',
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          books,
          settings: { onboardingDone: true },
          progress: {
            readingLog: [1, 2, 4, 7, 9, 10, 11, 14, 15]
              .map((i, j) => ({
                date: '2026-12-' + String(i).padStart(2, '0'),
                id: 'r' + i,
                bookId: '0',
                pages: [12, 20, 15, 8, 14, 19, 21, 15, 16][j],
                kind: 'pages',
                active: true,
              }))
              .concat(
                [2, 4, 4, 9, 15].map((n, i) => ({
                  date: '2026-12-' + String(n).padStart(2, '0'),
                  id: 'extra' + i,
                  bookId: '0',
                  kind: 'read',
                  active: true,
                  pages: 6,
                })),
                [{ date: '2026-12-10', id: 'pct', bookId: '1', kind: 'read', unit: 'percent', active: true, pages: 0, from: 20, to: 25, delta: 5 }],
              ),
            pomodoros: [],
            claimed: {},
          },
        }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Calendario'])
    await page.getByRole('button', { name, exact: true }).first().click({ timeout: 8000 });
  const cal = page.locator('.port-cal');
  await expect(cal).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    window.efectos = [];
    document.addEventListener('animationstart', (e) => window.efectos.push(e.animationName));
  });
  for (const h of ['dia', 'noche']) {
    await cal.evaluate((el, h) => {
      document.documentElement.dataset.uiTheme = h;
    }, h);
    if (h === 'noche') await cal.getByRole('button', { name: /^15 de diciembre.*2 sesiones.*22 páginas/ }).click();
    await expect(cal).toHaveAttribute('data-luz', h);
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'qa-report/v1266-calendario/' + h + '-' + page.viewportSize().width + '.png' });
  }
  await expect(cal.locator('.entry-row__text').first()).toHaveCSS('color', 'rgb(255, 240, 214)');
  await expect(cal.locator('.entry-row')).toHaveCount(2);
  await cal.locator('.port-cal__list').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'qa-report/v1266-calendario/detalle-' + page.viewportSize().width + '.png' });
  await expect(cal.locator('[aria-label^="15 de"] .cal-cinta')).toHaveText('2');
  await expect(cal.locator('[aria-label^="15 de"] .port-cal__pag')).toHaveText('22 p.');
  await expect(cal.locator('[aria-label^="10 de"] .port-cal__pag')).toHaveText(['19 p.', '+5%']);
  await cal.getByRole('button', { name: 'Mes anterior' }).click();
  await expect(cal.locator('h3').first()).toContainText(/noviembre/i);
  await cal.getByRole('button', { name: 'Mes siguiente' }).click();
  await expect(cal.locator('h3').first()).toContainText(/diciembre/i);
  await expect.poll(() => page.evaluate(() => window.efectos)).toEqual(expect.arrayContaining(['cal-hoja', 'cal-luz', 'cal-tapa']));
  // El último giro puede tener eventos de inicio pendientes. Separarlo de los giros con movimiento reducido.
  await cal.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).filter((a) => a.animationName?.startsWith('cal-')).map((a) => a.finished)));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await page.evaluate(() => (window.efectos = []));
  for (const est of ['otono', 'verano', 'primavera', 'invierno']) {
    for (let i = 0; i < 3 && (await cal.getAttribute('data-estacion')) !== est; i++) await cal.getByRole('button', { name: 'Mes anterior' }).click();
    await expect(cal).toHaveAttribute('data-estacion', est);
    for (const h of ['dia', 'noche']) {
      await page.evaluate((h) => (document.documentElement.dataset.uiTheme = h), h);
      await expect(cal).toHaveAttribute('data-luz', h);
      await cal.evaluate(async (el) => {
        const img = new Image();
        img.src = getComputedStyle(el).getPropertyValue('--vista').split('"')[1];
        await img.decode();
      });
      await cal
        .locator('.port-cal__head')
        .screenshot({ path: 'qa-report/v1266-calendario/' + est + '-' + h + '-' + page.viewportSize().width + '.png' });
    }
  }
  expect(await page.evaluate(() => window.efectos.filter((n) => n.startsWith('cal-')))).toEqual([]);
});
