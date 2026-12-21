import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Sagas, ruta, registro y edición', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(7500);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await abrirCasa(page, {
    init: () => {
      const titles = [
        'El faro de abril',
        'La isla de las cartas',
        'El último puerto',
        'La marea de agosto',
        'La casa de cristal',
        'El bosque dormido',
        'Las flores de enero',
        'La estación dorada',
        'La última carta',
      ];
      const customSagas = ['Las islas de sal', 'Los jardines del norte', 'Cartas de otoño'].map((name, i) => ({
        name,
        id: 's' + i,
        author: 'Alba Lago',
        custom: true,
        books: titles.slice([0, 4, 7][i], [4, 7, 9][i]).map((title, j) => ({ n: j + 1, title })),
      }));
      const books = titles
        .map((title, i) => ({
          id: String(i),
          title,
          author: 'Alba Lago',
          cover: '',
          pageCount: 248,
          currentPage: i === 1 ? 124 : 0,
          status: i === 1 ? 'reading' : [0, 4, 7, 8].includes(i) ? 'read' : 'want',
        }))
        .filter((b) => b.id !== '2');
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 6, books, settings: { onboardingDone: true, customSagas } }));
    },
  });
  const d = page.locator('dialog.sg');
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const foto = async (name) => {
    await page.waitForTimeout(1150);
    await page.screenshot({ path: 'qa-report/v1284-final/' + name + '-' + page.viewportSize().width + '.png' });
  };
  await click('Menú de accesos');
  await click('Mi biblioteca');
  await foto('acceso');
  await page.evaluate(() => {
    window.anim = [];
    document.addEventListener('animationstart', (e) => window.anim.push(e.animationName));
  });
  await click('Sagas');
  await expect(d.locator('.featured')).toContainText('La isla de las cartas');
  await foto('sagas');
  await click('Completadas');
  await expect(d.locator('.card')).toHaveCount(1);
  await click('En curso');
  await expect(d.locator('.card')).toHaveCount(2);
  await d.locator('.featured').click();
  await foto('ruta');
  await expect(d.locator('.active')).toContainText('124');
  await expect(d.locator('.missing')).toHaveCount(1);
  expect(await page.evaluate(() => window.anim)).toEqual(expect.arrayContaining(['sg-sube', 'sg-brillo', 'sg-llena']));
  await d.locator('.missing button').click();
  await expect(page.locator('.panel--card input').first()).toHaveValue('El último puerto');
  await page.keyboard.press('Escape');
  await expect(d.locator('.active')).toBeVisible();
  await d.locator('.active .cta').click();
  await expect(page.locator('.panel--log')).toContainText('La isla de las cartas');
  await foto('registro');
  await page.keyboard.press('Escape');
  await expect(d).toBeVisible();
  if (await d.locator('.route').count()) await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    window.anim = [];
  });
  await d.getByText('Crear saga', { exact: false }).click();
  await d.getByLabel('Nombre de la saga').fill('Mi ruta');
  await d.getByLabel('Título 1').fill('El faro de abril');
  await d.getByLabel('Tipo 1').selectOption({ label: 'Precuela' });
  await d.getByText('Añadir tomo', { exact: false }).click();
  await d.getByLabel('Título 2').fill('La marea de agosto');
  await foto('crear');
  await click('Guardar saga');
  await expect(d.locator('.route')).toContainText('PRECUELA');
  await expect(d.locator('.route')).toContainText('1 de 2');
  await click('Editar saga');
  await d.getByLabel('Nombre de la saga').fill('Mi nueva ruta');
  await click('Guardar saga');
  await expect(d.locator('h1')).toHaveText('Mi nueva ruta');
  await page.keyboard.press('Escape');
  await expect(d.locator('nav')).toBeVisible();
  expect(await page.evaluate(() => window.anim.filter((x) => x.startsWith('sg-')))).toEqual([]);
  await click('Cerrar sagas');
  await expect(d).toHaveCount(0);
  await click('Sagas');
  await expect(d).toContainText('Mi nueva ruta');
  await d.locator('.card').filter({ hasText: 'Mi nueva ruta' }).click();
  await click('Editar saga');
  await click('Bajar 1');
  await expect(d.getByLabel('Título 1')).toHaveValue('La marea de agosto');
  await d.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(d.locator('.row').first()).toContainText('PRECUELA');
  await click('Editar saga');
  await click('Borrar saga');
  await click('Sí, borrar saga');
  await expect(d.locator('nav')).toBeVisible();
  await expect(d).not.toContainText('Mi nueva ruta');
  await d.locator('.featured').click();
  await page.waitForTimeout(300);
  await page.goBack();
  await expect(d.locator('nav')).toBeVisible();
  await click('Cerrar sagas');
  await expect(page.locator('.plab-library__count')).toContainText('8 libros');
});
