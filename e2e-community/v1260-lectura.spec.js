import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
import { abrirRegistro } from './entrada';
test.use({ serviceWorkers: 'block' });
const foto = async (page, nombre) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'qa-report/v1260-lectura/' + nombre + '-' + page.viewportSize().width + '.png' });
  expect(await page.locator('.log-sheet').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3);
};
const efectos = (page) => page.evaluate(() => window.efectos);
const guardado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books.find((b) => b.id === '4').currentPage);
test.beforeEach(async ({ page }) => {
  await abrirCasa(page, {
    init: () => {
      window.efectos = [];
      document.addEventListener('animationstart', (e) => {
        if (e.animationName.startsWith('lectura-')) window.efectos.push(e.animationName);
      });
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [
            { id: '4', title: 'El faro de abril', author: 'Alba Lago', status: 'reading', pageCount: 240, currentPage: 95, cover: '' },
            {
              id: '5',
              title: 'El pequeño café de la calle de los naranjos',
              author: 'Luz Valle',
              status: 'reading',
              pageCount: 320,
              currentPage: 14,
              cover: '',
            },
          ],
          settings: { onboardingDone: true, currentBookId: '4' },
          progress: { readingLog: [], pomodoros: [], claimed: {} },
        }),
      );
    },
  });
  await abrirRegistro(page);
});
test('Luz y cambio de libro conservan el borrador, avance y destello', async ({ page }) => {
  const panel = page.locator('.panel--log');
  await panel.getByRole('button', { name: 'Sumar 25 páginas' }).click();
  const barra = panel.getByRole('progressbar');
  await expect(barra).toHaveAttribute('aria-valuenow', '50');
  await expect(barra.locator('i')).toHaveCSS('transition-duration', '0.35s');
  for (const hora of ['dia', 'noche']) {
    await page.evaluate((h) => (document.documentElement.dataset.uiTheme = h), hora);
    await expect(panel).toHaveAttribute('data-luz', hora);
    await foto(page, hora);
    await expect(panel.locator('.reading-form__save:visible')).toBeInViewport({ ratio: 1 });
  }
  const selector = panel.locator('.log-pick__trigger');
  await selector.click();
  await foto(page, 'selector');
  await panel.getByRole('option', { name: /pequeño café/ }).click();
  await expect.poll(() => efectos(page)).toContain('lectura-cubierta');
  await foto(page, 'cambio');
  await selector.click();
  await panel.getByRole('option', { name: /faro de abril/ }).click();
  await expect(barra).toHaveAttribute('aria-valuenow', '50');
  await panel.locator('.reading-form__save:visible').click();
  await expect.poll(() => efectos(page)).toContain('lectura-destello');
  await expect.poll(() => guardado(page)).toBe(120);
  expect(await efectos(page)).not.toContain('lectura-sello');
  await page.locator('.log-toast').getByRole('button', { name: 'Deshacer' }).click({ timeout: 5000 });
  await expect.poll(() => guardado(page)).toBe(95);
});
test('Completar el libro muestra el sello una vez', async ({ page }) => {
  await page.locator('.reading-form__input input:visible').fill('145');
  await expect(page.getByRole('progressbar', { name: 'Progreso tras este registro' })).toHaveAttribute('aria-valuenow', '100');
  await page.locator('.reading-form__save:visible').click();
  await expect.poll(() => efectos(page)).toContain('lectura-sello');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'qa-report/v1260-lectura/sello-' + page.viewportSize().width + '.png' });
  await expect.poll(() => guardado(page)).toBe(240);
  await expect(page.locator('.lectura-efecto')).toHaveCount(0);
  expect(await efectos(page)).toEqual(['lectura-sello']);
});
test('Sin espacio, reintento y movimiento reducido', async ({ page }) => {
  const panel = page.locator('.panel--log');
  await page.evaluate(() => {
    const guardar = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'bookshelf:v1' && !window.espacio) throw new DOMException('lleno', 'QuotaExceededError');
      return guardar.call(this, k, v);
    };
  });
  await panel.getByRole('button', { name: 'Sumar 25 páginas' }).click();
  await panel.locator('.reading-form__save:visible').click();
  await expect(panel.getByText(/No se ha podido guardar en este dispositivo/)).toBeVisible();
  expect(await efectos(page)).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(panel.locator('.pp-progress i')).toHaveCSS('transition-duration', '0s');
  await page.evaluate(() => (window.espacio = true));
  await panel.locator('.reading-form__save:visible').click();
  await expect(panel).toHaveCount(0);
  await expect.poll(() => guardado(page)).toBe(120);
  expect(await efectos(page)).toEqual([]);
});

test('Página, porcentaje y aviso antes de descartar', async ({ page }) => {
  const panel = page.locator('.panel--log');
  const modos = panel.locator('.reading-form__modes:visible');
  const campo = panel.locator('.reading-form__input input:visible');
  await modos.getByText('Voy por', { exact: true }).click();
  await campo.fill('144');
  await expect(panel.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '60');
  await modos.getByText('%', { exact: true }).click();
  await campo.fill('75');
  await expect(panel.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '75');
  await panel.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await panel.getByRole('button', { name: 'Seguir editando' }).click();
  await expect(campo).toHaveValue('75');
  expect(await guardado(page)).toBe(95);
});
