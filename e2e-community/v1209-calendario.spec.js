// 1.209 · El calendario de visitas y más formas de ganar Libocoins (Francisco, 5-12-2026: «introducir un login y metodos para
// conseguir monedas»; eligió «28 visitas, sin racha» y, de premio final, la miniatura «Bosque bajo la lluvia»):
// - El calendario cuelga por dentro de la puerta de tu cuarto, con su indicador («¡Hoy! +20» cuando toca); al tocarlo, la cámara se
//   acerca y todo pasa ahí: se toca la casilla de hoy, el sello estampa y saltan las monedas (el saldo sube, en el servidor).
// - Abajo, las cuatro semanas como hitos y las otras formas de ganar Libocoins leyendo.
// - La visita 28 trae la miniatura, que llega envuelta junto a la puerta y Libo la anuncia; colocada, se ve en tu cuarto.
// - Leer da Libocoins: la lectura de hoy y cada libro terminado esta semana se cobran solos.
// - Sin la migración, no sale.
// Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 2, tono: 0 },
];
const COPIAS = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1 };

function seed({ tickets = 100, visitas = 0, dia = '2000-01-01', calendario = true, items = ITEMS, copias = {} } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', items: JSON.parse(JSON.stringify(items)) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets, sin_raro: 0, obras: 0, reformas: 0 } };
  mock.db.piso_inventario = { [ANA.id]: { ...COPIAS, ...copias } };
  if (calendario) mock.db.calendario = { [ANA.id]: { visitas, dia: visitas ? dia : null } };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const dir = (info) => join('qa-report', 'v1209-calendario', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const capa = (page) => page.getByRole('dialog', { name: 'Tu calendario de visitas' });
const cuentaDe = (mock) => mock.db.piso_cuentas[ANA.id];
const sonda = (page) => page.evaluate(() => window.__pisoLab?.()?.probe('calendario') ?? null);
const punto = (page, n) => page.evaluate((k) => window.__pisoLab?.()?.calendario?.punto(k) ?? null, n);

async function acercarse(page) {
  await expect.poll(async () => (await sonda(page))?.hit ?? null, { timeout: 15000 }).toBe('calendario');
  const p = await sonda(page);
  await page.mouse.click(p.x, p.y);
  await expect(capa(page)).toBeVisible();
  // La cámara, ya delante de la puerta
  await page.waitForTimeout(1300);
}
async function tocarCasilla(page, n) {
  const p = await punto(page, n);
  await page.mouse.click(p.x, p.y);
}

test.use({ video: 'on', serviceWorkers: 'block' });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/chromium-(390x844|360x800)$/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('el calendario de tu puerta: se toca la casilla de hoy, el sello estampa y saltan las monedas', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = seed({ tickets: 100, visitas: 5 });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  // Su indicador, colgado encima del calendario: el sello de lacre y «¡Hoy! +20»
  const cartel = page.getByRole('button', { name: 'Tu calendario: hoy toca la visita 6 de 28' });
  await expect(cartel).toBeVisible({ timeout: 15000 });
  await expect(cartel).toContainText('¡Hoy!');
  await expect(cartel).toContainText('+20');
  await page.waitForTimeout(500);
  await shot(page, info, '01-el-calendario-en-tu-puerta');

  await acercarse(page);
  const c = capa(page);
  for (const t of ['Hoy, la visita 6', 'Toca la casilla de hoy para marcarla', 'Hoy: 20 Libocoins', 'Sin racha: saltarte un día no quita nada', 'Más Libocoins, leyendo', 'Apunta tu lectura de hoy: +10', 'Termina un libro: +40 (hasta 3 a la semana)']) await expect(c.getByText(t)).toBeVisible();
  await expect(c.getByRole('list', { name: 'Tus semanas de visitas' }).getByRole('listitem')).toHaveCount(4);
  await expect(c.getByRole('list', { name: 'Más formas de ganar Libocoins' }).getByRole('listitem')).toHaveCount(3);
  await shot(page, info, '02-de-cerca');

  // Otra casilla dice lo que trae
  await tocarCasilla(page, 14);
  await expect(c.locator('.hcp-indica')).toHaveText('La visita 14: 100 Libocoins');
  await tocarCasilla(page, 28);
  await expect(c.locator('.hcp-indica')).toHaveText('La visita 28: la miniatura «Bosque bajo la lluvia» y 150 Libocoins');
  await shot(page, info, '03-lo-que-trae-la-28');

  // La de hoy: el sello baja, estampa y saltan las monedas
  await tocarCasilla(page, 6);
  await page.waitForTimeout(450);
  await shot(page, info, '04-el-sello');
  await expect(c.locator('.hcp-indica')).toHaveText('¡+20 Libocoins!', { timeout: 8000 });
  await expect(c.getByText('¡Visita 6 marcada!')).toBeVisible();
  await page.waitForTimeout(250);
  await shot(page, info, '05-saltan-las-monedas');
  expect(cuentaDe(mock).tickets).toBe(120);
  expect(mock.db.calendario[ANA.id].visitas).toBe(6);
  // Ya no se puede otra vez hoy
  await expect(c.getByRole('button', { name: /Marcar la visita/ })).toHaveCount(0);
  await page.waitForTimeout(1200);
  await shot(page, info, '06-marcada');

  await c.getByRole('button', { name: 'Cerrar (volver al sillón)' }).click();
  await expect(c).toBeHidden();
  await expect(page.getByRole('button', { name: 'Tu calendario: 6 de 28 visitas' })).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(900);
  await shot(page, info, '07-de-vuelta');
  expect(mock.db.llamadasCalendario.filter((l) => l === 'piso_calendario_marcar')).toHaveLength(1);
  expect(errores).toEqual([]);
});

test('la visita 28 trae la miniatura: llega envuelta junto a la puerta; colocada, se ve en tu cuarto', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = seed({ tickets: 40, visitas: 27 });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await acercarse(page);
  const c = capa(page);
  await expect(c.getByText('Hoy: la miniatura «Bosque bajo la lluvia» y 150 Libocoins')).toBeVisible();
  await shot(page, info, '08-la-28');
  await c.getByRole('button', { name: 'Marcar la visita 28' }).click();
  await expect(c.locator('.hcp-indica')).toHaveText('¡+150 Libocoins y la miniatura! Te espera envuelta junto a la puerta', { timeout: 8000 });
  await page.waitForTimeout(300);
  await shot(page, info, '09-la-miniatura');
  expect(mock.db.piso_inventario[ANA.id]['bosque-miniatura']).toBe(1);
  expect(cuentaDe(mock).tickets).toBe(190);
  // La siguiente vuelta empieza de cero
  await expect(c.getByText('Tus visitas · 28 de 28')).toBeVisible();
  await c.getByRole('button', { name: 'Cerrar (volver al sillón)' }).click();
  await expect(c).toBeHidden();
  // Libo la anuncia
  await expect(page.getByText('¡Tu visita 28 trae premio! Una miniatura única, de las que no se montan con Plumas.')).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(600);
  await shot(page, info, '10-libo-la-anuncia');
  expect(errores).toEqual([]);
});

