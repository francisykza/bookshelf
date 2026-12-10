// 1.71 (SPEC §71) · Vecinos, con Supabase simulado: en el piso de un vecino, «me gusta» a un mueble tocándolo, firmar
// su libro de visitas con una frase cerrada y regalarle una copia libre; en el tuyo, el buzón del portal enseña
// regalos y firmas, y tus muebles dicen cuántos «me gusta» tienen. 1.78: sin sellos; un regalo al día, solo hasta
// «raro» y de lo que tengas más de uno; lo leído del buzón deja de avisar. La autorización real está en
// src/features/edificio/__tests__/vecinos.rls.test.js.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const BRUNO = { id: '22222222-2222-4222-8222-222222222222', email: 'bruno@ejemplo.test' };
const SOFA = { uid: 1, id: 'sofa', x: 3, y: 1, rot: 0, tono: 1 };

async function shot(page, info, name) {
  const dir = join('qa-report', 'screenshots-community', info.project.name);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.vecinosSocial = true;
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true }, { user_id: BRUNO.id, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' }, { user_id: BRUNO.id, edificio: 'edificio-1', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() }, { user_id: BRUNO.id, layout: { v: 1, pared: 'salvia', suelo: 'damero', items: [SOFA, { uid: 2, id: 'mesa-baja', x: 3, y: 4, rot: 0, tono: 0 }] } });
  // Ana tiene lo de su piso inicial y dos pufs guardados (libres)
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  inv.puf = 2;
  // Un gato dormido (raro, solo uno) y dos rosas de estrellas (místico): ninguno se puede regalar
  inv.gato = 1;
  inv['rosa-estrellas'] = 2;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 }, [BRUNO.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv, [BRUNO.id]: { sofa: 1, 'mesa-baja': 1 } };
  return mock;
}

async function toPortal(page, mock, user) {
  await mock.attach(page, user);
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
  await page.goto('/');
  await alEdificio(page);
  return page.getByRole('dialog', { name: 'El edificio del puerto' });
}

