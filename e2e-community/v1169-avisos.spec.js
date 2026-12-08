// 1.169 · Los avisos, donde estaba Amigos en el ordenador del piso (docs/qa/comunidad-amigos.md, bloque 4; Francisco, 28-11-2026:
// «que donde está ahora de los amigos sea para notificaciones de regalos o mensajes»; decidido el mismo día: regalos, post-its,
// dibujos, recomendaciones, propuestas de leer juntos y llaves). Supabase simulado y cuentas de prueba: a Ana le esperan un regalo
// envuelto de Bruno, un post-it de Carla y un dibujo de Dani en su tablón, y, de sus amigos, la llave de Bruno, la propuesta de
// Carla para leer «Rebeca» a la vez y la recomendación de Bruno. Cada aviso lleva a su sitio y Atrás vuelve al ordenador. Las
// reglas, en src/features/social/avisos/__tests__/avisos.test.js. Capturas y vídeos en qa-report/v1169-avisos/. Emulación: no
// equivale a un iPhone real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { abrirLaCaja, luegoAlAnuncio } from './cajaMiniatura';
import { SALA } from './v190-apoyo';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const uid = (h) => `${h.repeat(8)}-${h.repeat(4)}-4${h.repeat(3)}-8${h.repeat(3)}-${h.repeat(12)}`;
const BRUNO = uid('b');
const CARLA = uid('c');
const DANI = uid('d');
const DIR = join('qa-report', 'v1169-avisos');
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const GATO = [[25, 100], [20, 60], [22, 22], [45, 40], [75, 40], [98, 22], [100, 60], [95, 100], [60, 110], [25, 100]];
const DIB = { v: 1, s: [{ c: 0, p: GATO.flat() }, { c: 0, p: [43, 62, 46, 66] }, { c: 0, p: [77, 62, 74, 66] }, { c: 1, p: [56, 76, 64, 76, 60, 81, 56, 76] }] };

const hace = (h) => new Date(Date.now() - h * 3600000).toISOString();

function semilla({ nada = false, sinServidor = false } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], edificio_llaves: [] });
  mock.db.vecinosSocial = true;
  const perfil = (user_id, alias, avatar_id) => mock.db.profiles.push({ user_id, alias, avatar_id, community_enabled: true });
  perfil(ANA.id, 'Ana lectora', 'gato-lector');
  perfil(BRUNO, 'Bruno', 'lector-farol');
  perfil(CARLA, 'Carla', 'gato-lector');
  perfil(DANI, 'Dani', 'lector-farol');
  const sigue = (a, b) => mock.db.follows.push({ follower: a, followed: b, created_at: '2026-11-20T10:00:00.000Z' });
  sigue(ANA.id, BRUNO);
  sigue(BRUNO, ANA.id);
  sigue(ANA.id, CARLA);
  sigue(CARLA, ANA.id);
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-ana', puerta: '2B' }, { user_id: BRUNO, edificio: 'edificio-bruno', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() }, { user_id: BRUNO, layout: SALA });
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  inv.puf = 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  if (!sinServidor) {
    mock.db.regalosAmigos = true;
    mock.db.amigos = { codigos: { [ANA.id]: 'ANAK7Q2M' }, lectura: {}, recomendaciones: [], juntos: [] };
  }
  const tablon = { recibidas: [] };
  if (!nada && !sinServidor) {
    mock.db.piso_regalos = [{ id: 1, de: BRUNO, para: ANA.id, mueble: 'puf', creado: hace(3), abierto: null }];
    mock.db.amigos.recomendaciones.push({ id: 'r1', de: BRUNO, para: ANA.id, titulo: 'Orgullo y prejuicio', autor: 'Jane Austen', frase: 'te_gustara', creada: hace(26), vista: false });
    mock.db.amigos.juntos.push({ id: 'j-carla', de: CARLA, para: ANA.id, titulo: 'Rebeca', autor: 'Daphne du Maurier', estado: 'invitada', avances: {}, creada: hace(5) });
    mock.db.edificio_llaves.push({ codigo: 'BRUNWK3Y', edificio: 'edificio-bruno', de: BRUNO, para: ANA.id, caduca: new Date(Date.now() + 5 * 86400000).toISOString() });
    tablon.recibidas.push(
      { id: 'a0000000-0000-4000-8000-000000000001', sender_id: CARLA, alias: 'Carla', body: '¡Qué bonita tu estantería!', dibujo: null, recortado: false, style: 'crema', spoiler: false, author_allows_public: true, created_at: hace(1), read_at: null, withdrawn_at: null },
      { id: 'a0000000-0000-4000-8000-000000000002', sender_id: DANI, alias: 'Dani', body: '', dibujo: DIB, recortado: true, style: 'crema', spoiler: false, author_allows_public: true, created_at: hace(50), read_at: null, withdrawn_at: null },
      { id: 'a0000000-0000-4000-8000-000000000003', sender_id: CARLA, alias: 'Carla', body: 'Una vieja', dibujo: null, recortado: false, style: 'crema', spoiler: false, author_allows_public: true, created_at: hace(90), read_at: hace(80), withdrawn_at: null },
    );
  }
  return { mock, tablon: sinServidor ? null : tablon };
}

