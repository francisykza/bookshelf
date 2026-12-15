import { abrirCasa } from './v190-apoyo';
import { test, expect } from '@playwright/test';

function inicio() {
  if (localStorage.getItem('bookshelf:v1')) return;
  localStorage.setItem(
    'bookshelf:v1',
    JSON.stringify({
      version: 6,
      books: [
        {
          id: 'uno',
          title: 'El limonero',
          author: 'Alba Lago',
          pageCount: 320,
          currentPage: 128,
          status: 'reading',
          rating: 4,
          quotes: [
            { id: 'a', text: 'La casa todavía huele a limones, aunque el árbol ya no está.', page: 128, color: 'yellow', createdAt: '2026-12-15T10:00:00Z' },
          ],
        },
      ],
      settings: { onboardingDone: true },
      progress: { readingLog: [], pomodoros: [], claimed: {} },
    }),
  );
}
async function foto(page, n) {
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'qa-report/v1257-luz/' + n + '-' + page.viewportSize().width + '.png' });
  const scroll = page.locator('.ficha-mar .book-sheet__scroll');
  expect(await scroll.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3);
}
const tab = (page, name) => page.getByRole('tab', { name, exact: true }).click();

test('La luz cambia sin perder la nota ni el avance', async ({ page }) => {
  await page.route('https://**', (route) => route.abort());
  await page.clock.install({ time: new Date('2026-12-15T17:59:00+01:00') });
  await page.addInitScript(inicio);
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir Mi biblioteca' }).first().click();
  await page.locator('.lib-shelf .mar-tela').first().click();
  const ficha = page.locator('.ficha-mar');
  const vista = page.locator('.mar-mirador .barrio-vista');
  await expect(ficha).toHaveAttribute('data-luz', 'dia');
  await expect(vista).toHaveCSS('background-image', /barrio-dia/);
  await expect(vista).toHaveCSS('background-size', '100% 100%');
  await foto(page, 'ficha-dia');
  await tab(page, 'Diario');
  await tab(page, 'Notas');
  await foto(page, 'notas-dia');
  await ficha.getByRole('button', { name: /Añadir nota/ }).click();
  const texto = page.getByLabel('Nueva anotación');
  await texto.fill('Una noche en el puerto');
  await page.clock.fastForward(61000);
  await expect(ficha).toHaveAttribute('data-luz', 'noche');
  await expect(texto).toHaveValue('Una noche en el puerto');
  await foto(page, 'nueva-nota');
  await ficha.getByRole('button', { name: 'Guardar anotación' }).click();
  await expect(ficha.locator('.journal-entry.quote')).toHaveCount(2);
  await tab(page, 'Reseña');
  await foto(page, 'resena');
  await expect(ficha.locator('.my-review-page__hint')).toHaveCSS('color', 'rgb(255, 241, 207)');
  await tab(page, 'Historial');
  await foto(page, 'historial');
  await tab(page, 'Ficha');
  await expect(vista).toHaveCSS('background-image', /ficha-255/);
  await expect(ficha.locator('.mar-avance')).toContainText('128');
  await foto(page, 'ficha-noche');
  await ficha.getByRole('button', { name: 'Registrar lectura' }).click();
  await ficha.locator('.reading-form input[inputmode]').first().fill('16');
  await foto(page, 'registro');
  await ficha.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'dia'));
  await expect(ficha).toHaveAttribute('data-luz', 'dia');
  await expect(vista).toHaveCSS('background-image', /barrio-dia/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(vista.locator('.barrio-velero')).toHaveCSS('animation-name', 'none');
});
test('Notas de noche y controles de lectura', async ({ page }) => {
  await page.route('https://**', (route) => route.abort());
  await page.addInitScript(inicio);
  await page.goto('/');
  await page.evaluate(() => (document.documentElement.dataset.uiTheme = 'noche'));
  await page.getByRole('button', { name: 'Abrir Mi biblioteca' }).first().click();
  await page.locator('.lib-shelf .mar-tela').first().click();
  const ficha = page.locator('.ficha-mar');
  await expect(ficha).toHaveAttribute('data-luz', 'noche');
  await tab(page, 'Diario');
  await tab(page, 'Notas');
  await expect(ficha.locator('.mar-pie-diario .barrio-vista')).toHaveCSS('background-image', /ficha-255/);
  await foto(page, 'notas-noche');
  await tab(page, 'Ficha');
  await ficha.getByText('Detalles de la edición', { exact: true }).first().click();
  await ficha.locator('.book-sheet__scroll').evaluate((el) => (el.scrollTop = 500));
  await foto(page, 'edicion');
  await expect(ficha.locator('.sheet-field span').first()).toHaveCSS('color', 'rgb(255, 241, 207)');
  await expect(ficha.locator('.mar-pie-diario .barrio-vista')).toHaveCSS('background-size', '100% 100%');
  await tab(page, 'Lectores');
  await foto(page, 'lectores');
});

test('El selector de noche del piso se aplica a la ficha y al diario', async ({ page }) => {
  await page.route('https://**', (route) => route.abort());
  await abrirCasa(page, { init: inicio });
  const menu = page.getByRole('button', { name: 'Menú de accesos' });
  await menu.click();
  await page.getByRole('button', { name: 'Ver de noche' }).click({ timeout: 5000 });
  await expect(page.locator('html')).toHaveAttribute('data-ui-theme', 'noche');
  await menu.click();
  await page.getByRole('button', { name: 'Mi biblioteca', exact: true }).first().click();
  await page.locator('.lit-libro[data-book="uno"]').first().click();
  const ficha = page.locator('.ficha-mar');
  await expect(ficha).toHaveAttribute('data-luz', 'noche');
  await foto(page, 'piso');
  await tab(page, 'Diario');
  await tab(page, 'Notas');
  await foto(page, 'piso-notas');
  await tab(page, 'Ficha');
  await ficha.getByRole('button', { name: 'Registrar lectura' }).click();
  const form = ficha.locator('.reading-form');
  await form.getByRole('radio', { name: /Páginas leídas|He leído/ }).click();
  await form.locator('input[inputmode]').first().fill('16');
  await foto(page, 'piso-registro');
  await ficha.getByRole('button', { name: 'Guardar lectura' }).click();
  await expect(ficha.locator('.mar-avance')).toContainText('144');
  await foto(page, 'piso-guardado');
  await ficha.getByRole('button', { name: 'Deshacer' }).click();
  await expect(ficha.locator('.mar-avance')).toContainText('128');
});
