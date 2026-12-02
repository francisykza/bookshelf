// 1.177 · Dos miniaturas más en la cola (docs/qa/miniaturas-cola.md): detrás del barco en botella, la torre del dragón (2 × 1) y el
// bar del sótano (Francisco, 29-11-2026: «Sí, móntalas»). Recorridos grabados: con el barco acabado y la vitrina en tu piso, la
// misión de hoy trae la primera pieza de la torre, que vuela a la balda de arriba de la vitrina; más adelante, la última del bar
// («ya tienes todas») y, con las 30, ya no llega nada. Los tres expositores con las cinco (y con las dos nuevas aún tapadas), de
// cerca al tocar la vitrina, y la urna del Gabinete del almacén con las cinco. Supabase simulado (las piezas, como la migración)
// y cuentas de prueba, nunca una real. Emulación: no equivale a un móvil real. Capturas y vídeos en qa-report/v1177-dragon-bar/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { missionsOf, todayKey } from '../src/features/edificio/dailyMissions.js';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { abrirLaCaja, seguirTrasLaPieza } from './cajaMiniatura';
import { alAlmacen, mockAlmacen } from './almacenHelpers';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1177-dragon-bar');
const PRIMERAS = ['libreria-miniatura', 'casa-victoriana-miniatura', 'barco-botella-miniatura'];
const CINCO = [...PRIMERAS, 'torre-dragon-miniatura', 'bar-sotano-miniatura'];
const EXPOSITORES = [
  { uid: 91, id: 'vitrina-miniaturas', x: 1, y: 8, rot: 2, tono: 0 },
  { uid: 92, id: 'aparador-miniaturas', x: 4, y: 8, rot: 2, tono: 0 },
  { uid: 93, id: 'torre-miniaturas', x: 8, y: 8, rot: 2, tono: 0 },
];

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/360x800|390x844/.test(info.project.name), '360 y 390');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

function seed({ plumas = 80, piezas = 0, tiene = [], expositores = [] } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  const room = starterRoom();
  room.items = [...room.items.filter((i) => i.id !== 'libros'), ...expositores];
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.piso_inventario = { [ANA.id]: room.items.reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {}) };
  for (const id of tiene) mock.db.piso_inventario[ANA.id][id] = 1;
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas, piezas } };
  return mock;
}
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const bocadillo = (page) => page.locator('.libo-bocadillo[data-anuncio]');
const yo = (mock) => mock.db.diarias[ANA.id];
const hechasHoy = (mock) => yo(mock).dias[todayKey()] ?? [];
const pendiente = (mock) => missionsOf(todayKey()).find((m) => !hechasHoy(mock).includes(m.id));

async function aTuPiso(page, mock) {
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1200);
}

/** «Abrirlo» en el aviso de Libo, la caja se abre y la pieza se coloca con `boton`. */
async function abrirElPaquete(page, boton, { nota = null } = {}) {
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false });
  if (nota) await expect(mesa).toContainText(nota);
  await mesa.getByRole('button', { name: boton }).click();
  await expect(mesa).toHaveCount(0);
  await expect(page.locator('.caja-mini__vuelo')).toHaveCount(0, { timeout: 15000 });
  if (boton !== 'Colocarla en Decorar') await seguirTrasLaPieza(page);
}

/** Gira la vista hasta tener el mueble en el centro y saca la pantalla y un recorte de cerca. */
async function mirar(page, info, nombre, id, lado = 240) {
  const mejor = await page.evaluate((mueble) => {
    const api = window.__pisoLab?.();
    if (!api) return null;
    let elegido = null;
    for (let y = -1.6; y <= 1.6; y += 0.05) {
      api.setYawForTest(y);
      const p = api.probe(mueble);
      if (p && (!elegido || Math.abs(p.x - innerWidth / 2) < Math.abs(elegido.x - innerWidth / 2))) elegido = { ...p, y };
    }
    if (elegido) api.setYawForTest(elegido.y);
    return elegido;
  }, id);
  expect(mejor, `se ve ${id}`).toBeTruthy();
  await page.waitForTimeout(600);
  await shot(page, info, nombre);
  const ahora = (await page.evaluate((mueble) => window.__pisoLab?.()?.probe(mueble), id)) ?? mejor;
  const vp = page.viewportSize();
  const x = Math.max(0, Math.min(vp.width - lado, ahora.x - lado / 2));
  const y = Math.max(0, Math.min(vp.height - lado, ahora.y - lado * 0.6));
  await page.screenshot({ path: join(DIR, info.project.name, `${nombre}-cerca.png`), clip: { x, y, width: lado, height: lado } });
}

