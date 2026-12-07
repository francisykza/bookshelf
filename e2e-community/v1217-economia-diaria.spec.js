// 1.217 · Una economía que reconforte, bloque 1: lo diario (docs/qa/economia-reconfortante.md; Francisco, 7-12-2026):
// - «Lo de hoy» de Libo trae el tique del día: lo ganado hoy en cada sitio, el total y lo que le falta a tu hucha (piso_hoy).
// - En la hoja de don Celestino, leer da 20 Plumas (los otros, 10), un encargo que no te viene bien se cambia por otro (uno al
//   día; el de leer no) y las misiones de la semana están a la vista.
// - La hucha engorda: el lunes, Libo echa 1 de cada 20 que haya dentro (hasta 40), y la hucha lo dice.
// - Sin la migración, ni tique ni «Otro»: todo como antes.
// Supabase simulado y datos sintéticos (ninguna cuenta real). Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';
import { misionesDe, missionsOf, otroEncargo, todayKey } from '../src/features/edificio/dailyMissions';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 2, tono: 0 },
];
const COPIAS = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1 };
const DIA = 86400000;
const iso = (dias) => new Date(Date.now() - dias * DIA).toISOString();
const VISTOS = ['hola', 'bienvenida', 'edificio', 'tu-piso', 'cafe', 'hotel', 'comunidad'];
const DATOS = {
  version: 8,
  books: [{ id: 'viento', title: 'El nombre del viento', author: 'Autoría de prueba', status: 'reading', pageCount: 300, currentPage: 120, cover: '', addedAt: iso(60), startedAt: iso(40), quotes: [], review: '', rating: null }],
  settings: { sound: false, sfx: false, onboardingDone: true, libo: { vistos: VISTOS } },
  progress: { readingLog: [], pomodoros: [], claimed: {} },
};

/** Tu piso con la lectura de hoy ya contada, 240 en la hucha (12 de este lunes) y, si hay migración, lo ganado hoy. */
function seed({ migracion = true } = {}) {
  const hoy = todayKey();
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', items: JSON.parse(JSON.stringify(ITEMS)) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 180, sin_raro: 0, obras: 0, reformas: 0, hucha: 240, engorde: migracion ? 12 : 0 } };
  mock.db.piso_inventario = { [ANA.id]: { ...COPIAS, 'libreria-miniatura': 1 } };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: { [hoy]: ['leer'] }, series: { libreria: 6 }, piezas: 6, plumas: 20 } };
  mock.db.libraries.push({ user_id: ANA.id, data: DATOS, updated_at: new Date().toISOString(), version: 5 });
  if (migracion) mock.db.tique = { [ANA.id]: { calendario: 20, leer: 10, hucha: 12 } };
  else mock.db.sinEconomiaDiaria = true;
  return mock;
}

