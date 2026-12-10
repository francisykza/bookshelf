// 1.243 · Las invitaciones de un amigo, también en tu piso 3D (Francisco, 10-12-2026, «Sí, constrúyela» a la maqueta de
// qa-report/invitacion-propuesta/): Libo la anuncia como un paquete, con su tarjeta (De, A, Cuándo), «Ir a…» y «Luego»; con «Luego»
// se queda en «Lo de hoy» y desde ahí lleva igual. Una vez por dispositivo. Supabase simulado; no sustituye a un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const BEA = { uid: '22222222-2222-4222-8222-222222222222', alias: 'Bea lectora', avatar_id: 'lectora-cafe' };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 1, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
];
const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.profiles.push({ user_id: BEA.uid, alias: BEA.alias, avatar_id: BEA.avatar_id, community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 10, items: ITEMS } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 1, reformas: 0 } };
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, estanteria: 1, escritorio: 1, ventana: 1, 'mesa-baja': 1 } };
  return mock;
}
const dir = (info) => join('qa-report', 'v1243', info.project.name);
const anuncio = (page) => page.locator('.libo-bocadillo[data-anuncio="invitacion"]');
const tarjeta = (page) => page.getByRole('dialog', { name: 'Libo: lo de hoy' });
// Los paquetes de bienvenida de esta cuenta salen antes: «Luego», y entonces le toca a la invitación (de uno en uno)
async function pasarPaquetes(page) {
  const paquete = page.locator('.libo-bocadillo[data-anuncio="paquete"], .libo-bocadillo[data-anuncio="varios"]');
  await expect(paquete.or(anuncio(page)).first()).toBeVisible({ timeout: 15000 });
  if (await paquete.isVisible()) await paquete.getByRole('button', { name: 'Luego', exact: true }).click();
}

test.beforeEach(async ({ page }, info) => {
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('inv-sembrado')) return;
    sessionStorage.setItem('inv-sembrado', '1');
    localStorage.setItem('bookshelf:paquetes-anunciados:11111111-1111-4111-8111-111111111111', '[]');
  });
});

test('la mesa para dos del casino: Libo la anuncia, «Luego» la deja en «Lo de hoy» y desde ahí lleva al casino', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  mock.db.casino = { fichas: 30, semana: 30, garbanzos: 100, amigos: [BEA], mesas: [{ id: 'mesa-bea', dia: hoy(), anfitrion: false, amigo: BEA, estado: 'invitada', fichas: 10, garbanzos: 50 }] };
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await pasarPaquetes(page);

  // El anuncio: «¡Te invitan!» y la tarjeta de invitación con De, A y Cuándo
  await expect(anuncio(page)).toBeVisible({ timeout: 15000 });
  await expect(anuncio(page)).toContainText('¡Te invitan!');
  const lineas = anuncio(page).locator('.libo-albaran__linea');
  await expect(lineas).toHaveText(['De Bea lectora', 'A la mesa para dos del casino', 'Cuándo hoy, cuando quieras']);
  for (const nombre of ['Ir al casino', 'Luego']) {
    const caja = await anuncio(page).getByRole('button', { name: nombre, exact: true }).boundingBox();
    expect(caja.height).toBeGreaterThanOrEqual(44);
    expect(caja.x).toBeGreaterThanOrEqual(0);
    expect(caja.x + caja.width).toBeLessThanOrEqual(page.viewportSize().width);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(dir(info), '01-anuncio-casino.png') });

  // «Luego»: se cierra y la ficha espera en «Lo de hoy», sin repetir «Te esperan en una mesa para dos»
  await anuncio(page).getByRole('button', { name: 'Luego', exact: true }).click();
  await expect(anuncio(page)).toHaveCount(0);
  await page.locator('.libo-rincon__gato').click();
  await expect(tarjeta(page)).toBeVisible();
  const ficha = tarjeta(page).getByRole('button', { name: /Bea lectora te invita al casino/ });
  await expect(ficha).toBeVisible({ timeout: 10000 });
  await expect(tarjeta(page).getByText('Te esperan en una mesa para dos')).toHaveCount(0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), '02-lo-de-hoy.png') });

  // Desde la ficha, al casino; la barra vuelve a tu piso
  await ficha.click();
  await expect(page.getByRole('button', { name: 'A tu piso' })).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(dir(info), '03-en-el-casino.png') });
  expect(errores).toEqual([]);
});

test('leer juntos en la sala: «Ir a la sala» lleva a la sala de lectura; al volver no se anuncia otra vez', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  const empieza = Date.now() + 5 * 60000;
  mock.db.citas = { amigos: [BEA], invitaciones: [{ cita: 'c-bea', soy: 'invitado', ...BEA, minutos: 25, empieza, fin: empieza + 25 * 60000, estado: 'invitada', juntos: 0, mios: 0 }] };
  mock.db.sala = { lomos: [], saludos: [] };
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await pasarPaquetes(page);
  await expect(anuncio(page)).toBeVisible({ timeout: 15000 });
  await expect(anuncio(page).locator('.libo-albaran__linea')).toHaveText(['De Bea lectora', 'A leer juntos en la sala de lectura', /^Cuándo dentro de [45] min · 25 min$/]);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(dir(info), '04-anuncio-sala.png') });
  await anuncio(page).getByRole('button', { name: 'Ir a la sala', exact: true }).click();
  await page.waitForFunction(() => window.__sala3d?.renders() > 0, null, { timeout: 30000 });
  await expect(page.getByRole('button', { name: 'A tu piso' })).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: join(dir(info), '05-en-la-sala.png') });

  // De vuelta en tu piso, la misma invitación no se anuncia otra vez (sigue en «Lo de hoy»)
  await page.getByRole('button', { name: 'A tu piso' }).click();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(4000);
  await expect(anuncio(page)).toHaveCount(0);
  await page.locator('.libo-rincon__gato').click();
  await expect(tarjeta(page).getByRole('button', { name: /Bea lectora te invita a leer juntos/ })).toBeVisible({ timeout: 10000 });
  expect(errores).toEqual([]);
});

// El vídeo de la entrega: la invitación llega, «Luego», «Lo de hoy» y al casino (solo con INV_VIDEO=1, a 390)
test('vídeo: la invitación del casino en tu piso', async ({ browser }, info) => {
  test.skip(!process.env.INV_VIDEO || info.project.name !== 'chromium-390x844', 'solo con INV_VIDEO=1 a 390');
  test.setTimeout(120000);
  const context = await browser.newContext({ ...info.project.use, recordVideo: { dir: dir(info), size: { width: 390, height: 844 } } });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem('bookshelf:paquetes-anunciados:11111111-1111-4111-8111-111111111111', '[]'));
  const mock = seed();
  mock.db.casino = { fichas: 30, semana: 30, garbanzos: 100, amigos: [BEA], mesas: [{ id: 'mesa-bea', dia: hoy(), anfitrion: false, amigo: BEA, estado: 'invitada', fichas: 10, garbanzos: 50 }] };
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await pasarPaquetes(page);
  await expect(anuncio(page)).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(2500);
  await anuncio(page).getByRole('button', { name: 'Luego', exact: true }).click();
  await page.waitForTimeout(1200);
  await page.locator('.libo-rincon__gato').click();
  await page.waitForTimeout(2500);
  await tarjeta(page).getByRole('button', { name: /Bea lectora te invita al casino/ }).click();
  await expect(page.getByRole('button', { name: 'A tu piso' })).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(3500);
  const video = page.video();
  await context.close();
  const { renameSync } = await import('node:fs');
  renameSync(await video.path(), join(dir(info), 'invitacion-casino.webm'));
});
