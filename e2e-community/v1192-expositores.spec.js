// 1.192 · Cada miniatura, en un solo expositor (Francisco, 2-12-2026, «Cada una en uno»; maqueta en qa-report/caja-propuesta/).
// Recorridos grabados en tu piso: con dos expositores, la primera pieza de una miniatura pregunta en la hoja de la caja dónde la
// enseñas; la pieza vuela a ese, la cámara se queda mirándola hasta «Seguir» («Verla de cerca» abre tus miniaturas en la suya), el
// reparto se guarda con tu piso y la pieza siguiente va directa. Sin la migración del servidor, el reparto se queda en el
// dispositivo. Y la caja nunca acaba dentro de un mueble (el orejero delante de la puerta).
// Supabase simulado y una cuenta de prueba, nunca una real. Emulación de Chromium: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { todayKey } from '../src/features/edificio/dailyMissions.js';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { abrirLaCaja, mesaDeLaCaja } from './cajaMiniatura';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1192-expositores');
const TORRE = { uid: 82, id: 'torre-miniaturas', x: 8, y: 8, rot: 2, tono: 0 };
const VITRINA = { uid: 91, id: 'vitrina-miniaturas', x: 1, y: 8, rot: 2, tono: 0 };

test.use({ video: 'on' });

function seed({ plumas = 80, piezas = 0, items = [], expositores = null } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  const room = starterRoom();
  room.items = [...room.items.filter((i) => i.id !== 'libros'), ...items];
  if (expositores) room.expositores = expositores;
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.piso_inventario = { [ANA.id]: room.items.reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {}) };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas, piezas } };
  return mock;
}
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const bocadillo = (page) => page.locator('.libo-bocadillo[data-anuncio="paquete"]');
const vista = (page) => page.locator('.caja-mini__capa--vista');
const probe = (page, id) => page.evaluate((m) => window.__pisoLab?.()?.probe(m) ?? null, id);
const guardado = (mock) => mock.db.pisos.find((p) => p.user_id === ANA.id)?.layout.expositores ?? null;

/** Gira la vista desde el sillón hasta tener el mueble en el centro. */
async function mirar(page, info, nombre, id) {
  await page.evaluate((mueble) => {
    const api = window.__pisoLab?.();
    if (!api) return;
    let elegido = null;
    for (let y = -1.6; y <= 1.6; y += 0.05) {
      api.setYawForTest(y);
      const p = api.probe(mueble);
      if (p && (!elegido || Math.abs(p.x - innerWidth / 2) < Math.abs(elegido.x - innerWidth / 2))) elegido = { ...p, y };
    }
    if (elegido) api.setYawForTest(elegido.y);
  }, id);
  await page.waitForTimeout(600);
  await shot(page, info, nombre);
}

