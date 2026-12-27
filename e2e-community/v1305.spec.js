import { test, expect } from '@playwright/test';
import { abrirCasa, ANA } from './v190-apoyo';
const other = '22222222-2222-4222-8222-222222222222';
const base = {
  id: 'c1',
  alias: 'Clara',
  titulo: 'El faro de abril',
  autor: 'Alba Lago',
  paginas: 330,
  estado: 'pendiente',
  out: false,
  vence: '2027-01-18',
  mensaje: 'Creo que te encantará el final. Cuando lo termines, lo comentamos junto al puerto.',
};
async function setup(page, out, mail = false) {
  page.setDefaultTimeout(9500);
  await page.clock.setFixedTime(new Date('2026-12-27T12:00:00Z'));
  const { db } = await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          settings: { onboardingDone: true },
          books: [{ id: 'mio', title: 'Violetas de sal', author: 'Luna Vidal', pageCount: 230, status: 'want', review: 'Privado' }],
          progress: { readingLog: [] },
        }),
      ),
  });
  db.profiles.push({ user_id: other, alias: 'Vera', community_enabled: true });
  db.follows.push({ follower: ANA.id, followed: other });
  let rows = out ? [] : [{ ...base }];
  await page.route('**/rest/v1/rpc/viajeros_monedero*', (route) => route.fulfill({ json: { tickets: 12, propios: [], equipado: 'clasico' } }));
  await page.route('**/rest/v1/rpc/viajeros_cartas*', (route) => {
    const { accion, datos } = route.request().postDataJSON();
    if (accion === 'enviar') {
      expect(Object.keys(datos).sort()).toEqual(['autor', 'ejemplar', 'mensaje', 'paginas', 'para', 'titulo', 'vence']);
      rows = [{ ...base, ...datos, out: true, alias: 'Vera' }];
    }
    if (accion === 'rechazar') rows = [];
    if (accion === 'aceptar') Object.assign(rows[0], { estado: 'activo', inicio: '2026-12-27' });
    if (accion === 'devolver') rows[0].estado = 'devolucion';
    if (accion === 'confirmar') Object.assign(rows[0], { estado: 'cerrado', fin: '2026-12-27' });
    return route.fulfill({ json: { uid: ANA.id, cartas: rows } });
  });
  await page.getByRole('button', { name: 'Menú de accesos' }).first().click();
  if (mail) {
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page
      .getByRole('button', { name: /Correo del barrio/ })
      .first()
      .click();
    await page
      .getByRole('button', { name: /Lúa · Cartas de préstamo/ })
      .first()
      .click();
  } else await page.locator('.port-menu .billete304').click();
  const d = page.locator('dialog.viajeros303');
  await expect(d).toBeVisible();
  return {
    d,
    tap: (text) => d.getByText(text, { exact: true }).first().click(),
    snap: async (n) => {
      await page.waitForTimeout(900);
      if (n !== 'biblioteca') expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      await page.screenshot({ path: 'qa-report/v1305-carta/app-' + n + '-' + page.viewportSize().width + '.png' });
    },
    sync: async (patch) => {
      Object.assign(rows[0], patch);
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    },
    read: () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1'))),
  };
}
test('Lúa entrega, acepta y retira la ficha temporal solo al confirmar', async ({ page }) => {
  test.setTimeout(90000);
  const { d, tap, snap, sync, read } = await setup(page, false);
  await tap('Lúa · Carta de préstamo');
  await snap('recibir');
  await tap('Aceptar y añadir a mi biblioteca');
  await expect(d.getByText('Un libro de visita')).toBeVisible();
  await snap('visita');
  expect((await read()).books).toHaveLength(2);
  await tap('Volver a préstamos');
  await d.getByLabel('Cerrar libros viajeros').click();
  await page.getByRole('button', { name: 'Menú de accesos' }).first().click();
  await page.getByRole('button', { name: 'Mi biblioteca', exact: true }).first().click();
  const temp = page.locator('[data-book="visita-c1"]').first();
  await expect(temp).toBeVisible();
  await snap('biblioteca');
  await temp.click();
  await page.locator('.lit-ficha').getByText('Ver préstamo', { exact: true }).click();
  await tap('Solicitar devolución');
  await expect(d.getByText('Devolución solicitada')).toBeVisible();
  expect((await read()).books).toHaveLength(2);
  await tap('Volver a préstamos');
  await sync({ estado: 'cerrado', fin: '2026-12-27' });
  await expect(d).toHaveCount(0);
  await page.getByRole('button', { name: 'Menú de accesos' }).first().click();
  await page.locator('.port-menu .billete304').click();
  await tap('Libros devueltos · 1');
  expect((await read()).books).toHaveLength(1);
  await tap('Recuperar como libro propio');
  await expect.poll(async () => (await read()).books.length).toBe(2);
});
test('Envío opcional y confirmación de entrega por el propietario', async ({ page }) => {
  test.setTimeout(90000);
  const { d, tap, snap, sync, read } = await setup(page, true);
  await tap('＋ Nuevo préstamo');
  await d.locator('.results button').first().click();
  await tap('Siguiendo');
  await tap('Vera');
  await tap('Enviar con Lúa ›');
  await d.locator('textarea').fill('Te va a encantar el último capítulo.');
  await snap('enviar');
  await tap('Enviar carta a Vera');
  await expect(d.getByText('Carta en camino')).toBeVisible();
  await tap('Volver a préstamos');
  await sync({ estado: 'devolucion', inicio: '2026-12-27' });
  await tap('¿Ya ha vuelto?');
  await snap('confirmar');
  await tap('Sí, lo he recibido');
  await expect(d.getByText('De vuelta en casa')).toBeVisible();
  expect((await read()).settings.viajesCerrados).toHaveLength(1);
  expect((await read()).books[0].review).toBe('Privado');
});

test('Bandeja de Lúa, movimiento reducido y rechazo sin alta', async ({ page }) => {
  test.setTimeout(80000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { d, tap, read } = await setup(page, false, true);
  await tap('Lúa · Carta de préstamo');
  await expect(d.locator('.abrir305')).toHaveCSS('animation-name', 'none');
  await tap('Rechazar préstamo');
  await expect(d.getByText('Invitación rechazada')).toBeVisible();
  expect((await read()).books).toHaveLength(1);
});
