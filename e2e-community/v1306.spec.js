import { test, expect } from '@playwright/test';
import { abrirCasa, ANA } from './v190-apoyo';
async function setup(page, out = false) {
  page.setDefaultTimeout(9000);
  await page.clock.setFixedTime(new Date('2026-01-12T12:00:00Z'));
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          settings: { onboardingDone: true },
          books: [
            {
              id: 'mio',
              title: 'El faro de abril',
              author: 'Alba Lago',
              pageCount: 330,
              currentPage: 180,
              status: 'reading',
              readingPlan: { start: 180, day: '2026-01-12', unit: 'pages', end: '2026-01-17', days: Array(7).fill(true) },
            },
          ],
          progress: { readingLog: [] },
        }),
      ),
  });
  const c = {
    id: 'c1',
    alias: out ? 'Vera' : 'Clara',
    titulo: 'El faro de abril',
    autor: 'Alba Lago',
    paginas: 330,
    estado: 'activo',
    inicio: '2026-01-02',
    out,
    ejemplar: out ? 'mio' : null,
    vence: '2026-01-18',
    revision: 1,
    prorroga: out ? 'pedida' : null,
    dias: out ? 7 : null,
    turno: out ? 't1' : null,
  };
  await page.route('**/rest/v1/rpc/viajeros_monedero*', (r) => r.fulfill({ json: { tickets: 12, propios: [], equipado: 'clasico' } }));
  await page.route('**/rest/v1/rpc/viajeros_cartas*', (r) => {
    const { accion, datos } = r.request().postDataJSON();
    if (accion !== 'lista') expect(datos.revision).toBe(c.revision);
    if (accion === 'pedir_plazo') {
      expect(Object.keys(datos).sort()).toEqual(['dias', 'revision', 'turno']);
      Object.assign(c, { revision: 2, turno: 't1', dias: datos.dias, prorroga: 'pedida' });
    }
    if (accion === 'leer_plazo') Object.assign(c, { revision: 4, prorroga: null, turno: null, dias: null });
    if (accion === 'ampliar') Object.assign(c, { revision: 2, prorroga: 'aceptada', vence: '2026-01-25' });
    return r.fulfill({ json: { uid: ANA.id, cartas: [c] } });
  });
  await page.getByRole('button', { name: 'Menú de accesos' }).first().click();
  await page.locator('.port-menu .billete304').click();
  const d = page.locator('dialog.viajeros303');
  return {
    d,
    tap: (text) => d.getByText(text, { exact: true }).first().click(),
    read: () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1'))),
    snap: async (n) => {
      await page.waitForTimeout(900);
      expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      await page.screenshot({ path: 'qa-report/v1306-dias/app-' + n + '-' + page.viewportSize().width + '.png' });
    },
    accept: async () => {
      Object.assign(c, { revision: 3, turno: 't1', dias: 7, prorroga: 'aceptada', vence: '2026-01-25' });
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    },
  };
}
test('Prórroga con comparación privada y actualización voluntaria', async ({ page }) => {
  test.setTimeout(80000);
  const { d, tap, snap, read, accept } = await setup(page);
  await d.getByRole('button', { name: /Me han prestado · 1/ }).click();
  await tap('Ver préstamo ›');
  await tap('Pedir más tiempo con Lúa');
  await d.locator('.elegir306 button').last().click();
  await expect(d.locator('.comparar306')).toContainText('8 pág.');
  await d.locator('.elegir306 button').nth(1).click();
  await expect(d.locator('.plazo306')).toContainText('Hasta la página 192 · 58,2 %');
  await snap('ritmo');
  await d.getByRole('button', { name: /Pedir hasta/ }).click();
  await tap('Volver a préstamos');
  expect((await read()).settings.viajes[0].due).toBe('2026-01-18');
  await accept();
  await tap('Lúa · Respuesta a tu petición');
  await expect(d.locator('.semana306 span')).toHaveCount(7);
  await snap('plan');
  expect((await read()).books[0].readingPlan.end).toBe('2026-01-17');
  expect((await read()).settings.viajes[0].due).toBe('2026-01-25');
  await tap('Actualizar Mi semana');
  await expect(d.getByText('Mi semana actualizada')).toBeVisible();
  expect((await read()).books[0].readingPlan.end).toBe('2026-01-24');
});
test('Decisión del propietario sin información de lectura', async ({ page }) => {
  test.setTimeout(75000);
  const { d, tap, snap, read } = await setup(page, true);
  await tap('Lúa · Petición de prórroga');
  await expect(d.locator('.plazo306')).not.toContainText('180');
  await snap('peticion');
  await d.getByRole('button', { name: /Aceptar hasta/ }).click();
  await expect(d.getByText('Prórroga aceptada')).toBeVisible();
  await expect.poll(async () => (await read()).settings.viajes[0].due).toBe('2026-01-25');
});
test('Conservar plan y movimiento reducido', async ({ page }) => {
  test.setTimeout(75000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { d, tap, accept, read } = await setup(page);
  await expect(d.getByRole('button', { name: /Me han prestado · 1/ })).toBeVisible();
  await accept();
  await tap('Lúa · Respuesta a tu petición');
  await expect(d.locator('.semana306 span').first()).toHaveCSS('animation-name', 'none');
  await tap('Conservar mi plan actual');
  await expect(d.getByText('Plan de lectura sin cambios')).toBeVisible();
  expect((await read()).books[0].readingPlan.end).toBe('2026-01-17');
});
