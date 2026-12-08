// 1.178 · «Donde toques vayas» y tu habitación libre (Francisco, 30-11-2026: «quiero que hagas la navegación en el almacen y todos
// los sitios más comoda para el dedo, que donde toques vayas porque hay zonas donde es muy complicado moverse, y, que en tu
// habitación se pueda girar toda la camara y andar por la habitación libremente si quieres ver otras zonas de la mimsa»).
// Recorridos grabados con el dedo: en el almacén (un punto fuera de los pasillos, detrás de la urna del Gabinete y una estantería
// del fondo), en el casino (bajando del rellano), en la sala de lectura y en tu habitación (la vuelta entera, andar y volver al
// sillón). Supabase simulado y cuentas de prueba, nunca una real. Emulación: no equivale a un móvil real.
// Capturas y vídeos en qa-report/v1178-andar/.
import { expect, test } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { ANA, alAlmacen, mockAlmacen } from './almacenHelpers';
import { alEdificio } from './entrada';

test.use({ video: 'on' });

const DIR = join('qa-report', 'v1178-andar');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/360x800|390x844/.test(info.project.name), '360 y 390');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

/** Tocar con el dedo el punto (x, y, z) del mundo de la escena `api` (window.__almacen3d, __casino3d o __sala3d). */
async function tocar(page, api, x, y, z = 0) {
  const p = await page.evaluate(([n, a, b, c]) => window[n].screenOf(a, b, c), [api, x, y, z]);
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(150);
  await page.waitForFunction((n) => window[n].settled(), api, { timeout: 20000 });
  return page.evaluate((n) => window[n].pose(), api);
}

test('el almacén: se va justo adonde tocas, también fuera de los pasillos, detrás de la urna y hasta una estantería', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await alAlmacen(page, mockAlmacen(), undefined, { reduced: false });
  const en = async (x, y, yaw, z = 0) => {
    await page.evaluate(([a, b, c, d]) => window.__almacen3d.place(a, b, c, d), [x, y, yaw, z]);
    await page.waitForTimeout(300);
  };
  // En el pasillo central, mirando al fondo: un toque al suelo entre el pasillo y el muro lleva ahí, no al pasillo
  await en(11, 20.6, Math.PI);
  await shot(page, info, '01-almacen-antes');
  let p = await tocar(page, '__almacen3d', 12.3, 15.0);
  expect(Math.abs(p.x - 12.3)).toBeLessThan(0.3);
  expect(Math.abs(p.y - 15.0)).toBeLessThan(0.3);
  await shot(page, info, '02-almacen-fuera-del-pasillo');
  // En el Gabinete, en una esquina: el suelo del otro lado de la urna, junto a su punta (antes llevaba al paseo de alrededor)
  await en(31.0, 20.5, Math.atan2(35.8 - 31.0, 18.0 - 20.5));
  await shot(page, info, '03-gabinete-antes');
  p = await tocar(page, '__almacen3d', 35.8, 18.0);
  expect(Math.hypot(p.x - 35.8, p.y - 18.0)).toBeLessThan(0.4);
  await shot(page, info, '04-gabinete-al-otro-lado-de-la-urna');
  // Una estantería del fondo: el dedo cae en ella y se llega a su pie, mirándola
  await en(9.2, 6.0, Math.PI);
  await shot(page, info, '05-estanteria-antes');
  p = await tocar(page, '__almacen3d', 8.0, 1.0, 1.2);
  expect(p.y).toBeLessThan(3.2);
  expect(Math.abs(Math.cos(p.yaw) + 1)).toBeLessThan(0.3);
  expect(await page.evaluate(([x, y]) => window.__almacen3d.planoForTest(0).libre(x, y), [p.x, p.y])).toBe(true);
  await shot(page, info, '06-estanteria-al-pie');
  expect(errors).toEqual([]);
});

/** Entrar en una sala del hotel por el Directorio: `boton`, su entrada; `region`, su nombre; `api`, su window.__… */
async function alHotel(page, boton, region, api) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.casino = { fichas: 30, semana: 30 };
  mock.db.sala = { lomos: [], saludos: [] };
  await page.route(/covers\.openlibrary\.org/, (route) =>
    route.fulfill({ status: 200, contentType: 'image/jpeg', headers: { 'access-control-allow-origin': '*' }, body: readFileSync(join('public', 'images', 'cozy-book-room.jpg')) }),
  );
  await mock.attach(page, ANA);
  await page.goto('/');
  await alEdificio(page);
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await portal.getByRole('button', { name: 'Coger la limusina al Gran Hotel' }).click({ timeout: 15000 });
  const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
  await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 15000 });
  await hotel.getByRole('button', { name: boton }).click();
  const sala = hotel.getByRole('region', { name: region });
  await expect(sala).toHaveAttribute('data-ready', 'true', { timeout: 15000 });
  await page.waitForFunction((n) => window[n]?.renders() > 0, api);
  await page.waitForTimeout(600);
}

test('el casino: del rellano al suelo de la sala y por todo el suelo, donde toques', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await alHotel(page, /Casino del sótano/, 'El casino del sótano', '__casino3d');
  await shot(page, info, '07-casino-en-el-rellano');
  // Desde el rellano, un punto del suelo de la sala: se baja la escalera y se llega justo ahí
  let p = await tocar(page, '__casino3d', 11.2, 12.4);
  expect(p.z).toBeLessThan(0.05);
  expect(Math.hypot(p.x - 11.2, p.y - 12.4)).toBeLessThan(0.3);
  await shot(page, info, '08-casino-abajo');
  // Y otro, lejos de los pasillos de antes
  await page.evaluate(() => window.__casino3d.place(11.2, 12.4, -Math.PI * 0.8));
  p = await tocar(page, '__casino3d', 6.0, 4.6);
  expect(Math.hypot(p.x - 6.0, p.y - 4.6)).toBeLessThan(0.3);
  await shot(page, info, '09-casino-otro-punto');
  expect(errors).toEqual([]);
});

