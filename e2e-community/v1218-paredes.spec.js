// 1.218 · Las paredes (Francisco, 7-12-2026: «Sí, las paredes», «En el almacén»; aprobó el dibujo con «Sí, sigue»). Se compran
// en el muestrario del almacén (un atril con el libro de muestras, junto al muro); en Decorar, en Paredes y suelo, solo salen las
// que tienes; y la hucha regala una a mitad de cada paso, que llega envuelta junto a la puerta y se abre a mano. Supabase
// simulado y cuentas de prueba. Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { OBRAS } from '../src/features/edificio/room.js';
import { ANA, alAlmacen, mockAlmacen } from './almacenHelpers';
import { abrirLaCaja } from './cajaMiniatura';
import { createMockSupabase } from './mockSupabase';

const DIR = join('qa-report', 'v1218-paredes');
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

test('el muestrario del almacén: se elige una muestra y se paga una vez, con tu saldo', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = mockAlmacen({ tickets: 100 });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  mock.db.paredes = {};
  const { alm } = await alAlmacen(page, mock);
  // En el pasillo de la derecha, un poco antes del atril, mirándolo
  await page.evaluate(() => window.__almacen3d.place(15.4, 14.9, Math.atan2(-1.65, -2.3)));
  await page.waitForFunction(() => window.__almacen3d.settled());
  await page.waitForTimeout(400);
  await shot(page, info, '01-el-atril');
  await alm.locator('.alm-tag--sitio', { hasText: 'Muestrario de paredes' }).click();
  const card = alm.locator('.alm-card--muestrario');
  await expect(card.getByRole('heading', { name: 'Muestrario de paredes' })).toBeVisible({ timeout: 10000 });
  // 1.224 · Desde los suelos, el muestrario trae también su sección: aquí, las paredes
  await expect(card.getByRole('region', { name: 'Papeles, revestimientos y colores' }).locator('.alm-muestrario__item')).toHaveCount(7);
  await expect(card.locator('.alm-muestrario__regalo')).toHaveCount(5);
  await expect(card).toContainText('A mitad de la primera obra');
  await expect(card).toContainText('Elige una muestra · tienes 100 Libocoins');
  await shot(page, info, '02-el-muestrario');

  // Lo que no llega: el botón no deja pagar y dice cuánto falta
  await card.getByRole('button', { name: /Ladrillo visto/ }).click();
  await expect(card).toContainText('te faltan 50');
  await expect(card.getByRole('button', { name: 'Comprar por 150 Libocoins' })).toBeDisabled();
  // Las rayas, sí
  await card.getByRole('button', { name: /Papel de rayas/ }).click();
  await shot(page, info, '03-elegida');
  await card.getByRole('button', { name: 'Comprar por 60 Libocoins' }).click();
  await expect(card).toContainText('¡Papel de rayas, ya es tuya! Póntela en Decorar, en Paredes.');
  await expect(card.getByRole('button', { name: /Papel de rayas/ })).toBeDisabled();
  await expect(card.getByRole('button', { name: /Papel de rayas/ })).toContainText('Ya es tuya');
  expect(mock.db.paredes[ANA.id]).toEqual({ rayas: 'compra' });
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(40);
  await shot(page, info, '04-comprada');
  expect(errores).toEqual([]);
});

test('en Decorar solo salen las tuyas, y la pared se guarda con su revestimiento', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = enSuPiso({
    paredes: {
      rayas: 'compra',
      ladrillo: 'compra',
      terracota: 'compra',
      mapas: 'envuelta',
    },
  });
  await alPiso(page, mock);
  // Libo anuncia el regalo de la hucha que espera: para esta prueba, luego
  const bocadillo = page.locator('.libo-bocadillo[data-anuncio="paquete"]');
  await expect(bocadillo).toBeVisible({ timeout: 15000 });
  await bocadillo.getByRole('button', { name: 'Luego' }).click();
  await page.getByRole('button', { name: 'Decorar', exact: true }).click();
  await expect(page.locator('.ep-canvas--3d canvas')).toHaveCount(1, {
    timeout: 15000,
  });
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, {
    timeout: 30000,
  });
  await page.getByRole('button', { name: 'Paredes', exact: true }).click();
  await page.getByRole('button', { name: 'Pintura', exact: true }).click();
  const revest = page.getByRole('group', {
    name: 'Revestimiento de las paredes',
  });
  const colores = page.getByRole('group', { name: 'Color de las paredes' });
  // Liso y las dos compradas; el regalo aún envuelto, no
  // 1.242 · Lo que no tienes y está a la venta también sale, con su precio (`.is-venta`): aquí, solo lo tuyo
  await expect(revest.locator('.ep-swatch:visible:not(.is-venta)')).toHaveText(['Liso', 'Papel de rayas', 'Ladrillo visto']);
  await expect(colores.locator('.ep-swatch:visible:not(.is-venta)')).toHaveText(['Yeso cálido', 'Salvia', 'Rosa palo', 'Azul noche', 'Terracota']);
  // Los regalos de la hucha no se venden: el de mapas, aún envuelto, no sale
  await expect(revest.locator('.ep-swatch[data-revest="mapas"]')).toBeHidden();
  await expect(page.locator('.ep-house__nota:visible')).toHaveText('Las que tienen precio se compran aquí o en el almacén del Gran Hotel, una vez y para siempre.');
  await shot(page, info, '11-decorar');

  await revest.getByRole('button', { name: 'Ladrillo visto' }).click();
  await colores.getByRole('button', { name: 'Terracota' }).click();
  await expect(revest.getByRole('button', { name: 'Ladrillo visto' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => layout(mock), { timeout: 10000 }).toMatchObject({ pared: 'terracota', revest: 'ladrillo' });
  await page.waitForTimeout(1800);
  await shot(page, info, '12-ladrillo-terracota');
  // Liso quita el revestimiento
  await revest.getByRole('button', { name: 'Liso' }).click();
  await expect.poll(() => layout(mock).revest, { timeout: 10000 }).toBeUndefined();
  await page.waitForTimeout(1500);
  await shot(page, info, '13-liso');
  expect(errores).toEqual([]);
});

