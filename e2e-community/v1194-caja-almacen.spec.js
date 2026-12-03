// 1.194 (SPEC §194) · La caja del almacén, más ligera: cada línea «n × precio = total», el albarán aparte y solo en la cuenta
// cuando se ha ganado («Guardarlo» / «Usarlo aquí»), el carrito por cuenta (el de antes, del dispositivo, se lo queda la primera
// que entra, como «De otra visita») y, solo si algo ha cambiado desde que lo metiste, «Antes de pagar, mira esto».
// Capturas en qa-report/v1194-caja-almacen/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ANA, alAlmacen, mockAlmacen } from './almacenHelpers';

const madrid = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const settled = (page) => page.waitForFunction(() => window.__almacen3d.settled());

async function shot(page, info, name) {
  const dir = join('qa-report', 'v1194-caja-almacen', info.project.name);
  mkdirSync(dir, { recursive: true });
  await page.mouse.move(0, 0);
  await page.screenshot({ path: join(dir, `${name}.png`) });
}

/** El carrito de Ana, guardado antes de entrar (por cuenta, como desde la 1.194). */
async function conCarrito(page, lineas) {
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`bookshelf:almacen-carrito:${ANA.id}`, JSON.stringify(lineas)]);
}

async function aCaja(page, alm) {
  await alm.locator('.alm-bar').getByRole('button', { name: 'Caja' }).click();
  await expect(alm.locator('.alm-card--caja')).toBeVisible();
  await settled(page);
}

test('si algo cambió desde que lo metiste, se dice antes de pagar; «Revisar» lleva al carrito', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const mock = mockAlmacen({ tickets: 1000 });
  const hace3 = madrid(Date.now() - 3 * 86400000);
  // La mesa se metió hace tres días con −20 % (16); hoy no tiene oferta (20). El sillón, hoy.
  await conCarrito(page, [
    { id: 'mesa', n: 2, desde: hace3, precio: 16, pct: 20 },
    { id: 'sillon', n: 1, desde: madrid(), precio: 20, pct: 0 },
  ]);
  const { alm } = await alAlmacen(page, mock, ANA, { reduced: false });
  await aCaja(page, alm);
  const caja = alm.locator('.alm-card--caja');
  const aviso = caja.locator('.alm-hoja__aviso');
  await expect(aviso).toContainText('Antes de pagar, mira esto');
  await expect(aviso).toContainText('Mesa: la oferta acabó; ahora cuesta 20 (lo metiste a 16).');
  await expect(aviso).toContainText(/Mesa: en el carrito desde el (lunes|martes|miércoles|jueves|viernes|sábado|domingo)\./);
  const mesa = caja.locator('.alm-hoja__linea').filter({ hasText: 'Mesa' });
  await expect(mesa).toContainText('2 × 20 = 40');
  await expect(mesa.locator('.alm-hoja__sello--acabo')).toHaveText('la oferta acabó');
  await expect(caja.locator('.alm-hoja__linea').filter({ hasText: 'Sillón' })).toContainText('1 × 20 = 20');
  await expect(caja.locator('.alm-hoja__total')).toContainText('60 Libocoins');
  await expect(caja.locator('.alm-hoja__total')).toContainText('te quedan 940 Libocoins');
  // El albarán, aparte y sin tocar la cuenta
  await expect(caja.locator('.alm-hoja__albaran')).toContainText('Es opcional');
  await expect(caja.locator('.alm-hoja__rebaja')).toHaveCount(0);
  const pagar = caja.getByRole('button', { name: 'Pagar 60 Libocoins' });
  await expect(pagar).toHaveText('Pagar 60');
  await shot(page, info, '01-caja-con-aviso');

  await caja.getByRole('button', { name: 'Revisar' }).click();
  const carrito = alm.locator('.alm-card--carrito');
  await expect(carrito.locator('.alm-hoja__linea').filter({ hasText: 'Mesa' })).toContainText(/En el carrito desde el/);
  await expect(carrito.locator('.alm-hoja__total')).toContainText('3 muebles');
  await expect(carrito.locator('.alm-hoja__total')).toContainText('60 Libocoins');
  await shot(page, info, '02-carrito');
  await carrito.getByRole('button', { name: 'Uno menos de Mesa' }).click();
  await expect(carrito.locator('.alm-hoja__total')).toContainText('40 Libocoins');
  await carrito.getByRole('button', { name: 'Ir a caja' }).click();
  await settled(page);
  await alm.locator('.alm-card--caja').getByRole('button', { name: 'Pagar 40 Libocoins' }).click();
  const recibo = alm.locator('.alm-card--caja');
  await expect(recibo).toContainText('Te lo llevamos a tu piso');
  await expect(recibo).toContainText('40 Libocoins por 2 muebles. Te quedan 960 Libocoins.');
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(960);
  expect(await page.evaluate((k) => localStorage.getItem(k), `bookshelf:almacen-carrito:${ANA.id}`)).toBeNull();
  await shot(page, info, '03-pagado');
  expect(errors).toEqual([]);
});