test('la sala de lectura: por todo el suelo, donde toques', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await alHotel(page, /Café-biblioteca/, 'La sala de lectura', '__sala3d');
  await shot(page, info, '10-sala-entrada');
  // Mirando hacia el punto desde la entrada (a la derecha de la mesa larga)
  await page.evaluate(() => window.__sala3d.place(7, 16.4, Math.atan2(10.4 - 7, 13.6 - 16.4)));
  await page.waitForTimeout(300);
  let p = await tocar(page, '__sala3d', 10.4, 13.6);
  expect(Math.hypot(p.x - 10.4, p.y - 13.6)).toBeLessThan(0.3);
  await shot(page, info, '11-sala-un-punto');
  await page.evaluate(() => window.__sala3d.place(10.4, 13.6, Math.atan2(4.2 - 10.4, 6.2 - 13.6)));
  p = await tocar(page, '__sala3d', 4.2, 6.2);
  expect(Math.hypot(p.x - 4.2, p.y - 6.2)).toBeLessThan(0.3);
  await shot(page, info, '12-sala-otro-punto');
  expect(errors).toEqual([]);
});

test('tu habitación: la vuelta entera, andar tocando el suelo y volver al sillón', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  const room = starterRoom();
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.piso_inventario = { [ANA.id]: room.items.reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {}) };
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  const stage = page.locator('.plab-stage[data-ready]');
  await expect(stage).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1200);
  const api = (f) => page.evaluate(f);
  await shot(page, info, '13-habitacion-sentado');
  // La vuelta entera arrastrando el dedo (antes se paraba en los esenciales): media vuelta, de espaldas al sillón
  const box = await stage.boundingBox();
  const cy = box.y + box.height * 0.45;
  await page.mouse.move(box.x + box.width * 0.85, cy);
  await page.mouse.down();
  for (let k = 1; k <= 20; k += 1) await page.mouse.move(box.x + box.width * (0.85 - (0.75 * k) / 20), cy);
  await page.mouse.up();
  await page.waitForTimeout(300);
  const tras = await api(() => window.__pisoLab().yaw());
  expect(Math.abs(tras)).toBeGreaterThan(1.0);
  await page.evaluate(() => window.__pisoLab().setYawForTest(Math.PI));
  await page.waitForTimeout(300);
  expect(Math.abs(await api(() => window.__pisoLab().yaw()))).toBeGreaterThan(3.1);
  await shot(page, info, '14-habitacion-de-espaldas');
  // Otra vez mirando al frente, un punto del suelo libre y a la vista, a más de metro y medio: tocarlo lleva ahí, de pie
  await page.evaluate(() => window.__pisoLab().setYawForTest(0.3));
  await page.waitForTimeout(300);
  const destino = await api(() => {
    const a = window.__pisoLab();
    // Por la habitación, de lejos a cerca: el primero cuyo toque cae en el suelo (no tapado por un mueble)
    for (let y = 8.5; y > 2.4; y -= 0.5)
      for (let x = 0.5; x < 9; x += 0.5) {
        const s = a.screenOf([x, y, 0]);
        if (!a.libreForTest(x, y) || !s.front || a.hitAt(s.x, s.y) !== null) continue;
        const f = a.destinoForTest(s.x, s.y);
        if (f.obj === null && Math.hypot(f.d.x - x, f.d.z - y) < 0.1) return { x, y, s };
      }
    return null;
  });
  expect(destino).not.toBeNull();
  await page.touchscreen.tap(destino.s.x, destino.s.y);
  await expect.poll(() => api(() => window.__pisoLab().pieForTest()?.andando === false), { timeout: 15000 }).toBe(true);
  const pie = await api(() => window.__pisoLab().pieForTest());
  expect(Math.hypot(pie.x - destino.x, pie.z - destino.y)).toBeLessThan(0.3);
  // 1.230: de pie ya no sale el botón «Volver al sillón» (se vuelve tocando el sillón o con «Tu cuarto»)
  const volver = page.getByRole('button', { name: /^Volver al (sillón|sitio)$/ });
  await expect(volver).toHaveCount(0);
  await shot(page, info, '15-habitacion-de-pie');
  // Al llegar junto a una pared no se queda mirándola: se gira hacia la habitación. Y de pie también se gira entero
  const lejos = await api(() => {
    const { x, z } = window.__pisoLab().pieForTest();
    return Math.min(x, 9 - x, z, 9 - z);
  });
  expect(lejos).toBeGreaterThan(0.85);
  await page.evaluate(() => window.__pisoLab().mirarAlSillonForTest());
  await page.waitForTimeout(300);
  await shot(page, info, '16-habitacion-de-pie-hacia-el-sillon');
  // Y se vuelve al sillón (como al tocarlo)
  await api(() => window.__pisoLab().alSillon());
  await expect.poll(() => api(() => window.__pisoLab().pieForTest()), { timeout: 15000 }).toBeNull();
  await page.waitForTimeout(300);
  await shot(page, info, '17-habitacion-otra-vez-sentado');
  expect(errors).toEqual([]);
});
