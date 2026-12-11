// 1.233 · LiboPremium, fase 1, bloque 3 (Francisco, 8-12-2026, «Sí, el bloque 3»): lo que da cada plan. Al activarlo, los
// Libocoins del mes al momento (200; al subir a +, la diferencia hasta 500); al entrar cada día, +15 o +30; el tique de «Lo de hoy»
// lo cuenta y la ficha dice lo de este mes; y en el casino, la mesa de socio (solo de aspecto). Supabase simulado
// (`db.socio_probador`, `db.socio_plan`, `db.socio_cobros`); no sustituye a la prueba en un móvil físico. En qa-report/v1233/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { todayKey } from '../src/features/edificio/dailyMissions.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const dir = (info) => join('qa-report', 'v1233', info.project.name);
const shot = async (page, info, n, clip) => {
  mkdirSync(dir(info), { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), `${n}.png`), clip });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${n}`).toBe(true);
};
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const corona = (page) => page.getByRole('button', { name: 'LiboPremium: tu cuenta puede probarlo, sin pagos' });
const ficha = (page) => page.locator('.prem-modal');
const saldo = (mock) => mock.db.piso_cuentas[ANA.id].tickets;
const masDias = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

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
  mock.db.casino = { fichas: 30, semana: 30 };
  mock.db.tique = {};
  mock.db.socio_probador = true;
  mock.db.socio_plan = null;
  return mock;
}

test('los Libocoins del mes y del día, el tique de «Lo de hoy» y la mesa de socio del casino', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  const hoy = todayKey();

  // Sin plan, nada llega
  await expect(corona(page)).toBeVisible({ timeout: 15000 });
  expect(saldo(mock)).toBe(30);

  // Al activar LiboPremium, 200 al momento; la ficha lo dice, con la fecha de los siguientes
  await corona(page).click();
  await ficha(page).getByRole('button', { name: 'Probar LiboPremium', exact: true }).click();
  await expect(ficha(page).locator('.prem-pie__mes')).toContainText('Este mes, 200 Libocoins ya en tu monedero');
  await expect(ficha(page).locator('.prem-pie__mes')).toContainText('Cada día que entras, +15.');
  const siguiente = new Date(`${masDias(hoy, 30)}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '');
  await expect(ficha(page).locator('.prem-pie__mes')).toContainText(`los siguientes, el ${siguiente}`);
  expect(saldo(mock)).toBe(230);
  await shot(page, info, '01-al-activar-200-del-mes');

  // Al volver a entrar, +15 del día (una vez); el tique de «Lo de hoy» lo cuenta, con lo del mes
  await ficha(page).getByRole('button', { name: 'Cerrar LiboPremium' }).click();
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await expect.poll(() => saldo(mock)).toBe(245);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(1500);
  expect(saldo(mock)).toBe(245);
  await page.locator('.libo-rincon__gato').click();
  const tique = page.getByRole('region', { name: 'Tu tique de hoy' });
  await expect(tique).toBeVisible({ timeout: 10000 });
  await expect(tique.locator('.tique-dia__total')).toHaveText('+215 Libocoins');
  await tique.getByRole('button', { name: /Tu tique de hoy/ }).click();
  await expect(tique.locator('[data-linea="socio_mes"]')).toContainText('Tu LiboPremium, el mes');
  await expect(tique.locator('[data-linea="socio_mes"] b')).toHaveText('+200');
  await expect(tique.locator('[data-linea="socio"]')).toContainText('Tu LiboPremium, hoy');
  await expect(tique.locator('[data-linea="socio"] b')).toHaveText('+15');
  await shot(page, info, '02-el-tique-de-lo-de-hoy');
  await page.keyboard.press('Escape');

  // Subir a LiboPremium+: la diferencia del mes (300) y del día (15) al momento
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'LiboPremium', exact: true }).click();
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  await ficha(page).getByRole('button', { name: 'Cambiar a LiboPremium+' }).click();
  // 1.245 · Con +, la vista de socio lo dice en sus ventajas (el cofre y el bono del día), no en el pie
  await expect(ficha(page).locator('.prem-socio__ventaja[data-ventaja="cofre"]')).toContainText('500 Libocoins ya en tu monedero');
  await expect(ficha(page).locator('.prem-socio__ventaja[data-ventaja="bono"]')).toContainText('+30 Libocoins cada día que entras');
  expect(saldo(mock)).toBe(545);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await expect.poll(() => saldo(mock)).toBe(560);
  // (la ficha sigue abierta al recargar: la dirección la recuerda)
  await expect(ficha(page)).toBeVisible();
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  await shot(page, info, '03-con-libopremium-plus-500');
  await ficha(page).getByRole('button', { name: 'Cerrar LiboPremium' }).click();

  // La mesa de socio del casino: el tapete burdeos con su corona y la etiqueta «de socio»
  await page.locator('.mapa-boton:visible').click({ timeout: 15000 });
  const mapa = page.getByRole('dialog', { name: 'Mapa de Libotown' });
  await mapa.locator('.mapa-pin[data-lugar="casino"]').click();
  await mapa.getByRole('button', { name: 'Ir ahora' }).click();
  const casino = page.getByRole('region', { name: 'El casino del sótano' });
  await expect(casino).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
  await expect(casino.locator('canvas.cs3-canvas')).toHaveAttribute('data-socio', 'plus');
  await expect(casino.locator('.cs3-tag__socio')).toHaveText('de socio');
  await page.waitForFunction(() => window.__casino3d?.renders() > 0);
  await shot(page, info, '04-casino-la-etiqueta-de-socio');
  await page.evaluate(() => window.__casino3d.sentarse(true));
  await page.waitForFunction(() => window.__casino3d.settled());
  await shot(page, info, '05-la-mesa-de-socio');
  expect(errores).toEqual([]);
});

test('sin plan, la mesa del casino es la de siempre', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.locator('.mapa-boton:visible').click({ timeout: 15000 });
  const mapa = page.getByRole('dialog', { name: 'Mapa de Libotown' });
  await mapa.locator('.mapa-pin[data-lugar="casino"]').click();
  await mapa.getByRole('button', { name: 'Ir ahora' }).click();
  const casino = page.getByRole('region', { name: 'El casino del sótano' });
  await expect(casino).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
  await expect(casino.locator('canvas.cs3-canvas')).toHaveAttribute('data-socio', '');
  await expect(casino.locator('.cs3-tag__socio')).toHaveCount(0);
  await page.evaluate(() => window.__casino3d.sentarse(true));
  await page.waitForFunction(() => window.__casino3d.settled());
  await shot(page, info, '06-la-mesa-de-siempre');
  expect(saldo(mock)).toBe(30);
});
