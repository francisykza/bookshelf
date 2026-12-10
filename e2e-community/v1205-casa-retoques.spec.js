// 1.205 · Los retoques de la casa (Francisco, 4-12-2026, con capturas de su móvil): las pestañas de Decorar abajo y las
// herramientas del mueble sin pisarse con nada; «A la galería» para llevar allí una miniatura; la galería, de 9 × 9 y verde
// también del lado del arco (sin la pared de tu cuarto por detrás ni lo colgado en ella); las vistas de la terracita con vida y sin
// meterse en la esquina de tu cuarto; el sillón, que dice que desde él miras tu cuarto; y la portada de Google de tu lectura,
// en la mesa (por /api/portada). Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 5, y: 2, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 5, y: 5, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 7, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
  // Colgado en la pared que comparte con la galería: desde la galería no tiene que verse
  { uid: 6, id: 'cuadro', pared: 'der', a: 6, tono: 0 },
  // Una miniatura especial en tu cuarto: «A la galería» la lleva allí
  { uid: 7, id: 'libo-bruma-miniatura', x: 9, y: 8, rot: 0, tono: 0 },
];
const COPIAS = { sillon: 1, estanteria: 1, escritorio: 1, ventana: 1, cuadro: 1, limonero: 1, 'mesa-baja': 1, 'vitrina-miniaturas': 1, 'libo-bruma-miniatura': 1, 'libreria-miniatura': 1, 'bar-sotano-miniatura': 1 };
const GOOGLE = 'https://books.google.com/books/content?id=prueba1205&printsec=frontcover&img=1&zoom=1&fife=w600-h900';
const PORTADA = readFileSync('public/icons/libotown-512.png');

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 12, items: JSON.parse(JSON.stringify(ITEMS)), salas: { terraza: [{ uid: 20, id: 'limonero', x: 0, y: 2, rot: 0, tono: 0 }], galeria: [] } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 3, reformas: 2 } };
  mock.db.piso_inventario = { [ANA.id]: { ...COPIAS } };
  // Con la casa hecha esperarían los regalos de la hucha (1.218) y de las obras (1.219), con el aviso de Libo encima: tienen sus pruebas
  mock.db.sinParedes = true;
  mock.db.sinRegalosObra = true;
  const series = { libreria: 6, bar: 6, libo: 6 };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, series, piezas: 18 } };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const dir = (info) => join('qa-report', 'v1205-casa-retoques', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const suyo = (mock) => mock.db.pisos.find((p) => p.user_id === ANA.id).layout;
const debug = (page) => page.evaluate(() => window.__pisoLab().debug());

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript((cover) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) {
      const libro = { id: 'acosf', title: 'A Court of Silver Flames', author: 'Sarah J. Maas', status: 'reading', pageCount: 750, currentPage: 200, cover, addedAt: '2026-11-20T10:00:00.000Z', quotes: [] };
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books: [libro], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
    }
  }, GOOGLE);
});

