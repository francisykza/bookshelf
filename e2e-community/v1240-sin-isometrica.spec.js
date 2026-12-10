// 1.240 · Punto 9 del encargo del 9-12-2026 («el armario [...] está escondido en la vista isométrica antigua del piso», que
// Francisco quiere quitar salvo en Decorar; «Llevarlo al piso 3D» para la mudanza): tu ventana de la fachada y «Entrar en tu
// piso» del telefonillo llevan a tu piso 3D, ya no a la isométrica; y «Tu mudanza» (los 6 muebles de inicio de una cuenta nueva)
// sale en Decorar. Capturas en qa-report/v1240/<proyecto>/ y vídeo.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const dir = (info) => join('qa-report', 'v1240', info.project.name);
const shot = async (page, info, n) => {
  mkdirSync(dir(info), { recursive: true });
  await page.screenshot({ path: join(dir(info), `${n}.png`) });
};

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    localStorage.setItem('bookshelf:telefonillo', '1');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

function semilla({ inicio = true } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: inicio, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  return mock;
}

const enTuPiso = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });

async function alPortal(page) {
  await page.getByRole('button', { name: 'Al edificio' }).first().click();
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await expect(portal.getByRole('button', { name: 'Coger la limusina al Gran Hotel' })).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(1500);
  return portal;
}

test('tu ventana y el telefonillo llevan a tu piso 3D, sin la vista isométrica', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await enTuPiso(page);

  // Desde tu ventana de la fachada
  let portal = await alPortal(page);
  await shot(page, info, '01-la-fachada');
  await portal.getByRole('button', { name: /^Entrar en tu piso/ }).click();
  await enTuPiso(page);
  await expect(page.locator('.ed-piso')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Armario' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ver como ficha' })).toHaveCount(0);
  await page.waitForTimeout(1200);
  await shot(page, info, '02-tu-ventana-lleva-al-3d');

  // Volver va al edificio, como siempre desde tu piso
  portal = await alPortal(page);
  // Desde el telefonillo
  await portal.getByRole('button', { name: /El telefonillo del portal/ }).click();
  const tel = page.locator('.ed-tel__placa');
  await expect(tel).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, info, '03-el-telefonillo');
  await tel.getByRole('button', { name: 'Entrar en tu piso, 2.º B' }).click();
  await enTuPiso(page);
  await expect(page.locator('.ed-piso')).toHaveCount(0);

  // Con la mudanza ya hecha, Decorar no la ofrece
  await page.getByRole('button', { name: 'Decorar', exact: true }).click();
  await expect(page.locator('.ep-canvas--3d canvas')).toHaveCount(1, { timeout: 20000 });
  await expect(page.getByRole('button', { name: /muebles de inicio/ })).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('una cuenta nueva elige sus 6 muebles de inicio en Decorar y aparecen en la balda', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla({ inicio: false });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await enTuPiso(page);
  await page.getByRole('button', { name: 'Decorar', exact: true }).click();
  await expect(page.locator('.ep-canvas--3d canvas')).toHaveCount(1, { timeout: 20000 });
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, { timeout: 30000 });
  const boton = page.getByRole('button', { name: 'Elige tus 6 muebles de inicio' });
  await expect(boton).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, info, '04-decorar-con-la-mudanza');
  // Al menos 44 px de alto
  expect((await boton.boundingBox()).height).toBeGreaterThanOrEqual(44);

  await boton.click();
  const hoja = page.getByRole('dialog', { name: 'Tu mudanza' });
  await expect(hoja).toBeVisible();
  const items = hoja.locator('.ed-start__item');
  const antes = { ...mock.db.piso_inventario[ANA.id] };
  const elegidos = [];
  for (let k = 0; k < 6; k += 1) {
    const it = items.nth(k % 3);
    elegidos.push(k % 3);
    await it.click();
  }
  await expect(hoja.getByRole('status')).toHaveText('La caja está llena.');
  await page.waitForTimeout(300);
  await shot(page, info, '05-la-caja-llena');
  // Escape la cierra sin elegir; al volver, la caja empieza vacía
  await page.keyboard.press('Escape');
  await expect(hoja).toHaveCount(0);
  expect(mock.db.piso_cuentas[ANA.id].inicio_elegido).toBe(false);
  await boton.click();
  await expect(hoja).toBeVisible();
  for (let k = 0; k < 6; k += 1) await items.nth(k % 3).click();
  await hoja.getByRole('button', { name: 'Llevármelos' }).click();
  await expect(hoja).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'Ya están en tu balda' })).toBeVisible();
  expect(mock.db.piso_cuentas[ANA.id].inicio_elegido).toBe(true);
  const despues = mock.db.piso_inventario[ANA.id];
  const sumados = Object.values(despues).reduce((a, b) => a + b, 0) - Object.values(antes).reduce((a, b) => a + b, 0);
  expect(sumados).toBe(6);
  await page.waitForTimeout(600);
  await shot(page, info, '06-ya-en-tu-balda');
  expect(errores).toEqual([]);
});
