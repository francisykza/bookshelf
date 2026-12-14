// 1.250 · Vivir en el edificio de un amigo (SPEC §250; Francisco, 14-12-2026, «Sí, constrúyela»): Ana se lo pide a Bruno desde su
// ficha, eligiendo puerta; Bruno le dice que sí (aquí, en el servidor simulado) y ella ve «Ya vives con Bruno» con sus muebles de
// siempre; si ya la había invitado, se muda al momento; y a Ana también se lo piden, y contesta desde sus avisos o en la calle.
// Supabase simulado, nunca una cuenta real. Capturas y vídeos en qa-report/v1250-mudanza/. Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { alEdificio } from './entrada';
import { createMockSupabase } from './mockSupabase';
import { ANA, SALA } from './v190-apoyo';

const DIR = join('qa-report', 'v1250-mudanza');
const uid = (h) => `${h.repeat(8)}-${h.repeat(4)}-4${h.repeat(3)}-8${h.repeat(3)}-${h.repeat(12)}`;
const BRUNO = uid('b');
const CARLA = uid('c');

function seed({ invitada = false, pide = false } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], edificio_llaves: [], edificio_peticiones: [] });
  const { db } = mock;
  const perfil = (user_id, alias, avatar_id) => db.profiles.push({ user_id, alias, avatar_id, community_enabled: true });
  perfil(ANA.id, 'Ana lectora', 'gato-lector');
  perfil(BRUNO, 'Bruno', 'lector-farol');
  perfil(CARLA, 'Carla', 'gato-lector');
  db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-ana', puerta: '2B' }, { user_id: BRUNO, edificio: 'edificio-bruno', puerta: '1A' }, { user_id: CARLA, edificio: 'edificio-bruno', puerta: '3A' });
  for (const u of [ANA.id, BRUNO, CARLA]) db.pisos.push({ user_id: u, layout: structuredClone(SALA) });
  const sigue = (follower, followed) => db.follows.push({ follower, followed, created_at: '2026-11-20T10:00:00.000Z' });
  sigue(ANA.id, BRUNO);
  sigue(BRUNO, ANA.id);
  db.amigos = { codigos: { [ANA.id]: 'ANAK7Q2M' }, lectura: {}, recomendaciones: [], juntos: [] };
  if (invitada) db.edificio_llaves.push({ codigo: 'PUERTA23', edificio: 'edificio-bruno', de: BRUNO, para: ANA.id, caduca: new Date(Date.now() + 5 * 86400000).toISOString() });
  if (pide) db.edificio_peticiones.push({ id: uid('1'), de: BRUNO, para: ANA.id, puerta: '1B', estado: 'pendiente', creada: new Date().toISOString(), vista: false });
  return mock;
}

async function alPiso(page, mock) {
  await page.addInitScript(() => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
  });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
}
async function aAmigos(page) {
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: /^Amigos/ }).click();
  await expect(page.locator('.am-ficha')).toBeVisible({ timeout: 15000 });
}
// Vuelve a abrir la app en su piso (sin el panel que quedara en el historial)
async function reabrir(page) {
  await page.waitForTimeout(600);
  await page.evaluate(() => history.replaceState(null, ''));
  await page.goto('/?inicio=habitacion');
}
const shot = async (page, info, nombre) => {
  const dir = join(DIR, info.project.name);
  mkdirSync(dir, { recursive: true });
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(dir, `${nombre}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${nombre}`).toBe(true);
};
const hoja = (page, name) => page.getByRole('dialog', { name });
const miPiso = (mock) => JSON.stringify(mock.db.pisos.find((p) => p.user_id === ANA.id).layout);
const miCasa = (mock) => mock.db.edificio_vecinos.find((v) => v.user_id === ANA.id);

test.use({ video: 'on' });
test.beforeEach(({}, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical');
});