test('la casa, retocada: Decorar, la galería, las vistas y la portada', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  // Google no deja usar sus portadas en un lienzo: la de la mesa tiene que llegar por /api/portada
  const pedidas = [];
  await page.route('https://books.google.com/**', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: PORTADA }));
  await page.route('**/api/portada?**', (route) => {
    pedidas.push(new URL(route.request().url()).searchParams.get('u'));
    return route.fulfill({ status: 200, contentType: 'image/png', body: PORTADA });
  });
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await expect.poll(() => pedidas.includes(GOOGLE), { timeout: 15000 }).toBe(true);
  await page.waitForTimeout(1500);
  await shot(page, info, '01-la-portada-en-la-mesa');

  // Las vistas de la terracita, por su puerta: con vida (las fases y las nubes avanzan) y sin franja en la esquina
  await page.locator('canvas.plab-canvas').focus();
  for (let k = 0; k < 4; k += 1) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(600);
  await shot(page, info, '02-la-esquina-de-la-terracita');
  for (let k = 0; k < 4; k += 1) await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(600);
  // El suelo de la terracita, nada más pasar la puerta de cristal (casillas 1 y 2 de la pared de delante)
  let puerta = await page.evaluate(() => window.__pisoLab().screenOf([2, 12.7, 0]));
  for (let k = 0; k < 12 && !puerta.front; k += 1) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(150);
    puerta = await page.evaluate(() => window.__pisoLab().screenOf([2, 12.7, 0]));
  }
  expect(puerta.front).toBe(true);
  await page.mouse.click(puerta.x, puerta.y);
  await page.waitForTimeout(5000);
  const v0 = (await debug(page)).exterior.vista;
  await shot(page, info, '03-las-vistas-a');
  await page.waitForTimeout(1500);
  const v1 = (await debug(page)).exterior.vista;
  await shot(page, info, '04-las-vistas-b');
  expect(v1.pasos).toBeGreaterThan(v0.pasos);
  expect(v1.nubes).toBeGreaterThan(v0.nubes);
  // 1.230: sin el botón de pie; de vuelta al sillón como al tocarlo
  await page.evaluate(() => window.__pisoLab().alSillon());
  await expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()), { timeout: 20000 }).toBeNull();

  // Decorar: las pestañas, abajo (encima de la balda); el sillón dice desde dónde miras
  await page.getByRole('button', { name: 'Decorar' }).click();
  const pestanas = page.getByRole('tablist', { name: 'Qué parte de tu casa decoras' });
  await expect(pestanas).toBeVisible({ timeout: 15000 });
  // 1.241: asoman por encima del cajón de madera, como las de un archivador, y quedan sobre la balda
  const [tabs, balda] = await Promise.all([pestanas.boundingBox(), page.locator('.ep-shelf__board').boundingBox()]);
  expect(tabs.y + tabs.height).toBeLessThanOrEqual(balda.y + 2);
  await expect(page.locator('.ep-ess__card[data-rol="sillon"]')).toContainText('desde él miras tu cuarto');
  await expect(page.locator('.ep-ess__card[data-rol="sillon"]').getByRole('button', { name: 'Cambiar sillón' })).toBeVisible();
  await page.waitForTimeout(1200);
  await shot(page, info, '05-decorar-pestanas-abajo');

  // Elegir a Libo: sus herramientas, por debajo de la barra de arriba, y «A la galería»
  await page.evaluate(() => window.__edificioPiso.selectItem(7));
  const herramientas = page.getByRole('group', { name: 'Mueble elegido' });
  await expect(herramientas.getByRole('button', { name: 'A la galería' })).toBeVisible();
  const [barra, tools] = await Promise.all([page.locator('.plab-bar').boundingBox(), herramientas.boundingBox()]);
  expect(tools.y).toBeGreaterThanOrEqual(barra.y + barra.height - 1);
  await page.waitForTimeout(600);
  await shot(page, info, '06-libo-elegido');
  await herramientas.getByRole('button', { name: 'A la galería' }).click();
  await expect(page.getByRole('tab', { name: 'Galería' })).toHaveAttribute('aria-selected', 'true');
  await page.waitForTimeout(1500);
  await shot(page, info, '07-libo-en-la-galeria');
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  // 1.206 · Libo tiene su peana en la galería (galeriaMuseo.js): sale de tu cuarto y aparece sola allí, no suelta
  await expect.poll(() => suyo(mock).items.some((i) => i.id === 'libo-bruma-miniatura')).toBe(false);
  expect(suyo(mock).salas.galeria).toEqual([]);

  // La galería por dentro: verde del lado del arco y sin el cuadro de tu cuarto asomando
  await expect(page.getByRole('button', { name: 'Volver al sillón' })).toHaveCount(0, { timeout: 20000 });
  await page.locator('canvas.plab-canvas').focus();
  for (let k = 0; k < 14; k += 1) await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(800);
  await shot(page, info, '08-el-arco');
  const caja2 = await page.locator('canvas.plab-canvas').boundingBox();
  const [enX, enY] = info.project.name.includes('360') ? [0.57, 0.525] : [0.53, 0.535];
  await page.mouse.click(caja2.x + caja2.width * enX, caja2.y + caja2.height * enY);
  await expect.poll(() => page.evaluate(() => Boolean(window.__pisoLab().pieForTest())), { timeout: 8000 }).toBe(true);
  await page.waitForTimeout(5000);
  await shot(page, info, '09-en-la-galeria');
  await page.locator('canvas.plab-canvas').focus();
  for (const [n, k, tecla] of [['10-la-galeria-hacia-el-arco', 18, 'ArrowRight'], ['11-la-galeria-al-otro-lado', 18, 'ArrowLeft'], ['12-la-galeria-al-fondo', 9, 'ArrowLeft']]) {
    for (let i = 0; i < k; i += 1) await page.keyboard.press(tecla);
    await page.waitForTimeout(700);
    await shot(page, info, n);
  }
  expect(errores).toEqual([]);
});
