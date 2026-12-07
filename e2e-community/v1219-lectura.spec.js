// 1.219 · Las otras estanterías y mesitas (Francisco, 7-12-2026: «Me encantan…», «Sí, constrúyelas»). Ocho se compran en el almacén
// a su precio, sin rebajas; cuatro las traen las obras, envueltas junto a la puerta. Cualquiera puede ser la de tus libros o la de tu
// lectura: se cambia en Decorar → Esenciales o al sacarla de su caja, en el mismo sitio. Supabase simulado y cuentas de prueba.
// Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ANA, alAlmacen, mockAlmacen } from './almacenHelpers';
import { abrirLaCaja, luegoAlAnuncio } from './cajaMiniatura';
import { createMockSupabase } from './mockSupabase';

const DIR = join('qa-report', 'v1219-lectura');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const layout = (mock) => mock.db.pisos.find((p) => p.user_id === ANA.id).layout;
const mueble = (mock, uid) => layout(mock).items.find((i) => i.uid === uid);
const TITULOS = ['Circe', 'Emma', 'Drácula', 'Momo', 'Persuasión', 'Rebeca', 'Solaris', 'Ulises', 'Middlemarch', 'La Regenta', 'Frankenstein', 'Dune', 'Nada', 'Orlando', 'Siddhartha', 'Carmilla'];
const libros = TITULOS.map((title, i) => ({ id: `l${i}`, title, author: 'Autoría de prueba', status: i ? 'read' : 'reading', pageCount: 220 + ((i * 97) % 500), currentPage: i ? 220 + ((i * 97) % 500) : 120, cover: '', addedAt: '2026-10-01T10:00:00.000Z', finishedAt: i ? `2026-10-${String(i + 1).padStart(2, '0')}T10:00:00.000Z` : null, quotes: [] }));
const BIB = { version: 8, books: libros, settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 2, tono: 0 },
];

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript((b) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(b));
  }, BIB);
});

function enSuPiso({ copias = {}, cuenta = {}, ...db } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.libraries.push({ user_id: ANA.id, data: BIB, updated_at: new Date().toISOString(), version: 5 });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', items: structuredClone(ITEMS) } });
  mock.db.piso_inventario = { [ANA.id]: { ...Object.fromEntries(ITEMS.map((i) => [i.id, 1])), ...copias } };
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 300, sin_raro: 0, ...cuenta } };
  mock.db.sinParedes = true;
  return Object.assign(mock, { db: Object.assign(mock.db, db) });
}

const listo = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
async function alPiso(page, mock) {
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);
}
async function aEsenciales(page) {
  await page.getByRole('button', { name: 'Decorar', exact: true }).click();
  await expect(page.locator('.ep-canvas--3d canvas')).toHaveCount(1, { timeout: 15000 });
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, { timeout: 30000 });
  await expect(page.locator('.ep-ess')).toBeVisible();
}
const card = (page, rol) => page.locator(`.ep-ess__card[data-rol="${rol}"]`);

