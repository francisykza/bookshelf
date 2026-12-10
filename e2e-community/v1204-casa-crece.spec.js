// 1.204 · La casa crece (docs/qa/casa-crece.md; Francisco, 4-12-2026: «Vamos con la 2», con «Toda la casa a la vista» y
// «Miniaturas acabadas»): en Decorar → «Paredes y suelo» → «Ver las obras», la escalera de tu casa con las reformas; la terracita
// (puerta de cristal en la pared de delante) y la galería (arco en la de la derecha) se hacen al momento, se decoran en su
// pestaña de Decorar y se recorren andando desde el sillón. Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
// El sillón mira hacia la pared de delante: desde él se ve la puerta de la terracita
const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 1, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
  // Colgado donde irá la puerta de la terracita: vuelve a la balda al hacer la reforma
  { uid: 6, id: 'reloj', pared: 'frente', a: 2, tono: 0 },
];
const COPIAS = { sillon: 1, estanteria: 1, escritorio: 1, ventana: 1, reloj: 1, limonero: 1, 'mesa-baja': 2, 'vitrina-miniaturas': 1 };
const ACABADA = { libreria: 'libreria-miniatura', bar: 'bar-sotano-miniatura' };

function seed({ tickets, series, reformas = 0, salas = {} }) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 10, items: JSON.parse(JSON.stringify(ITEMS)).filter((i) => !reformas || i.id !== 'reloj'), ...(reformas ? { salas } : null) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets, sin_raro: 0, obras: 1, reformas } };
  const copias = { ...COPIAS };
  for (const s of Object.keys(series)) copias[ACABADA[s]] = 1;
  mock.db.piso_inventario = { [ANA.id]: copias };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, series, piezas: Object.values(series).reduce((n, v) => n + v, 0) } };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const dir = (info) => join('qa-report', 'v1204-casa-crece', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const hoja = (page) => page.getByRole('dialog', { name: 'Las obras de tu piso' });
const suyo = (mock) => mock.db.pisos.find((p) => p.user_id === ANA.id).layout;
async function abrirObras(page) {
  await page.getByRole('button', { name: 'Decorar' }).click();
  // 1.241 · Las obras, arriba («Obras · usados/máximo»)
  await page.getByRole('button', { name: 'Ver las obras' }).click();
}
/** Pone un mueble de la pestaña Salón en lo que se decora (en su primer hueco libre). */
async function poner(page, id) {
  await page.locator('.ep-chip[data-cat="salon"]').click();
  await page.locator(`.ep-item[data-id="${id}"]`).click();
  await page.waitForTimeout(600);
}

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('la terracita: la reforma, su pestaña en Decorar y andar hasta ella', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = seed({ tickets: 1340, series: { libreria: 6 } });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await abrirObras(page);
  const h = hoja(page);
  await expect(h.getByText('La terracita').first()).toBeVisible();
  for (const t of ['La terracita, 5 × 3', '+15 casillas', '12 muebles más', 'Una puerta de cristal en la pared de delante', 'Una miniatura acabada', 'Tienes 1340 Libocoins', 'reforma 1 de 2', 'La reforma se hace al momento. Lo que cuelgue donde va el paso vuelve a tu balda.']) await expect(h.getByText(t)).toBeVisible();
  await expect(h.locator('.obp-paso')).toHaveCount(5);
  await expect(h.locator('.obp-paso[data-hecho]')).toHaveCount(1);
  await page.waitForTimeout(400);
  await shot(page, info, '01-la-reforma-de-la-terracita');
  await h.getByRole('button', { name: 'Hacer la reforma por 1000 Libocoins' }).click();
  await expect(h.getByText('¡Reforma hecha!')).toBeVisible();
  await expect(h.getByText(/La terracita ya es tuya: una puerta de cristal en la pared de delante lleva hasta ella\. Caben 12 muebles\. Lo que colgaba donde va el paso ha vuelto a tu balda \(1\)\./)).toBeVisible();
  expect(mock.db.piso_cuentas[ANA.id]).toMatchObject({ tickets: 340, reformas: 1 });
  expect(suyo(mock).salas).toEqual({ terraza: [] });
  expect(suyo(mock).items.some((i) => i.id === 'reloj')).toBe(false);
  await page.waitForTimeout(400);
  await shot(page, info, '02-reforma-hecha');

  // Decorarla: su pestaña, ya elegida
  await h.getByRole('button', { name: 'Decorar la terracita' }).click();
  await expect(hoja(page)).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Terracita' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Tu cuarto' })).toBeVisible();
  await poner(page, 'limonero');
  await poner(page, 'mesa-baja');
  await page.waitForTimeout(800);
  await shot(page, info, '03-decorando-la-terracita');
  // Vuelta al cuarto en su pestaña: lo de la terracita no se cuela en él
  await page.getByRole('tab', { name: 'Tu cuarto' }).click();
  await page.waitForTimeout(1500);
  await shot(page, info, '04-decorar-tu-cuarto');
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  await expect.poll(() => suyo(mock).salas.terraza.map((i) => i.id).sort()).toEqual(['limonero', 'mesa-baja']);
  expect(suyo(mock).items.filter((i) => i.id === 'mesa-baja' || i.id === 'limonero').map((i) => i.uid)).toEqual([2]);
  await page.waitForTimeout(1500);
  await shot(page, info, '05-desde-el-sillon');
  // Andar hasta la terracita: tocar su suelo, por la puerta
  const caja = await page.locator('canvas.plab-canvas').boundingBox();
  await page.mouse.click(caja.x + caja.width * 0.9, caja.y + caja.height * 0.5);
  await page.waitForTimeout(5000);
  await shot(page, info, '06-en-la-terracita');
  await page.locator('canvas.plab-canvas').focus();
  for (let k = 0; k < 10; k += 1) await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(600);
  await shot(page, info, '07-la-terracita-girando');
  expect(errores).toEqual([]);
});

