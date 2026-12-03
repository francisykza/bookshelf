// 1.193 · La caja, también para lo comprado y lo regalado (Francisco, 2-12-2026: «Me gusta mucho lo de la caja [...] Donde más
// podríamos introducir eso»; «Sí, las dos» a la maqueta de qa-report/caja-mas-propuesta/). Lo que pagas en el almacén llega a tu
// piso en una caja de cartón por pedido, con el albarán de Libo, y se abre a mano: cada mueble sale con su hoja. El regalo de un
// vecino ya no es un dibujo plano: es una caja 3D envuelta en papel verde con cinta dorada, se abre igual (la cinta, el papel) y
// sale el mueble con de quién es. Supabase simulado y cuentas de prueba. Emulación: no equivale a un iPhone real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { abrirLaCaja } from './cajaMiniatura';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const BRUNO = { id: '22222222-2222-4222-8222-222222222222', email: 'bruno@ejemplo.test' };
const DIR = join('qa-report', 'v1193-caja-pedido-regalo');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

/** Ana, en su piso; Bruno, su amigo (se siguen los dos). Con `regalo`, Bruno le ha dejado un puf envuelto. */
function semilla({ regalo = false } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.vecinosSocial = true;
  mock.db.regalosAmigos = true;
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true }, { user_id: BRUNO.id, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true });
  mock.db.follows.push({ follower: ANA.id, followed: BRUNO.id }, { follower: BRUNO.id, followed: ANA.id });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' }, { user_id: BRUNO.id, edificio: 'edificio-2', puerta: '1A' });
  const room = starterRoom();
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  const inv = {};
  for (const i of room.items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  inv.puf = (inv.puf ?? 0) + 2;
  inv.sillon = (inv.sillon ?? 0) + 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.piso_regalos = regalo ? [{ id: 7, de: BRUNO.id, para: ANA.id, mueble: 'puf', creado: new Date().toISOString(), abierto: null }] : [];
  return mock;
}

async function alPiso(page, mock, antes = null) {
  await mock.attach(page, ANA);
  if (antes) await page.addInitScript(antes.fn, antes.arg);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
}