test('el almacén: las ocho de pago en sus pasillos, a su precio y sin rebajas', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = mockAlmacen({ tickets: 600 });
  const { alm } = await alAlmacen(page, mock);
  const asentado = () => page.waitForFunction(() => window.__almacen3d.settled());
  for (const [name, x, y, yaw] of [
    ['01-pasillo-1', 3.4, 18.6, Math.PI * 0.8],
    ['02-pasillo-2', 11.4, 19.2, -Math.PI * 0.8],
    ['03-pasillo-3', 15.6, 19.2, -Math.PI * 0.86],
    ['04-pasillo-3-anime', 16.2, 11.6, -Math.PI * 0.72],
    ['05-pasillo-3-fantasia', 16.4, 13.6, -Math.PI * 0.2],
  ]) {
    await page.evaluate(([a, b, c]) => window.__almacen3d.place(a, b, c), [x, y, yaw]);
    await asentado();
    await page.waitForTimeout(500);
    await shot(page, info, name);
  }
  const ficha = async (nombre) => {
    await alm.locator('.alm-bar').getByRole('button', { name: 'Directorio' }).click();
    await alm.locator('.alm-dir__item').filter({ has: page.getByText(nombre, { exact: true }) }).first().click();
    await expect(alm.locator('.alm-card--ficha h4')).toHaveText(nombre, { timeout: 20000 });
    await asentado();
    await page.waitForTimeout(300);
  };
  for (const [i, [nombre, precio]] of [['Velador de mármol', 300], ['Mesita de costura', 450], ['Estantería de arco', 900], ['Kotatsu con su edredón', 500], ['Estantería del santuario en flor', 1000], ['Mesa de raíces y runas', 500], ['Librería del bosque encantado', 1000], ['Librería de nogal', 600]].entries()) {
    await ficha(nombre);
    await expect(alm.locator('.alm-card--ficha')).toContainText(String(precio));
    await expect(alm.locator('.alm-card--ficha')).toContainText('nunca se rebaja');
    await shot(page, info, `1${i}-ficha-${precio}`);
    if (nombre !== 'Librería de nogal') await alm.locator('.alm-card__back').click();
  }
  await alm.getByRole('button', { name: 'Añadir al carrito' }).click();
  await alm.locator('.alm-card__back').click();
  await alm.locator('.alm-bar').getByRole('button', { name: 'Caja' }).click();
  await asentado();
  await alm.getByRole('button', { name: 'Pagar 600 Libocoins' }).click();
  await expect(alm.locator('.alm-caja')).toContainText('Te lo llevamos a tu piso');
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(0);
  expect(mock.db.piso_inventario[ANA.id]['libreria-nogal']).toBe(1);
  expect(errores).toEqual([]);
});

test('en Decorar se elige tu estantería y tu mesita: mismo sitio, sus colores y la que ya está en el cuarto', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = enSuPiso({ copias: { 'estanteria-arco': 1, 'libreria-bosque': 1, kotatsu: 1, 'mesa-atril': 1 } });
  await alPiso(page, mock);
  await page.waitForTimeout(800);
  await shot(page, info, '20-antes');
  await aEsenciales(page);
  await expect(card(page, 'mesita')).toBeVisible();
  await shot(page, info, '21-esenciales');

  await card(page, 'estanteria').getByRole('button', { name: 'Cambiar' }).click();
  await expect(page.getByText('Elige tu estantería')).toBeVisible();
  await expect(page.locator('.ep-sil__fila[data-ahora]')).toHaveAttribute('data-id', 'estanteria');
  await expect(page.locator('.ep-sil__color')).toHaveCount(3);
  await shot(page, info, '22-elige-estanteria');
  await page.locator('.ep-sil__color[data-tono="2"]').click();
  await expect(page.locator('.ep-sil__color[data-tono="2"]')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => mueble(mock, 3).tono, { timeout: 8000 }).toBe(2);
  await page.getByRole('button', { name: 'Poner Librería del bosque encantado' }).click();
  await expect(page.getByText('Ahora tu estantería es: Librería del bosque encantado.')).toBeVisible();
  await expect.poll(() => mueble(mock, 3), { timeout: 8000 }).toMatchObject({ id: 'libreria-bosque', x: 6, y: 0, rot: 0 });
  await page.waitForTimeout(1500);
  await shot(page, info, '23-bosque-puesta');

  await card(page, 'mesita').getByRole('button', { name: 'Cambiar' }).click();
  await expect(page.getByText('Elige tu mesita')).toBeVisible();
  await shot(page, info, '24-elige-mesita');
  await page.getByRole('button', { name: 'Poner Mesa de atril' }).click();
  await expect.poll(() => mueble(mock, 2), { timeout: 8000 }).toMatchObject({ id: 'mesa-atril', x: 4, y: 4 });
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await listo(page);
  await page.waitForTimeout(1500);
  await shot(page, info, '25-en-el-cuarto');
  // Tus libros y tu lectura siguen ahí: se abren desde la nueva
  await page.getByRole('button', { name: /estantería/i }).first().click();
  await page.waitForTimeout(1800);
  await shot(page, info, '26-los-libros');
  expect(errores).toEqual([]);
});

test('sin otra en la balda, se dice dónde hay', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = enSuPiso();
  await alPiso(page, mock);
  await aEsenciales(page);
  await card(page, 'mesita').getByRole('button', { name: 'Cambiar' }).click();
  await expect(page.locator('.ep-sil__nota')).toHaveText('Aún no tienes otra mesita. Las hay en el almacén, y otras las traen las obras de tu piso.');
  await shot(page, info, '29-sin-otra');
});