test('el albarán ganado entra en la cuenta con su cálculo, y se puede guardar para otra compra', async ({ page }, info) => {
  const mock = mockAlmacen({ tickets: 1000 });
  // Hoy ya sellado: 3 de 3, −10 %
  mock.db.almacen.dias = { [`${ANA.id}:${madrid()}`]: { modo: 'rapido', empezado: Date.now() - 10 * 60000, marcas: [true, true, true] } };
  await conCarrito(page, [
    { id: 'mesa', n: 2, desde: madrid(), precio: 20, pct: 0 },
    { id: 'sillon', n: 1, desde: madrid(), precio: 20, pct: 0 },
  ]);
  const { alm } = await alAlmacen(page, mock, ANA, { reduced: false });
  await aCaja(page, alm);
  const caja = alm.locator('.alm-card--caja');
  await expect(caja.locator('.alm-hoja__aviso')).toHaveCount(0);
  await expect(caja.locator('.alm-hoja__rebaja')).toContainText('Albarán sellado (−10 % de 60)');
  await expect(caja.locator('.alm-hoja__rebaja')).toContainText('−6');
  await expect(caja.locator('.alm-hoja__albaran')).toContainText('3 de 3 sellados, 10 %. Va en esta compra; solo hay uno al día.');
  await expect(caja.getByRole('button', { name: 'Pagar 54 Libocoins' })).toBeVisible();
  await shot(page, info, '04-albaran-ganado');

  await caja.getByRole('button', { name: 'Guardarlo' }).click();
  await expect(caja.locator('.alm-hoja__rebaja')).toHaveCount(0);
  await expect(caja.locator('.alm-hoja__albaran')).toContainText('Lo guardas para otra compra de hoy.');
  await expect(caja.getByRole('button', { name: 'Pagar 60 Libocoins' })).toBeVisible();
  await shot(page, info, '05-albaran-guardado');
  await caja.getByRole('button', { name: 'Usarlo aquí' }).click();
  await caja.getByRole('button', { name: 'Pagar 54 Libocoins' }).click();
  await expect(caja).toContainText('Te lo llevamos a tu piso');
  await expect(caja.locator('.alm-hoja__rebaja')).toContainText('Albarán sellado (−10 %)');
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(946);
  await shot(page, info, '06-recibo-con-albaran');
});

test('el carrito de antes (del dispositivo) pasa a la cuenta que entra, como «De otra visita»', async ({ page }, info) => {
  const mock = mockAlmacen({ tickets: 1000 });
  await page.addInitScript(() => localStorage.setItem('bookshelf:almacen-carrito', JSON.stringify([{ id: 'sillon', n: 1 }])));
  const { alm } = await alAlmacen(page, mock, ANA, { reduced: false });
  await alm.locator('.alm-bar').getByRole('button', { name: /^Carrito/ }).click();
  const carrito = alm.locator('.alm-card--carrito');
  await expect(carrito.locator('.alm-hoja__linea')).toContainText('1 × 20 = 20');
  await expect(carrito.locator('.alm-hoja__sello--antes')).toHaveText('De otra visita');
  const guardado = await page.evaluate((k) => [localStorage.getItem('bookshelf:almacen-carrito'), localStorage.getItem(k)], `bookshelf:almacen-carrito:${ANA.id}`);
  expect(guardado[0]).toBeNull();
  expect(JSON.parse(guardado[1])).toEqual([{ id: 'sillon', n: 1, desde: null, precio: null, pct: 0 }]);
  await shot(page, info, '07-carrito-de-otra-visita');
  // Vaciar
  await carrito.getByRole('button', { name: 'Vaciar' }).click();
  await expect(carrito).toContainText('Está vacío');
});