test('se lo pides, dice que sí y entras en tu piso de siempre', async ({ page }, info) => {
  test.setTimeout(180000);
  const mock = seed();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await alPiso(page, mock);
  const antes = miPiso(mock);
  await aAmigos(page);
  const boton = page.getByRole('button', { name: 'Vivir en su edificio' });
  await boton.scrollIntoViewIfNeeded();
  await shot(page, info, '1-ficha');
  await boton.click();
  const h = hoja(page, 'Vivir con Bruno');
  await expect(h.getByRole('radio')).toHaveCount(6);
  await expect(h.getByRole('radio', { name: '1.º A: vive Bruno' })).toBeDisabled();
  await expect(h.getByRole('radio', { name: '3.º A: vive Carla' })).toBeDisabled();
  // De entrada, su puerta de siempre
  await expect(h.getByRole('radio', { name: '2.º B: libre' })).toBeChecked();
  await h.getByRole('radio', { name: '1.º B: libre' }).click();
  await shot(page, info, '2-elegir-puerta');
  await h.getByRole('button', { name: 'Pedírselo a Bruno' }).click();
  await expect(h).toContainText('Le has pedido el 1.º B.');
  await shot(page, info, '3-pedido');
  expect(miCasa(mock).edificio).toBe('edificio-ana');
  await h.getByRole('button', { name: 'Entendido' }).click();
  await expect(page.locator('.am-ficha')).toContainText('Mudanza pedida');

  // Bruno dice que sí desde su móvil; Ana vuelve a entrar
  mock.db.edificio_peticiones[0].estado = 'aceptada';
  Object.assign(miCasa(mock), { edificio: 'edificio-bruno', puerta: '1B' });
  await reabrir(page);
  const ya = hoja(page, 'Ya vives con Bruno');
  await expect(ya).toBeVisible({ timeout: 30000 });
  await expect(ya).toContainText('Tus muebles están donde los dejaste.');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await shot(page, info, '4-ya-vives');
  await ya.getByRole('button', { name: 'Ver la calle' }).click();
  await expect(page.getByRole('heading', { name: /Tu puerta: 1\.º B/ })).toBeAttached({ timeout: 30000 });
  await page.waitForTimeout(2500);
  await shot(page, info, '5-la-calle');
  await expect(ya).toHaveCount(0);
  expect(miPiso(mock)).toBe(antes);
  // Y no vuelve a salir
  await reabrir(page);
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await expect(hoja(page, 'Ya vives con Bruno')).toHaveCount(0);
  await shot(page, info, '6-mi-piso-igual');
  expect(errores).toEqual([]);
});

test('si ya te había invitado, te mudas al momento; y puedes volver a vivir por tu cuenta', async ({ page }, info) => {
  test.setTimeout(180000);
  const mock = seed({ invitada: true });
  await alPiso(page, mock);
  const antes = miPiso(mock);
  await aAmigos(page);
  await page.locator('.am-carta--llave').getByRole('button', { name: 'Mudarme' }).click();
  const h = hoja(page, 'Vivir con Bruno');
  await expect(h).toContainText('Bruno ya te ha invitado: te mudas al momento.');
  await shot(page, info, '7-invitada');
  await h.getByRole('button', { name: 'Mudarme al 2.º B' }).click();
  const ya = hoja(page, 'Ya vives con Bruno');
  await expect(ya).toBeVisible();
  await ya.getByRole('button', { name: 'Entrar en mi piso' }).click();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole('dialog', { name: 'Ya vives con Bruno' })).toHaveCount(0);
  expect(miCasa(mock)).toMatchObject({ edificio: 'edificio-bruno', puerta: '2B' });
  expect(miPiso(mock)).toBe(antes);

  const portal = await alEdificio(page);
  await portal.getByRole('button', { name: /telefonillo/i }).first().click();
  const tel = page.locator('.ed-tel__placa');
  await tel.getByRole('button', { name: 'Volver a vivir por mi cuenta' }).click();
  await shot(page, info, '8-volver-por-mi-cuenta');
  await tel.getByRole('button', { name: 'Sí, me mudo' }).click();
  await expect(page.locator('.ed-tel-hecho')).toContainText('tu propio edificio');
  expect(miPiso(mock)).toBe(antes);
});

test('te lo piden: sale en la calle y en los avisos, y contestas de un toque', async ({ page }, info) => {
  test.setTimeout(180000);
  const mock = seed({ pide: true });
  await alPiso(page, mock);
  // En el ordenador, el aviso se contesta ahí mismo
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Ordenador', exact: true }).click();
  const fila = page.locator('.pp-av-card .pp-av-fila').first();
  await expect(fila).toContainText('Bruno quiere vivir en tu edificio.', { timeout: 15000 });
  await fila.scrollIntoViewIfNeeded();
  await shot(page, info, '9-aviso');
  await fila.click();
  const h = hoja(page, 'Bruno quiere vivir aquí');
  await expect(h).toContainText('te pide el 1.º B de tu edificio');
  await page.goBack();
  await expect(h).toHaveCount(0);
  // Sin contestar, sale también al bajar a la calle
  await reabrir(page);
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await alEdificio(page);
  await expect(h).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(2000);
  await shot(page, info, '10-quiere-vivir-aqui');
  await h.getByRole('button', { name: 'Sí, que venga' }).click();
  const dentro = hoja(page, 'Bruno ya vive aquí');
  await expect(dentro).toContainText('Bruno ya vive en el 1.º B');
  await shot(page, info, '11-ya-vive');
  await dentro.getByRole('button', { name: 'Entendido' }).click();
  expect(mock.db.edificio_vecinos.find((v) => v.user_id === BRUNO)).toMatchObject({ edificio: 'edificio-ana', puerta: '1B' });
  await page.waitForTimeout(1500);
  await shot(page, info, '12-vecino-nuevo');
});

test('también desde su piso, al visitarlo', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = seed();
  await alPiso(page, mock);
  await aAmigos(page);
  await page.getByRole('button', { name: 'Visitar su piso' }).click();
  const boton = page.locator('.visita-lector').getByRole('button', { name: 'Vivir en su edificio' });
  await expect(boton).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(3500);
  await shot(page, info, '13-en-su-piso');
  await boton.click();
  await expect(hoja(page, 'Vivir con Bruno').getByRole('radio')).toHaveCount(6);
});