/** Toca un mueble de la escena 3D donde cae su centro (antes, la vista gira hacia él). */
async function tocar(page, id) {
  await page.evaluate((mueble) => {
    const api = window.__pisoLab?.();
    let elegido = null;
    for (let y = -1.6; y <= 1.6; y += 0.05) {
      api.setYawForTest(y);
      const p = api.probe(mueble);
      if (p && (!elegido || Math.abs(p.x - innerWidth / 2) < Math.abs(elegido.x - innerWidth / 2))) elegido = { ...p, y };
    }
    if (elegido) api.setYawForTest(elegido.y);
  }, id);
  await page.waitForTimeout(500);
  const p = await page.evaluate((mueble) => window.__pisoLab?.()?.probe(mueble), id);
  expect(p, `se ve ${id}`).toBeTruthy();
  await page.mouse.click(p.x, p.y);
}

test('la cola sigue: del barco a la torre del dragón, que vuela a la vitrina, y del bar acabado ya no llega nada', async ({ page }, info) => {
  test.setTimeout(240000);
  const mock = seed({ plumas: 80, piezas: 18, tiene: PRIMERAS, expositores: [EXPOSITORES[0]] });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await aTuPiso(page, mock);
  await mirar(page, info, '1-vitrina-con-las-tres', 'vitrina-miniaturas', 300);

  // 1 · Con el barco acabado, la misión de hoy trae la primera pieza de la torre del dragón (el barco se queda)
  await page.evaluate((id) => window.__misiones.cumplir(id), pendiente(mock).id);
  await expect(bocadillo(page)).toContainText('ya son una miniatura nueva: una torre del dragón', { timeout: 15000 });
  await expect(bocadillo(page)).toContainText('Pieza 1 de 6 · El risco y la base');
  expect(yo(mock)).toMatchObject({ plumas: 0, piezas: 19 });
  expect(mock.db.piso_inventario[ANA.id]).toMatchObject({ 'barco-botella-miniatura': 1, 'torre-dragon-miniatura-uno': 1 });
  await page.waitForTimeout(600);
  await shot(page, info, '2-llega-la-torre');
  // Se abre su caja y vuela a la balda de arriba de la vitrina
  await abrirElPaquete(page, 'Ponerla en la vitrina', { nota: 'Va a su balda, en la vitrina.' });
  await page.waitForTimeout(600);
  await mirar(page, info, '3-la-torre-en-la-vitrina', 'vitrina-miniaturas', 300);

  // 2 · Más adelante: la torre acabada y el bar en su quinta pieza; la misión trae la sexta, la última de todas
  yo(mock).dias = {};
  Object.assign(yo(mock), { plumas: 80, piezas: 29 });
  Object.assign(mock.db.piso_inventario[ANA.id], { 'torre-dragon-miniatura-uno': 0, 'torre-dragon-miniatura': 1, 'bar-sotano-miniatura-cinco': 1 });
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.evaluate((id) => window.__misiones.cumplir(id), pendiente(mock).id);
  await expect(bocadillo(page)).toContainText('Trae la última pieza de tu bar del sótano.', { timeout: 15000 });
  await expect(bocadillo(page)).toContainText('Pieza 6 de 6 · Las pintas, el paraguas y la diana');
  expect(yo(mock)).toMatchObject({ plumas: 0, piezas: 30 });
  await abrirElPaquete(page, 'Ponerla en la vitrina', { nota: 'Ya tienes todas las miniaturas.' });
  await page.waitForTimeout(600);
  await mirar(page, info, '4-las-cinco-en-la-vitrina', 'vitrina-miniaturas', 300);

  // 3 · Con las 30, las Plumas de otra misión se guardan y no llega nada más
  await page.evaluate((id) => window.__misiones.cumplir(id), pendiente(mock).id);
  await expect.poll(() => yo(mock).plumas, { timeout: 10000 }).toBe(10);
  yo(mock).plumas = 80;
  const otra = pendiente(mock);
  if (otra) {
    await page.evaluate((id) => window.__misiones.cumplir(id), otra.id);
    await expect.poll(() => yo(mock).plumas, { timeout: 10000 }).toBe(90);
  }
  await page.waitForTimeout(1200);
  expect(yo(mock).piezas).toBe(30);
  await expect(bocadillo(page)).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('los tres expositores con las cinco, de día y de noche; con las dos nuevas aún por empezar, tapadas', async ({ page }, info) => {
  test.setTimeout(240000);
  const mock = seed({ plumas: 0, piezas: 30, tiene: CINCO, expositores: EXPOSITORES });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await aTuPiso(page, mock);
  for (const e of EXPOSITORES) await mirar(page, info, `cinco-${e.id}`, e.id, 300);
  await page.evaluate(() => window.__pisoLab?.()?.setHora?.('noche'));
  await page.waitForTimeout(800);
  for (const e of EXPOSITORES) await mirar(page, info, `cinco-${e.id}-noche`, e.id, 300);

  // Al tocar la vitrina, las cinco de cerca: la cuarta, la torre del dragón; la quinta, el bar
  await page.evaluate(() => window.__pisoLab?.()?.setHora?.('dia'));
  await tocar(page, 'vitrina-miniaturas');
  const nota = page.getByRole('dialog', { name: 'Tus miniaturas' });
  await expect(nota).toBeVisible({ timeout: 10000 });
  for (let k = 0; k < 3; k += 1) await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota.getByRole('heading')).toHaveText('Torre del dragón');
  await expect(nota).toContainText('Acabada');
  await page.waitForTimeout(400);
  await shot(page, info, 'de-cerca-torre');
  await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota.getByRole('heading')).toHaveText('Bar del sótano');
  await expect(nota).toContainText('Acabado');
  await page.waitForTimeout(400);
  await shot(page, info, 'de-cerca-bar');
  await page.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);

  // Con solo las tres primeras: la torre y el bar esperan tapados con su paño, y la ficha dice cuándo llegan
  yo(mock).piezas = 18;
  Object.assign(mock.db.piso_inventario[ANA.id], { 'torre-dragon-miniatura': 0, 'bar-sotano-miniatura': 0 });
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1200);
  for (const e of EXPOSITORES) await mirar(page, info, `tapadas-${e.id}`, e.id, 300);
  await tocar(page, 'vitrina-miniaturas');
  await expect(nota).toBeVisible({ timeout: 10000 });
  for (let k = 0; k < 3; k += 1) await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota.getByRole('heading')).toHaveText('Torre del dragón');
  await expect(nota).toContainText('Llega con las Plumas, cuando acabes el barco en botella.');
  await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota).toContainText('Llega con las Plumas, cuando acabes la torre del dragón.');
  await page.waitForTimeout(400);
  await shot(page, info, 'de-cerca-bar-tapado');
  expect(errores).toEqual([]);
});

test('el Gabinete del almacén: la urna del centro, más larga, con las cinco', async ({ page }, info) => {
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await alAlmacen(page, mockAlmacen(), undefined, { reduced: false });
  const hacia = (x, y, tx, ty) => Math.atan2(tx - x, ty - y);
  const en = async (x, y, yaw) => {
    await page.evaluate(([a, b, c]) => window.__almacen3d.place(a, b, c), [x, y, yaw]);
    await page.waitForTimeout(300);
    await page.waitForFunction(() => window.__almacen3d.settled());
  };
  await en(31.4, 15.2, hacia(31.4, 15.2, 33.3, 17.1));
  await shot(page, info, 'gabinete-urna-diagonal');
  await en(30.8, 17.1, Math.PI / 2);
  await shot(page, info, 'gabinete-urna-de-frente');
  await en(35.8, 19.3, hacia(35.8, 19.3, 33.3, 16.4));
  await shot(page, info, 'gabinete-urna-desde-el-fondo');
  expect(errores).toEqual([]);
});