test('el regalo de la hucha a mitad de camino: llega envuelto, se abre a mano y se pone', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  // La hucha, justo por la mitad de la primera obra
  const mock = enSuPiso({ cuenta: { hucha: OBRAS[0].precio / 2 } });
  await alPiso(page, mock);

  const bocadillo = page.locator('.libo-bocadillo[data-anuncio="paquete"]');
  await expect(bocadillo).toBeVisible({ timeout: 15000 });
  await expect(bocadillo).toContainText('¡Tu hucha va por la mitad del camino!');
  await expect(bocadillo.locator('.libo-albaran')).toContainText('Papel de mapas antiguos');
  await page.waitForTimeout(400);
  await shot(page, info, '21-aviso');
  await bocadillo.getByRole('button', { name: '¡Abrirlo!' }).click();

  const mesa = page.getByRole('dialog', { name: 'Un regalo de tu hucha' });
  await expect(mesa).toBeVisible({ timeout: 10000 });
  expect(await page.evaluate(() => window.__pisoLab().caja.tema())).toBe('regalo');
  await expect(mesa.locator('.caja-mini__banda')).toContainText('Una pared nueva');
  await abrirLaCaja(page, {
    mesa,
    alPaso: async (paso) => {
      if (['cerrada', 'abierta', 'paquete'].includes(paso)) await shot(page, info, `22-${paso}`);
    },
  });
  const pie = mesa.locator('.caja-mini__pie');
  await expect(pie.getByRole('heading', { name: 'Papel de mapas antiguos' })).toBeVisible();
  await expect(pie).toContainText('Pared nueva · regalo de tu hucha');
  await expect(pie).toContainText('No se vende en el almacén.');
  await expect.poll(() => mock.db.paredes[ANA.id].mapas).toBe('abierta');
  await page.waitForTimeout(500);
  await shot(page, info, '23-el-rollo');
  await pie.getByRole('button', { name: 'Ponerla ahora' }).click();
  await expect(mesa).toHaveCount(0);
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0, {
    timeout: 8000,
  });
  await expect.poll(() => layout(mock).revest, { timeout: 10000 }).toBe('mapas');
  await page.waitForTimeout(1500);
  await shot(page, info, '24-puesta');
  // Al volver, ni caja ni aviso: la pared sigue puesta
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({
    timeout: 30000,
  });
  await page.waitForTimeout(2500);
  await expect(page.locator('.libo-bocadillo[data-anuncio="paquete"]')).toHaveCount(0);
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('a quien ya había pasado pasos le esperan todos sus regalos junto a la puerta', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = enSuPiso({ cuenta: { obras: 2, reformas: 2, hucha: 0 } });
  await alPiso(page, mock);
  const bocadillo = page.locator('.libo-bocadillo[data-anuncio="paquete"]');
  await expect(bocadillo).toBeVisible({ timeout: 15000 });
  await bocadillo.getByRole('button', { name: 'Luego' }).click();
  await expect(page.locator('.caja-mini__suelo')).toContainText('4 paquetes', {
    timeout: 8000,
  });
  expect(Object.keys(mock.db.paredes[ANA.id])).toEqual(['mapas', 'biblioteca', 'estrellas', 'terciopelo']);
  await page.waitForTimeout(500);
  await shot(page, info, '31-cuatro-regalos');
});