/** El tablón, como el servidor con su migración (como en tablon.spec.js), con lo recibido de la semilla. */
async function servidorTablon(page, t) {
  if (!t) return;
  await page.route(/\/rest\/v1\/rpc\/(tablon_[a-z_]+)/, async (route) => {
    const name = route.request().url().match(/rpc\/(tablon_[a-z_]+)/)[1];
    const body = route.request().postDataJSON() ?? {};
    const json = (v) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(v) });
    if (name === 'tablon_cargar') return json({ tablero: { acepta: true, activa: 'c1', publica: null }, composiciones: [{ id: 'c1', title: 'Composición 1', visibility: 'private', revision: 1 }], actual: { id: 'c1', title: 'Composición 1', visibility: 'private', revision: 1, bounds: {}, items: [], edges: [] }, recibidas: t.recibidas, sin_leer: t.recibidas.filter((n) => !n.read_at).length, avisos: [] });
    if (name === 'tablon_leer_nota') {
      const n = t.recibidas.find((x) => x.id === body.nota);
      if (n) n.read_at = new Date().toISOString();
      return json(null);
    }
    return json(null);
  });
}

const shot = async (page, info, nombre) => {
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(DIR, info.project.name, `${nombre}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${nombre}`).toBe(true);
};

/** Tu piso y, desde el menú de accesos, el ordenador. */
async function ordenador(page, { mock, tablon }) {
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
  await mock.attach(page, ANA);
  await servidorTablon(page, tablon);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Ordenador', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
}

const tarjeta = (page) => page.locator('.pp-av-card');
const app = (page) => page.locator('[data-pc-app="avisos"]');

test.use({ video: 'on' });

test.beforeEach(({}, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
});

