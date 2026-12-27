import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Seis estrellas privadas, recuerdos y vuelta a la ficha', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(9000);
  await abrirCasa(page, {
    init: () => {
      if (sessionStorage.getItem('ce-start')) return;
      sessionStorage.setItem('ce-start', '1');
      const books = ['El faro de abril', 'Jardín de invierno', 'Las horas azules', 'Violetas de sal', 'La plaza del sol', 'El último verano', 'Pendiente'].map(
        (title, i) => ({
          title,
          author: ['Alba Lago', 'Clara Sol', 'Vera Ríos', 'Luna Vidal', 'Inés Mar', 'Leo Alba', 'Ana Sol'][i],
          id: 'b' + i,
          status: i === 6 ? 'want' : 'read',
          pageCount: 240,
          currentPage: i === 6 ? 0 : 240,
          finishedAt: i === 6 ? null : '2026-0' + (i + 1) + '-12',
        }),
      );
      const constellation = {
        slots: ['b0', 'b1', 'b2', 'b3', null, null],
        notes: { b0: 'Lo terminé en el tren de vuelta a casa. Por primera vez en meses, me pasé de parada por seguir leyendo.' },
      };
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, settings: { onboardingDone: true, constellation }, books, progress: { readingLog: [] } }),
      );
    },
  });
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  for (const n of ['Menú de accesos', 'Ordenador', 'Mi diario']) await click(n);
  const entry = page.locator('.pcd-estrellas'),
    main = page.locator('dialog.ce-main'),
    detail = page.locator('dialog.ce-detail');
  const snap = async (n) => {
    await page.waitForTimeout(1150);
    await page.screenshot({ path: 'qa-report/v1300-estrellas/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await page.locator('dialog.constelacion').evaluateAll((ds) => ds.every((d) => d.scrollWidth <= d.clientWidth + 1))).toBe(true);
  };
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  await entry.scrollIntoViewIfNeeded();
  await snap('entrada');
  await entry.click();
  await expect(main).toContainText('4 de 6');
  await snap('puerto');
  await expect(main.locator('.trail')).toHaveCSS('animation-name', 'ce-draw');
  await expect(main.locator('.ce-node i span').first()).toHaveCSS('animation-name', 'ce-on');
  await expect(main.locator('.ce-panel')).toHaveCSS('animation-name', 'ce-page');
  await click('Un regreso, sin libro');
  await snap('libo');
  await click('Elegir un libro');
  await expect(detail.locator('.ce-list button')).toHaveCount(2);
  await detail.locator('input').fill('ines');
  await detail.locator('.ce-list button').click();
  const memo = detail.locator('textarea');
  await memo.fill('Después de meses sin leer, me llevé este libro de viaje. Volví con una lista de pendientes.');
  await snap('editar');
  await click('Volver');
  await click('Seguir escribiendo');
  await expect(memo).toHaveValue(/viaje/);
  await click('Guardar recuerdo');
  await expect(main).toContainText('5 de 6');
  await click('Imborrable, sin libro');
  await click('Elegir un libro');
  await detail.locator('.ce-list button').click();
  await click('Guardar recuerdo');
  await expect(main.locator('.fiesta i').first()).toHaveCSS('animation-name', 'ce-festejo');
  await page.waitForTimeout(475);
  await page.screenshot({path: 'qa-report/v1300-estrellas/app-fiesta-' + page.viewportSize().width + '.png'});
  await snap('completa');
  await expect.poll(async () => (await read()).settings.constellation.slots[5]).toBe('b5');
  await click('Ver mi lista ›');
  await snap('lista');
  await detail.locator('.ce-list button').nth(4).click();
  await click('Editar recuerdo');
  await click('Quitar de la constelación');
  await click('Quitar estrella');
  await expect(main).toContainText('5 de 6');
  await click('Elegir un libro');
  await detail.locator('.ce-list button').click();
  await expect(memo).toHaveValue(/viaje/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await click('Guardar recuerdo');
  await expect(main.locator('.fiesta i').first()).toHaveCSS('animation-name', 'none');
  await expect(main.locator('.trail')).toHaveCSS('animation-name', 'none');
  await click('Cerrar constelación');
  await entry.click();
  await click('Un regreso, encendida');
  await expect(main).toContainText('viaje');
  const data = await read();
  expect(data.progress.readingLog).toHaveLength(0);
  expect(JSON.stringify(data.books)).not.toContain('viaje');
  await click('Abrir ficha');
  await expect(page.locator('.lit-ficha')).toContainText('La plaza del sol');
});
