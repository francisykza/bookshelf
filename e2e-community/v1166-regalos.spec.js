// 1.166 · Regalos que se ven (docs/qa/comunidad-amigos.md, bloque 1; Francisco, 28-11-2026: «no veo la opción de dejar regalos y
// que luego se vea el regalo [...] en la habitación de la otra persona envuelto y que le des y salga el objeto»). A un amigo
// (os seguís los dos) se le regala también desde Comunidad, aunque viva en otro edificio; a quien lo recibe le espera envuelto
// junto a su puerta y, al tocarlo, se desenvuelve y sale el mueble. Supabase simulado y cuentas de prueba. Emulación: no
// equivale a un iPhone real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { SALA } from './v190-apoyo';
import { abrirLaCaja, luegoAlAnuncio } from './cajaMiniatura';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const BRUNO = { id: '22222222-2222-4222-8222-222222222222', email: 'bruno@ejemplo.test' };
const DIR = join('qa-report', 'v1166-regalos');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

/** Ana y Bruno son amigos (se siguen los dos) y viven en edificios distintos. */
function semilla({ regaloPendiente = false } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.vecinosSocial = true;
  mock.db.regalosAmigos = true;
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true }, { user_id: BRUNO.id, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true });
  mock.db.follows.push({ follower: ANA.id, followed: BRUNO.id }, { follower: BRUNO.id, followed: ANA.id });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' }, { user_id: BRUNO.id, edificio: 'edificio-2', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() }, { user_id: BRUNO.id, layout: SALA });
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  inv.puf = 2;
  const binv = {};
  for (const i of SALA.items) binv[i.id] = (binv[i.id] ?? 0) + 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 }, [BRUNO.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv, [BRUNO.id]: binv };
  if (regaloPendiente) {
    binv.puf = (binv.puf ?? 0) + 1;
    mock.db.piso_regalos = [{ id: 1, de: ANA.id, para: BRUNO.id, mueble: 'puf', creado: new Date().toISOString(), abierto: null }];
  }
  return mock;
}

test('regalar a un amigo desde Comunidad: «Un regalo» en la barra y le llega envuelto', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('v1166-nav')) return;
    sessionStorage.setItem('v1166-nav', '1');
    history.replaceState({ bookshelf: { loc: { view: 'room', panel: { type: 'social', tab: 'lectores' } }, depth: 0, parent: null } }, '');
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visitar el piso de Bruno' }).click({ timeout: 20000 });
  const piso = page.getByRole('dialog', { name: 'Piso de Bruno' });
  await expect(piso.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  // Vive en otro edificio, pero es tu amigo: «Un regalo» está en la barra (1.182; antes, una caja junto a su puerta)
  const caja = piso.getByRole('button', { name: 'Dejarle un regalo a Bruno' });
  await expect(caja).toBeVisible({ timeout: 10000 });
  const vp = page.viewportSize();
  const b = await caja.boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
  expect(b.width).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(800);
  await shot(page, info, '1-visita-con-caja');
  await caja.click();
  const nota = piso.getByRole('dialog', { name: 'Un regalo para Bruno' });
  await nota.getByRole('button', { name: /^Puf/ }).click();
  await page.waitForTimeout(300);
  await shot(page, info, '2-elegir');
  await nota.getByRole('button', { name: 'Envolverlo y dejárselo' }).click();
  await expect(nota.getByText('Le has regalado: puf. Le llegará envuelto a su piso. Mañana podrás regalar otro.')).toBeVisible();
  // Le llega envuelto: es suyo, pero aún sin abrir
  expect(mock.db.piso_inventario[BRUNO.id].puf).toBe(1);
  expect(mock.db.piso_regalos).toEqual([expect.objectContaining({ de: ANA.id, para: BRUNO.id, mueble: 'puf', abierto: null })]);
  await page.waitForTimeout(300);
  await shot(page, info, '3-regalado');
  expect(errores).toEqual([]);
});

