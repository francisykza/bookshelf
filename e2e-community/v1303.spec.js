import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
async function home(page) {
  page.setDefaultTimeout(9000);
  await page.clock.setFixedTime(new Date('2026-12-27T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = ['El faro de abril', 'Jardín de invierno', 'Las horas azules', 'Violetas de sal'].map((title, i) => ({
        id: 'b' + i,
        title,
        author: ['Alba Lago', 'Clara Sol', 'Vera Ríos', 'Luna Vidal'][i],
        status: i === 2 ? 'reading' : 'want',
        currentPage: i === 2 ? 108 : 0,
        pageCount: 248,
      }));
      const viajes = [
        { id: 'uno', bookId: 'b0', who: 'Clara', from: '2026-12-13', due: '2026-12-28', side: 'out' },
        { id: 'dos', bookId: 'b1', who: 'Marcos', from: '2026-12-20', due: '', side: 'out' },
        { id: 'tres', bookId: 'b2', who: 'Biblioteca del Puerto', from: '2026-12-16', due: '2027-01-03', side: 'in' },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, settings: { onboardingDone: true, viajes }, books, progress: { readingLog: [] } }),
      );
    },
  });
  await page.getByRole('button', { name: 'Menú de accesos' }).first().click();
}
const read = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
test('Viajeros, plan, tienda, devolución y deshacer', async ({ page }) => {
  test.setTimeout(110000);
  await home(page);
  let cash = 85,
    equipped = 'clasico',
    charges = 0;
  await page.route('**/rest/v1/rpc/viajeros_monedero*', (route) => {
    const { sello, esperado } = route.request().postDataJSON();
    if (sello === 'lua' && esperado === 40) {
      charges++;
      cash -= 40;
      equipped = sello;
    }
    return route.fulfill({ json: { tickets: cash, propios: charges ? ['lua'] : [], equipado: equipped } });
  });
  await page.getByRole('button', { name: 'Mi biblioteca', exact: true }).first().click();
  const d = page.locator('dialog.viajeros303');
  const click = (name) => d.getByRole('button', { name, exact: true }).first().click();
  const snap = async (n) => {
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'qa-report/v1303-prestamos/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await d.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  await page.getByRole('button', { name: 'Préstamos' }).first().click();
  await expect(d).toContainText('Vuelve mañana');
  if (await d.locator('.night').count()) await click('Ver de día');
  await click('Me han prestado · 1');
  await snap('libo');
  await d.locator('.libo.banner').click();
  await expect(d).toContainText('128');
  await snap('plan');
  await click('Añadir a Mi semana');
  await expect(d).toContainText('Plan añadido');
  expect((await read(page)).books[2].readingPlan.end).toBe('2027-01-02');
  await click('Ver de noche');
  await click('✦ Sellos de Lúa');
  await expect(d).toContainText('Saldo · 85');
  await snap('tienda');
  await click('Gran Hotel dorado');
  await expect(d.getByText('Faltan 15 Libocoins')).toBeDisabled();
  await click('Puerto nocturno');
  await expect(d.locator('.post .puerto i')).toHaveCSS('animation-name', 'vj-light');
  await click('Libo lector');
  await click('Comprar por 60 Libocoins');
  await click('Cancelar compra');
  await click('Lúa');
  await click('Comprar por 40 Libocoins');
  expect(charges).toBe(0);
  await click('Confirmar compra · 40 Libocoins');
  await expect(d).toContainText('Equipado');
  expect(charges).toBe(1);
  await click('Volver a mis préstamos');
  await click('He prestado · 2');
  await snap('lua');
  await expect(d.locator('.loan .cover').first()).toHaveCSS('animation-name', 'vj-book');
  await expect(d.locator('.loan .seal').first()).toHaveCSS('animation-name', 'vj-stamp');
  expect(await d.locator('.lua.banner').evaluate((el) => getComputedStyle(el, '::before').animationName)).toBe('vj-lua');
  await d.locator('.lua.banner').click();
  await click('Marcar como devuelto');
  await d.getByText('Devolver sin guardar historial', { exact: true }).click();
  await expect(d).toContainText('Devuelto');
  await expect(d.locator('.regreso .cover')).toHaveCSS('animation-name', 'vj-return');
  expect((await read(page)).settings.viajes).toHaveLength(2);
  await click('Deshacer');
  await expect(d).toContainText('recuperado');
  await click('＋ Nuevo préstamo');
  await d.locator('.results button').first().click();
  await d.getByPlaceholder('Nombre o biblioteca').fill('Lucía');
  await click('Guardar préstamo');
  await expect(d).toContainText('Lucía');
  expect((await read(page)).settings.viajes).toHaveLength(4);
  expect(charges).toBe(1);
});
test('Lúa abre los avisos sin tienda y la ficha funciona sin conexión al monedero', async ({ page }) => {
  test.setTimeout(90000);
  await home(page);
  await page.route('**/rest/v1/rpc/viajeros_monedero*', (route) => route.fulfill({ status: 404, json: { code: 'PGRST202' } }));
  await page
    .getByRole('button', { name: /Correo del barrio/ })
    .first()
    .click();
  await page
    .getByRole('button', { name: /Lúa · Devoluciones/ })
    .first()
    .click();
  const d = page.locator('dialog.viajeros303');
  await expect(d).toContainText('Vuelve mañana');
  await d.locator('.shop').click();
  await expect(d).toContainText('Tienda sin conexión');
  await d.getByText('Volver a mis préstamos').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(d.locator('.cover').first()).toHaveCSS('animation-name', 'none');
  await d.locator('.lua.banner').click();
  await d.getByPlaceholder('Nombre o biblioteca').fill('Marta');
  await d.getByText('Guardar cambios').click();
  await expect(d).toContainText('Marta');
  await d.locator('.lua.banner').click();
  await d.getByText('Marcar como devuelto').click();
  await d.getByText('Devolver sin guardar historial', { exact: true }).click();
  await d.getByText('Deshacer').click();
  await expect(d).toContainText('Marta');
});

test('La ficha conserva el préstamo privado y no permite duplicarlo', async ({ page }) => {
  test.setTimeout(80000);
  await home(page);
  await page.route('**/rest/v1/rpc/viajeros_monedero*', (route) => route.fulfill({ json: { tickets: 12, propios: [], equipado: 'clasico' } }));
  await page.getByRole('button', { name: 'Mi biblioteca', exact: true }).first().click();
  await page.locator('[data-book="b0"]').first().click();
  await page.locator('.lit-ficha').getByText('Ver préstamo', { exact: true }).click();
  const d = page.locator('dialog.viajeros303');
  await expect(d.getByPlaceholder('Nombre o biblioteca')).toHaveValue('Clara');
  await d.getByText('Cancelar').click();
  await d.locator('.shop').click();
  await expect(d.getByText('Faltan 28 Libocoins')).toBeDisabled();
  await d.getByText('Volver a mis préstamos').click();
  await d.getByText('＋ Nuevo préstamo').click();
  await expect(d.locator('.results button')).toHaveCount(1);
  await expect(d.locator('.results')).not.toContainText('El faro de abril');
  await d.getByPlaceholder('Nombre o biblioteca').fill('Nora');
  await page.keyboard.press('Escape');
  await expect(d).toContainText('Descartar cambios');
  await d.getByText('Descartar cambios').click();
  expect((await read(page)).settings.viajes).toHaveLength(3);
});
