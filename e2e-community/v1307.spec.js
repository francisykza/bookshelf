import { test, expect } from '@playwright/test';
import { abrirCasa, ANA } from './v190-apoyo';

const carta = { id: 'c1', titulo: 'El faro de abril', autor: 'Alba Lago', alias: 'Clara', out: false, estado: 'activo', inicio: '2026-01-02' };
async function abrir(page) {
  page.setDefaultTimeout(9000);
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          settings: {
            onboardingDone: true,
            viajes: [
              { id: 'privado', bookId: 'mio', who: 'Ana', from: '2026-01-01', side: 'out', due: '' },
              { id: 'lua-a', bookId: 'otro', who: 'Vera', from: '2026-01-01', side: 'in', due: '', carta: 'a' },
            ],
          },
          books: [
            { id: 'mio', title: 'El faro de abril', author: 'Alba Lago', currentPage: 13, pageCount: 200 },
            { id: 'otro', title: 'El jardín de enero', author: 'Vera', cartaLua: 'a', review: 'Mi nota', currentPage: 23, pageCount: 100 },
          ],
          progress: { readingLog: [] },
        }),
      ),
  });
  const api = { rows: [{ ...carta }], calls: 0 };
  await page.route('**/rest/v1/rpc/viajeros_monedero*', (r) => r.fulfill({ json: { tickets: 12, propios: [], equipado: 'clasico' } }));
  await page.route('**/rest/v1/rpc/viajeros_cartas*', (r) => {
    api.calls++;
    if (api.fail) return r.fulfill({ status: 403, json: { message: 'No disponible' } });
    if (r.request().postDataJSON().accion === 'devolver') api.rows[0].estado = 'devolucion';
    return r.fulfill({ json: { uid: ANA.id, cartas: api.rows } });
  });
  const focus = async () => {
    api.calls = 0;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect.poll(() => api.calls).toBeGreaterThan(0);
    await page.waitForTimeout(400);
    expect(api.calls).toBe(1);
  };
  await focus();
  await page.getByRole('button', { name: 'Menú de accesos' }).first().click();
  await page.locator('.port-menu .billete304').click();
  const d = page.locator('dialog.viajeros303');
  await expect(d.getByText('Préstamo sin vincular')).toBeVisible();
  await page.waitForTimeout(600);
  await focus();
  const snap = async (name) => {
    await page.waitForTimeout(600);
    expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: 'qa-report/v1307-estabilidad/' + name + '-' + page.viewportSize().width + '.png' });
  };
  return { api, d, focus, snap, read: () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1'))) };
}
test('Una sola consulta y devolución sin sobrescribir el préstamo privado', async ({ page }) => {
  const { d, read, snap } = await abrir(page);
  await d.getByText('Préstamo sin vincular').click();
  await expect(d.getByText('Solicitar devolución')).toBeVisible();
  await snap('carta');
  await d.getByText('Solicitar devolución').click();
  await expect(d.getByText('Devolución solicitada')).toBeVisible();
  expect((await read()).settings.viajes[0].id).toBe('privado');
});
test('La desvinculación exige verificar otra vez y conserva lectura y notas', async ({ page }) => {
  const { d, api, read, snap } = await abrir(page);
  await d.getByText('Revisar préstamo sin carta').click();
  await snap('recuperar');
  api.fail = true;
  await d.getByText('Comprobar y desvincular').click();
  await expect(d.getByText(/No se han podido consultar/)).toBeVisible();
  expect((await read()).settings.viajes).toHaveLength(2);
  api.fail = false;
  await d.getByText(/No se han podido consultar/).click();
  await d.getByText('Comprobar y desvincular').click();
  await expect.poll(async () => (await read()).settings.viajes.length).toBe(1);
  const state = await read();
  const book = state.books.find((b) => b.id === 'otro');
  expect(book).toMatchObject({ review: 'Mi nota', currentPage: 23 });
  expect(book.cartaLua).toBeUndefined();
  expect(state.settings.cartasDesvinculadas).toHaveLength(1);
});
test('Un cierre sin ficha aparece una vez en el historial', async ({ page }) => {
  const { d, api, focus, read } = await abrir(page);
  api.rows = [{ ...carta, id: 'fin', titulo: 'La isla', estado: 'cerrado', fin: '2026-02-01' }];
  await focus();
  await focus();
  await d.getByText(/Historial de viajes/).click();
  await expect(d.getByText('La isla')).toHaveCount(1);
  await expect.poll(async () => (await read()).settings.viajesCerrados?.length).toBe(1);
});

test('Si la carta reaparece al comprobar, se conserva el vínculo', async ({ page }) => {
  const { d, api, read } = await abrir(page);
  await d.getByText('Revisar préstamo sin carta').click();
  api.rows.push({ ...carta, id: 'a', titulo: 'El jardín de enero', autor: 'Vera' });
  await d.getByText('Comprobar y desvincular').click();
  await expect(d.getByText('Revisar préstamo sin carta')).toHaveCount(0);
  await expect(d.getByText('Préstamo sin vincular')).toBeVisible();
  expect((await read()).settings.viajes.find((v) => v.bookId === 'otro').carta).toBe('a');
});