/** Tu piso, con una lectura apuntada hoy (la misión «Apunta una lectura» da las 10 Plumas que faltan). */
async function piso(page, mock) {
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForFunction(() => localStorage.getItem('bookshelf:v1'));
  await page.addInitScript((hoy) => {
    try {
      const st = JSON.parse(localStorage.getItem('bookshelf:v1'));
      if (!st || st.progress.readingLog.some((e) => e.id === 'prueba-hoy')) return;
      const libro = st.books.find((b) => b.status === 'reading') ?? st.books[0];
      st.progress.readingLog = [
        ...st.progress.readingLog,
        { id: 'prueba-hoy', date: hoy, bookId: libro.id, kind: 'read', unit: 'pages', mode: 'added', from: null, to: null, pages: 18, delta: 18, total: null, active: true, source: 'quick', createdAt: new Date().toISOString() },
      ];
      localStorage.setItem('bookshelf:v1', JSON.stringify(st));
    } catch {
      // Sin estado guardado, la prueba fallará más abajo con un mensaje claro
    }
  }, todayKey());
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
}

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('con dos expositores, eliges en la hoja de la caja; la pieza se queda a la vista en el elegido hasta «Seguir»', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ piezas: 0, items: [TORRE, VITRINA] });
  await piso(page, mock);

  // 1 · La hoja de la caja pregunta dónde la enseñas: de partida, el primero que llegó (la torre)
  await expect(bocadillo(page)).toBeVisible({ timeout: 15000 });
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false });
  const elige = mesa.getByRole('radiogroup');
  await expect(mesa.locator('.caja-mini__elige')).toContainText('¿Dónde la enseñas?');
  await expect(mesa).toContainText('Las seis piezas irán al mismo expositor.');
  await expect(elige.getByRole('radio', { name: 'La torre' })).toHaveAttribute('aria-checked', 'true');
  await expect(mesa.getByRole('button', { name: 'Ponerla en la torre' })).toBeVisible();
  await page.waitForTimeout(500);
  await shot(page, info, '1-elige-la-torre');

  // 2 · Eliges la vitrina: el botón lo dice y la pieza irá allí
  await elige.getByRole('radio', { name: 'La vitrina' }).click();
  await expect(elige.getByRole('radio', { name: 'La vitrina' })).toHaveAttribute('aria-checked', 'true');
  await expect(mesa.getByRole('button', { name: 'Ponerla en la vitrina' })).toBeVisible();
  await shot(page, info, '2-elige-la-vitrina');
  await mesa.getByRole('button', { name: 'Ponerla en la vitrina' }).click();
  await expect(mesaDeLaCaja(page)).toHaveCount(0);
  await expect(page.locator('.caja-mini__vuelo[data-fase="encaja"]')).toBeVisible({ timeout: 6000 });
  await page.waitForTimeout(150);
  await shot(page, info, '3-encaja');

  // 3 · La vista de la pieza en su balda, quieta hasta «Seguir»
  await expect(vista(page)).toBeVisible({ timeout: 6000 });
  await expect(vista(page)).toContainText('En la vitrina');
  await expect(vista(page)).toContainText('Ya en su balda');
  await expect(vista(page).getByRole('heading')).toHaveText('Librería en miniatura');
  await expect(vista(page)).toContainText('La siguiente pieza, con 90 Plumas.');
  await expect(vista(page).getByRole('img', { name: '1 de 6 piezas' })).toBeVisible();
  await expect(vista(page).getByRole('button', { name: 'Seguir' })).toBeFocused();
  // La vitrina, a la vista, y el volver no tapa la escena
  expect(await probe(page, 'vitrina-miniaturas')).toBeTruthy();
  await expect(page.getByRole('button', { name: 'Al edificio' })).toBeHidden();
  await shot(page, info, '4-a-la-vista');
  await page.waitForTimeout(2500);
  await expect(vista(page)).toBeVisible();
  await shot(page, info, '5-sigue-a-la-vista');

  // 4 · Se guarda con tu piso
  await expect.poll(() => guardado(mock), { timeout: 6000 }).toEqual({ libreria: 91 });

  // 5 · «Verla de cerca»: tus miniaturas, en la suya
  await vista(page).getByRole('button', { name: 'Verla de cerca' }).click();
  await expect(vista(page)).toHaveCount(0);
  const nota = page.getByRole('dialog', { name: 'Tus miniaturas' });
  await expect(nota).toBeVisible({ timeout: 10000 });
  await expect(nota.getByRole('heading')).toHaveText('Librería en miniatura');
  await shot(page, info, '6-de-cerca');
  await page.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);

  // 6 · La torre ya no la enseña; la vitrina, sí
  await page.waitForTimeout(800);
  await mirar(page, info, '7-la-torre-despues', 'torre-miniaturas');
  await mirar(page, info, '8-la-vitrina-despues', 'vitrina-miniaturas');
  expect(errores).toEqual([]);
});

test('con el expositor ya elegido, la pieza siguiente va directa, sin preguntar; «Seguir» devuelve la cámara', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ piezas: 1, items: [TORRE, VITRINA], expositores: { libreria: 91 } });
  await piso(page, mock);
  await mirar(page, info, '9-la-torre-sin-ella', 'torre-miniaturas');
  await page.evaluate(() => window.__pisoLab?.()?.setYawForTest(0));
  await expect(bocadillo(page)).toBeVisible({ timeout: 15000 });
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false });
  await expect(mesa.locator('.caja-mini__elige')).toHaveCount(0);
  await expect(mesa).toContainText('Pieza 2 de 6');
  await shot(page, info, '10-directa');
  await mesa.getByRole('button', { name: 'Ponerla en la vitrina' }).click();
  await expect(vista(page)).toBeVisible({ timeout: 8000 });
  await expect(vista(page)).toContainText('En la vitrina');
  await expect(vista(page).getByRole('img', { name: '2 de 6 piezas' })).toBeVisible();
  await shot(page, info, '11-directa-a-la-vista');
  await vista(page).getByRole('button', { name: 'Seguir' }).click();
  await expect(vista(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Al edificio' })).toBeVisible({ timeout: 6000 });
  await page.waitForTimeout(1200);
  await shot(page, info, '12-de-vuelta');
  expect(guardado(mock)).toEqual({ libreria: 91 });
  expect(errores).toEqual([]);
});

