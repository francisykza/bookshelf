import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
async function home(page) {
  page.setDefaultTimeout(9000);
  await page.clock.setFixedTime(new Date('2026-12-27T12:00:00Z'));
  const mock = await abrirCasa(page, {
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
        JSON.stringify({
          version: 8,
          settings: {
            onboardingDone: true,
            viajes,
            viajesCerrados: [
              {
                id: 'm',
                bookId: 'b0',
                side: 'out',
                from: '2026-11-02',
                returned: '2026-11-16',
                seal: 'libo',
                who: 'Marcos',
                memory: 'Me lo devolvió con una hoja de otoño entre las páginas.',
              },
              {
                id: 'a',
                bookId: 'b0',
                side: 'out',
                from: '2026-08-03',
                returned: '2026-08-12',
                seal: 'puerto',
                memory: 'La primera vez que salió de mi biblioteca.',
              },
            ],
          },
          books,
          progress: { readingLog: [] },
        }),
      );
    },
  });
  await page.getByRole('button', { name: 'Menú de accesos' }).first().click();
  return mock;
}
const read = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
test('Recorrido privado, sello, deshacer y nombre opcional', async ({ page }) => {
  test.setTimeout(100000);
  await home(page);
  await page.route('**/rest/v1/rpc/viajeros_monedero*', (route) => route.fulfill({ json: { tickets: 12, propios: ['lua'], equipado: 'lua' } }));
  await page.getByRole('button', { name: 'Mi biblioteca', exact: true }).first().click();
  await page.locator('[data-book="b0"]').first().click();
  await page.locator('.lit-ficha').getByText('Ver préstamo', { exact: true }).click();
  const d = page.locator('dialog.viajeros303');
  const tap = (name) => d.getByText(name, { exact: true }).first().click();
  const snap = async (name) => {
    await page.waitForTimeout(800);
    expect(await d.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: 'qa-report/v1304-viaje/app-' + name + '-' + page.viewportSize().width + '.png' });
  };
  await tap('El viaje de este libro ›');
  await expect(d.getByText('23 días', { exact: true })).toBeVisible();
  await snap('historial');
  await tap('Registrar devolución ›');
  await tap('Cancelar');
  await expect(d.getByText('Recuerdos del camino')).toBeVisible();
  await tap('Registrar devolución ›');
  await d.getByRole('textbox').fill('Le gustó tanto el final que nos quedamos hablando hasta que cerró el café.');
  await expect(d.getByRole('checkbox')).not.toBeChecked();
  if (await d.getByLabel('Ver de noche').count()) await d.getByLabel('Ver de noche').click();
  await snap('regreso');
  await tap('Devolver y guardar el viaje');
  await expect(d.getByText('Deshacer')).toBeVisible();
  const first = (await read(page)).settings.viajesCerrados[0];
  expect(first).not.toHaveProperty('who');
  expect(first.seal).toBe('lua');
  expect(first.memory).toContain('café');
  await tap('Deshacer');
  await expect(d.getByText('Préstamo recuperado')).toBeVisible();
  expect((await read(page)).settings.viajesCerrados).toHaveLength(2);
  await tap('Historial de viajes ›');
  await tap('El faro de abril');
  await tap('Registrar devolución ›');
  await d.getByRole('checkbox').check();
  await tap('Devolver y guardar el viaje');
  await expect(d.getByText('Deshacer')).toBeVisible();
  expect((await read(page)).settings.viajesCerrados[0].who).toBe('Clara');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await tap('Historial de viajes ›');
  await tap('El faro de abril');
  await expect(d.getByText('Con Clara')).toBeVisible();
  await expect(d.locator('li').first()).toHaveCSS('animation-name', 'none');
  await tap('Volver');
  await expect(d.getByRole('heading', { name: 'Historial de viajes' })).toBeVisible();
});
test('Menú, amistades, seguidos y préstamos externos privados', async ({ page }) => {
  test.setTimeout(90000);
  const { db } = await home(page),
    me = db.profiles[0].user_id,
    friend = '22222222-2222-4222-8222-222222222222',
    follow = '33333333-3333-4333-8333-333333333333';
  db.amigos={};
  await page.route('**/rest/v1/rpc/viajeros_monedero*',route=>route.fulfill({json:{tickets:12,propios:[],equipado:'clasico'}}));
  db.profiles.push({ user_id: friend, alias: 'Álex', community_enabled: true }, { user_id: follow, alias: 'Vera', community_enabled: true });
  db.follows.push({ follower: me, followed: friend }, { follower: friend, followed: me }, { follower: me, followed: follow });
  const snap = async (n) => {
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'qa-report/v1304-viaje/app-' + n + '-' + page.viewportSize().width + '.png' });
  };
  const menu = page.locator('.port-menu .billete304');
  await menu.scrollIntoViewIfNeeded();
  await snap('menu');
  await menu.click();
  const d = page.locator('dialog.viajeros303');
  const tap = (name) => d.getByText(name, { exact: true }).first().click();
  await tap('＋ Nuevo préstamo');
  await d.locator('.results button').first().click();
  await tap('Amigos');
  await expect(d.getByText('Álex', { exact: true })).toBeVisible();
  await expect(d.getByText('Vera', { exact: true })).toHaveCount(0);
  await tap('Álex');
  await tap('Registrar en privado');
  await expect(d.getByText('Préstamo guardado')).toBeVisible();
  expect((await read(page)).settings.viajes.at(-1)).toMatchObject({ who: 'Álex', personId: friend, source: 'friends' });
  await d.locator('article.loan').filter({ hasText: 'Álex' }).locator('footer button').click();
  await tap('Siguiendo');
  await expect(d.getByText('Vera', { exact: true })).toBeVisible();
  await snap('personas');
  await d.getByPlaceholder('Buscar por alias').fill('ver');
  await tap('Vera');
  await tap('Guardar cambios');
  await expect(d.getByText('Préstamo guardado')).toBeVisible();
  expect((await read(page)).settings.viajes.at(-1)).toMatchObject({ who: 'Vera', personId: follow, source: 'following' });
  await d.locator('article.loan').filter({ hasText: 'Vera' }).locator('footer button').click();
  await tap('Fuera de la app');
  await d.getByPlaceholder('Nombre o biblioteca').fill('Mar');
  await tap('Guardar cambios');
  await expect(d.getByText('Préstamo guardado')).toBeVisible();
  expect((await read(page)).settings.viajes.at(-1)).toMatchObject({ who: 'Mar', personId: null });
});