test('la galería: con dos acabadas, tras el arco; después, la segunda obra', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = seed({ tickets: 1600, series: { libreria: 6 }, reformas: 1, salas: { terraza: [{ uid: 20, id: 'limonero', x: 0, y: 0, rot: 0, tono: 0 }] } });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await abrirObras(page);
  let h = hoja(page);
  // 1.225: la galería, de 12 × 10
  await expect(h.getByText('La galería de las miniaturas, 12 × 10')).toBeVisible();
  await expect(h.getByRole('button', { name: 'Antes: dos miniaturas acabadas' })).toBeDisabled();
  await expect(h.locator('.obp-paso[data-hecho]')).toHaveCount(2);
  await page.waitForTimeout(400);
  await shot(page, info, '08-la-galeria-pide-dos');

  // Con la segunda acabada
  mock.db.diarias[ANA.id].series = { libreria: 6, bar: 6 };
  mock.db.diarias[ANA.id].piezas = 12;
  mock.db.piso_inventario[ANA.id][ACABADA.bar] = 1;
  await h.getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  await page.reload();
  await ready3d(page);
  await abrirObras(page);
  h = hoja(page);
  await h.getByRole('button', { name: 'Hacer la reforma por 1500 Libocoins' }).click();
  await expect(h.getByText('¡Reforma hecha!')).toBeVisible();
  expect(mock.db.piso_cuentas[ANA.id]).toMatchObject({ tickets: 100, reformas: 2 });
  expect(Object.keys(suyo(mock).salas).sort()).toEqual(['galeria', 'terraza']);
  await page.waitForTimeout(400);
  await shot(page, info, '09-galeria-hecha');
  await h.getByRole('button', { name: 'Decorar la galería de las miniaturas' }).click();
  await expect(page.getByRole('tab', { name: 'Galería' })).toHaveAttribute('aria-selected', 'true');
  await poner(page, 'vitrina-miniaturas');
  await poner(page, 'mesa-baja');
  await page.waitForTimeout(800);
  await shot(page, info, '10-decorando-la-galeria');
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  await expect.poll(() => suyo(mock).salas.galeria.map((i) => i.id).sort()).toEqual(['mesa-baja', 'vitrina-miniaturas']);
  // La terracita sigue como estaba
  expect(suyo(mock).salas.terraza.map((i) => i.id)).toEqual(['limonero']);
  // Mirar a la derecha, hacia el arco, y entrar
  // (desde la 1.218, la reforma trae una pared de regalo: el albarán de Libo tapa el arco a 360 px; se deja para luego)
  const luego = page.getByRole('button', { name: 'Luego', exact: true });
  if (await luego.isVisible().catch(() => false)) await luego.click();
  await page.locator('canvas.plab-canvas').focus();
  for (let k = 0; k < 14; k += 1) await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(800);
  await shot(page, info, '11-el-arco');
  const caja = await page.locator('canvas.plab-canvas').boundingBox();
  // El suelo de la galería, entre la vitrina y el marco del arco (la vitrina, tocada, enseña tus miniaturas).
  // A 360 px de ancho el arco sale más estrecho: el hueco de suelo queda un poco más a la derecha.
  const [enX, enY] = info.project.name.includes('360') ? [0.57, 0.525] : [0.53, 0.535];
  await page.mouse.click(caja.x + caja.width * enX, caja.y + caja.height * enY);
  // 1.230: de pie, sin el botón «Volver al sillón»
  await expect.poll(() => page.evaluate(() => Boolean(window.__pisoLab().pieForTest())), { timeout: 8000 }).toBe(true);
  await page.waitForTimeout(5000);
  await shot(page, info, '12-en-la-galeria');
  // Mirar alrededor dentro de la galería
  await page.locator('canvas.plab-canvas').focus();
  for (const [n, k, tecla] of [['12b-la-galeria-a-un-lado', 9, 'ArrowRight'], ['12c-la-galeria-al-otro', 18, 'ArrowLeft']]) {
    for (let i = 0; i < k; i += 1) await page.keyboard.press(tecla);
    await page.waitForTimeout(700);
    await shot(page, info, n);
  }

  // Lo siguiente de la escalera: la segunda obra
  await page.evaluate(() => window.__pisoLab().alSillon());
  // Vuelve andando desde la galería hasta sentarse
  await expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()), { timeout: 20000 }).toBeNull();
  await abrirObras(page);
  h = hoja(page);
  await expect(h.getByText('Segunda obra')).toBeVisible();
  await expect(h.locator('.obp-paso[data-hecho]')).toHaveCount(3);
  await page.waitForTimeout(400);
  await shot(page, info, '13-despues-la-segunda-obra');
  expect(errores).toEqual([]);
});
