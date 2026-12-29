import { test, expect } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { ANA } from './v190-apoyo';
test.use({ video: 'off', serviceWorkers: 'block' });
const tabla = '**/rest/v1/libraries*';
const ruta = '/e2e-community/fixtures/sincro321.html';
function nube() {
  const mock = createMockSupabase();
  mock.db.libraries.push({
    user_id: ANA.id,
    version: 6,
    updated_at: '2026-01-01T10:00:00.000Z',
    data: {
      version: 6,
      books: ['a', 'b'].map((id) => ({ id, title: 'Isla ' + id, status: 'reading', currentPage: 10, pageCount: 200, quotes: [] })),
      settings: { currentBookId: 'a' },
      progress: { readingLog: [] },
    },
  });
  return mock;
}
async function abrir(page, mock) {
  await mock.attach(page, ANA);
  await page.addInitScript((fila) => {
    if (localStorage.getItem('bookshelf:v1')) return;
    localStorage.setItem('bookshelf:v1', JSON.stringify(fila.data));
    localStorage.setItem('bookshelf:sync', JSON.stringify({ userId: fila.user_id, syncedAt: fila.updated_at, dirty: false }));
  }, mock.db.libraries[0]);
  await page.goto(ruta);
  await estado(page, 'synced');
}
const estado = (p, s) => expect(p.locator('output')).toHaveText(s, { timeout: 15000 });
const elegir = (p, id) => p.evaluate((id) => window.ensayo.actions.setSettings({ currentBookId: id }), id);
const sincronizar = (p) =>
  p.evaluate(() => {
    void window.ensayo.cloud.syncNow();
  });
const editar = (p, n) => p.evaluate((n) => window.ensayo.actions.updateBook('a', { currentPage: n }), n);
const posicion = (p) => p.evaluate(() => window.ensayo.state.books[0].currentPage);
test('Deshacer durante una subida conserva la última elección', async ({ page }) => {
  const mock = nube();
  await abrir(page, mock);
  let soltar;
  const espera = new Promise((r) => (soltar = r));
  let subidas = 0;
  await page.route(tabla, async (r) => {
    if (r.request().method() === 'PATCH' && ++subidas === 1) await espera;
    await r.fallback();
  });
  await elegir(page, 'b');
  await estado(page, 'pending');
  await sincronizar(page);
  try {
    await expect.poll(() => subidas).toBe(1);
    await elegir(page, 'a');
    await page.waitForFunction(() => window.ensayo.state.settings.currentBookId === 'a');
  } finally {
    soltar();
  }
  await expect.poll(() => subidas, { timeout: 6000 }).toBe(2);
  await estado(page, 'synced');
  expect(mock.db.libraries[0].data.settings.currentBookId).toBe('a');
});
test('Dos dispositivos, reconexión y conflicto con copia antes de elegir', async ({ page, browser, baseURL }) => {
  const mock = nube();
  const otro = await browser.newPage({ baseURL, serviceWorkers: 'block' });
  try {
    await abrir(page, mock);
    await abrir(otro, mock);
    await page.context().setOffline(true);
    await estado(page, 'offline');
    await editar(page, 30);
    await page.waitForFunction(() => window.ensayo.state.books[0].currentPage === 30);
    await page.context().setOffline(false);
    await estado(page, 'synced');
    expect(mock.db.libraries[0].data.books[0].currentPage).toBe(30);
    await sincronizar(otro);
    await expect.poll(() => posicion(otro)).toBe(30);
    await page.context().setOffline(true);
    await estado(page, 'offline');
    await editar(page, 40);
    await editar(otro, 50);
    await estado(otro, 'pending');
    await sincronizar(otro);
    await estado(otro, 'synced');
    await page.context().setOffline(false);
    await estado(page, 'conflict');
    expect(await posicion(page)).toBe(40);
    expect(mock.db.libraries[0].data.books[0].currentPage).toBe(50);
    await page.context().setOffline(true);
    await estado(page, 'conflict');
    await page.context().setOffline(false);
    await estado(page, 'conflict');
    await page.evaluate(() => window.ensayo.cloud.resolve('cloud', window.ensayo.cloud.conflict));
    await estado(page, 'synced');
    expect(await posicion(page)).toBe(50);
    await page.reload();
    await estado(page, 'synced');
    expect(await posicion(page)).toBe(50);
  } finally {
    await otro.close();
  }
});
test('La red vuelve antes que el servidor y se recupera sin otra edición', async ({ page }) => {
  const mock = nube();
  await abrir(page, mock);
  let cortes = 0;
  await page.route(tabla, async (r) => {
    if (r.request().method() === 'GET' && cortes++ === 0) return r.abort('failed');
    return r.fallback();
  });
  await page.context().setOffline(true);
  await estado(page, 'offline');
  await editar(page, 62);
  await page.waitForFunction(() => window.ensayo.state.books[0].currentPage === 62);
  await page.waitForTimeout(3300);
  await page.context().setOffline(false);
  await estado(page, 'synced');
  expect(cortes).toBeGreaterThan(1);
  expect(mock.db.libraries[0].data.books[0].currentPage).toBe(62);
});
test('Una edición durante la descarga obliga a comparar', async ({ page }) => {
  const mock = nube();
  await abrir(page, mock);
  const fila = mock.db.libraries[0];
  fila.data.books[0].currentPage = 65;
  fila.updated_at = '2026-02-01T10:00:00.000Z';
  let soltar;
  const espera = new Promise((r) => (soltar = r));
  let leyendo = false;
  await page.route(tabla, async (r) => {
    if (new URL(r.request().url()).searchParams.get('select')?.includes('data')) {
      leyendo = true;
      await espera;
    }
    return r.fallback();
  });
  await sincronizar(page);
  try {
    await expect.poll(() => leyendo).toBe(true);
    await editar(page, 77);
    await page.waitForFunction(() => window.ensayo.state.books[0].currentPage === 77);
  } finally {
    soltar();
  }
  await estado(page, 'conflict');
  expect(await posicion(page)).toBe(77);
  expect(fila.data.books[0].currentPage).toBe(65);
});

