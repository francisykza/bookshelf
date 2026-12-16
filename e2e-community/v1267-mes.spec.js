import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Tu mes en libros', async ({ page }) => {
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
        status: 'read',
        finishedAt: '2026-12-' + (11 + i) + 'T10:00:00Z',
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          books,
          settings: { onboardingDone: true },
          progress: {
            monthNotes: { '2026-12': { favorites: ['0', '1', '2'], quote: 'Este mes volví al mar sin salir de casa.' } },
            readingLog: [1, 2, 4, 7, 9, 10, 11, 14, 15, 2, 7, 9, 10, 15].map((i, j) => ({
              date: '2026-12-' + String(i).padStart(2, '0'),
              id: 'r' + j,
              bookId: String(j % 3),
              pages: [32, 20, 15, 38, 64, 39, 41, 25, 36, 55, 20, 35, 41, 12][j],
              kind: 'read',
              unit: 'pages',
              active: true,
            })),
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
    document.addEventListener('animationstart', (e) => {
      if (e.animationName.startsWith('mes-')) window.efectos.push(e.animationName + (e.target.dataset.puesto || ''));
    });
  });
  await expect(cal.locator('.port-cal__summary b')).toHaveText(['14', '473', '9']);
  await cal.locator('.port-cal__mes').click();
  const mes = page.locator('.mb');
  await expect(mes.locator('.mb-podio li')).toHaveCount(3);

  await expect(mes.locator('.mb__cifras dd')).toHaveText(['3', '14', '473', '9']);
  await expect(mes.locator('.mb__frase')).toContainText('volví al mar');
  // Si el navegador agrupa eventos en un fotograma, el orden de entrega puede ser el del DOM.
  await expect
    .poll(() => page.evaluate(() => window.efectos.slice().sort()))
    .toEqual(['mes-brillo', 'mes-escena', 'mes-podio1', 'mes-podio2', 'mes-podio3']);
  const tiempos = await mes.locator('.mb-podio li').evaluateAll((items) =>
    items.map((n) => {
      const estilo = getComputedStyle(n);
      return [n.dataset.puesto, parseFloat(estilo.animationDelay), parseFloat(estilo.animationDuration)];
    }),
  );
  expect(tiempos).toEqual([
    ['1', 0.4, 0.34],
    ['2', 0.2, 0.34],
    ['3', 0, 0.34],
  ]);
  const destello = await mes.locator('.mb-podio__destello').evaluate((n) => parseFloat(getComputedStyle(n).animationDelay));
  expect(destello).toBeGreaterThan(tiempos[0][1] + tiempos[0][2]);
  for (const h of ['dia', 'noche']) {
    await page.evaluate((h) => {
      document.documentElement.dataset.uiTheme = h;
    }, h);
    await expect(mes).toHaveAttribute('data-luz', h);
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'qa-report/v1267-mes/' + h + '-' + page.viewportSize().width + '.png' });
  }
  await page.evaluate(() => (window.efectos = []));
  await mes.getByRole('button', { name: 'Mes anterior' }).click();
  await expect(mes).toHaveAttribute('data-estacion', 'otono');
  await expect(mes.locator('.mb__vista')).toHaveCSS('background-image', /otono-noche/);
  await expect(mes.locator('.mb__cifras dd')).toHaveText(['0', '0', '0', '0']);
  await expect.poll(() => page.evaluate(() => window.efectos)).toContain('mes-escena');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => (window.efectos = []));
  await mes.getByRole('button', { name: 'Mes siguiente' }).click();
  await expect(mes).toHaveAttribute('data-estacion', 'invierno');
  await expect(mes.locator('.mb-podio li')).toHaveCount(3);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.efectos)).toEqual([]);
  await page.getByRole('button', { name: 'Volver al calendario' }).click();
  await expect(cal).toBeVisible();
});