test('a quien no es tu amigo no se le puede regalar', async ({ page }) => {
  test.setTimeout(120000);
  const mock = semilla();
  // Ana sigue a Bruno, pero Bruno no a Ana
  mock.db.follows.splice(1, 1);
  await mock.attach(page, ANA);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('v1166-nav')) return;
    sessionStorage.setItem('v1166-nav', '1');
    history.replaceState({ bookshelf: { loc: { view: 'room', panel: { type: 'social', tab: 'lectores' } }, depth: 0, parent: null } }, '');
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visitar el piso de Bruno' }).click({ timeout: 20000 });
  const piso = page.getByRole('dialog', { name: 'Piso de Bruno' });
  await expect(piso.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await expect(piso.getByRole('button', { name: /regalo/ })).toHaveCount(0);
});

// 1.193 · Ya no es un dibujo plano junto a la puerta: es la caja 3D envuelta en papel de regalo y se abre a mano
// (v1193-caja-pedido-regalo lo recorre con los gestos); aquí, con un toque por paso
test('el regalo envuelto en tu piso: se abre a mano y sale el mueble', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla({ regaloPendiente: true });
  await mock.attach(page, BRUNO);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await luegoAlAnuncio(page);
  // Junto a tu puerta, la caja envuelta, dentro de la pantalla
  const caja = page.getByRole('button', { name: 'Abrir el regalo de Ana lectora' });
  await expect(caja).toBeVisible({ timeout: 10000 });
  const vp = page.viewportSize();
  const b = await caja.boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
  expect(b.y + b.height).toBeLessThanOrEqual(vp.height);
  expect(b.width).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(800);
  // 1.169.1: ni la caja ni su etiqueta quedan debajo de Libo ni se salen por el lado
  const choque = await page.evaluate(() => {
    const caja = document.querySelector('.caja-mini__suelo');
    const r = caja.getBoundingClientRect();
    const e = caja.querySelector('.caja-mini__etiqueta').getBoundingClientRect();
    const libo = document.querySelector('.libo-rincon')?.getBoundingClientRect();
    const corta = (a, z) => z && a.left < z.right && a.right > z.left && a.top < z.bottom && a.bottom > z.top;
    return { libo: corta(r, libo) || corta(e, libo), fuera: e.left < 2 || e.right > innerWidth - 2 };
  });
  expect(choque).toEqual({ libo: false, fuera: false });
  await shot(page, info, '4-envuelto-en-tu-piso');
  await caja.click();
  const nota = page.getByRole('dialog', { name: 'Un regalo de Ana lectora' });
  await expect(nota).toBeVisible();
  await abrirLaCaja(page, { mesa: nota, gestos: false, alPaso: (p) => p === 'abierta' && shot(page, info, '5-desenvolviendo') });
  await expect(nota.getByRole('heading', { name: 'Puf' })).toBeVisible({ timeout: 5000 });
  await page.waitForTimeout(700);
  await shot(page, info, '6-el-mueble');
  // El servidor lo da por abierto; el mueble ya era suyo (no se suma otra vez)
  expect(mock.db.piso_regalos[0].abierto).toBeTruthy();
  expect(mock.db.piso_inventario[BRUNO.id].puf).toBe(1);
  await nota.getByRole('button', { name: 'Gracias' }).click();
  await expect(nota).toHaveCount(0);
  await expect(caja).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('con movimiento reducido, cada paso directo; Atrás deja el mueble en la balda', async ({ browser }) => {
  test.setTimeout(150000);
  const context = await browser.newContext({ baseURL: 'http://localhost:5196', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce', locale: 'es-ES' });
  const page = await context.newPage();
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
  const mock = semilla({ regaloPendiente: true });
  await mock.attach(page, BRUNO);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await luegoAlAnuncio(page);
  await page.getByRole('button', { name: 'Abrir el regalo de Ana lectora' }).click({ timeout: 10000 });
  const nota = page.getByRole('dialog', { name: 'Un regalo de Ana lectora' });
  await abrirLaCaja(page, { mesa: nota, gestos: false });
  await expect(nota.getByRole('heading', { name: 'Puf' })).toBeVisible();
  await page.goBack();
  await expect(nota).toHaveCount(0);
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible();
  await context.close();
});