test('el regalo de una obra: envuelto junto a la puerta, se abre a mano y cambia tu mesita ahí mismo', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = enSuPiso({ cuenta: { obras: 1 } });
  layout(mock).tam = 10;
  await alPiso(page, mock);
  const bocadillo = page.locator('.libo-bocadillo[data-anuncio="paquete"]');
  await expect(bocadillo).toBeVisible({ timeout: 15000 });
  await expect(bocadillo).toContainText('¡Tu obra trae regalo! Es una mesita de las que no se venden.');
  await expect(bocadillo.locator('.libo-albaran')).toContainText('Baúl de viaje');
  await page.waitForTimeout(400);
  await shot(page, info, '31-aviso');
  await bocadillo.getByRole('button', { name: '¡Abrirlo!' }).click();
  const mesa = page.getByRole('dialog', { name: 'El regalo de tu obra' });
  await abrirLaCaja(page, { mesa, alPaso: async (paso) => ['cerrada', 'paquete'].includes(paso) && shot(page, info, `32-${paso}`) });
  const pie = mesa.locator('.caja-mini__pie');
  await expect(pie.getByRole('heading', { name: 'Baúl de viaje' })).toBeVisible();
  await expect(pie).toContainText('No se vende · regalo de tu obra');
  await expect.poll(() => mock.db.piso_inventario[ANA.id]['baul-viaje']).toBe(1);
  await page.waitForTimeout(500);
  await shot(page, info, '33-el-baul');
  await pie.getByRole('button', { name: 'Cambiar mi mesita' }).click();
  await expect(mesa).toHaveCount(0);
  await expect.poll(() => mueble(mock, 2), { timeout: 10000 }).toMatchObject({ id: 'baul-viaje', x: 4, y: 4 });
  await listo(page);
  await page.waitForTimeout(2000);
  await shot(page, info, '34-puesto');
  expect(await page.evaluate(() => window.__pisoLab().debug().camera.seat)).toMatchObject({ uid: 1 });
  // Al volver, ni caja ni aviso
  await page.reload();
  await listo(page);
  await page.waitForTimeout(2500);
  await expect(bocadillo).toHaveCount(0);
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('con la casa hecha esperan los cuatro; la gran librería va al sitio de la tuya, más ancha', async ({ page }, info) => {
  test.setTimeout(200000);
  const mock = enSuPiso({ cuenta: { obras: 3, reformas: 2 }, regalosObra: { [ANA.id]: { 'baul-viaje': 'abierto', 'mesa-atril': 'abierto', 'libreria-emplomada': 'abierto' } } });
  Object.assign(layout(mock), { tam: 12, salas: { terraza: [], galeria: [] } });
  await alPiso(page, mock);
  await luegoAlAnuncio(page, 15000);
  await page.locator('.caja-mini__suelo').click();
  const mesa = page.getByRole('dialog', { name: 'El regalo de tu obra' });
  await abrirLaCaja(page, { mesa, gestos: false });
  await shot(page, info, '41-gran-libreria');
  await mesa.getByRole('button', { name: 'Cambiar mi estantería' }).click();
  await expect.poll(() => mueble(mock, 3), { timeout: 10000 }).toMatchObject({ id: 'gran-libreria' });
  await listo(page);
  await page.waitForTimeout(2000);
  await shot(page, info, '42-puesta');
});

test('con dos en el cuarto, la otra pasa a ser la tuya sin moverse', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = enSuPiso({ copias: { 'estanteria-arco': 1 } });
  layout(mock).items.push({ uid: 6, id: 'estanteria-arco', x: 0, y: 6, rot: 3, tono: 1 });
  await alPiso(page, mock);
  await aEsenciales(page);
  await card(page, 'estanteria').getByRole('button', { name: 'Cambiar' }).click();
  await page.getByRole('button', { name: 'Que sea esta: Estantería de arco, que ya está en tu cuarto' }).click();
  await expect.poll(() => mueble(mock, 3), { timeout: 8000 }).toMatchObject({ id: 'estanteria-arco', x: 0, y: 6, rot: 3, tono: 1 });
  expect(mueble(mock, 6)).toMatchObject({ id: 'estanteria', x: 6, y: 0 });
  await page.waitForTimeout(1200);
  await shot(page, info, '28-que-sea-esta');
});

