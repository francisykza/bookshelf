import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Editor de notas', async ({ page }) => {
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
  await page.getByRole('tab', { name: 'Notas y citas' }).click();
  const raiz = page.locator('.pcd-cuaderno');
  await expect(raiz.locator('.pcd-entrada')).toHaveCount(3);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    window.efectos = [];
    document.addEventListener('animationstart', (e) => window.efectos.push(e.animationName));
  });
  const presentar = async (h) => {
    await page.evaluate((h) => {
      document.documentElement.dataset.uiTheme = h;
    }, h);
    await expect(raiz).toHaveAttribute('data-luz', h);
  };
  const foto = async (h) => {
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'qa-report/v1264-editor/' + h + '-' + page.viewportSize().width + '.png' });
  };
  await raiz.locator('.pcd-nueva').click();
  await presentar('dia');
  await raiz.locator('textarea').fill('Me quedo con la imagen del faro. A veces basta una ventana encendida para encontrar el camino a casa.');
  await raiz.locator('input[type=number]').fill('82');
  await raiz.getByRole('radio', { name: /Emoción/ }).click();
  await raiz.getByRole('radio', { name: /Idea/ }).click();
  await raiz.locator('.pcd-editor__volver').scrollIntoViewIfNeeded();
  await foto('dia');
  await raiz.locator('.pcd-editor__volver').click();
  await raiz.locator('.pcd-entrada').first().click();
  await presentar('noche');
  await expect(raiz.locator('.link-btn--danger')).toHaveCSS('color', 'rgb(255, 173, 162)');
  await foto('noche');
  const sello = raiz.locator('.nota-sello');
  await expect(sello).toHaveCount(0);
  const texto = raiz.locator('textarea');
  await texto.fill('Una ventana en el puerto.');
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'bookshelf:v1') throw new DOMException('Prueba', 'QuotaExceededError');
      return original.call(this, k, v);
    };
    window.restaurar = () => {
      Storage.prototype.setItem = original;
    };
  });
  await raiz.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(raiz.getByRole('alert')).toContainText('Tu texto sigue aquí');
  await expect(texto).toHaveValue('Una ventana en el puerto.');
  await expect(sello).toHaveCount(0);
  await page.evaluate(() => window.restaurar());
  await raiz.getByRole('button', { name: 'Reintentar' }).click();
  await expect(sello).toBeVisible();
  await foto('sello');
  await expect(raiz.locator('.pcd-entrada', { hasText: 'Una ventana en el puerto.' })).toHaveCount(1);
  expect(await page.evaluate(() => window.efectos)).toEqual(expect.arrayContaining(['editor-hoja', 'editor-cinta', 'editor-sello']));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => (window.efectos = []));
  await raiz.locator('.pcd-nueva').click();
  await expect(texto).toHaveValue(/^Me quedo/);
  await expect(raiz.locator('input[type=number]')).toHaveValue('82');
  await expect(raiz.getByRole('radio', { name: /Idea/ })).toHaveAttribute('aria-checked', 'true');
  await raiz.getByRole('button', { name: 'Personalizar colores' }).click();
  await raiz.locator('.meanings-editor input').first().fill('Recuerdos');
  await raiz.locator('.meanings-editor button[type=submit]').click();
  await raiz.getByRole('radio', { name: 'Recuerdos' }).click();
  await raiz.getByRole('button', { name: 'Guardar nota' }).click();
  await expect(sello).toBeVisible();
  await expect(raiz.locator('.pcd-entrada', { hasText: 'Me quedo' })).toContainText('Recuerdos');
  await expect(sello).toHaveCount(0);
  expect(await page.evaluate(() => window.efectos.filter((n) => n.startsWith('editor-')))).toEqual([]);
});
