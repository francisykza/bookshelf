// 1.172 · La caja de cartón de cada pieza de miniatura (docs/qa/miniaturas-cola.md §7; Francisco, 29-11-2026: «más artesanal,
// que puedas abrir una caja de cartón con la pieza dentro y se coloque en el expositor o donde la tengas»). Recorridos grabados
// en tu piso: Libo avisa del paquete con su albarán; la caja, un objeto 3D de la habitación, espera en el suelo junto a la puerta
// (también al volver a abrir la app); la cámara baja hasta ella, se abre a mano en 3D (cúter, solapas, viruta, papel de seda) y la
// pieza vuela por la habitación hasta donde tienes la miniatura o hasta tu vitrina, y encaja.
// Supabase simulado y una cuenta de prueba, nunca una real. Emulación de Chromium: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { todayKey } from '../src/features/edificio/dailyMissions.js';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { abrirLaCaja, mesaDeLaCaja } from './cajaMiniatura';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1172-caja');
const VITRINA = { uid: 91, id: 'vitrina-miniaturas', x: 1, y: 8, rot: 2, tono: 0 };

test.use({ video: 'on' });

function seed({ plumas = 80, piezas = 0, inventario = {}, items = [] } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  const room = starterRoom();
  room.items = room.items.filter((i) => i.id !== 'libros');
  const mesa = room.items.find((i) => i.id === 'mesa-baja');
  room.items.push(...items.map((i) => (i.enMesa ? { uid: 99, id: i.id, x: mesa.x, y: mesa.y, rot: 2, tono: 0 } : i)));
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.piso_inventario = { [ANA.id]: { ...room.items.reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {}), ...inventario } };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas, piezas } };
  return mock;
}
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const bocadillo = (page) => page.locator('.libo-bocadillo[data-anuncio="paquete"]');
const cajaSuelo = (page) => page.getByRole('button', { name: /^Abrir el paquete del taller de Olmo/ });
const probe = (page, id) => page.evaluate((m) => window.__pisoLab?.()?.probe(m) ?? null, id);
const caja3d = (page) => page.evaluate(() => window.__pisoLab?.()?.caja?.visible() ?? false);
/** 1.192 · La pieza ya en su sitio se queda a la vista hasta «Seguir». */
async function seguir(page, info = null, nombre = null) {
  const vista = page.locator('.caja-mini__capa--vista');
  await expect(vista).toBeVisible({ timeout: 6000 });
  if (info) await shot(page, info, nombre);
  await vista.getByRole('button', { name: 'Seguir' }).click();
  await expect(vista).toHaveCount(0);
}
const cajasGuardadas = (page) => page.evaluate((uid) => JSON.parse(localStorage.getItem(`bookshelf:miniatura-cajas:${uid}`) ?? 'null'), ANA.id);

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
async function piso(page, mock, { leer = true } = {}) {
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  if (!leer) return;
  await page.waitForFunction(() => localStorage.getItem('bookshelf:v1'));
  await page.addInitScript((hoy) => {
    try {
      const st = JSON.parse(localStorage.getItem('bookshelf:v1'));
      if (!st || st.progress.readingLog.some((e) => e.id === 'prueba-hoy')) return;
      const libro = st.books.find((b) => b.status === 'reading') ?? st.books[0];
      st.progress.readingLog = [
        ...st.progress.readingLog,
        {
          id: 'prueba-hoy',
          date: hoy,
          bookId: libro.id,
          kind: 'read',
          unit: 'pages',
          mode: 'added',
          from: null,
          to: null,
          pages: 18,
          delta: 18,
          total: null,
          active: true,
          source: 'quick',
          createdAt: new Date().toISOString(),
        },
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

test('la pieza llega en su caja, se abre a mano y se monta donde tienes la miniatura', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  // La librería acabada y la casa victoriana en su segunda pieza, sobre la mesa baja; la vitrina, al fondo
  const mock = seed({ plumas: 80, piezas: 8, inventario: { 'libreria-miniatura': 1 }, items: [{ id: 'casa-victoriana-miniatura-dos', enMesa: true }, VITRINA] });
  await piso(page, mock);

  // 1 · Libo avisa del paquete, con su albarán; la casa aún se ve como estaba
  await expect(bocadillo(page)).toContainText('¡Ha llegado un paquete del taller de Olmo!', { timeout: 15000 });
  await expect(bocadillo(page).locator('.libo-albaran')).toContainText('Pieza 3 de 6 · El estuco, el pórtico y la puerta');
  expect(mock.db.diarias[ANA.id]).toMatchObject({ plumas: 10, piezas: 9 });
  await expect.poll(() => probe(page, 'casa-victoriana-miniatura-dos')).toBeTruthy();
  expect(await probe(page, 'casa-victoriana-miniatura-tres')).toBeNull();
  await page.waitForTimeout(700);
  await shot(page, info, '1-aviso-de-libo');

  // 2 · «Abrirlo»: la cámara baja hasta la caja, junto a la puerta, y se abre a mano
  await page.evaluate(() => (window.__cajaSonidos = []));
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { alPaso: (paso) => shot(page, info, `2-${paso}`) });
  await expect(mesa.locator('.caja-mini__ficha')).toContainText('Pieza 3 de 6');
  await expect(mesa.getByRole('heading')).toHaveText('El estuco, el pórtico y la puerta');
  const sonidos = await page.evaluate(() => window.__cajaSonidos);
  for (const s of ['rasga', 'cinta', 'solapa', 'viruta', 'seda', 'pieza']) expect(sonidos, s).toContain(s);

  // 3 · Se monta en su sitio: la pieza vuela por la habitación hasta la mesa baja (la cámara la sigue) y encaja
  await mesa.getByRole('button', { name: 'Montarla en su sitio' }).click();
  await expect(mesaDeLaCaja(page)).toHaveCount(0);
  await page.waitForTimeout(350);
  await shot(page, info, '3-vuela');
  await page.waitForTimeout(400);
  await shot(page, info, '3-llega');
  await expect(page.locator('.caja-mini__vuelo[data-fase="encaja"]')).toBeVisible({ timeout: 5000 });
  await expect.poll(() => probe(page, 'casa-victoriana-miniatura-tres'), { timeout: 5000 }).toBeTruthy();
  await page.waitForTimeout(150);
  await shot(page, info, '4-encaja');
  expect(await page.evaluate(() => window.__cajaSonidos)).toContain('encaja');
  await expect(page.locator('.caja-mini__vuelo')).toHaveCount(0, { timeout: 6000 });
  await expect(page.locator('.caja-mini__capa--vista')).toContainText('Ya en su sitio');
  await seguir(page, info, '5-a-la-vista');
  await page.waitForTimeout(1200);
  await shot(page, info, '5-de-vuelta');
  await expect(cajaSuelo(page)).toHaveCount(0);
  expect(await caja3d(page)).toBe(false);
  expect(await cajasGuardadas(page)).toMatchObject({ victoriana: 3, cajas: [] });
  await mirar(page, info, '6-montada', 'casa-victoriana-miniatura-tres');

  // 4 · Al volver a abrir la app, ya está montada y no hay caja
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await expect(cajaSuelo(page)).toHaveCount(0);
  await expect.poll(() => probe(page, 'casa-victoriana-miniatura-tres')).toBeTruthy();
  expect(errores).toEqual([]);
});

test('la primera pieza de todas: «Luego», la caja espera junto a la puerta y, con toques, va a la balda con la vitrina', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ plumas: 80, piezas: 0 });
  await piso(page, mock);

  await expect(bocadillo(page)).toContainText('Y viene con una vitrina de cristal para enseñarlas.', { timeout: 15000 });
  await expect(bocadillo(page).locator('.libo-albaran')).toContainText('Pieza 1 de 6 · El zócalo y la acera');
  await bocadillo(page).getByRole('button', { name: 'Luego' }).click();
  await expect(bocadillo(page)).toHaveCount(0);
  await expect(cajaSuelo(page)).toBeVisible();
  expect(await caja3d(page)).toBe(true);
  await page.waitForTimeout(500);
  await shot(page, info, 'primera-caja-en-el-suelo');
  // La caja y su etiqueta, dentro de la pantalla
  const caja = await cajaSuelo(page).boundingBox();
  const vista = page.viewportSize();
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(vista.width);

  // Al volver a abrir la app, sigue esperando
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await expect(cajaSuelo(page)).toBeVisible({ timeout: 10000 });
  await cajaSuelo(page).click();
  const mesa = await abrirLaCaja(page, { gestos: false, alPaso: (paso) => paso === 'pieza' && shot(page, info, 'primera-pieza') });
  await expect(mesa.getByRole('heading')).toHaveText('El zócalo y la acera');
  await expect(mesa.locator('.caja-mini__ficha')).toContainText('La caja traía también una vitrina de cristal');
  await mesa.getByRole('button', { name: 'Colocarla en Decorar' }).click();
  await expect(page.locator('.ep-shelf')).toBeVisible({ timeout: 15000 });
  await page.locator('.ep-chip[data-cat="salon"]').click();
  await expect(page.getByRole('button', { name: /^Añadir vitrina de miniaturas/i })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^Añadir librería en miniatura, 1 de 6/i })).toHaveCount(1);
  await page.getByRole('button', { name: /Volver al sillón/ }).click();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
  await expect(cajaSuelo(page)).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('en la vitrina: hasta abrir la caja enseña la pieza de antes, y la última del barco vuela a su balda', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ plumas: 80, piezas: 17, inventario: { 'libreria-miniatura': 1, 'casa-victoriana-miniatura': 1, 'barco-botella-miniatura-cinco': 1 }, items: [VITRINA] });
  await piso(page, mock);
  await expect(bocadillo(page)).toContainText('Trae la última pieza de tu barco en botella.', { timeout: 15000 });
  await bocadillo(page).getByRole('button', { name: 'Luego' }).click();

  // La vitrina, de cerca: el barco sigue en su quinta pieza mientras la sexta espera en la caja
  await mirar(page, info, 'vitrina-antes', 'vitrina-miniaturas');
  const p = await probe(page, 'vitrina-miniaturas');
  await page.mouse.click(p.x, p.y);
  const nota = page.getByRole('dialog', { name: 'Tus miniaturas' });
  await expect(nota).toBeVisible({ timeout: 10000 });
  // (desde la 1.177, detrás del barco van la torre del dragón y el bar: el barco es la tercera)
  for (const _ of [1, 2]) await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota.getByRole('heading')).toHaveText('Barco en botella');
  await expect(nota).toContainText('Pieza 5 de 6');
  await page.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);
  await page.evaluate(() => window.__pisoLab?.()?.setYawForTest(0));
  await page.waitForTimeout(500);

  await cajaSuelo(page).click();
  const mesa = await abrirLaCaja(page, { alPaso: (paso) => paso === 'pieza' && shot(page, info, 'vitrina-pieza') });
  await expect(mesa.getByRole('heading')).toHaveText('El tesoro y el sombrero de paja');
  // (desde la 1.177 el barco ya no es la última: la última de todas es la del bar)
  await expect(mesa.locator('.caja-mini__ficha')).toContainText('Con ella, tu barco en botella queda acabado.');
  await expect(mesa.locator('.caja-mini__ficha')).not.toContainText('Ya tienes todas las miniaturas.');
  await mesa.getByRole('button', { name: 'Ponerla en la vitrina' }).click();
  await page.waitForTimeout(600);
  await shot(page, info, 'vitrina-vuela');
  await expect(page.locator('.caja-mini__vuelo[data-fase="encaja"]')).toBeVisible({ timeout: 5000 });
  await page.waitForTimeout(120);
  await shot(page, info, 'vitrina-encaja');
  await expect(page.locator('.caja-mini__vuelo')).toHaveCount(0, { timeout: 6000 });
  await expect(page.locator('.caja-mini__capa--vista')).toContainText('Ya en su balda');
  await seguir(page, info, 'vitrina-a-la-vista');
  await page.waitForTimeout(1200);

  // Ahora la vitrina enseña el barco acabado
  await mirar(page, info, 'vitrina-despues', 'vitrina-miniaturas');
  const q = await probe(page, 'vitrina-miniaturas');
  await page.mouse.click(q.x, q.y);
  await expect(nota).toBeVisible({ timeout: 10000 });
  for (const _ of [1, 2]) await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota.getByRole('heading')).toHaveText('Barco en botella');
  await expect(nota).toContainText('Acabado');
  await shot(page, info, 'vitrina-despues-de-cerca');
  expect(errores).toEqual([]);
});

test('con movimiento reducido, cada paso es directo y la pieza se monta sin vuelo por la habitación', async ({ page }) => {
  test.setTimeout(150000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ plumas: 80, piezas: 8, inventario: { 'libreria-miniatura': 1 }, items: [{ id: 'casa-victoriana-miniatura-dos', enMesa: true }] });
  await piso(page, mock);
  await expect(bocadillo(page)).toBeVisible({ timeout: 15000 });
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false });
  await mesa.getByRole('button', { name: 'Montarla en su sitio' }).click();
  await expect.poll(() => probe(page, 'casa-victoriana-miniatura-tres'), { timeout: 3000 }).toBeTruthy();
  await expect(page.locator('.caja-mini__vuelo')).toHaveCount(0, { timeout: 3000 });
  await seguir(page);
  expect(errores).toEqual([]);
});