test('lo comprado en el almacén cambia tu estantería al sacarlo de su caja', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = enSuPiso({ copias: { 'estanteria-santuario': 1 } });
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem('prueba:pedido')) localStorage.setItem(k, v);
      localStorage.setItem('prueba:pedido', 'si');
    },
    [`bookshelf:pedidos-almacen:${ANA.id}`, JSON.stringify([{ clave: 'p1', articulos: [{ id: 'estanteria-santuario', n: 1 }], abierta: false }])],
  );
  await alPiso(page, mock);
  await luegoAlAnuncio(page, 15000);
  await page.locator('.caja-mini__suelo').click();
  const mesa = page.getByRole('dialog', { name: 'Tu pedido del Almacén del Puerto' });
  await abrirLaCaja(page, { mesa, gestos: false });
  await shot(page, info, '45-pedido');
  await mesa.getByRole('button', { name: 'Cambiar mi estantería' }).click();
  await expect.poll(() => mueble(mock, 3), { timeout: 10000 }).toMatchObject({ id: 'estanteria-santuario', x: 6, y: 0 });
  await listo(page);
  await page.waitForTimeout(2000);
  await shot(page, info, '46-santuario-puesto');
});

test('la hucha cuenta el regalo de la obra y, al romperla, espera junto a la puerta', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = enSuPiso({ copias: { 'libreria-miniatura': 1 }, cuenta: { obras: 0, reformas: 0, hucha: 1200 }, diarias: { [ANA.id]: { prendas: [], dias: {}, series: { libreria: 6 }, piezas: 6 } } });
  await alPiso(page, mock);
  const sonda = () => page.evaluate(() => window.__pisoLab?.()?.probe('hucha') ?? null);
  await expect.poll(async () => (await sonda())?.hit ?? null, { timeout: 15000 }).toBe('hucha');
  const tocar = async () => {
    const p = await sonda();
    await page.mouse.click(p.x, p.y);
  };
  await tocar();
  const capa = page.getByRole('dialog', { name: 'Tu hucha' });
  await expect(capa).toContainText('De regalo: Baúl de viaje');
  await page.waitForTimeout(1300);
  await shot(page, info, '52-hucha');
  for (const texto of ['¡Otro golpecito!', '¡Uno más!']) {
    await tocar();
    await expect(capa.getByText(texto)).toBeVisible();
  }
  await tocar();
  await expect(capa.getByText('¡Obra hecha!')).toBeVisible({ timeout: 10000 });
  await expect(capa).toContainText('Y de regalo, Baúl de viaje: te espera junto a la puerta.');
  await page.waitForTimeout(600);
  await shot(page, info, '53-obra-hecha');
  await capa.getByRole('button', { name: 'Seguir' }).click();
  await listo(page);
  await expect(page.locator('.libo-bocadillo[data-anuncio="paquete"]')).toContainText('¡Tu obra trae regalo!', { timeout: 15000 });
});

test('en las obras se ve el regalo de cada paso', async ({ page }, info) => {
  test.setTimeout(200000);
  const mock = enSuPiso();
  await alPiso(page, mock);
  await aEsenciales(page);
  await page.getByRole('button', { name: 'Paredes y suelo' }).click();
  await page.getByRole('button', { name: /obra/i }).first().click();
  const hoja = page.getByRole('dialog', { name: 'Las obras de tu piso' });
  await expect(hoja).toContainText('Baúl de viaje');
  await page.waitForTimeout(400);
  await shot(page, info, '51-obras');
});

test('con un servidor de antes no hay regalos ni se nombran', async ({ page }) => {
  test.setTimeout(120000);
  const mock = enSuPiso({ cuenta: { obras: 1 }, sinRegalosObra: true });
  layout(mock).tam = 10;
  await alPiso(page, mock);
  await page.waitForTimeout(2500);
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0);
  await aEsenciales(page);
  await page.getByRole('button', { name: 'Paredes y suelo' }).click();
  await page.getByRole('button', { name: /obra/i }).first().click();
  const hoja = page.getByRole('dialog', { name: 'Las obras de tu piso' });
  await expect(hoja).toBeVisible();
  await expect(hoja).not.toContainText('No se vende');
});