const dir = (info) => join('qa-report', 'v1217-economia-diaria', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const tarjeta = (page) => page.getByRole('dialog', { name: 'Libo: lo de hoy' });
const hoja = (page) => page.getByRole('dialog', { name: 'Encargos de don Celestino' });
const capa = (page) => page.getByRole('dialog', { name: 'Tu hucha' });
const sondaHucha = (page) => page.evaluate(() => window.__pisoLab?.()?.probe('hucha') ?? null);

async function entrar(page, mock) {
  await page.addInitScript((d) => {
    if (sessionStorage.getItem('eco-sembrado')) return;
    sessionStorage.setItem('eco-sembrado', '1');
    localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
}

/** Abre la hoja de don Celestino desde el Menú de tu piso. */
async function abrirHoja(page) {
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Encargos de don Celestino' }).click();
  await expect(hoja(page).locator('.cel-encargos__lista')).toBeVisible({ timeout: 10000 });
  await page.waitForFunction(() => [...document.querySelectorAll('.cel-encargos img')].every((i) => i.complete && i.naturalWidth > 0));
}

test.use({ video: 'on', serviceWorkers: 'block' });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/chromium-(390x844|360x800)$/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('lo diario: el tique de Libo, «Otro» encargo, los de la semana y la hucha que engorda', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  await entrar(page, mock);
  const hoy = todayKey();
  const ids = missionsOf(hoy).map((m) => m.id);

  // 1 · «Lo de hoy»: el tique, plegado con su total; abierto, una línea por sitio y lo que le falta a la hucha
  await page.locator('.libo-rincon__gato').click();
  await expect(tarjeta(page)).toBeVisible();
  const tique = page.getByRole('region', { name: 'Tu tique de hoy' });
  await expect(tique).toBeVisible({ timeout: 10000 });
  await expect(tique.locator('.tique-dia__total')).toHaveText('+42 Libocoins · +20 Plumas');
  await page.waitForTimeout(400);
  await shot(page, info, '01-lo-de-hoy-tique-plegado');
  await tique.getByRole('button', { name: /Tu tique de hoy/ }).click();
  await expect(tique.getByRole('button', { name: /Tu tique de hoy/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(tique.locator('[data-linea]')).toHaveCount(3);
  await expect(tique.locator('[data-linea="calendario"]')).toContainText('Calendario de visitas');
  await expect(tique.locator('[data-linea="calendario"] b')).toHaveText('+20');
  await expect(tique.locator('[data-linea="leer"] b')).toHaveText('+10');
  await expect(tique.locator('[data-linea="hucha"]')).toContainText('Libo, en tu hucha');
  await expect(tique).toContainText('De los encargos, +20 Plumas para tu miniatura.');
  await expect(tique).toContainText('A tu hucha le faltan 960 para la primera obra.');
  const cab = await tique.getByRole('button', { name: /Tu tique de hoy/ }).boundingBox();
  expect(cab.height).toBeGreaterThanOrEqual(44);
  await tique.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await shot(page, info, '02-lo-de-hoy-tique-abierto');
  await page.locator('.libo-hoy__cerrar').click();
  await expect(tarjeta(page)).toBeHidden();

  // 2 · La hoja de don Celestino: leer, +20 (hecho); los otros dos, +10, con «Otro» e «Ir»; abajo, los de la semana
  await abrirHoja(page);
  const lista = hoja(page).getByRole('list', { name: 'Encargos de hoy, 1 de 3 hechos' });
  await expect(lista).toBeVisible();
  await expect(lista.locator('.cel-encargo').nth(0)).toContainText('+20');
  await expect(lista.locator('.cel-encargo').nth(1)).toContainText('+10');
  await expect(hoja(page).locator('.cel-encargo__otro')).toHaveCount(2);
  await expect(hoja(page).locator('.cel-encargos__premio')).toContainText('Leer, +20 Plumas; los otros, +10.');
  await expect(hoja(page).locator('.cel-encargos__premio')).toContainText('Si uno no te viene bien, pídeme otro (uno al día).');
  const semana = hoja(page).getByRole('region', { name: /^Encargos de la semana, 0 de \d+ cobrados$/ });
  await expect(semana).toBeVisible({ timeout: 10000 });
  await shot(page, info, '03-hoja-con-otro');
  await semana.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await shot(page, info, '04-hoja-los-de-la-semana');

  // 3 · «Otro» en el segundo: llega el siguiente de la lista que no tienes hoy, y ya no se puede cambiar más hoy
  const [quita] = misionesDe([ids[1]]);
  const [pone] = misionesDe([otroEncargo(ids, ids[1])]);
  await lista.locator('.cel-encargo').nth(1).locator('.cel-encargo__otro').scrollIntoViewIfNeeded();
  await hoja(page)
    .getByRole('button', { name: `Pedir otro encargo en lugar de «${quita.texto.toLowerCase()}»` })
    .click();
  await expect(lista.locator('.cel-encargo').nth(1)).toContainText(pone.texto);
  await expect(lista).not.toContainText(quita.texto);
  await expect(hoja(page).locator('.cel-encargo__otro')).toHaveCount(0);
  await expect(hoja(page).locator('.cel-encargos__premio')).not.toContainText('pídeme otro');
  expect(mock.db.diarias[ANA.id].otro[hoy]).toEqual({ quita: quita.id, pone: pone.id });
  const botones = await hoja(page)
    .locator('.cel-encargos button')
    .evaluateAll((bs) => bs.map((b) => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height)));
  for (const b of botones) expect(b).toBeGreaterThanOrEqual(43.5);
  await lista.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await shot(page, info, '05-hoja-encargo-cambiado');

  // 4 · El nuevo cuenta (y da sus 10 Plumas); el que dejó ya no
  await page.evaluate((id) => window.__misiones.cumplir(id), pone.id);
  await expect(hoja(page).getByRole('list', { name: 'Encargos de hoy, 2 de 3 hechos' })).toBeVisible({ timeout: 10000 });
  expect(mock.db.diarias[ANA.id].plumas).toBe(30);
  await page.evaluate((id) => window.__misiones.cumplir(id), quita.id);
  await page.waitForTimeout(1500);
  expect(mock.db.diarias[ANA.id].dias[hoy]).not.toContain(quita.id);
  await hoja(page).getByRole('button', { name: 'Cerrar los encargos' }).click();
  await expect(hoja(page)).toBeHidden();

  // 5 · La hucha, de cerca: lo que echó Libo este lunes y la regla, al pie
  await expect.poll(async () => (await sondaHucha(page))?.hit ?? null, { timeout: 15000 }).toBe('hucha');
  const p = await sondaHucha(page);
  await page.mouse.click(p.x, p.y);
  await expect(capa(page)).toBeVisible();
  await page.waitForTimeout(1300);
  await expect(capa(page).locator('.hcp-engorde')).toHaveText('Este lunes, Libo echó +12 en tu hucha.');
  await expect(capa(page).locator('.hcp-nota')).toContainText('Cada lunes, Libo echa 1 de cada 20 que haya dentro (hasta 40).');
  await shot(page, info, '06-hucha-engorda');
  expect(errores).toEqual([]);
});

test('sin la migración: ni tique ni «Otro»; los encargos, como antes', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ migracion: false });
  await entrar(page, mock);
  await page.locator('.libo-rincon__gato').click();
  await expect(page.locator('[data-aviso="misiones"]')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('.tique-dia')).toHaveCount(0);
  await page.locator('.libo-hoy__cerrar').click();
  await abrirHoja(page);
  await expect(hoja(page).getByRole('list', { name: 'Encargos de hoy, 1 de 3 hechos' })).toBeVisible();
  await expect(hoja(page).locator('.cel-encargo__otro')).toHaveCount(0);
  for (const m of missionsOf(todayKey())) await expect(hoja(page).getByText(m.texto)).toBeVisible();
  await shot(page, info, '07-sin-migracion');
  expect(errores).toEqual([]);
});