test('en el piso de un vecino: libro de visitas y regalo', async ({ page }, info) => {
  test.skip(!/320x640|390x844|1440x900/.test(info.project.name), '320, 390 (Chromium y WebKit) y escritorio');
  const mock = seed();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const panel = await toPortal(page, mock, ANA);
  await panel.getByRole('button', { name: 'Llamar y entrar en el piso de Bruno, 1.º A' }).click({ timeout: 15000 });
  const bruno = page.getByRole('dialog', { name: 'Piso de Bruno' });
  // 1.155: la visita es en 3D, sin los «me gusta» por mueble de la vista isométrica
  await expect(page.locator('.ed-visita3d .plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await expect(bruno.getByRole('button', { name: /^Me gusta/ })).toHaveCount(0);
  // 1.164: sin pestañas; 1.182: el libro de visitas (sin la migración del tablón) y el regalo, en la barra de abajo
  await expect(bruno.getByRole('tablist')).toHaveCount(0);

  // Libro de visitas: una frase cerrada
  await bruno.getByRole('button', { name: 'Firmar el libro de visitas de Bruno' }).click();
  // 1.78: ya no hay sellos
  await expect(bruno.getByRole('button', { name: 'Menuda estantería' })).toHaveCount(0);
  await bruno.getByRole('button', { name: 'Vuelvo pronto' }).click();
  await expect(bruno.getByText('Has firmado su libro: «Vuelvo pronto».')).toBeVisible();
  await expect(bruno.getByRole('button', { name: 'Vuelvo pronto' })).toHaveAttribute('aria-pressed', 'true');
  expect(mock.db.piso_visitas).toEqual([expect.objectContaining({ piso: BRUNO.id, de: ANA.id, frase: 'pronto' })]);
  await shot(page, info, 'v171-libro');

  // Regalar: solo lo que te sobra (los pufs; del gato y del sillón tienes uno, y lo místico no se regala); se elige y se confirma
  await bruno.getByRole('button', { name: 'Cerrar la nota' }).click();
  await bruno.getByRole('button', { name: 'Dejarle un regalo a Bruno' }).click();
  await expect(bruno.getByRole('group', { name: 'Elige qué regalarle' }).getByRole('button')).toHaveText(['Puf×2']);
  await bruno.getByRole('button', { name: 'Puf (tienes 2 libres)' }).click();
  await shot(page, info, 'v171-regalar');
  await bruno.getByRole('button', { name: 'Envolverlo y dejárselo' }).click();
  await expect(bruno.getByText('Le has regalado: puf. Le llegará envuelto a su piso. Mañana podrás regalar otro.')).toBeVisible();
  await expect(bruno.getByRole('group', { name: 'Elige qué regalarle' })).toHaveCount(0);
  expect(mock.db.piso_inventario[BRUNO.id].puf).toBe(1);
  expect(mock.db.piso_inventario[ANA.id].puf).toBe(1);
  // Uno al día: la caja se cierra y, al volver a abrirla, lo dice, sin nada que elegir
  await bruno.getByRole('button', { name: 'Cerrar la nota' }).click();
  await bruno.getByRole('button', { name: /Ya le has hecho tu regalo de hoy a Bruno/ }).click();
  await expect(bruno.getByText('Ya has hecho tu regalo de hoy; mañana, otro.')).toBeVisible();
  await shot(page, info, 'v178-regalo-hecho');
  expect(errors).toEqual([]);
});

test('en tu piso: el buzón enseña regalos y firmas, y tus muebles sus «me gusta»', async ({ page }, info) => {
  test.skip(true, '1.240 (punto 9): sin la vista isométrica de tu piso fuera de Decorar; el personaje, el armario antiguo, la hoja «Hoy», los «me gusta» y las mascotas de ahí ya no están');
  test.skip(!/390x844|1440x900/.test(info.project.name), '390 (Chromium y WebKit) y escritorio');
  const mock = seed();
  mock.db.piso_regalos = [{ de: ANA.id, para: BRUNO.id, mueble: 'puf', creado: new Date().toISOString() }];
  mock.db.piso_visitas = [{ piso: BRUNO.id, de: ANA.id, dia: new Date().toISOString().slice(0, 10), frase: 'cafe', creado: new Date().toISOString() }];
  mock.db.piso_megusta = [{ piso: BRUNO.id, de: ANA.id, uid: 1, mueble: 'sofa' }];
  const panel = await toPortal(page, mock, BRUNO);
  // 1.73: el buzón está dibujado en la fachada; asoma una carta con cuántas cosas hay y se abre al tocarlo
  await expect(panel.getByRole('button', { name: 'Tu buzón: 2 cosas nuevas' })).toBeVisible({ timeout: 15000 });
  await expect(panel.locator('.ed-facade')).not.toHaveClass(/is-arriving/, { timeout: 5000 });
  await shot(page, info, 'v173-buzon-carta');
  await panel.getByRole('button', { name: 'Tu buzón: 2 cosas nuevas' }).click();
  const inbox = panel.getByRole('region', { name: 'Tu buzón' });
  await expect(inbox.getByText('Ana lectora te regaló: puf.')).toBeVisible({ timeout: 15000 });
  await expect(inbox.getByText('Ana lectora firmó en tu libro de visitas: «Otro día traigo café».')).toBeVisible();
  await shot(page, info, 'v171-buzon');
  // 1.78: leído, la carta se va (la nota sigue abierta hasta tocar fuera)
  await expect(panel.getByRole('button', { name: 'Tu buzón, ya leído' })).toBeVisible();
  await expect(panel.locator('.ed-mailbox__letter')).toHaveCount(0);
  // Tocar fuera cierra la nota
  await panel.locator('.ed-facade__art').click({ position: { x: 8, y: 80 } });
  await expect(inbox).toBeHidden();
  await panel.getByRole('button', { name: /^Entrar en tu piso/ }).click();
  const mine = page.getByRole('dialog', { name: 'Tu piso' });
  await expect(mine.getByRole('button', { name: 'Decorar' })).toBeVisible();
  const at = await page.evaluate(() => window.__edificioPiso.screenOfItem(1));
  await page.mouse.click(at.x, at.y);
  await expect(mine.locator('.ep-status')).toHaveText('Sofá · 1 me gusta');
  // En tu piso no hay «Me gusta» que dar
  await expect(mine.getByRole('button', { name: /^Me gusta/ })).toHaveCount(0);
  // Al salir al portal, el buzón no vuelve a avisar de lo ya leído, ni se queda abierta la nota
  await mine.getByRole('button', { name: 'Al edificio' }).click();
  await expect(panel.getByRole('button', { name: 'Tu buzón, ya leído' })).toBeVisible({ timeout: 15000 });
  await expect(panel.getByRole('region', { name: 'Tu buzón' })).toBeHidden();
  await expect(panel.locator('.ed-mailbox__letter')).toHaveCount(0);
  await shot(page, info, 'v178-buzon-leido');
});

test('sin la migración de vecinos: el piso del vecino solo se mira', async ({ page }, info) => {
  test.skip(!/390x844/.test(info.project.name), '390 (Chromium y WebKit)');
  const mock = seed();
  mock.db.vecinosSocial = false;
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const panel = await toPortal(page, mock, ANA);
  await panel.getByRole('button', { name: 'Llamar y entrar en el piso de Bruno, 1.º A' }).click({ timeout: 15000 });
  const bruno = page.getByRole('dialog', { name: 'Piso de Bruno' });
  await expect(page.locator('.ed-visita3d .plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await expect(bruno.locator('.ed-sellos')).toHaveCount(0);
  await expect(bruno.getByRole('tablist', { name: 'Qué hacer' })).toHaveCount(0);
  await expect(bruno.getByRole('button', { name: /^Me gusta/ })).toHaveCount(0);
  // 1.164: ni caja de regalo ni post-it; 1.182: ni la barra de abajo
  await expect(bruno.locator('.ed-visita3d__obj, .vh-barra')).toHaveCount(0);
  expect(errors).toEqual([]);
});
