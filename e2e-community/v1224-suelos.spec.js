// 1.224 · Los suelos nuevos (Francisco, 8-12-2026: «suelos nuevos para acompañar las paredes nuevas que hicimos»; aprobó el dibujo
// con «Sí, sigue»). Se compran una vez en el muestrario del almacén, junto a las paredes, y traen sus tonos; en Decorar, en Paredes
// y suelo, solo salen los que tienes y su tono se elige debajo. Supabase simulado y cuentas de prueba. Emulación: no equivale a un
// móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { ANA, alAlmacen, mockAlmacen } from './almacenHelpers';
import { createMockSupabase } from './mockSupabase';

const DIR = join('qa-report', 'v1224-suelos');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const layout = (mock) => mock.db.pisos.find((p) => p.user_id === ANA.id).layout;

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

function enSuPiso({ tickets = 60, paredes = {} } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  const room = starterRoom();
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  const inv = {};
  for (const i of room.items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets, sin_raro: 0 } };
  mock.db.paredes = { [ANA.id]: { ...paredes } };
  mock.db.sinRegalosObra = true;
  return mock;
}

test('el muestrario del almacén vende también suelos, con sus tonos, y se pagan una vez', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = mockAlmacen({ tickets: 200 });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  mock.db.paredes = {};
  const { alm } = await alAlmacen(page, mock);
  // El atril y, a su lado contra el muro, el mueblecito con las muestras de suelo
  await page.evaluate(() => window.__almacen3d.place(14.9, 15.3, Math.atan2(-1.15, -1.54)));
  await page.waitForFunction(() => window.__almacen3d.settled());
  await page.waitForTimeout(400);
  await shot(page, info, '01-el-atril');
  await alm.locator('.alm-tag--sitio', { hasText: 'Muestrario de paredes y suelos' }).click();
  const card = alm.locator('.alm-card--muestrario');
  await expect(card.getByRole('heading', { name: 'Muestrario de paredes y suelos' })).toBeVisible({ timeout: 10000 });
  const suelos = card.getByRole('region', { name: 'Suelos' });
  await expect(suelos.locator('.alm-muestrario__item')).toHaveCount(6);
  await expect(suelos.locator('.alm-muestrario__item')).toContainText([
    'Tablas encaladas',
    'Tarima de nogal',
    'Barro hexagonal',
    'Parquet en espiga',
    'Terrazo',
    'Mosaico hidráulico',
  ]);
  await expect(suelos.getByRole('button', { name: /Parquet en espiga/ })).toContainText('roble claro, miel, nogal');
  await expect(card).toContainText('los suelos con todos sus tonos');
  await suelos.scrollIntoViewIfNeeded();
  await shot(page, info, '02-los-suelos');

  // Se paga una vez; lo que no llega, no se paga
  await suelos.getByRole('button', { name: /Mosaico hidráulico/ }).click();
  await card.getByRole('button', { name: 'Comprar por 150 Libocoins' }).click();
  await expect(card).toContainText('¡Mosaico hidráulico, ya es tuyo!');
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(50);
  await suelos.getByRole('button', { name: /Parquet en espiga/ }).click();
  await expect(card).toContainText('te faltan 70');
  await expect(card.getByRole('button', { name: 'Comprar por 120 Libocoins' })).toBeDisabled();
  await suelos.getByRole('button', { name: /Tablas encaladas/ }).click();
  await expect(card).toContainText('te faltan 10');
  await expect(card.getByRole('button', { name: 'Comprar por 60 Libocoins' })).toBeDisabled();
  await shot(page, info, '03-elegido');
  // El mosaico, ya tuyo
  await expect(suelos.getByRole('button', { name: /Mosaico hidráulico/ })).toBeDisabled();
  await expect(suelos.getByRole('button', { name: /Mosaico hidráulico/ })).toContainText('Ya es tuyo');
  expect(mock.db.paredes[ANA.id]).toEqual({ hidraulico: 'compra' });
  await shot(page, info, '04-comprado');
  expect(errores).toEqual([]);
});