test('la miniatura colocada en tu cuarto; leer da Libocoins solos; sin la migración no sale', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  // Hoy en Madrid (la zona de las pruebas)
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
  const items = [...ITEMS.filter((i) => i.id !== 'mesa-baja'), { uid: 99, id: 'bosque-miniatura', x: 4, y: 3, rot: 0, tono: 0 }];
  const mock = seed({ tickets: 100, visitas: 28, dia: hoy, items, copias: { 'bosque-miniatura': 1 } });
  // Una lectura apuntada hoy y un libro terminado esta semana
  const libro = { id: 'b-prueba-uno', title: 'Libro de prueba', author: 'Autoría de prueba', status: 'read', pageCount: 200, currentPage: 200, addedAt: `${hoy}T08:00:00.000Z`, finishedAt: new Date().toISOString(), quotes: [] };
  const sesion = { id: 's-1', bookId: 'b-prueba-uno', date: hoy, createdAt: `${hoy}T09:00:00.000Z`, kind: 'read', unit: 'pages', mode: 'added', from: 180, to: 200, pages: 20, delta: 20, total: 200, active: true, source: 'form' };
  await page.addInitScript((datos) => {
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(datos));
  }, { version: 8, books: [libro], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [sesion], pomodoros: [], claimed: {} } });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  // Hoy ya marcada: el indicador, en papel, con las visitas
  await expect(page.getByRole('button', { name: 'Tu calendario: 28 de 28 visitas' })).toBeVisible({ timeout: 15000 });
  // Lo de leer se cobra solo: 10 de hoy y 40 del libro
  await expect.poll(() => cuentaDe(mock).tickets, { timeout: 15000 }).toBe(150);
  await page.waitForTimeout(1500);
  await shot(page, info, '11-la-miniatura-en-tu-cuarto');
  await page.evaluate(() => window.__pisoLab?.()?.acercarA?.(99, [1, 1, 0.7], 2.6));
  await page.waitForTimeout(1600);
  await shot(page, info, '12-de-cerca');
  expect(errores).toEqual([]);
});

test('sin la migración, el calendario no sale', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed({ calendario: false });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(1500);
  expect(await sonda(page)).toBeNull();
  await expect(page.getByRole('button', { name: /Tu calendario/ })).toHaveCount(0);
  await shot(page, info, '13-sin-calendario');
});
