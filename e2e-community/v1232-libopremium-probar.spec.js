// 1.232 · LiboPremium, fase 1, bloque 2 (Francisco, 8-12-2026, «Sí, el bloque 2»): la cuenta de prueba activa un plan desde la ficha
// («Probar LiboPremium», «Cambiar a LiboPremium+», «Dejar de probarlo»), sin pagar, y el aviso es la corona sola con destellos y
// monedas (Francisco: «cambia el letrero […] por esa corona […] y unos brillos o monedas»), que se va al tener plan. Supabase
// simulado (`db.socio_probador`, `db.socio_plan`); no sustituye a la prueba en un móvil físico. Capturas y vídeos en qa-report/v1232/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const dir = (info) => join('qa-report', 'v1232', info.project.name);
const shot = async (page, info, n, clip) => {
  mkdirSync(dir(info), { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), `${n}.png`), clip });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${n}`).toBe(true);
};
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const corona = (page) => page.getByRole('button', { name: 'LiboPremium: tu cuenta puede probarlo, sin pagos' });
const ficha = (page) => page.locator('.prem-modal');

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

function semilla() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.socio_probador = true;
  mock.db.socio_plan = null;
  return mock;
}

test('la corona invita a tocarla; desde la ficha se prueba LiboPremium, se cambia a + y se deja', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);

  // La corona, sola, bajo «Al edificio», con su halo, destellos y monedas que se mueven; se toca en 64 × 64
  await expect(corona(page)).toBeVisible({ timeout: 15000 });
  const [c, volver] = await Promise.all([corona(page).boundingBox(), page.getByRole('button', { name: 'Al edificio' }).boundingBox()]);
  expect(c.y).toBeGreaterThanOrEqual(volver.y + volver.height);
  expect(c.width).toBeGreaterThanOrEqual(64);
  expect(c.height).toBeGreaterThanOrEqual(64);
  await expect(corona(page).locator('.prem-aviso__moneda')).toHaveCount(3);
  await expect(corona(page).locator('.prem-aviso__destello')).toHaveCount(4);
  expect(
    await corona(page)
      .locator('.prem-aviso__corona')
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('prem-corona');
  await expect(page.locator('.prem-aviso__texto, .prem-aviso__cerrar')).toHaveCount(0);
  await shot(page, info, '01-la-corona');
  await page.waitForTimeout(900);
  await shot(page, info, '02-la-corona-de-cerca', { x: 0, y: Math.max(0, c.y - 40), width: 220, height: c.height + 80 });

  // Probar LiboPremium: sin pagar, la cuenta pasa a ser socia (en el servidor) y la ficha lo dice
  await corona(page).click();
  await expect(ficha(page)).toBeVisible();
  await ficha(page).getByRole('button', { name: 'Probar LiboPremium', exact: true }).click();
  await expect(ficha(page).locator('.prem-pie__activo')).toHaveText(/Estás probando LiboPremium$/);
  await expect(ficha(page).getByRole('button', { name: 'Dejar de probarlo' })).toBeVisible();
  expect(mock.db.socio_plan).toBe('premium');
  await shot(page, info, '03-probando-libopremium');

  // En la pestaña de +, cambiar a LiboPremium+
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  await expect(ficha(page).getByRole('button', { name: 'Cambiar a LiboPremium+' })).toBeVisible();
  await ficha(page).getByRole('button', { name: 'Cambiar a LiboPremium+' }).click();
  await expect(ficha(page).locator('.prem-pie__activo')).toHaveText(/Estás probando LiboPremium\+( ★)?$/);
  expect(mock.db.socio_plan).toBe('plus');
  await shot(page, info, '04-probando-libopremium-plus');

  // Con plan, la corona ya no sale; al volver a entrar, el plan sigue (lo dice el servidor)
  await ficha(page).getByRole('button', { name: 'Cerrar LiboPremium' }).click();
  await expect(corona(page)).toHaveCount(0);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(1500);
  await expect(corona(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'LiboPremium', exact: true }).click();
  await expect(ficha(page).locator('.prem-pie__activo')).toHaveText(/Estás probando LiboPremium\+( ★)?$/);

  // Dejar de probarlo: vuelve la corona
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  await ficha(page).getByRole('button', { name: 'Dejar de probarlo' }).click();
  await expect(ficha(page).locator('.prem-pie__activo')).toHaveCount(0);
  await expect(ficha(page).getByRole('button', { name: 'Probar LiboPremium+' })).toBeVisible();
  expect(mock.db.socio_plan).toBeNull();
  await shot(page, info, '05-sin-plan-otra-vez');
  await ficha(page).getByRole('button', { name: 'Cerrar LiboPremium' }).click();
  await expect(corona(page)).toBeVisible();

  // Con movimiento reducido, la corona se queda quieta
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(
    await corona(page)
      .locator('.prem-aviso__corona')
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('none');
  expect(errores).toEqual([]);
});
