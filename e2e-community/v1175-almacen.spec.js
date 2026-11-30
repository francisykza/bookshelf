// 1.175 · El almacén tras ver la 1.174 (Francisco, 29-11-2026): «El final de las escaleras presenta errores en el almacén y
// hay dificultades para navegar por los pasillos al tocar las zonas con el dedo». El pie de las escaleras, con su rellano
// recto y los pasamanos rematados; y los toques con el dedo: el pasillo que hay detrás de una zona lleva por el pasillo, la
// zona se sigue abriendo al tocar su suelo, y tocar una pared lleva hacia ella. Capturas en qa-report/v1175-almacen/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { alAlmacen, mockAlmacen } from './almacenHelpers';

test.use({ video: 'on' });

const DIR = join('qa-report', 'v1175-almacen');
const BZ = -4.6;
const settled = (page) => page.waitForFunction(() => window.__almacen3d.settled());
const pose = (page) => page.evaluate(() => window.__almacen3d.pose());
const pantalla = (page, x, y, z) => page.evaluate(([a, b, c]) => window.__almacen3d.screenOf(a, b, c), [x, y, z]);
async function foto(page, info, name) {
  mkdirSync(DIR, { recursive: true });
  await page.screenshot({ path: join(DIR, `${name}-${info.project.name.replace('chromium-', '').replace(/x\d+$/, '')}.png`) });
}
/** Abajo, en (x, y) mirando con `yaw`. */
async function abajo(page, x, y, yaw) {
  await page.evaluate(([a, b, c, z]) => window.__almacen3d.place(a, b, c, z), [x, y, yaw, BZ]);
  await page.waitForTimeout(250);
}

test('el pie de las escaleras: rellano recto y pasamanos rematados', async ({ page }, info) => {
  test.skip(!/360x800|390x844/.test(info.project.name), '360 y 390');
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await alAlmacen(page, mockAlmacen());
  await page.evaluate(() => window.__almacen3d.enLaEscalera(13.4));
  await page.waitForTimeout(300);
  await foto(page, info, '1-casi-abajo');
  await abajo(page, 14.0, 9.0, 0.9);
  await foto(page, info, '2-pie-escaleras');
  // Desde el pasillo, de lado: el rellano entero
  await abajo(page, 12.0, 9.0, Math.PI / 2 + 0.75);
  await foto(page, info, '3-rellano');
  // Arriba, la cabeza de las escaleras con su remate
  await page.evaluate(() => window.__almacen3d.place(15.5, 23.6, Math.PI - 0.1));
  await page.waitForTimeout(300);
  await foto(page, info, '4-cabeza-arriba');
  expect(errors).toEqual([]);
});

test('con el dedo: el pasillo de detrás de una zona lleva por el pasillo, y la zona se abre tocando su suelo', async ({ page }, info) => {
  test.skip(!/360x800|390x844/.test(info.project.name), '360 y 390');
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const { alm } = await alAlmacen(page, mockAlmacen());
  // Al pie de las escaleras, mirando al pasillo central por encima de la zona de fiesta
  await abajo(page, 17.0, 9.0, -Math.PI / 2 + 0.7);
  await foto(page, info, '5-antes-del-toque');
  const lejos = await pantalla(page, 11.5, 15.5, BZ);
  await page.touchscreen.tap(lejos.x, lejos.y);
  await settled(page);
  // Antes, la caja invisible de la zona (casi 3 m) se tragaba el toque y abría «Fiesta y faena». Desde la 1.178, ese punto del
  // suelo lo tapa en la pantalla un perchero de la zona: el dedo cae en él y lleva hasta su pie (sin abrir la zona)
  await expect(alm.locator('.alm-card--ropa')).toHaveCount(0);
  const p = await pose(page);
  expect(p.x).toBeLessThan(16);
  expect(p.y).toBeGreaterThan(10);
  expect(await page.evaluate(([x, y]) => window.__almacen3d.planoForTest(-4.6).libre(x, y), [p.x, p.y])).toBe(true);
  await foto(page, info, '6-en-el-pasillo');
  // Tocar el suelo de una zona (su moqueta) sigue abriéndola. Desde la 1.178 se toca la moqueta que se ve (su borde, desde el
  // pie de las escaleras): la de más adentro la tapan los percheros, y tocar un perchero lleva hasta él
  await abajo(page, 17.0, 9.0, -Math.PI / 2 + 0.7);
  const moqueta = await pantalla(page, 13.8, 11.2, BZ);
  await page.touchscreen.tap(moqueta.x, moqueta.y);
  await expect(alm.locator('.alm-card--ropa')).toBeVisible();
  await settled(page);
  await foto(page, info, '7-zona-abierta');
  expect(errors).toEqual([]);
});

test('con el dedo: tocar una pared o lo lejos lleva hacia allí, y un dedo que tiembla sigue siendo un toque', async ({ page }, info) => {
  test.skip(!/360x800|390x844/.test(info.project.name), '360 y 390');
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await alAlmacen(page, mockAlmacen());
  // Arriba, en el cruce de delante, mirando a la pared izquierda: tocar la pared (por encima del suelo) lleva hacia ella
  await page.evaluate(() => window.__almacen3d.place(11, 20.6, -Math.PI / 2));
  await page.waitForTimeout(250);
  const pared = await pantalla(page, 0, 20.6, 2.6);
  await page.touchscreen.tap(pared.x, pared.y);
  await settled(page);
  let p = await pose(page);
  expect(p.x).toBeLessThan(6);
  // Un toque que tiembla 10 px con el dedo (antes, más de 8 px era arrastrar y no llevaba a ningún sitio)
  await page.evaluate(() => window.__almacen3d.place(11, 20.6, Math.PI));
  await page.waitForTimeout(250);
  const suelo = await pantalla(page, 11, 14, 0);
  // Un dedo de verdad (eventos táctiles de Chromium): baja, tiembla 10 px y sube
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await toque('touchStart', suelo.x, suelo.y);
  await toque('touchMove', suelo.x + 6, suelo.y + 8);
  await toque('touchEnd');
  await settled(page);
  p = await pose(page);
  expect(p.y).toBeLessThan(16);
  await foto(page, info, '8-tras-el-toque');
  expect(errors).toEqual([]);
});