test('sin la migración del servidor, el piso se guarda igual y el reparto se queda en el dispositivo', async ({ page }) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ piezas: 0, items: [TORRE, VITRINA] });
  await piso(page, mock);
  // El servidor de antes: piso_valido no conoce `expositores`
  let rechazados = 0;
  await page.route('**/rest/v1/pisos*', async (route) => {
    const body = route.request().method() === 'POST' ? route.request().postDataJSON() : null;
    const fila = Array.isArray(body) ? body[0] : body;
    if (fila?.layout?.expositores) {
      rechazados += 1;
      return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: '23514', message: 'new row for relation "pisos" violates check constraint' }) });
    }
    return route.fallback();
  });
  await expect(bocadillo(page)).toBeVisible({ timeout: 15000 });
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false });
  await mesa.getByRole('radiogroup').getByRole('radio', { name: 'La vitrina' }).click();
  await mesa.getByRole('button', { name: 'Ponerla en la vitrina' }).click();
  await expect(vista(page)).toBeVisible({ timeout: 8000 });
  await vista(page).getByRole('button', { name: 'Seguir' }).click();
  await expect.poll(() => rechazados, { timeout: 6000 }).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate((uid) => localStorage.getItem(`bookshelf:expositores:${uid}`), ANA.id)).toBe('{"libreria":91}');
  expect(guardado(mock)).toBeNull();
  expect(mock.db.pisos.find((p) => p.user_id === ANA.id).layout.items.some((i) => i.uid === 91)).toBe(true);

  expect(errores).toEqual([]);
});

test('sin la migración, al volver a abrir la app el reparto del dispositivo manda: la pieza siguiente va directa', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  // En el servidor, el piso sin reparto; en este dispositivo, la librería en la vitrina
  const mock = seed({ piezas: 1, items: [TORRE, VITRINA] });
  await page.addInitScript((uid) => localStorage.setItem(`bookshelf:expositores:${uid}`, '{"libreria":91}'), ANA.id);
  await piso(page, mock);
  await expect(bocadillo(page)).toBeVisible({ timeout: 15000 });
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false });
  await expect(mesa.locator('.caja-mini__elige')).toHaveCount(0);
  await expect(mesa.getByRole('button', { name: 'Ponerla en la vitrina' })).toBeVisible();
  await shot(page, info, '15-del-dispositivo');
  expect(errores).toEqual([]);
});

test('con movimiento reducido, se elige y la vista llega sin vuelo; Escape, como «Seguir»', async ({ page }) => {
  test.setTimeout(150000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ piezas: 0, items: [TORRE, VITRINA] });
  await piso(page, mock);
  await expect(bocadillo(page)).toBeVisible({ timeout: 15000 });
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false });
  await mesa.getByRole('radiogroup').getByRole('radio', { name: 'La vitrina' }).click();
  await mesa.getByRole('button', { name: 'Ponerla en la vitrina' }).click();
  await expect(vista(page)).toBeVisible({ timeout: 5000 });
  await expect(vista(page)).toContainText('En la vitrina');
  await page.keyboard.press('Escape');
  await expect(vista(page)).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('la caja nunca acaba dentro de un mueble: con el orejero delante de la puerta, se ve y se abre', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const items = [{ uid: 80, id: 'puerta-piso', pared: 'fondo', a: 3, tono: 0 }, { uid: 81, id: 'orejero', x: 3, y: 1, rot: 2, tono: 0 }, TORRE];
  const mock = seed({ piezas: 0, items });
  await piso(page, mock);
  await expect(bocadillo(page)).toBeVisible({ timeout: 15000 });
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false, alPaso: (paso) => ['cerrada', 'abierta', 'pieza'].includes(paso) && shot(page, info, `13-orejero-${paso}`) });
  await mesa.getByRole('button', { name: 'Ponerla en la torre' }).click();
  await expect(vista(page)).toBeVisible({ timeout: 8000 });
  await shot(page, info, '14-orejero-a-la-vista');
  expect(errores).toEqual([]);
});
