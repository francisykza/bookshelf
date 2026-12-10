// 1.242.1 · Tu piso nunca se queda en blanco en silencio (Francisco, 10-12-2026: «mi piso no carga», con una pantalla vacía): si a
// los 12 s no está a la vista, el aviso «Tu piso no termina de abrirse» dice en qué paso se ha quedado y lo último que falló, con
// «Reintentar». Con tu piso abierto a tiempo, no sale. Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 1, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
];

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 10, items: ITEMS } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 1, reformas: 0 } };
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, estanteria: 1, escritorio: 1, ventana: 1, 'mesa-baja': 1 } };
  return mock;
}
const dir = (info) => join('qa-report', 'v12421', info.project.name);
const aviso = (page) => page.getByRole('alertdialog', { name: 'Tu piso no termina de abrirse' });

test.beforeEach(async ({ page }, info) => {
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:paquetes-anunciados:11111111-1111-4111-8111-111111111111', '[]'));
});

test('si la escena se queda colgada, el aviso dice dónde y «Reintentar» lo vuelve a abrir', async ({ page }, info) => {
  test.setTimeout(90000);
  const mock = seed();
  await mock.attach(page, ANA);
  // El código de la escena 3D no llega nunca (como si la red lo dejara a medias)
  let colgar = true;
  await page.route(/interior3d/, async (route) => {
    if (colgar) return; // sin responder
    await route.continue();
  });
  await page.goto('/?inicio=habitacion');
  // Mientras tanto, la pantalla de carga de siempre; a los 12 s, el aviso por encima
  await expect(page.locator('.pantalla-carga')).toBeVisible({ timeout: 15000 });
  await expect(aviso(page)).toBeVisible({ timeout: 20000 });
  await expect(aviso(page)).toContainText('el código de la escena 3D');
  await expect(aviso(page).getByRole('button', { name: 'Reintentar' })).toBeVisible();
  const caja = await aviso(page).getByRole('button', { name: 'Reintentar' }).boundingBox();
  expect(caja.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: join(dir(info), '01-aviso.png') });
  // Reintentar: esta vez llega y tu piso se abre, sin aviso
  colgar = false;
  await aviso(page).getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(13000);
  await expect(aviso(page)).toHaveCount(0);
  await page.screenshot({ path: join(dir(info), '02-tu-piso.png') });
});

test('con tu piso abierto a tiempo no sale ningún aviso, y ?diag dice que está a la vista', async ({ page }) => {
  test.setTimeout(60000);
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion&diag');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(13000);
  await expect(aviso(page)).toHaveCount(0);
  await expect(page.locator('div', { hasText: /^Tu piso: lista$/ })).toBeVisible();
});

// 1.242.2 · En el móvil de Francisco la escena se montaba con el lienzo a 0 de alto: el aviso dice qué ocupa el sitio
test('con la escena aplastada, el aviso dice qué hay junto a ella, sus alturas y el navegador', async ({ page }, info) => {
  test.setTimeout(60000);
  const mock = seed();
  await mock.attach(page, ANA);
  await page.addInitScript(() => {
    const s = document.createElement('style');
    s.textContent = '.plab-stage { flex: 0 0 0px !important; height: 0 !important; }';
    document.addEventListener('DOMContentLoaded', () => document.head.append(s));
  });
  await page.goto('/?inicio=habitacion');
  await expect(aviso(page)).toBeVisible({ timeout: 25000 });
  await expect(aviso(page)).toContainText('lista, pero el lienzo mide');
  await expect(aviso(page)).toContainText('hijos: ');
  await expect(aviso(page)).toContainText('plab-stage 0');
  await expect(aviso(page)).toContainText('padres: ');
  await page.screenshot({ path: join(dir(info), '03-escena-aplastada.png') });
});

// 1.242.3 · La causa: `.panel--edificio:has(.ed-inside)` (edificio.css, dos filas) pesaba lo mismo que la regla de tu piso y, si su
// hoja llegaba la última, la sala se quedaba en la fila de la barra. Aquí se fuerza ese orden: tu piso tiene que llenar la pantalla
test('aunque la hoja del edificio llegue la última, tu piso llena la pantalla', async ({ page }, info) => {
  test.setTimeout(60000);
  const mock = seed();
  await mock.attach(page, ANA);
  // 1.242.4 · La hoja entera del edificio, siempre la última (como en la compilación): ninguna de sus reglas puede pisar tu piso
  const hoja = readFileSync('src/features/edificio/edificio.css', 'utf8');
  await page.addInitScript((css) => {
    const s = document.createElement('style');
    s.textContent = css;
    setInterval(() => document.head && document.head.lastElementChild !== s && document.head.append(s), 50);
  }, hoja);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  const alto = await page.evaluate(() => ({ sala: document.querySelector('.plab-room').getBoundingClientRect().height, lienzo: document.querySelector('.plab-stage canvas').clientHeight, ventana: innerHeight }));
  expect(alto.sala).toBeGreaterThan(alto.ventana - 2);
  expect(alto.lienzo).toBeGreaterThan(alto.ventana / 2);
  // La barra flota sobre la escena, sin franja: la escena empieza arriba del todo y llega abajo
  const barra = await page.evaluate(() => {
    const b = document.querySelector('.plab-bar');
    const st = document.querySelector('.plab-stage').getBoundingClientRect();
    return { pos: getComputedStyle(b).position, fondo: getComputedStyle(b).backgroundColor, arriba: st.top, abajo: st.bottom, ventana: innerHeight };
  });
  expect(barra.pos).toBe('absolute');
  expect(barra.fondo).toBe('rgba(0, 0, 0, 0)');
  expect(barra.arriba).toBeLessThanOrEqual(1);
  expect(barra.abajo).toBeGreaterThan(barra.ventana - 2);
  // «Al edificio» y el mapa, en la misma línea (la regla del edificio le quitaba el margen y la bajaba 2 px)
  const [volver, mapa] = await Promise.all([page.locator('.plab-bar > .lt-volver').boundingBox(), page.locator('.plab-bar__mapa').boundingBox()]);
  expect(Math.abs(volver.y - mapa.y)).toBeLessThanOrEqual(1);
  await expect(page.getByRole('button', { name: /Registrar lectura/ })).toBeVisible();
  await page.waitForTimeout(13000);
  await expect(aviso(page)).toHaveCount(0);
  await page.screenshot({ path: join(dir(info), '04-orden-de-hojas.png') });
});