test('lo comprado en el almacén llega en su caja: el albarán de Libo, se abre a mano y sale cada mueble', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla();
  // Un pedido pagado en el almacén (Almacen.jsx lo apunta así al pagar: v199-almacen lo comprueba)
  await alPiso(page, mock, {
    fn: (uid) => {
      if (sessionStorage.getItem('v1193-sembrado')) return;
      sessionStorage.setItem('v1193-sembrado', '1');
      localStorage.setItem(`bookshelf:pedidos-almacen:${uid}`, JSON.stringify([{ clave: 'pedido-prueba', articulos: [{ id: 'puf', n: 2 }, { id: 'sillon', n: 1 }], creado: new Date().toISOString() }]));
    },
    arg: ANA.id,
  });

  // Libo lo anuncia con su albarán: del Almacén del Puerto, con lo que trae
  const bocadillo = page.locator('.libo-bocadillo[data-anuncio="paquete"]');
  await expect(bocadillo).toBeVisible({ timeout: 15000 });
  await expect(bocadillo).toContainText('¡Ha llegado tu pedido del Almacén del Puerto!');
  await expect(bocadillo.locator('.libo-albaran')).toContainText('el Almacén del Puerto');
  await expect(bocadillo.locator('.libo-albaran')).toContainText('Puf × 2, Sillón × 1');
  await expect(bocadillo).toContainText('Lo ha subido el mozo del almacén.');
  await expect(bocadillo.locator('.libo-albaran__sello img')).toHaveAttribute('src', '/assets/libo/libocoin-48.webp');
  await page.waitForTimeout(400);
  await shot(page, info, '01-aviso-pedido');
  await bocadillo.getByRole('button', { name: 'Abrirlo' }).click();

  // La misma caja de cartón, abierta con los gestos de verdad
  const mesa = page.getByRole('dialog', { name: 'Tu pedido del Almacén del Puerto' });
  await expect(mesa).toBeVisible({ timeout: 10000 });
  expect(await page.evaluate(() => window.__pisoLab().caja.tema())).toBe('carton');
  await expect(mesa.locator('.caja-mini__banda')).toContainText('Del Almacén del Puerto · tu pedido');
  await abrirLaCaja(page, {
    mesa,
    alPaso: async (paso) => {
      if (['cerrada', 'cortando', 'abierta', 'paquete'].includes(paso)) await shot(page, info, `02-${paso}`);
    },
  });

  // Sale el primer mueble con su hoja; «Siguiente» saca el que va después del mismo paquete
  const pie = mesa.locator('.caja-mini__pie');
  await expect(pie).toContainText('Tu pedido · 1 de 3');
  await expect(pie.getByRole('heading', { name: 'Puf' })).toBeVisible();
  await expect(pie).toContainText('Ya es tuyo: colócalo ahora o déjalo en tu balda de Decorar.');
  await expect(pie.getByRole('button', { name: 'Colocarlo ahora' })).toBeVisible();
  await shot(page, info, '03-el-primero');
  await pie.getByRole('button', { name: 'Siguiente' }).click();
  await expect(pie).toContainText('Tu pedido · 2 de 3');
  await pie.getByRole('button', { name: 'Siguiente' }).click();
  await expect(pie).toContainText('Tu pedido · 3 de 3');
  await expect(pie.getByRole('heading', { name: 'Sillón' })).toBeVisible();
  await page.waitForTimeout(600);
  await shot(page, info, '04-el-ultimo');
  await pie.getByRole('button', { name: 'A la balda' }).click();

  // Abierto: ya no espera ninguna caja (ni etiqueta en el suelo) y el pedido se ha olvidado
  await expect(mesa).toHaveCount(0);
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0, { timeout: 8000 });
  expect(await page.evaluate((u) => JSON.parse(localStorage.getItem(`bookshelf:pedidos-almacen:${u}`) ?? '[]'), ANA.id)).toEqual([]);
  await page.waitForTimeout(600);
  await shot(page, info, '05-hecho');
  // Al volver, Libo no lo anuncia otra vez
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(2500);
  await expect(page.locator('.libo-bocadillo[data-anuncio="paquete"]')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('el regalo de un vecino, en 3D y envuelto: se tira de la cinta, se rasga el papel y sale con de quién es', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla({ regalo: true });
  await alPiso(page, mock);

  // Ya no hay dibujo plano junto a la puerta: Libo lo anuncia y la caja envuelta está en el suelo, en 3D
  await expect(page.locator('.regalo-env__caja')).toHaveCount(0);
  const bocadillo = page.locator('.libo-bocadillo[data-anuncio="paquete"]');
  await expect(bocadillo).toBeVisible({ timeout: 15000 });
  await expect(bocadillo).toContainText('¡Bruno te ha dejado un regalo!');
  await expect(bocadillo.locator('.libo-albaran')).toContainText('Regalo');
  await expect(bocadillo.locator('.libo-albaran')).toContainText('Bruno');
  await expect(bocadillo.locator('.libo-albaran__sello')).toHaveCount(0);
  await page.waitForTimeout(400);
  await shot(page, info, '11-aviso-regalo');
  await bocadillo.getByRole('button', { name: 'Luego' }).click();
  const suelo = page.getByRole('button', { name: 'Abrir el regalo de Bruno' });
  await expect(suelo).toBeVisible({ timeout: 8000 });
  expect(await page.evaluate(() => window.__pisoLab().caja.tema())).toBe('regalo');
  await page.waitForTimeout(500);
  await shot(page, info, '12-en-el-suelo');
  await suelo.click();

  const mesa = page.getByRole('dialog', { name: 'Un regalo de Bruno' });
  await expect(mesa).toBeVisible({ timeout: 10000 });
  await expect(mesa.locator('.caja-mini__banda')).toContainText('Una sorpresa');
  await expect(mesa.locator('.caja-mini__paso')).toHaveText(/Tira de la cinta/, { timeout: 8000 });
  await abrirLaCaja(page, {
    mesa,
    alPaso: async (paso) => {
      if (['cerrada', 'cortando', 'cortada', 'abierta', 'paquete'].includes(paso)) await shot(page, info, `13-${paso}`);
      if (paso === 'cortada') await expect(mesa.locator('.caja-mini__paso')).toHaveText('Rasga el papel: abre las dos solapas');
      if (paso === 'abierta') await expect(mesa.locator('.caja-mini__paso')).toHaveText('Aparta el papel de seda con el dedo');
    },
  });

  // Sale el mueble con de quién es; el servidor lo da por abierto
  const pie = mesa.locator('.caja-mini__pie');
  await expect(pie).toContainText('Un regalo de Bruno');
  await expect(pie.getByRole('heading', { name: 'Puf' })).toBeVisible();
  await expect(pie.getByRole('button', { name: 'Gracias' })).toBeVisible();
  await expect.poll(() => Boolean(mock.db.piso_regalos[0].abierto)).toBe(true);
  await page.waitForTimeout(500);
  await shot(page, info, '14-el-mueble');
  // «Colocarlo ahora» lleva a Decorar
  await pie.getByRole('button', { name: 'Colocarlo ahora' }).click();
  await expect(mesa).toHaveCount(0);
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0);
  await expect(page.locator('.ep-shelf')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(600);
  await shot(page, info, '15-decorar');
  expect(errores).toEqual([]);
});
