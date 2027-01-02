import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
import { abrirRegistro } from './entrada';
test.use({ serviceWorkers: 'block' });
const texto = 'Me quedo con la escena del faro y esa última carta que llega con la marea.';
const efectos = (page) => page.evaluate(() => window.efectos);
const datos = (page) =>
  page.evaluate(() => {
    const b = JSON.parse(localStorage.getItem('bookshelf:v1')).books.find((b) => b.id === '4');
    return [b.status, b.rating || 0, b.review || ''];
  });
async function foto(page, nombre) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'qa-report/v1261-resena/' + nombre + '-' + page.viewportSize().width + '.png' });
  const ficha = page.locator('.review-sheet');
  expect(await ficha.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3);
  await expect(ficha.getByText('Guardar reseña')).toBeInViewport({ ratio: 1 });
}
async function terminar(page, reduce = false) {
  if (reduce) await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrirCasa(page, {
    init: () => {
      window.efectos = [];
      document.addEventListener('animationstart', (e) => {
        if (e.animationName.startsWith('resena-')) window.efectos.push(e.animationName);
      });
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [{ id: '4', title: 'El faro de abril', author: 'Alba Lago', status: 'reading', pageCount: 240, currentPage: 95, cover: '' }],
          settings: { onboardingDone: true, currentBookId: '4' },
          progress: { readingLog: [], pomodoros: [], claimed: {} },
        }),
      );
    },
  });
  await abrirRegistro(page);
  await page.locator('.reading-form__input input:visible').fill('145');
  await page.locator('.reading-form__save:visible').click();
  const ficha = page.locator('.review-sheet');
  await expect(ficha).toBeVisible();
  await expect(page.locator('.lectura-efecto')).toHaveCount(0);
  return ficha;
}
test('Portada, estrellas, cambio de luz y tinta tras guardar', async ({ page }) => {
  const ficha = await terminar(page);
  expect(await efectos(page)).toContain('resena-cubierta');
  await foto(page, 'inicial');
  await ficha.getByLabel('Valorar con 4 estrellas').click();
  await expect.poll(() => efectos(page)).toContain('resena-estrella');
  await ficha.locator('textarea').fill(texto);
  await ficha.locator('textarea').blur();
  for (const h of ['dia', 'noche']) {
    await page.evaluate((hora) => (document.documentElement.dataset.uiTheme = hora), h);
    await expect(ficha).toHaveAttribute('data-luz', h);
    await foto(page, h);
    await expect(ficha.locator('textarea')).toHaveValue(texto);
  }
  await ficha.getByLabel('Sumar un cuarto de estrella').click();
  await expect(ficha.getByRole('slider')).toHaveValue('4.25');
  await foto(page, 'cuarto');
  await ficha.getByText('Guardar reseña').click();
  await expect.poll(() => efectos(page)).toContain('resena-tinta');
  await expect.poll(() => datos(page)).toEqual(['read', 4.25, texto]);
  await expect(page.locator('.resena-tinta')).toHaveCount(0);
});
test('Ahora no conserva el libro terminado y omite la tinta', async ({ page }) => {
  const ficha = await terminar(page);
  await ficha.getByLabel('Valorar con 3 estrellas').click();
  await ficha.locator('textarea').fill('Borrador');
  await ficha.getByText('Ahora no').click();
  await expect(ficha).toHaveCount(0);
  expect(await datos(page)).toEqual(['read', 0, '']);
  expect(await efectos(page)).not.toContain('resena-tinta');
});
test('Sin espacio y reintento con movimiento reducido', async ({ page }) => {
  const ficha = await terminar(page, true);
  await ficha.getByLabel('Valorar con 5 estrellas').click();
  await ficha.locator('textarea').fill(texto);
  await page.evaluate(() => {
    const guardar = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'bookshelf:v1' && !window.espacio) throw new DOMException('lleno', 'QuotaExceededError');
      return guardar.call(this, k, v);
    };
  });
  await ficha.getByText('Guardar reseña').click();
  await expect(ficha.getByRole('alert')).toBeVisible();
  await expect(ficha.locator('textarea')).toHaveValue(texto);
  expect(await efectos(page)).toEqual([]);
  await page.evaluate(() => (window.espacio = true));
  await ficha.getByText('Guardar reseña').click();
  await expect(ficha).toHaveCount(0);
  await expect.poll(() => datos(page)).toEqual(['read', 5, texto]);
  expect(await efectos(page)).toEqual([]);
});

test('Mi última página solo tras confirmar la reseña', async ({ page }) => {
  const ficha = await terminar(page);
  await ficha.getByLabel('Ver Mi última página al guardar').check();
  await ficha.locator('textarea').fill(texto);
  await ficha.getByText('Guardar reseña').click();
  const resumen = page.locator('dialog.ultima301');
  await expect(resumen).toContainText('El faro de abril');
  await expect(resumen.locator('blockquote')).toHaveCount(0);
  await expect.poll(() => datos(page)).toEqual(['read', 0, texto]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await resumen.locator('.up-puerto').click();
  await resumen.getByRole('button', { name: 'Zarpar' }).click();
  await expect(resumen).toContainText('En el puerto');
  await resumen.getByRole('button', { name: 'Volver' }).click();
  await expect.poll(() => datos(page)).toEqual(['read', 0, texto]);
  await resumen.locator('.up-star').click();
  await expect(page.locator('.ce-main')).toContainText('Elegir El faro de abril');
  await page.getByText('Elegir El faro de abril', { exact: true }).click();
  await expect(page.locator('.ce-detail textarea')).toBeVisible();
});
