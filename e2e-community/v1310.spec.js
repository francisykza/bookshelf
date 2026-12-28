import { test, expect } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { ANA, SALA } from './v190-apoyo';

const guardado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
const boton = (page, name) => page.getByRole('button', { name, exact: true }).first();
async function abrir(page) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
  const actual = {
    version: 6,
    books: [{ id: 'uno', title: 'El jardín secreto', pageCount: 300, currentPage: 84, status: 'reading', quotes: [] }],
    settings: { onboardingDone: true, sound: false, sfx: false },
    progress: { readingLog: [], pomodoros: [], claimed: {} },
  };
  const datos = {
    ...actual,
    books: [
      { ...actual.books[0], currentPage: 70 },
      {
        id: 'a',
        title: 'El faro de abril',
        author: 'Alba Lago',
        status: 'reading',
        currentPage: 195,
        pageCount: 330,
        quotes: Array.from({ length: 6 }, (_, i) => ({ id: 'c' + i, text: 'Cita privada ' + i })),
      },
      { id: 'b', title: 'Las horas azules', author: 'Vera Ríos', status: 'reading', pageCount: 280, currentPage: 84, quotes: [{ text: 'Otra cita', id: 'q' }] },
      { id: 'visita-1', title: 'Temporal', cartaLua: '1' },
    ],
  };
  mock.db.libraries.push({ user_id: ANA.id, data: datos, updated_at: '2026-12-23T10:00:00.000Z' });
  await page.addInitScript((data) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    localStorage.setItem('bookshelf:v1', JSON.stringify(data));
  }, actual);
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  for (const name of ['Menú de accesos', 'Ajustes', 'Revisar las opciones ›']) await boton(page, name).click({ timeout: 12000 });
  await page.locator('.bn-pick').first().click();
  await boton(page, 'Usar la versión local').click();
  await page.getByText('Historial de copias (1)').click();
  await boton(page, 'Recuperar un libro').click();
  await expect(page.locator('.rl-card')).toHaveCount(2);
  await expect(page.locator('.rl-pane')).not.toContainText('Cita privada');
  return mock;
}
async function foto(page, n) {
  await page.waitForTimeout(1100);
  expect(await page.locator('.rl-pane').evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  await page.screenshot({ path: 'qa-report/v1310-app/' + n + '-' + page.viewportSize().width + '.png' });
}
test('Recupera solo el libro elegido, conserva los avances y verifica la copia anterior', async ({ page }) => {
  const mock = await abrir(page);
  const antes = await guardado(page);
  await foto(page, 'lista');
  await page.locator('.rl-card').first().click();
  await boton(page, 'Volver sin cambios').click();
  expect((await guardado(page)).books).toEqual(antes.books);
  await page.locator('.rl-card').first().click();
  await expect(page.locator('.rl-review .bn-cover')).toHaveCSS('animation-name', 'rl-lift');
  await foto(page, 'revision');
  await boton(page, 'Recuperar este libro').click();
  await expect(page.locator('.rl-done')).toContainText('Libro recuperado');
  await foto(page, 'recuperado');
  const actual = await guardado(page);
  expect(actual.books.map((b) => b.id)).toEqual(['uno', 'a']);
  expect(actual.books[0]).toEqual(antes.books[0]);
  expect(actual.books[1].quotes).toHaveLength(6);
  expect(actual.books[1].currentPage).toBe(195);
  expect(actual.progress).toEqual(antes.progress);
  await boton(page, 'Volver al historial').click();
  await expect(page.getByText('Historial de copias (2)')).toBeVisible();
  await expect.poll(() => mock.db.libraries[0].data.books.length, { timeout: 15000 }).toBe(2);
  await boton(page, 'Recuperar un libro').click();
  await expect(page.locator('.rl-pane')).toContainText('No hay libros');
});
test('Bloqueo sin copia y movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  await page.locator('.rl-card').last().click();
  await expect(page.locator('.rl-review .bn-cover')).toHaveCSS('animation-name', 'none');
  await page.evaluate(() => {
    const abrir = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (n, ...args) {
      if (n === 'libotown-copias') throw new Error('Bloqueado');
      return abrir.call(this, n, ...args);
    };
  });
  await boton(page, 'Recuperar este libro').click();
  await expect(page.getByText(/No pudimos verificar/)).toBeVisible();
  expect((await guardado(page)).books).toHaveLength(1);
});