test('en Decorar solo salen los tuyos, y el suelo se guarda con su tono', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = enSuPiso({ paredes: { espiga: 'compra', hidraulico: 'compra', ladrillo: 'compra' } });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.getByRole('button', { name: 'Decorar', exact: true }).click();
  await expect(page.locator('.ep-canvas--3d canvas')).toHaveCount(1, { timeout: 15000 });
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, { timeout: 30000 });
  await page.getByRole('button', { name: 'Suelos', exact: true }).click();
  await page.getByRole('button', { name: 'Pintura', exact: true }).click();
  const suelo = page.getByRole('group', { name: 'Suelo', exact: true });
  const tonos = page.getByRole('group', { name: 'Tono del suelo' });
  // Los tres de siempre y los dos comprados; los demás, no
  await expect(suelo.locator('.ep-swatch:visible:not(.is-venta)')).toHaveText(['Tablas de madera', 'Baldosa en damero', 'Barro cocido', 'Parquet en espiga', 'Mosaico hidráulico']);
  // Un suelo de siempre no tiene tonos
  await expect(tonos).toBeHidden();
  await expect(page.locator('.ep-house__nota:visible')).toHaveText('Los que tienen precio se compran aquí o en el almacén del Gran Hotel, una vez y para siempre.');
  await shot(page, info, '11-decorar');

  await suelo.getByRole('button', { name: 'Parquet en espiga' }).click();
  await expect(tonos).toBeVisible();
  await expect(tonos.locator('.ep-swatch:visible')).toHaveText(['Roble claro', 'Miel', 'Nogal']);
  await expect(tonos.getByRole('button', { name: 'Roble claro' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => layout(mock).suelo, { timeout: 10000 }).toBe('espiga');
  expect(layout(mock).sueloTono).toBeUndefined();
  await page.waitForTimeout(1800);
  await shot(page, info, '12-espiga');

  await tonos.getByRole('button', { name: 'Nogal' }).click();
  await expect(tonos.getByRole('button', { name: 'Nogal' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => layout(mock), { timeout: 10000 }).toMatchObject({ suelo: 'espiga', sueloTono: 2 });
  await page.waitForTimeout(1800);
  await shot(page, info, '13-espiga-nogal');

  // Otro suelo nuevo empieza en su primer tono; volver a uno de siempre quita el tono
  await suelo.getByRole('button', { name: 'Mosaico hidráulico' }).click();
  await expect(tonos.locator('.ep-swatch:visible')).toHaveText(['Azul y crema', 'Verde y terracota', 'Negro y granate']);
  await tonos.getByRole('button', { name: 'Verde y terracota' }).click();
  await expect.poll(() => layout(mock), { timeout: 10000 }).toMatchObject({ suelo: 'hidraulico', sueloTono: 1 });
  await page.waitForTimeout(1800);
  await shot(page, info, '14-hidraulico-verde');
  await suelo.getByRole('button', { name: 'Barro cocido' }).click();
  await expect.poll(() => layout(mock).suelo, { timeout: 10000 }).toBe('barro');
  expect(layout(mock).sueloTono).toBeUndefined();
  await expect(tonos).toBeHidden();

  // Otra vez el parquet, ahora en miel
  await suelo.getByRole('button', { name: 'Parquet en espiga' }).click();
  await tonos.getByRole('button', { name: 'Miel' }).click();
  await expect.poll(() => layout(mock), { timeout: 10000 }).toMatchObject({ suelo: 'espiga', sueloTono: 1 });
  // Al recargar se vuelve a Decorar, con el suelo y su tono de antes
  await page.reload();
  await expect(page.locator('.ep-canvas--3d canvas')).toHaveCount(1, { timeout: 30000 });
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, { timeout: 30000 });
  await page.getByRole('button', { name: 'Suelos', exact: true }).click();
  await page.getByRole('button', { name: 'Pintura', exact: true }).click();
  await expect(suelo.getByRole('button', { name: 'Parquet en espiga' })).toHaveAttribute('aria-pressed', 'true');
  await expect(tonos.getByRole('button', { name: 'Miel' })).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(2500);
  await shot(page, info, '15-tu-piso');
  expect(layout(mock)).toMatchObject({ suelo: 'espiga', sueloTono: 1 });
  expect(errores).toEqual([]);
});
