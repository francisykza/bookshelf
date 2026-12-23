import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Pendientes, elección, saga y vuelta de la ficha', async ({ page }) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(8500);
  await abrirCasa(page, {
    init: () => {
      const books = [
        'El faro de abril',
        'Jardín de invierno',
        'La ruta del sol',
        'Las horas azules',
        'Violetas de sal',
        'La isla de cristal',
        'El olivar',
        'La última estrella',
        'Mar de agosto',
        'La primera luz',
      ].map((title, i) => ({
        title,
        author: ['Alba Lago', 'Clara Sol', 'Lucas Mar', 'Vera Ríos', 'Luna Vidal', 'Iris Alba', 'Noa Gil', 'Leo Vega', 'Ana Gil', 'Vera Ríos'][i],
        id: 'libro' + i,
        status: i === 9 ? 'read' : 'want',
        pageCount: [218, 344, 196, 234, 184, 420, null, 247, 202, 183][i],
        favorite: i === 0,
        addedAt: '2026-05-04',
        ...(i === 9 ? { finishedAt: '2026-06-08' } : {}),
      }));
      const customSagas = [
        {
          id: 'uno',
          name: 'Los cuatro cielos',
          author: 'Vera Ríos',
          custom: true,
          books: [
            { n: 1, title: 'La primera luz' },
            { n: 2, title: 'Las horas azules' },
          ],
        },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, settings: { onboardingDone: true, customSagas }, books, progress: { readingLog: [] } }),
      );
    },
  });
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  await click('Menú de accesos');
  await click('Mi biblioteca');
  const lib = page.locator('.plab-library'),
    app = page.locator('.que-leo'),
    title = app.locator('.ql-pick h2'),
    input = lib.getByRole('searchbox');
  const photo = async (n) => {
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'qa-report/v1293-pendientes/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await page.locator('.que-leo .lt-modal__cuerpo, .plab-library').evaluateAll((nodes) => nodes.every((e) => e.scrollWidth <= e.clientWidth + 1))).toBe(
      true,
    );
  };
  const launch = () => click('¿Qué leo ahora?');
  await expect(lib.locator('.ql-launch')).toHaveCount(0);
  await lib.locator('[data-filtro="want"]').click();
  await photo('acceso');
  await launch();
  await expect(app.locator('.ql-volume')).toHaveCount(3);
  if (await app.getByRole('button', { name: 'Ver de día' }).count()) await click('Ver de día');
  await expect(app.locator('.ql-jacket').first()).toHaveCSS('animation-name', 'qlArrive');
  const side = app.locator('.ql-volume').last();
  const sideName = await side.getAttribute('aria-label');
  await side.click();
  await expect(title).toHaveText(sideName.slice(7));
  const before = await title.textContent();
  await click('Otra selección');
  expect(await title.textContent()).not.toBe(before);
  await expect(app.locator('.ql-jacket').first()).toHaveCSS('animation-name', 'qlSlide');
  await expect(app.locator('.ql-reason')).toHaveCSS('animation-name', 'qlAppear');
  for (let i = 0; i < 9 && (await title.textContent()) !== 'El faro de abril'; i++) await click('Libro siguiente');
  await expect(title).toHaveText('El faro de abril');
  await photo('dia');
  await click('Hasta 250 pág.');
  await expect(app.locator('.ql-indicator')).toContainText('6 opciones');
  await click('Ver de noche');
  await photo('breve');
  await click('Seguir saga');
  await expect(title).toHaveText('Las horas azules');
  await expect(app.locator('.ql-volume')).toHaveCount(1);
  await photo('saga');
  await click('Abrir ficha');
  await expect(page.locator('.lit-ficha')).toContainText('Las horas azules');
  await page.locator('.lit-ficha').getByRole('button', { name: 'Volver' }).click();
  await expect(lib.locator('.ql-launch')).toBeVisible();
  await input.fill('autor: lago');
  await expect(lib.locator('.lit-libro')).toHaveCount(1);
  await launch();
  await expect(title).toHaveText('El faro de abril');
  await click('Seguir saga');
  await expect(app.locator('.ql-empty')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(app).toHaveCount(0);
  await expect(input).toHaveValue('autor: lago');
  await input.fill('autor: alba');
  await expect(lib.locator('.lit-libro')).toHaveCount(2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await launch();
  await expect(app.locator('.ql-volume')).toHaveCount(2);
  await click('Libro siguiente');
  await expect(app.locator('.ql-jacket').first()).toHaveCSS('animation-name', 'none');
  await expect(app.locator('.ql-reason')).toHaveCSS('animation-name', 'none');
  await click('Volver a Pendientes');
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  expect(state.books.filter((b) => b.status === 'want')).toHaveLength(9);
  expect(state.progress.readingLog).toHaveLength(0);
});