test('Si se pierde la confirmación y la cuenta ya guardó lo mismo, no duplica ni pide elegir', async ({ page }) => {
  const mock = nube();
  await abrir(page, mock);
  let escrituras = 0;
  await page.route(tabla, async (r) => {
    if (r.request().method() === 'PATCH') {
      escrituras++;
      const body = r.request().postDataJSON();
      mock.db.libraries[0].data = Object.fromEntries(Object.entries(body.data).reverse());
      mock.db.libraries[0].updated_at = '2026-04-04T09:00:00.000Z';
      return r.abort('failed');
    }
    return r.fallback();
  });
  await editar(page, 88);
  await estado(page, 'pending');
  await sincronizar(page);
  await estado(page, 'error');
  await sincronizar(page);
  await estado(page, 'synced');
  expect(escrituras).toBe(1);
  expect(await posicion(page)).toBe(88);
});
test('Volver a la ventana detecta cambios y conserva los ajustes del dispositivo', async ({ page }) => {
  const mock = nube();
  await abrir(page, mock);
  const sonido = await page.evaluate(() => window.ensayo.state.settings.sound);
  const fila = mock.db.libraries[0];
  fila.data.books[0].currentPage = 120;
  fila.data.settings.sound = !sonido;
  fila.updated_at = '2026-03-03T09:00:00.000Z';
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect.poll(() => posicion(page)).toBe(120);
  expect(await page.evaluate(() => window.ensayo.state.settings.sound)).toBe(sonido);
});

test('Salir mientras se consulta la fecha descarta la respuesta anterior', async ({ page }) => {
  const mock = nube();
  await abrir(page, mock);
  let soltar;
  const espera = new Promise((r) => (soltar = r));
  let leyendo = false;
  await page.route(tabla, async (r) => {
    leyendo = true;
    await espera;
    return r.fallback();
  });
  const fin = page.waitForResponse(tabla);
  await sincronizar(page);
  try {
    await expect.poll(() => leyendo).toBe(true);
    await page.evaluate(() => window.ensayo.cloud.signOut());
    await estado(page, 'signed-out');
  } finally {
    soltar();
  }
  await fin;
  await page.waitForTimeout(300);
  await estado(page, 'signed-out');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:sync')).userId)).toBeNull();
});
