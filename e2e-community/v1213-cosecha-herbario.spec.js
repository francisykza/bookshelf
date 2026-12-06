// 1.213 · El huerto, bloque 2 (Francisco, 6-12-2026: «Vamos con los bloques 2 y 3 del huerto»; «Según estrellas»):
// - Cosechar entera una planta madura: pide confirmarlo, se arranca, la maceta queda libre y vuelven semillas de lo mismo según sus
//   estrellas (1 o 2, una; 3, dos).
// - El herbario: una lámina por planta cultivada hasta el final, con la fecha de la primera vez, las veces, sus mejores estrellas y
//   el sello si salió perfecta. La primera vez, «¡Nueva!».
// - Las tres plantas nuevas (menta, tomatitos, lavanda): aquí la menta llega por la cosecha (en la app real, sus semillas vendrán
//   con los sobres de don Celestino, bloque 3).
// Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const dia = (desplaza = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + desplaza);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const dir = (info) => join('qa-report', 'v1213-cosecha-herbario', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]').first()).toBeVisible({ timeout: 30000 });
const quieto = (page) => expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando ?? false), { timeout: 20000 }).toBe(false);

test.use({ video: 'on', serviceWorkers: 'block' });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/chromium-(390x844|360x800)$/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
});

const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 2, tono: 0 },
];

/** Ana, con la terracita y su huerto: una menta de tres estrellas y una albahaca de una, ya regadas y recogidas hoy. */
function preparar(extra = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 10, items: JSON.parse(JSON.stringify(ITEMS)), salas: { terraza: [{ uid: 20, id: 'limonero', x: 0, y: 0, rot: 0, tono: 0 }] } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 1, reformas: 1 } };
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, limonero: 1 } };
  mock.db.huerto = {
    [ANA.id]: {
      semillas: { albahaca: 0, fresas: 1, girasol: 0, menta: 0 },
      macetas: {
        1: { planta: 'menta', fase: 4, riegos: 4, mimo: 12, regada: dia(), recogida: dia() },
        2: { planta: 'albahaca', fase: 4, riegos: 4, mimo: 6, regada: dia(), recogida: dia() },
      },
      // Ya cultivó una albahaca (dos estrellas) y llevó un girasol perfecto a su piso
      herbario: { albahaca: { dia: '2026-11-20', veces: 1, estrellas: 2, perfecta: false }, girasol: { dia: '2026-11-28', veces: 1, estrellas: 3, perfecta: true } },
      dia: null,
      hoy: 0,
    },
  };
  Object.assign(mock.db, extra);
  return mock;
}

async function abrirHuerto(page, mock) {
  await mock.attach(page, ANA);
  await page.addInitScript(() => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
  });
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  const salas = page.getByRole('group', { name: 'Ir a otra parte de tu casa' });
  await salas.getByRole('button', { name: 'Terracita' }).click();
  await expect(salas.getByRole('button', { name: 'Terracita' })).toHaveAttribute('aria-pressed', 'true', { timeout: 20000 });
  await quieto(page);
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /Tu huerto:/ }).click();
  const c = page.getByRole('dialog', { name: 'Tu huerto' });
  await page.waitForTimeout(1200);
  // Abre en la maceta vacía (la que «toca»); la menta, en la 1
  await c.getByRole('button', { name: /Maceta 1:/ }).click();
  await page.waitForTimeout(700);
  return c;
}

