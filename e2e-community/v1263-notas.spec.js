import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Notas y citas', async ({ page }) => {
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
        cover: '',
        status: 'reading',
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, books, settings: { onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Mi diario'])
    await page.getByRole('button', { name, exact: true }).first().click({ timeout: 8000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    window.efectos = [];
    document.addEventListener('animationstart', (e) => window.efectos.push(e.animationName));
  });
  await page.getByRole('tab', { name: 'Notas y citas' }).click();
  const raiz = page.locator('.pcd-cuaderno');
  await expect(raiz.locator('.pcd-entrada')).toHaveCount(3);
  const foto = async (h) => {
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'qa-report/v1263-notas/' + h + '-' + page.viewportSize().width + '.png' });
  };
  for (const h of ['dia', 'noche']) {
    await page.evaluate((h) => {
      document.documentElement.dataset.uiTheme = h;
    }, h);
    await expect(raiz).toHaveAttribute('data-luz', h);
    await foto(h);
  }
  await raiz.getByRole('radio', { name: /Idea/ }).click();
  await expect(raiz.locator('.pcd-entrada')).toHaveCount(1);
  const buscar = raiz.getByRole('searchbox');
  await buscar.fill('paginas');
  await expect(raiz.locator('mark')).toHaveText('páginas');
  await buscar.fill('atlas');
  await buscar.blur();
  await expect(raiz.locator('mark')).toHaveText('atlas');
  await foto('filtro');
  await raiz.locator('.pcd-entrada').click();
  await expect(raiz.locator('.pcd-editor')).toBeVisible();
  await raiz.locator('.pcd-editor__volver').click();
  await expect(buscar).toHaveValue('atlas');
  await expect(raiz.locator('.pcd-entrada')).toHaveCount(1);
  await buscar.fill('LUNA');
  await expect(raiz.locator('b mark')).toHaveText('Luna');
  await buscar.clear();
  await raiz.getByRole('radio', { name: /Todas/ }).click();
  await raiz.getByRole('button', { name: 'Nueva nota' }).click();
  await page.getByRole('textbox', { name: 'Nueva anotación' }).fill('En el barrio de los libros.');
  await page.getByRole('button', { name: 'Guardar nota' }).click();
  await expect(raiz.locator('[data-nueva]')).toContainText('En el barrio');
  await expect
    .poll(() => page.evaluate(() => window.efectos))
    .toEqual(expect.arrayContaining(['nota-hoja', 'nota-aparece', 'nota-cinta', 'nota-subrayado']));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await raiz.getByRole('radio', { name: /Idea/ }).click();
  await buscar.fill('atlas');
  await expect(raiz.locator('mark')).toBeVisible();
  expect(
    await raiz.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .map((a) => a.animationName)
        .filter((n) => /^(nota-|resena-)/.test(n)),
    ),
  ).toEqual([]);
});
