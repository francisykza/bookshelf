// 1.242 · Paredes y suelos, también desde Decorar (Francisco, 10-12-2026, «A»): en «Pintura» de Paredes y de Suelos salen además
// los que están a la venta y no tienes, con su precio; al tocar uno, una hoja con «Comprar por N Libocoins» (la misma compra del
// almacén) y, comprado, se pone en tu cuarto. Los regalos de la hucha no se venden. Supabase simulado; no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { ANA } from './almacenHelpers';
import { createMockSupabase } from './mockSupabase';

const DIR = join('qa-report', 'v1242');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const layout = (mock) => mock.db.pisos.find((p) => p.user_id === ANA.id).layout;

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

function enSuPiso({ tickets = 60, paredes = {}, cuenta = {} } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({
    user_id: ANA.id,
    alias: 'Ana lectora',
    avatar_id: 'gato-lector',
    community_enabled: true,
  });
  mock.db.edificio_vecinos.push({
    user_id: ANA.id,
    edificio: 'edificio-1',
    puerta: '2B',
  });
  const room = starterRoom();
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  const inv = {};
  for (const i of room.items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.piso_cuentas = {
    [ANA.id]: { inicio_elegido: true, tickets, sin_raro: 0, ...cuenta },
  };
  mock.db.paredes = { [ANA.id]: { ...paredes } };
  // Los muebles que traen las obras (1.219) tienen su prueba: aquí, solo las paredes
  mock.db.sinRegalosObra = true;
  return mock;
}

async function alPiso(page, mock) {
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({
    timeout: 30000,
  });
}

async function aPintura(page, cat) {
  await page.getByRole('button', { name: 'Decorar', exact: true }).click();
  await expect(page.locator('.ep-canvas--3d canvas')).toHaveCount(1, { timeout: 15000 });
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, { timeout: 30000 });
  await page.getByRole('button', { name: cat, exact: true }).click();
  await page.getByRole('button', { name: 'Pintura', exact: true }).click();
}

test('comprar un revestimiento y un suelo desde Pintura: precio, falta de saldo, compra y se pone', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = enSuPiso({ tickets: 100, paredes: { rayas: 'compra' } });
  await alPiso(page, mock);
  await page.waitForTimeout(800);
  await aPintura(page, 'Paredes');
  const revest = page.getByRole('group', { name: 'Revestimiento de las paredes' });
  // Lo tuyo, sin precio; lo que se vende, con su precio; los regalos de la hucha, no
  await expect(revest.locator('.ep-swatch:visible:not(.is-venta)')).toHaveText(['Liso', 'Papel de rayas']);
  await expect(revest.locator('.ep-swatch.is-venta .ep-swatch__precio')).toHaveText(['90', '120', '150', '150']);
  await expect(revest.locator('.ep-swatch[data-revest="mapas"]')).toBeHidden();
  // Con «Objetos | Pintura», las categorías se siguen viendo todas: el interruptor va debajo, junto al nombre
  const fila = await page.locator('.ep-cats').boundingBox();
  const ultima = await page.locator('.ep-chip:visible').last().boundingBox();
  expect(ultima.x + ultima.width).toBeLessThanOrEqual(fila.x + fila.width + 0.5);
  await expect(page.locator('.ep-shelf__nombre')).toHaveText('Paredes');
  await revest.scrollIntoViewIfNeeded();
  await page.waitForTimeout(3600);
  await shot(page, info, '01-pintura-con-precios');

  // Sin bastante: la hoja lo dice y no deja pagar; nada cambia
  await revest.getByRole('button', { name: 'Ladrillo visto: comprar por 150 Libocoins' }).click();
  const hoja = page.getByRole('dialog', { name: 'Comprar ladrillo visto' });
  await expect(hoja).toBeVisible();
  await expect(hoja).toContainText('Tienes 100 Libocoins: te faltan 50.');
  await expect(hoja.getByRole('button', { name: 'Comprar por 150 Libocoins' })).toBeDisabled();
  await page.waitForTimeout(400);
  await shot(page, info, '02-te-faltan');
  await hoja.getByRole('button', { name: 'Ahora no' }).click();
  await expect(hoja).toHaveCount(0);
  expect(mock.db.paredes[ANA.id].ladrillo).toBeUndefined();

  // Con bastante: se paga una vez, se pone y queda como tuyo
  await revest.getByRole('button', { name: 'Papel de ramitos: comprar por 90 Libocoins' }).click();
  const hoja2 = page.getByRole('dialog', { name: 'Comprar papel de ramitos' });
  await expect(hoja2).toContainText('Tienes 100 Libocoins.');
  await page.waitForTimeout(400);
  await shot(page, info, '03-comprar');
  await hoja2.getByRole('button', { name: 'Comprar por 90 Libocoins' }).click();
  await expect(hoja2).toHaveCount(0);
  expect(mock.db.paredes[ANA.id].ramitos).toBe('compra');
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(10);
  await expect.poll(() => layout(mock), { timeout: 10000 }).toMatchObject({ revest: 'ramitos' });
  const ramitos = revest.locator('.ep-swatch[data-revest="ramitos"]');
  await expect(ramitos).not.toHaveClass(/is-venta/);
  await expect(ramitos).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(1500);
  await shot(page, info, '04-puesta');
  // Deshacer quita lo puesto, pero sigue siendo tuyo
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect.poll(() => layout(mock).revest ?? 'liso', { timeout: 10000 }).toBe('liso');
  await expect(ramitos).not.toHaveClass(/is-venta/);

  // Suelos: con lo que queda no llega para ninguno
  await page.getByRole('button', { name: 'Suelos', exact: true }).click();
  const suelo = page.getByRole('group', { name: 'Suelo', exact: true });
  await expect(suelo.locator('.ep-swatch.is-venta')).toHaveCount(6);
  await suelo.locator('.ep-swatch.is-venta').first().click();
  await expect(page.locator('.plab-compra-hoja')).toContainText('te faltan');
  await page.waitForTimeout(400);
  await shot(page, info, '05-suelos');
  await page.keyboard.press('Escape');
  await expect(page.locator('.plab-compra-hoja')).toHaveCount(0);
  await expect(page.locator('.ep-shelf')).toBeVisible();
  expect(errores).toEqual([]);
});

test('con un servidor de antes no se ofrece comprar nada', async ({ page }) => {
  test.setTimeout(120000);
  const mock = enSuPiso({ tickets: 500 });
  mock.db.sinParedes = true;
  await alPiso(page, mock);
  await aPintura(page, 'Paredes');
  await expect(page.locator('.ep-swatch.is-venta')).toHaveCount(0);
  await expect(page.locator('.ep-house__nota:visible')).toHaveText('Las que tienen precio se compran aquí o en el almacén del Gran Hotel, una vez y para siempre.');
});
