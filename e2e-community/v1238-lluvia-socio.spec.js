// 1.238 · La fiesta de los Libocoins de LiboPremium (Francisco, 9-12-2026: «Tener una animación divertida cuando recibes las
// monedas del premium»): el mes, con el cofre, la corona y la fuente de monedas; el día, la corona que vierte sus monedas junto a
// la de Libo; y al acabar, Libo las suma a la suya. Supabase simulado (`db.socio_probador`, `db.socio_plan`, `db.socio_cobros`);
// no sustituye a la prueba en un móvil físico. En qa-report/v1238/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { todayKey } from '../src/features/edificio/dailyMissions.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const dir = (info) => join('qa-report', 'v1238', info.project.name);
const shot = async (page, info, n) => {
  mkdirSync(dir(info), { recursive: true });
  await page.screenshot({ path: join(dir(info), `${n}.png`) });
};
const masDias = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const cifra = (page) => page.locator('.libo-saldo__cifra');

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

function semilla({ plan = 'plus', cobros = null } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.casino = { fichas: 30, semana: 30 };
  mock.db.tique = {};
  mock.db.socio_probador = true;
  mock.db.socio_plan = plan;
  if (cobros) mock.db.socio_cobros = cobros;
  return mock;
}

test('el mes: cae el cofre, la corona, la fuente de monedas y «¡Tu mes de socio!»; luego Libo las suma', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });

  const fiesta = page.locator('.socio-lluvia--mes');
  await expect(fiesta).toBeVisible({ timeout: 15000 });
  await expect(fiesta).toHaveAttribute('data-plan', 'plus');
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(560);
  await expect(fiesta.getByRole('status')).toHaveText('Tu mes de LiboPremium+: +500 Libocoins y +30 de hoy.');
  // Mientras dura, la moneda de Libo sigue con lo de antes
  await expect(cifra(page)).toHaveText('30');
  await page.waitForTimeout(700);
  await shot(page, info, '01-cae-el-cofre');
  await page.waitForTimeout(1100);
  await shot(page, info, '02-la-fuente-de-monedas');
  await page.waitForTimeout(900);
  await expect(fiesta.locator('.socio-lluvia__titulo')).toHaveText('¡Tu mes de socio!');
  await expect(fiesta.locator('.socio-lluvia__cifra')).toHaveText('+500');
  await expect(fiesta.locator('.socio-lluvia__nota').first()).toHaveText('Libocoins de LiboPremium+, y +30 de hoy');
  await shot(page, info, '03-tu-mes-de-socio');
  // Tocar la acaba; Libo suma las monedas a la suya
  await fiesta.click();
  await expect(fiesta).toHaveCount(0, { timeout: 3000 });
  await expect(page.locator('.libo-saldo__lluvia')).toBeVisible({ timeout: 5000 });
  await page.waitForTimeout(500);
  await shot(page, info, '04-libo-las-suma');
  await expect(cifra(page)).toHaveText('560', { timeout: 6000 });
  // 1.245 · Con +, la primera pieza del puente llegó a la vez: Libo la anuncia después de la fiesta, no antes
  await expect(page.locator('.libo-bocadillo[data-anuncio="paquete"]')).toContainText('¡Empieza tu serie de socio de LiboPremium+!', { timeout: 15000 });
  // Al volver a entrar el mismo día, ya no hay fiesta
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(3000);
  await expect(page.locator('.socio-lluvia')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('el día: la corona llega junto a la moneda de Libo y vierte sus monedas', async ({ page }, info) => {
  test.setTimeout(120000);
  const hoy = todayKey();
  const mock = semilla({ plan: 'premium', cobros: { mes_desde: masDias(hoy, -3), mes_pagado: 200, dia: masDias(hoy, -1), dia_pagado: 15 } });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  const fiesta = page.locator('.socio-lluvia--dia');
  await expect(fiesta).toBeVisible({ timeout: 15000 });
  await expect(fiesta).toHaveAttribute('data-plan', 'premium');
  await expect(fiesta.getByRole('status')).toHaveText('Tu día de LiboPremium: +15 Libocoins.');
  await expect(fiesta.locator('.socio-lluvia__etiqueta')).toContainText('+15');
  await expect(cifra(page)).toHaveText('30');
  // Junto a la moneda de Libo, dentro de la pantalla
  const caja = await fiesta.boundingBox();
  // La corona, encima de la moneda de Libo: la esquina de abajo a la derecha de su caja cae sobre ella
  const moneda = await page.locator('.libo-saldo img').first().boundingBox();
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
  expect(Math.abs(caja.x + 96 - (moneda.x + moneda.width / 2))).toBeLessThanOrEqual(2);
  expect(Math.abs(caja.y + 110 - moneda.y)).toBeLessThanOrEqual(2);
  await page.waitForTimeout(1300);
  await shot(page, info, '05-la-corona-vierte');
  await expect(fiesta).toHaveCount(0, { timeout: 6000 });
  await expect(cifra(page)).toHaveText('45', { timeout: 6000 });
});

test('con movimiento reducido, la cinta quieta y sin vuelos', async ({ page }, info) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const mock = semilla({ plan: 'premium' });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  const fiesta = page.locator('.socio-lluvia--mes');
  await expect(fiesta).toBeVisible({ timeout: 15000 });
  await expect(fiesta).toHaveAttribute('data-quieto', 'true');
  await expect(fiesta.locator('.socio-lluvia__moneda')).toHaveCount(0);
  expect(await fiesta.locator('.socio-lluvia__cofre').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
  await expect(fiesta.locator('.socio-lluvia__cifra')).toHaveText('+200');
  await shot(page, info, '06-quieta');
  await expect(fiesta).toHaveCount(0, { timeout: 5000 });
  await expect(cifra(page)).toHaveText('245', { timeout: 6000 });
});
