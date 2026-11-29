// 1.176 · El Gabinete de las Miniaturas (Francisco, 29-11-2026: «una zona muy señorial que sea donde se ven los expositores y se
// puedan comprar en el almacen y puedas ver todas las miniaturas puestas»; aprobó el plan con «Sí, así»). Una sala nueva del
// almacén, pasada la puerta en arco del fondo de la placita: los tres expositores con las tres miniaturas acabadas, la vitrina
// grande del centro, el aparador y la torre a la venta, la vitrina de cristal de regalo y su sección del Directorio.
// Capturas y vídeos en qa-report/v1176-gabinete/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { alAlmacen, mockAlmacen } from './almacenHelpers';

test.use({ video: 'on' });

const DIR = join('qa-report', 'v1176-gabinete');
const settled = (page) => page.waitForFunction(() => window.__almacen3d.settled());
const pose = (page) => page.evaluate(() => window.__almacen3d.pose());
const pantalla = (page, x, y, z) => page.evaluate(([a, b, c]) => window.__almacen3d.screenOf(a, b, c), [x, y, z]);
async function foto(page, info, name) {
  mkdirSync(DIR, { recursive: true });
  await page.screenshot({ path: join(DIR, `${name}-${info.project.name.replace('chromium-', '').replace(/x\d+$/, '')}.png`) });
}
async function en(page, x, y, yaw) {
  await page.evaluate(([a, b, c]) => window.__almacen3d.place(a, b, c), [x, y, yaw]);
  await page.waitForTimeout(300);
}
/** Mirar desde (x, y) hacia (tx, ty). */
const hacia = (x, y, tx, ty) => Math.atan2(tx - x, ty - y);

test('el Gabinete: la puerta desde la placita, se entra con el dedo y se recorre', async ({ page }, info) => {
  test.skip(!/360x800|390x844/.test(info.project.name), '360 y 390');
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const { alm } = await alAlmacen(page, mockAlmacen(), undefined, { reduced: false });
  // En la placita, mirando a la pared del fondo: la puerta en arco con su cartel
  await en(page, 25.0, 17.1, Math.PI / 2);
  await expect(alm.locator('.alm-cartel', { hasText: 'Gabinete de las Miniaturas' })).not.toHaveAttribute('data-off', 'true');
  await foto(page, info, '1-puerta-desde-la-placita');
  // Un toque al suelo de dentro, por la puerta, lleva dentro
  const suelo = await pantalla(page, 31.4, 17.1, 0);
  await page.touchscreen.tap(suelo.x, suelo.y);
  await settled(page);
  const p = await pose(page);
  expect(p.x).toBeGreaterThan(29.5);
  await foto(page, info, '2-recien-entrado');
  // La vitrina grande del centro, con las tres miniaturas acabadas
  await en(page, 31.6, 14.9, hacia(31.6, 14.9, 33.3, 17.1));
  await foto(page, info, '3-vitrina-grande');
  await en(page, 30.8, 19.3, hacia(30.8, 19.3, 34.5, 15.5));
  await foto(page, info, '4-la-sala-en-diagonal');
  // Los expositores: la vitrina de cristal (de regalo), el aparador y la torre, con sus etiquetas
  await en(page, 33.3, 19.3, Math.PI);
  await expect(alm.locator('.alm-tag--precio', { hasText: 'Vitrina de miniaturas' })).not.toHaveAttribute('data-off', 'true');
  await expect(alm.locator('.alm-tag--precio', { hasText: 'Vitrina de miniaturas' })).toContainText('Regalo');
  await en(page, 33.3, 14.9, 0);
  await expect(alm.locator('.alm-tag--precio', { hasText: 'Torre de miniaturas' })).not.toHaveAttribute('data-off', 'true');
  await foto(page, info, '5-hacia-la-torre');
  await en(page, 30.8, 17.1, Math.PI / 2);
  await expect(alm.locator('.alm-tag--precio', { hasText: 'Aparador de miniaturas' })).not.toHaveAttribute('data-off', 'true');
  await foto(page, info, '6-hacia-el-aparador');
  // Y se sale por la misma puerta, de vuelta a la placita
  await en(page, 31.6, 17.1, -Math.PI / 2);
  const placita = await pantalla(page, 24.5, 17.1, 0);
  await page.touchscreen.tap(placita.x, placita.y);
  await settled(page);
  expect((await pose(page)).x).toBeLessThan(29.5);
  expect(errors).toEqual([]);
});

test('el Gabinete: el aparador y la torre se compran; la vitrina de cristal se enseña de regalo', async ({ page }, info) => {
  test.skip(!/360x800|390x844/.test(info.project.name), '360 y 390');
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const { alm } = await alAlmacen(page, mockAlmacen());
  // Tocar la vitrina de cristal: su ficha dice que no se vende
  await en(page, 33.3, 14.9, Math.PI);
  await page.waitForTimeout(200);
  const vitrina = await pantalla(page, 33.3, 13.9, 1.6);
  await page.touchscreen.tap(vitrina.x, vitrina.y);
  const ficha = alm.locator('.alm-card--ficha');
  await expect(ficha.getByRole('heading', { name: 'Vitrina de miniaturas' })).toBeVisible();
  await expect(ficha).toContainText('llega gratis con tu primera miniatura');
  await expect(ficha.getByRole('button', { name: 'Añadir al carrito' })).toBeHidden();
  await expect(ficha.locator('small').first()).toContainText('Gabinete de las Miniaturas');
  await settled(page);
  await foto(page, info, '7-ficha-vitrina-regalo');
  await ficha.getByRole('button', { name: 'Volver' }).click();
  // El Directorio: su sección, con los tres
  await alm.locator('.alm-bar').getByRole('button', { name: 'Directorio' }).click();
  const seccion = alm.locator('.alm-dir__seccion', { has: page.getByRole('heading', { name: /Gabinete de las Miniaturas/ }) });
  await expect(seccion.locator('.alm-dir__item')).toHaveCount(3);
  await expect(seccion.locator('.alm-dir__item[data-regalo]')).toContainText('Regalo');
  await seccion.scrollIntoViewIfNeeded();
  await foto(page, info, '8-directorio');
  // Desde el Directorio, al aparador: su ficha, con precio, y al carrito
  await seccion.locator('.alm-dir__item', { hasText: 'Aparador de miniaturas' }).click();
  await expect(ficha.getByRole('heading', { name: 'Aparador de miniaturas' })).toBeVisible();
  await expect(ficha.locator('.alm-precio')).toContainText('Libocoins');
  await settled(page);
  await foto(page, info, '9-ficha-aparador');
  await ficha.getByRole('button', { name: 'Añadir al carrito' }).click();
  await expect(ficha.getByRole('button', { name: /llevas 1/ })).toBeVisible();
  await ficha.getByRole('button', { name: 'Volver' }).click();
  // Y la torre, tocándola en la sala
  await en(page, 35.8, 19.3, hacia(35.8, 19.3, 33.3, 20.38));
  await settled(page);
  const torre = await pantalla(page, 33.3, 20.38, 1.6);
  await page.touchscreen.tap(torre.x, torre.y);
  await expect(ficha.getByRole('heading', { name: 'Torre de miniaturas' })).toBeVisible();
  await expect(ficha.getByRole('button', { name: 'Añadir al carrito' })).toBeVisible();
  await settled(page);
  await foto(page, info, '10-ficha-torre');
  expect(errors).toEqual([]);
});
