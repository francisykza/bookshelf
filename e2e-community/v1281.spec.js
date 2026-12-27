import { abrir } from './entrada';
import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';

test('ISBN inválido, edición repetida y segundo ejemplar voluntario', async ({ page }) => {
  test.setTimeout(80000);
  await page.route('https://www.googleapis.com/books/**', (r) =>
    r.fulfill({
      json: {
        items: [
          {
            id: 'uno',
            volumeInfo: { title: 'El faro', authors: ['Luz Valle'], pageCount: 180, industryIdentifiers: [{ type: 'ISBN_10', identifier: '0306406152' }] },
          },
        ],
      },
    }),
  );
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [{ id: 'b', title: 'El faro', author: 'Luz Valle', isbn: '0-306-40615-2', status: 'read', pageCount: 180 }],
          settings: { onboardingDone: true },
        }),
      ),
  });
  for (const name of ['Menú de accesos', 'Mi biblioteca', 'Añadir libro']) await page.getByRole('button', { name, exact: true }).first().click();
  const c = page.locator('.mar-ficha'),
    buscar = c.getByRole('searchbox');
  await buscar.fill('9780306406158');
  await expect(c.getByRole('alert')).toContainText('Revisa el ISBN');
  await buscar.fill('ISBN-13: 9780306406157');
  await expect(c.locator('.result')).toContainText('Ya está en tu biblioteca');
  await c.locator('.result').click();
  const guardar = c.getByRole('button', { name: 'Colocar en la balda' });
  await expect(guardar).toBeDisabled();
  const copia = c.getByRole('checkbox', { name: /otro ejemplar/ });
  await copia.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'qa-report/v1281/duplicado-' + page.viewportSize().width + '.png' });
  await copia.check();
  const isbn = c.getByLabel('ISBN', { exact: true });
  await isbn.fill('9780306406158');
  await expect(guardar).toBeDisabled();
  await isbn.fill('0-306-40615-2');
  await expect(copia).not.toBeChecked();
  await copia.check();
  await guardar.click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books.map((b) => b.isbn))).toContain('9780306406157');
});

test('Otro lector solo muestra los sellos publicados al abrir su perfil', async ({ page }) => {
  test.setTimeout(80000);
  const mock = await abrirCasa(page);
  const id = '22222222-2222-4222-8222-222222222222';
  mock.db.profiles.push({ user_id: id, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true });
  mock.db.pasaportes_lectores.push({ user_id: id, sellos: 9 });
  const solicitudes = [];
  page.on('request', (r) => { if (r.url().includes('/pasaportes_lectores')) solicitudes.push(r.url()); });
  await abrir(page, { type: 'reader', id });
  await expect(page.locator('.reader-profile')).toContainText('Bruno');
  if (process.env.VITE_PASAPORTE_SOCIAL === 'false') {
    await expect(page.locator('.pas-publico')).toHaveCount(0);
    expect(solicitudes).toEqual([]);
    return;
  }
  const pas = page.locator('.pas-publico');
  await pas.locator('summary').click({ timeout: 15000 });
  await expect(pas.locator('li')).toHaveText(['Zarpar', 'Mil páginas']);
  await expect(pas).toContainText('Pasaporte de Bruno');
  await pas.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'qa-report/v1281/perfil-' + page.viewportSize().width + '.png' });
  await page.goBack();
  await expect(pas).toHaveCount(0);
  mock.db.pasaportes_lectores.length = 0;
  const respuesta = page.waitForResponse((r) => r.url().includes('/pasaportes_lectores?'));
  await abrir(page, { type: 'reader', id });
  await respuesta;
  await expect(page.locator('.reader-profile')).toContainText('Bruno');
  await expect(pas).toHaveCount(0);
});