test('cosechar entera: se confirma, se arranca, vuelven semillas según sus estrellas y llega su lámina al herbario', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = preparar();
  const c = await abrirHuerto(page, mock);
  await expect(c.getByText('1. Menta')).toBeVisible();
  await expect(c.getByText('Mañana vuelve a dar fruto si la riegas, o cosecharla entera')).toBeVisible();
  await expect(c.getByRole('button', { name: 'Tu herbario: 2 de 6 plantas' })).toBeVisible();
  const si = c.locator('.hue-cosechar__si');
  await expect(si).toContainText('Cosechar entera');
  await expect(si).toContainText('+2 semillas de menta · un ramito · lámina nueva');
  await shot(page, info, '01-menta-madura');

  // El primer toque solo pregunta; «Ahora no» lo deja como estaba
  await si.click();
  await expect(c.locator('.hcp-indica')).toHaveText('¿Cosecharla entera? Se arranca y la maceta queda libre · 2 semillas de menta y un ramito');
  await expect(si).toContainText('Sí, cosecharla entera');
  await shot(page, info, '02-confirmar');
  await c.getByRole('button', { name: 'Ahora no' }).click();
  await expect(si).toContainText('Cosechar entera');
  expect(mock.db.huerto[ANA.id].macetas[1]).toMatchObject({ planta: 'menta' });
  expect((mock.db.llamadasHuerto ?? []).some((x) => x.fn === 'piso_huerto_cosechar')).toBe(false);

  // Ahora sí: tres estrellas, dos semillas, y su lámina nueva
  await si.click();
  await c.getByRole('button', { name: /Sí, cosecharla entera/ }).click();
  await expect(c.locator('.hcp-indica')).toHaveText('¡Cosechada! +2 semillas de menta y un ramito para regalar · Lámina nueva en tu herbario', { timeout: 8000 });
  expect(mock.db.huerto[ANA.id].macetas[1]).toBeUndefined();
  expect(mock.db.huerto[ANA.id].semillas.menta).toBe(2);
  expect(mock.db.huerto[ANA.id].herbario.menta).toMatchObject({ dia: dia(), veces: 1, estrellas: 3, perfecta: false });
  // Cosechar entera no da monedas
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(100);
  await expect(c.getByRole('button', { name: 'Tu herbario: 3 de 6 plantas' })).toBeVisible();
  // Libo asoma (lámina nueva) y el sobre de la menta dice «+2»
  await expect(c.locator('.hue-libo')).toContainText('¡A prensarla! Ya llevas 3 de 6 en tu herbario.');
  await expect(c.locator('.hue-sobre[data-planta="menta"] .hue-sobre__mas')).toHaveText('+2');
  await page.waitForTimeout(900);
  await shot(page, info, '03-cosechada');

  // El herbario: la menta, nueva; la albahaca y el girasol (con su sello), de antes; las que faltan, con lo que hace falta
  await c.getByRole('button', { name: 'Ver tu herbario' }).click();
  const hb = page.getByRole('dialog', { name: 'Tu herbario' });
  await expect(hb).toBeVisible();
  await expect(hb.getByText('3 de 6 plantas')).toBeVisible();
  const laminas = hb.locator('.hue-lamina');
  await expect(laminas).toHaveCount(6);
  const menta = laminas.filter({ hasText: 'Menta' });
  await expect(menta).toHaveAttribute('data-nueva', 'true');
  await expect(menta.getByText('¡Nueva!')).toBeVisible();
  await expect(menta.getByLabel('Mejor cosecha: 3 de 3 estrellas')).toBeVisible();
  await expect(menta.getByText('1 vez')).toBeVisible();
  await expect(laminas.filter({ hasText: 'Girasol' }).getByText('✦ Salió perfecto')).toBeVisible();
  await expect(laminas.filter({ hasText: 'Albahaca' }).getByText('Desde el 20 de noviembre de 2026')).toBeVisible();
  await expect(laminas.filter({ hasText: 'Fresas' }).getByText('Ya tienes su semilla: plántala y coséchala entera')).toBeVisible();
  await expect(laminas.filter({ hasText: 'Tomatitos' }).getByText('Te la trae don Celestino en su sobre, el día que haces sus tres encargos')).toBeVisible();
  await expect(hb.locator('.hue-libo')).toContainText('¡La menta, recién prensada! Llevas 3 de 6.');
  await page.waitForTimeout(1500);
  await shot(page, info, '04-herbario');
  await hb.getByRole('button', { name: 'Cerrar el herbario' }).click();
  await expect(hb).toBeHidden();
  await expect(c).toBeVisible();

  // En la maceta libre, las semillas: la menta (×2) ya sale; los tomatitos y la lavanda, que no tiene, no
  const sobres = c.getByRole('list', { name: 'Tus semillas' });
  await expect(sobres.getByRole('button', { name: /Sembrar Menta \(te quedan 2/ })).toBeEnabled();
  await expect(sobres.getByRole('button', { name: /Sembrar Girasol enano \(te quedan 0/ })).toBeDisabled();
  await expect(sobres.getByRole('button', { name: /Tomatitos|Lavanda/ })).toHaveCount(0);
  await shot(page, info, '05-semillas-de-menta');
  await sobres.getByRole('button', { name: /Sembrar Menta/ }).click();
  const boton = c.locator('.hue-regar');
  await expect(boton).toBeVisible({ timeout: 8000 });
  const caja = await boton.boundingBox();
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.down();
  await expect.poll(async () => Number(await c.getByRole('meter', { name: 'El agua' }).getAttribute('aria-valuenow')), { timeout: 5000, intervals: [16] }).toBeGreaterThanOrEqual(68);
  await page.mouse.up();
  await expect(c.locator('.hcp-indica')).toContainText('Sembrada. Riégala cada día y crecerá', { timeout: 8000 });
  expect(mock.db.huerto[ANA.id].macetas[1]).toMatchObject({ planta: 'menta' });
  expect(mock.db.huerto[ANA.id].semillas.menta).toBe(1);
  await page.waitForTimeout(700);
  await shot(page, info, '06-menta-sembrada');

  // La albahaca, de una estrella: una semilla, y su lámina ya estaba (una vez más, sus mejores estrellas se quedan)
  await c.getByRole('button', { name: /Maceta 2:/ }).click();
  await expect(c.getByText('2. Albahaca')).toBeVisible();
  await page.waitForTimeout(700);
  await expect(c.locator('.hue-cosechar__si')).toContainText('+1 semilla de albahaca');
  await expect(c.locator('.hue-cosechar__si')).not.toContainText('lámina nueva');
  await c.locator('.hue-cosechar__si').click();
  await c.getByRole('button', { name: /Sí, cosecharla entera/ }).click();
  await expect(c.locator('.hcp-indica')).toHaveText('¡Cosechada! +1 semilla de albahaca y un ramito para regalar', { timeout: 8000 });
  await expect(c.getByRole('button', { name: 'Ver tu herbario' })).toHaveCount(0);
  // Sin lámina nueva, Libo no sale; en el herbario, lo que falta
  await expect(c.locator('.hue-libo')).toHaveCount(0);
  expect(mock.db.huerto[ANA.id].semillas.albahaca).toBe(1);
  expect(mock.db.huerto[ANA.id].herbario.albahaca).toMatchObject({ dia: '2026-11-20', veces: 2, estrellas: 2 });
  await page.waitForTimeout(700);
  await shot(page, info, '07-albahaca-cosechada');
  await c.getByRole('button', { name: /Tu herbario: 3 de 6/ }).click();
  await expect(page.getByRole('dialog', { name: 'Tu herbario' }).locator('.hue-libo')).toContainText('Llevas 3 de 6. Te faltan las fresas, los tomatitos y la lavanda.');
  await page.waitForTimeout(1500);
  await shot(page, info, '07b-herbario-lo-que-falta');
  expect(errores).toEqual([]);
});

test('sin la migración nueva: cosechar entera avisa y la planta sigue en su maceta', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = preparar({ sinCosecha: true });
  const c = await abrirHuerto(page, mock);
  await expect(c.getByText('1. Menta')).toBeVisible();
  await c.locator('.hue-cosechar__si').click();
  await c.getByRole('button', { name: /Sí, cosecharla entera/ }).click();
  await expect(c.getByRole('alert')).toHaveText('Aún no se pueden cosechar enteras. Prueba más adelante.', { timeout: 8000 });
  expect(mock.db.huerto[ANA.id].macetas[1]).toMatchObject({ planta: 'menta' });
  await expect(c.getByText('1. Menta')).toBeVisible();
  await shot(page, info, '08-sin-migracion');
  expect(errores).toEqual([]);
});
