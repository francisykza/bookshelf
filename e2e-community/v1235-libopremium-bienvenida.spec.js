// 1.235 · LiboPremium, fase 1, bloque 4 (Francisco, 8-12-2026, «Sí, el bloque 4»): el regalo de bienvenida. Con un plan, desde el
// expositor de la ficha se recoge un mueble (3 estanterías + 3 mesitas) y llega envuelto a tu puerta; con LiboPremium+, además, una
// miniatura entera de tres («Librería, victoriana, barco»), y la que ya tienes acabada dice «Ya la tienes». Una vez por cuenta;
// «Volver a empezar la prueba» deja elegir otra vez y lo recibido se queda («Se quedan»). Supabase simulado (`db.socio_*`,
// `db.diarias`); no sustituye a la prueba en un móvil físico. Capturas y vídeos en qa-report/v1235/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { idMiniatura } from '../src/features/edificio/miniatura.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const dir = (info) => join('qa-report', 'v1235', info.project.name);
const shot = async (page, info, n) => {
  mkdirSync(dir(info), { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), `${n}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${n}`).toBe(true);
};
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const corona = (page) => page.getByRole('button', { name: 'LiboPremium: tu cuenta puede probarlo, sin pagos' });
const ficha = (page) => page.locator('.prem-modal');
const abrirFicha = async (page) => {
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'LiboPremium', exact: true }).click();
  await expect(ficha(page)).toBeVisible();
};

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
  // La librería ya acabada y la casa victoriana a medias (2 de 6)
  inv[idMiniatura(6, 'libreria')] = 1;
  inv[idMiniatura(2, 'victoriana')] = 1;
  inv['vitrina-miniaturas'] = 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 40, piezas: 8, series: { libreria: 6, victoriana: 2 }, elegida: null } };
  mock.db.socio_probador = true;
  mock.db.socio_plan = null;
  return mock;
}

test('el regalo de bienvenida: el mueble, la miniatura de + y volver a empezar la prueba', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);

  // Sin plan, el expositor solo enseña: no hay botón para recoger
  await expect(corona(page)).toBeVisible({ timeout: 15000 });
  await corona(page).click();
  await expect(ficha(page)).toBeVisible();
  await expect(ficha(page).getByRole('button', { name: /^Quedarme con/ })).toHaveCount(0);

  // Con LiboPremium, el mueble: la mesita del centro (el kotatsu), una vez
  await ficha(page).getByRole('button', { name: 'Probar LiboPremium', exact: true }).click();
  await expect(ficha(page).locator('.prem-pie__activo')).toHaveText(/Estás probando LiboPremium$/);
  await ficha(page).getByRole('radio', { name: 'Mesita' }).click();
  await expect(ficha(page).getByRole('button', { name: 'Quedarme con Kotatsu con su edredón' })).toBeVisible();
  await shot(page, info, '01-quedarme-con-el-mueble');
  await ficha(page).getByRole('button', { name: 'Quedarme con Kotatsu con su edredón' }).click();
  await expect(ficha(page).locator('.prem-recogido')).toHaveText(/Ya elegiste: Kotatsu con su edredón/);
  expect(mock.db.socio_regalo.mueble).toBe('kotatsu');
  expect(mock.db.piso_inventario[ANA.id].kotatsu).toBe(1);
  // Ya elegido, aunque se mire otra estantería no se puede coger otro
  await ficha(page).getByRole('radio', { name: 'Estantería' }).click();
  await expect(ficha(page).getByRole('button', { name: /^Quedarme con/ })).toHaveCount(0);
  await shot(page, info, '02-mueble-elegido');

  // En la pestaña de +, con LiboPremium la miniatura no se puede coger: lo dice
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  await expect(ficha(page).getByText('La miniatura llega con LiboPremium+.')).toBeVisible();
  await ficha(page).getByRole('button', { name: 'Cambiar a LiboPremium+' }).click();
  await expect(ficha(page).locator('.prem-pie__activo')).toHaveText(/Estás probando LiboPremium\+( ★)?$/);

  // La librería ya la tiene acabada: «Ya la tienes», sin poder elegirla
  await ficha(page).getByRole('button', { name: 'Miniaturas anterior' }).click();
  const yaLaTienes = ficha(page).locator('.prem-recoger');
  await expect(yaLaTienes).toHaveText('Ya la tienes');
  await expect(yaLaTienes).toBeDisabled();
  await shot(page, info, '03-ya-la-tienes');

  // La casa victoriana (iba por la 2): llega entera
  await ficha(page).getByRole('button', { name: 'Miniaturas siguiente' }).click();
  await expect(ficha(page).locator('.prem-recoger')).toHaveText('Elegir esta');
  await ficha(page).locator('.prem-recoger').click();
  // 1.245 · Con +, ya elegida, el carrusel se va y la enseña la Sala de socios
  await expect(ficha(page).locator('.prem-sala [data-cosa="miniatura"]')).toContainText('La casa victoriana');
  expect(mock.db.socio_regalo.miniatura).toBe('victoriana');
  expect(mock.db.diarias[ANA.id].series.victoriana).toBe(6);
  expect(mock.db.diarias[ANA.id].plumas).toBe(40);
  await expect(ficha(page).getByRole('button', { name: 'Volver a empezar la prueba' })).toBeVisible();
  await shot(page, info, '04-miniatura-elegida');

  // A tu piso: las cajas esperan junto a la puerta y Libo lo cuenta
  await ficha(page).getByRole('button', { name: 'Cerrar LiboPremium' }).click();
  await expect(page.locator('.caja-mini__suelo').first()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/regalo de (bienvenida de )?LiboPremium/).first()).toBeVisible({ timeout: 15000 });
  await shot(page, info, '05-el-regalo-en-tu-puerta');

  // Volver a empezar la prueba: se puede elegir otra vez y lo recibido se queda
  await abrirFicha(page);
  await ficha(page).getByRole('tab', { name: 'LiboPremium', exact: true }).click();
  await ficha(page).getByRole('button', { name: 'Volver a empezar la prueba' }).click();
  await expect(ficha(page).getByRole('button', { name: /^Quedarme con/ })).toBeVisible();
  await expect(ficha(page).getByRole('button', { name: 'Volver a empezar la prueba' })).toHaveCount(0);
  expect(mock.db.socio_regalo).toBeNull();
  expect(mock.db.piso_inventario[ANA.id].kotatsu).toBe(1);
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  // La victoriana ya está acabada: ahora también dice «Ya la tienes»
  await expect(ficha(page).locator('.prem-recoger')).toHaveText('Ya la tienes');
  await shot(page, info, '06-volver-a-empezar');
  expect(errores).toEqual([]);
});
