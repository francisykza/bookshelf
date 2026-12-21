import { test, expect } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { abrirCasa, ANA, SALA } from './v190-apoyo';
test('Protege la biblioteca y compara sesiones y cartas sin mostrar su contenido', async ({ page }) => {
  test.setTimeout(100000);
  await abrirCasa(page, {
    init: () => {
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [{ id: 'uno', title: 'El jardín secreto', pageCount: 300, currentPage: 74, status: 'reading' }],
          settings: { onboardingDone: true },
          progress: {
            readingLog: [
              {
                id: 's',
                date: '2026-03-12',
                bookId: 'uno',
                mode: 'added',
                kind: 'read',
                from: 64,
                to: 74,
                total: 300,
                delta: 10,
                pages: 10,
                unit: 'pages',
                active: true,
              },
            ],
            pomodoros: [],
            claimed: {},
          },
        }),
      );
    },
  });
  const boton = (name) => page.getByRole('button', { name, exact: true }).first();
  for (const n of ['Menú de accesos', 'Ajustes']) await boton(n).click();
  const local = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  const inicial = await local();
  const importar = (d) =>
    page
      .locator('.account input[type=file]')
      .setInputFiles({ name: 'mi-biblioteca.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) });
  const foto = async (n, el) => {
    await el.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'qa-report/v1278-copias/' + n + '-' + page.viewportSize().width + '.png' });
  };
  await importar({ ...inicial, progress: {} });
  const aviso = page.getByText(/Falta el historial de lectura/);
  await expect(aviso).toBeVisible();
  await foto('bloqueo', aviso);
  await expect(boton('Confirmar restauración')).toHaveCount(0);
  const otra = structuredClone(inicial);
  otra.books[0].currentPage = 84;
  otra.progress.readingLog[0].date = '2026-03-15';
  otra.progress.futureLetters = [{ id: 'c', texto: 'Mensaje privado', libro: 'El jardín secreto', fecha: '2026-03-01', entrega: '2027-03-01' }];
  await importar(otra);
  const panel = page.locator('.account-conflict').filter({ hasText: 'Restaurar biblioteca' });
  await expect(panel).toContainText('sesiones distintas');
  await expect(panel).toContainText('Cartas al futuro');
  await expect(panel).not.toContainText('Mensaje privado');
  await foto('comparar', panel);
  await panel.getByText('Cancelar').click();
  expect((await local()).books).toEqual(inicial.books);
  await importar({ ...inicial, books: [], progress: { readingLog: [] } });
  await expect(panel).toContainText('sin libros');
  await expect(panel).toContainText('Se quitará');
  await foto('vacia', panel);
  await panel.getByText('Cancelar').click();
  await importar(otra);
  await boton('Confirmar restauración').click();
  await expect.poll(async () => (await local()).books[0].currentPage).toBe(84);
  await expect(page.getByText('Historial de copias (1)')).toBeVisible();
});

test('Una biblioteca remota incompleta no sustituye los datos locales', async ({ page }) => {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
  mock.db.libraries.push({ user_id: ANA.id, data: { version: 6, books: [], settings: {}, progress: {} }, updated_at: '2026-12-14T10:00:00.000Z' });
  await page.addInitScript(() => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    localStorage.setItem(
      'bookshelf:v1',
      JSON.stringify({ version: 6, books: [{ id: 'uno', title: 'El faro' }], settings: { onboardingDone: true }, progress: { readingLog: [] } }),
    );
  });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  for (const name of ['Menú de accesos', 'Ajustes']) await page.getByRole('button', { name, exact: true }).first().click();
  await expect(page.getByText(/Falta el historial de lectura/).first()).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books[0].title)).toBe('El faro');
  expect(mock.db.libraries[0].data.books).toEqual([]);
});
