import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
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
          quotes: [{ id: 'a', text: 'La casa todavía huele a limones, aunque el árbol ya no está.', page: 128, color: 'yellow' }],
        },
      ],
      settings: { onboardingDone: true },
      progress: { readingLog: [], pomodoros: [], claimed: {} },
    }),
  );
}
async function foto(page, n) {
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'qa-report/v1255-ficha/' + n + '-' + page.viewportSize().width + '.png' });
  const scroll = page.locator('.ficha-mar .book-sheet__scroll');
  expect(await scroll.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3);
}
const tab = (page, name) => page.getByRole('tab', { name, exact: true }).click();
const click = (page, name) => page.locator('.ficha-mar').getByRole('button', { name, exact: true }).first().click({ timeout: 4500 });
for (const piso of [true, false])
  test((piso ? 'Piso' : 'Biblioteca') + ' · ficha, registro y diario', async ({ page }) => {
    await page.route('https://**', (route) => route.abort());
    if (piso) {
      await abrirCasa(page, { init: inicio });
      await page.getByRole('button', { name: 'Menú de accesos' }).click();
      await page.getByRole('button', { name: 'Mi biblioteca', exact: true }).first().click();
      await page.locator('.lit-libro[data-book="uno"]').first().click({ timeout: 6500 });
    } else {
      await page.addInitScript(inicio);
      await page.goto('/');
      await page.getByRole('button', { name: 'Abrir Mi biblioteca' }).first().click();
      await page.locator('.lib-shelf .mar-tela').first().click();
    }
    const n = piso ? 'piso' : 'libro';
    await expect(page.locator('.mar-obra')).toBeVisible();
    await foto(page, n);
    await click(page, 'Registrar lectura');
    const form = page.locator('.ficha-mar .reading-form');
    await foto(page, n + '-formulario');
    await form.getByRole('radio', { name: /Páginas leídas|He leído/ }).click({ timeout: 4000 });
    await form.locator('input[inputmode]').first().fill('16');
    const tiempo = form.locator('input[type=number][placeholder*="Minutos"]');
    await tiempo.fill('-1');
    await expect(form.locator('button[type=submit]')).toBeDisabled();
    await tiempo.fill('25');
    await page.locator('.book-sheet__scroll').evaluate((el) => (el.scrollTop = 0));
    await foto(page, n + '-registro');
    await click(page, 'Guardar lectura');
    await expect(page.locator('.mar-avance')).toContainText('144');
    await foto(page, n + '-guardado');
    if (piso) {
      await click(page, 'Deshacer');
      await expect(page.locator('.mar-avance')).toContainText('128');
    }
    await tab(page, 'Diario');
    await tab(page, 'Notas');
    await foto(page, n + '-notas');
    await tab(page, 'Historial');
    if (!piso) await expect(page.locator('.journal-entry--session')).toContainText('25 min');
    await foto(page, n + '-historial');
    await tab(page, 'Notas');
    await click(page, '+ Añadir nota');
    await page.getByLabel('Nueva anotación').fill('Volver a leer la carta de Inés.');
    await page.getByLabel('Página de referencia').fill('86');
    await tab(page, 'Ficha');
    await tab(page, 'Diario');
    await expect(page.getByLabel('Nueva anotación')).toHaveValue('Volver a leer la carta de Inés.');
    await click(page, 'Guardar anotación');
    await expect(page.locator('.journal-entry.quote')).toHaveCount(2);
    await foto(page, n + '-diario');
    await tab(page, 'Ficha');
    await click(page, 'Marcar como favorito');
    await click(page, 'Valorar con 5 estrellas');
    await expect(page.locator('.mar-corazon')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books[0].rating)).toBe(5);
    if (!piso) {
      await page.reload();
      await expect(page.locator('.mar-obra')).toBeVisible();
      await expect(page.locator('.mar-avance')).toContainText('144');
      await tab(page, 'Diario');
      await tab(page, 'Historial');
      await expect(page.locator('.journal-entry--session')).toContainText('25 min');
      await tab(page, 'Notas');
      await expect(page.locator('.journal-entry.quote')).toHaveCount(2);
    }
  });
