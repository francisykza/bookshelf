import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test.use({ serviceWorkers: 'block' });
test('Álbum de reseñas', async ({ page }) => {
  await abrirCasa(page, {
    init: () => {
      const books = [
        ['El faro de abril', 'Alba Lago', 'Me quedo con la escena del faro y esa última carta que llega con la marea.', 4.25],
        ['Luna de sal', 'Luz Valle', 'La conversación en el café me hizo volver al primer capítulo.', 5],
        ['El olivo', 'Clara Ríos', 'Un verano que se acaba demasiado pronto.', 4],
      ].map(([title, author, review, rating], i) => ({
        id: String(i),
        title,
        author,
        review,
        rating,
        pageCount: 240,
        currentPage: 240,
        cover: '',
        status: 'read',
        finishedAt: '2026-12-' + (15 - i) + 'T12:00:00Z',
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, books, settings: { onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Mi diario'])
    await page.getByRole('button', { name, exact: true }).first().click({ timeout: 8000 });
  await page.getByRole('tab', { name: 'Reseñas' }).click();
  const raiz = page.locator('.pcd-cuaderno');
  await expect(raiz.locator('.pcd-entrada')).toHaveCount(3);

  const foto = async (h) => {
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'qa-report/v1262-album/' + h + '-' + page.viewportSize().width + '.png' });
    expect(await raiz.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3);
  };
  const tarjetas = raiz.locator('.pcd-entrada');
  const campo = raiz.getByRole('searchbox');
  await expect(raiz.locator('li').first()).toHaveCSS('animation-name', 'resena-aparece');
  await expect(raiz.locator('.pcd-lista>li').nth(1)).toHaveCSS('animation-delay', '0.045s');
  for (const h of ['dia', 'noche']) {
    await page.evaluate((hora) => (document.documentElement.dataset.uiTheme = hora), h);
    await expect(raiz).toHaveAttribute('data-luz', h);
    await foto(h);
  }
  await page.keyboard.press('Tab');
  await tarjetas.first().focus();
  await expect(tarjetas.first().locator('.pcd-entrada__tapa')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -4)');
  await page.evaluate(() => {
    window.filtros = 0;
    const animar = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.matches('.pcd-lista')) window.filtros++;
      return animar.apply(this, args);
    };
  });
  for (const [q, marca] of [
    ['Luna de sal', 'Luna de sal'],
    ['rios', 'Ríos'],
    ['CAFE', 'café'],
  ]) {
    await campo.fill(q);
    await expect(tarjetas).toHaveCount(1);
    await expect(raiz.locator('mark').first()).toHaveText(marca);
  }
  const filtros = await page.evaluate(() => window.filtros);
  expect(filtros).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await campo.fill('sin resultados');
  await expect(tarjetas).toHaveCount(0);
  await raiz.getByRole('button', { name: 'Quitar búsqueda' }).click();
  await expect(tarjetas).toHaveCount(3);
  await expect(raiz.locator('.pcd-lista>li').first()).toHaveCSS('animation-name', 'none');
  await campo.fill('cafe');
  await expect(raiz.locator('mark')).toHaveText('café');
  await campo.blur();
  await foto('buscar');
  expect(await page.evaluate(() => window.filtros)).toBe(filtros);
  await tarjetas.first().click();
  await expect(page.getByRole('tab', { name: 'Reseña', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.locator('.lit-ficha').getByRole('button', { name: 'Volver', exact: true }).click();
  await expect(campo).toHaveValue('cafe');
  await expect(tarjetas).toHaveCount(1);
  await page.getByRole('tab', { name: 'Notas y citas' }).click();
  await page.getByRole('tab', { name: 'Reseñas' }).click();
  await expect(campo).toHaveValue('cafe');
});
test('Lista larga, fragmento y posición de vuelta', async ({ page }) => {
  await abrirCasa(page, {
    init: () => {
      const books = Array.from({ length: 30 }, (_, i) => ({
        id: String(i),
        title: 'Una carta ' + i,
        author: 'Alba',
        review: 'Una historia '.repeat(60) + 'La última marea.',
        status: 'read',
        cover: '',
        pageCount: 230,
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, books, settings: { onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Mi diario']) await page.getByRole('button', { name, exact: true }).first().click();
  await page.getByRole('tab', { name: 'Reseñas' }).click();
  const raiz = page.locator('.pcd-cuaderno');
  const campo = raiz.getByRole('searchbox');
  await campo.fill('ultima marea');
  await expect(raiz.locator('mark')).toHaveCount(30);
  const libro = raiz.locator('.pcd-entrada').nth(18);
  await libro.scrollIntoViewIfNeeded();
  const altura = () => raiz.evaluate((el) => el.closest('.pc-win__body').scrollTop);
  const y = await altura();
  expect(y).toBeGreaterThan(100);
  await expect(libro.locator('mark')).toBeInViewport();
  await libro.click();
  await page.locator('.lit-ficha').getByRole('button', { name: 'Volver', exact: true }).click();
  await expect(campo).toHaveValue('ultima marea');
  await expect.poll(async () => Math.abs((await altura()) - y)).toBeLessThanOrEqual(2);
});