test('la tarjeta «Avisos» del escritorio y la pantalla con todo lo que te ha llegado', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await ordenador(page, semilla());
  // Donde estaba Amigos, los avisos: seis por ver (la nota ya leída no cuenta)
  await expect(tarjeta(page).getByRole('heading')).toContainText('Avisos');
  await expect(tarjeta(page).locator('.pp-av-nuevos')).toHaveText('6 nuevos', { timeout: 15000 });
  await expect(tarjeta(page).locator('.pp-av-fila')).toHaveCount(3);
  // Primero lo que no caduca solo (la llave y la propuesta), después lo más reciente
  await expect(tarjeta(page).locator('.pp-av-fila').first()).toContainText('Bruno te ha dado la llave de su edificio.');
  await expect(tarjeta(page).locator('.pp-av-fila').nth(1)).toContainText('Carla te propone leer «Rebeca» a la vez.');
  await expect(tarjeta(page).locator('.pp-av-fila').nth(2)).toContainText('Carla te ha dejado un post-it en tu tablón.');
  await expect(page.locator('.pp-am-card')).toHaveCount(0);
  await tarjeta(page).evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await shot(page, info, '1-tarjeta-avisos');

  await tarjeta(page).getByRole('button', { name: 'Ver los 6 avisos' }).click();
  await expect(app(page)).toBeVisible();
  const items = app(page).locator('.pp-av-item');
  await expect(items).toHaveCount(6);
  await expect(items.nth(3)).toContainText('Bruno te ha dejado un regalo envuelto en tu piso.');
  await expect(items.nth(4)).toContainText('Bruno te recomienda «Orgullo y prejuicio».');
  await expect(items.nth(5)).toContainText('Dani te ha dejado un dibujo en tu tablón.');
  await expect(items.nth(3).locator('.pp-btn')).toHaveText('Abrirlo en tu piso');
  await expect(items.nth(5).locator('.pp-btn')).toHaveText('Verlo en tu tablón');
  // 1.230: cada aviso lleva además su × para quitarlo
  await expect(items.first().locator('.pp-btn')).toHaveText('Verlo en Amigos');
  // Cada botón, 44 px para el dedo
  for (const alto of await items.locator('button').evaluateAll((bs) => bs.map((b) => b.offsetHeight))) expect(alto).toBeGreaterThanOrEqual(44);
  await shot(page, info, '2-pantalla-avisos');
  await items.nth(5).evaluate((n) => n.scrollIntoView({ block: 'end' }));
  await shot(page, info, '3-pantalla-avisos-abajo');
  // 1.189 · Sin cajón de aplicaciones: los avisos son la tarjeta del escritorio, y no hay otro «Avisos» ni «Amigos» en él
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
  await expect(page.locator('.pp-av-card button[data-name="Ver los avisos"]')).toBeVisible();
  await expect(page.locator('.pp-desk button[data-name="Avisos"], .pp-desk button[data-name="Amigos"]')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('el regalo lleva a tu piso, donde está envuelto; al abrirlo, el aviso se va', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const s = semilla();
  await ordenador(page, s);
  await tarjeta(page).getByRole('button', { name: /Ver los/ }).click();
  // Ir al piso es salir del ordenador (como «Salir»): la caja espera junto a tu puerta
  await app(page).getByRole('button', { name: /^Abrirlo en tu piso/ }).click();
  await luegoAlAnuncio(page, 20000);
  const caja = page.getByRole('button', { name: 'Abrir el regalo de Bruno' });
  await expect(caja).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toHaveCount(0);
  await page.waitForTimeout(900);
  // Aquí la puerta queda fuera de la vista y la caja espera en el borde: entera, con su etiqueta, y lejos de Libo
  const choque = await page.evaluate(() => {
    const caja = document.querySelector('.caja-mini__suelo');
    const r = caja.getBoundingClientRect();
    const e = caja.querySelector('.caja-mini__etiqueta').getBoundingClientRect();
    const libo = document.querySelector('.libo-rincon')?.getBoundingClientRect();
    const corta = (a, z) => z && a.left < z.right && a.right > z.left && a.top < z.bottom && a.bottom > z.top;
    return { libo: corta(r, libo) || corta(e, libo), fuera: e.left < 2 || e.right > innerWidth - 2 };
  });
  expect(choque).toEqual({ libo: false, fuera: false });
  await shot(page, info, '4-el-regalo-en-tu-piso');
  await caja.click();
  const nota = page.getByRole('dialog', { name: 'Un regalo de Bruno' });
  await abrirLaCaja(page, { mesa: nota, gestos: false });
  await expect(nota.getByRole('heading', { name: 'Puf' })).toBeVisible({ timeout: 8000 });
  await nota.getByRole('button', { name: 'Gracias' }).click();
  expect(s.mock.db.piso_regalos[0].abierto).toBeTruthy();
  // De vuelta al ordenador: quedan cinco
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Ordenador', exact: true }).click();
  await expect(tarjeta(page).locator('.pp-av-nuevos')).toHaveText('5 nuevos', { timeout: 15000 });
  await expect(tarjeta(page)).not.toContainText('regalo');
  expect(errores).toEqual([]);
});

test('el post-it y el dibujo llevan a Recibidas de tu tablón; al leerlos, el aviso se va', async ({ page }, info) => {
  test.setTimeout(150000);
  const s = semilla();
  await ordenador(page, s);
  await tarjeta(page).locator('.pp-av-fila', { hasText: 'post-it' }).click();
  const recibidas = page.getByRole('dialog', { name: /Recibidas/ });
  await expect(recibidas).toBeVisible({ timeout: 20000 });
  await expect(recibidas.locator('li[data-unread="si"]')).toHaveCount(2);
  await shot(page, info, '5-recibidas-del-tablon');
  // Leer el post-it de Carla
  await recibidas.getByRole('button', { name: /Carla.*estantería/ }).click();
  await expect.poll(() => s.tablon.recibidas[0].read_at).toBeTruthy();
  // Atrás (detalle → Recibidas → tablón → ordenador): el post-it ya no es un aviso
  for (let i = 0; i < 4 && !(await page.getByRole('heading', { name: 'Mi escritorio' }).isVisible()); i++) {
    await page.goBack();
    await page.waitForTimeout(500);
  }
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
  await expect(tarjeta(page).locator('.pp-av-nuevos')).toHaveText('5 nuevos', { timeout: 15000 });
  await expect(tarjeta(page)).not.toContainText('post-it');
});

test('lo de amigos lleva a la Comunidad, en Amigos; al verla, la recomendación deja de ser aviso', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await ordenador(page, semilla());
  await tarjeta(page).locator('.pp-av-fila', { hasText: 'llave' }).click();
  await expect(page.getByRole('tab', { name: 'Amigos' })).toHaveAttribute('aria-selected', 'true', { timeout: 15000 });
  const llega = page.locator('.am--comunidad .am-carta--llave');
  await expect(llega).toContainText('Bruno te ha dado la llave de su edificio.');
  await shot(page, info, '6-amigos-desde-un-aviso');
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
  // La recomendación ya se ha visto en Amigos: quedan cinco
  await expect(tarjeta(page).locator('.pp-av-nuevos')).toHaveText('5 nuevos', { timeout: 15000 });
  await tarjeta(page).getByRole('button', { name: /Ver los/ }).click();
  await expect(app(page).locator('.pp-av-item')).toHaveCount(5);
  await expect(app(page)).not.toContainText('Orgullo y prejuicio');
  expect(errores).toEqual([]);
});

test('sin nada nuevo, y en un servidor sin esas migraciones, lo dice sin romper nada', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await ordenador(page, semilla({ nada: true }));
  await expect(tarjeta(page)).toContainText('Nada nuevo. Aquí te llegarán regalos, post-its, dibujos, recomendaciones, propuestas para leer a la vez, llaves y quien quiere ser tu amigo.', { timeout: 15000 });
  await expect(tarjeta(page).locator('.pp-av-nuevos')).toHaveCount(0);
  await tarjeta(page).evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await shot(page, info, '7-nada-nuevo');
  await page.close();
  expect(errores).toEqual([]);
});

test('sin las migraciones de regalos, tablón y Amigos, la tarjeta sigue ahí y vacía', async ({ page }) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await ordenador(page, semilla({ sinServidor: true }));
  await expect(tarjeta(page)).toContainText('Nada nuevo.', { timeout: 15000 });
  await tarjeta(page).getByRole('button', { name: 'Ver los avisos' }).click();
  await expect(app(page)).toContainText('Nada nuevo.');
  expect(errores).toEqual([]);
});
