import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Hoy en mi diario', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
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
            readingLog: [14, 15].map((i) => ({ date: '2026-12-' + i, id: 'r' + i, bookId: '0', pages: 16, active: true })),
            pomodoros: [],
            claimed: {},
          },
        }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Mi diario'])
    await page.getByRole('button', { name, exact: true }).first().click({ timeout: 8000 });
  const raiz = page.locator('.pcd-cuaderno');
  await expect(raiz.locator('.pcd-today')).toBeVisible();

  const foto = async (h) => {
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'qa-report/v1265-hoy/' + h + '-' + page.viewportSize().width + '.png' });
  };
  for (const h of ['dia', 'noche']) {
    await page.evaluate((h) => {
      document.documentElement.dataset.uiTheme = h;
    }, h);
    await expect(raiz).toHaveAttribute('data-luz', h);
    await foto(h);
  }
  await expect(raiz.locator('#diary-week-title')).toContainText('2 de 7 días');
  await page.evaluate(() => {
    window.efectos = [];
    document.addEventListener('animationstart', (e) => window.efectos.push(e.animationName));
    document.addEventListener('transitionstart', (e) => {
      if (e.target.matches('.pcd-bar')) window.efectos.push(e.propertyName);
    });
  });
  const selector = raiz.locator('.pcd-picker select');
  await selector.selectOption('1');
  await expect(raiz.locator('.pcd-book__text b')).toHaveText('Luna de sal');
  await expect(raiz.locator('.pcd-reflection__text')).toContainText('atlas');
  await page.waitForTimeout(420);
  await selector.selectOption('0');
  const registrar = async (n, primera = false) => {
    await raiz.locator('.pcd-book__log').click();
    const f = raiz.locator('.reading-form');
    await f.getByRole('radio', { name: 'He leído' }).click();
    await f.locator('.reading-form__field input').first().fill('5');
    if (primera) {
      await foto('registro');
      await page.evaluate(() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function (clave, valor) {
          if (clave === 'bookshelf:v1') throw new DOMException('Prueba', 'QuotaExceededError');
          return original.call(this, clave, valor);
        };
        window.restaurar = () => {
          Storage.prototype.setItem = original;
        };
      });
      await f.locator('button[type=submit]').click();
      await expect(f).toContainText('No se ha podido guardar');
      await expect(raiz.locator('#diary-week-title')).toContainText('2 de 7 días');
      await expect(raiz.locator('.pcd-book__pos')).toContainText('Página 140 de 240');
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => window.efectos)).not.toContain('hoy-sello');
      await page.evaluate(() => {
        window.restaurar();
        window.efectos = window.efectos.filter((n) => n !== 'width');
      });
    }
    await f.locator('button[type=submit]').click();
    await expect(f).toHaveCount(0);
    await expect(raiz.locator('.pcd-book__pos')).toContainText('Página ' + n + ' de 240');
    await expect(raiz.locator('#diary-week-title')).toContainText('3 de 7 días');
    await page.waitForTimeout(550);
  };
  await registrar(145, true);
  await registrar(150);
  const efectos = await page.evaluate(() => window.efectos);
  expect(efectos.filter((x) => x === 'hoy-sello')).toHaveLength(1);
  expect(efectos.filter((x) => x === 'width')).toHaveLength(2);
  expect(efectos).toContain('hoy-cubierta');
  await raiz.locator('.pcd-date').scrollIntoViewIfNeeded();
  await foto('avance');
  await raiz.locator('.pcd-reflection__write').click();
  await raiz.locator('textarea').fill('Nuevas páginas en el puerto.');
  await raiz.getByRole('radio', { name: /Idea/ }).click();
  await raiz.getByRole('button', { name: 'Guardar nota' }).click();
  await expect(raiz.locator('.pcd-reflection__text')).toHaveText('Nuevas páginas en el puerto.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => (window.efectos = []));
  await selector.selectOption('1');
  await registrar(145);
  expect(await page.evaluate(() => window.efectos.filter((n) => n.startsWith('hoy-') || n === 'width'))).toEqual([]);
});
