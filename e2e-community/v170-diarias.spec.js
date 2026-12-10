// 1.70 (SPEC §70) · Misiones del día en tu piso, con Supabase simulado: la hoja «Hoy en tu piso» enseña las tres de
// hoy, cada una se marca al hacerla, con las tres llega una prenda (nunca tickets) y en el armario lo que aún no tienes se
// ve apagado y no se pone. Desde la 1.171 (SPEC §171) las misiones son de toda la app: «Apunta una lectura» siempre y dos
// que rotan; cada una dice dónde se hace y da 10 Plumas. Cambiar algo del piso y cambiarte de ropa se hacen aquí de verdad
// (y avisan de su misión aunque hoy no toque); las de otros sitios (el café, el casino…) se cumplen con el gancho de
// desarrollo. La autorización real está en src/features/edificio/__tests__/diarias.rls.test.js y miniatura.rls.test.js.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { missionsOf, todayKey } from '../src/features/edificio/dailyMissions.js';
import { PRENDAS } from '../src/features/edificio/actor.js';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };

async function shot(page, info, name) {
  const dir = join('qa-report', 'screenshots-community', info.project.name);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}

async function openMyFlat(page, mock, { leido = false } = {}) {
  await mock.attach(page, ANA);
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
  await page.goto('/');
  if (leido) {
    // Una lectura apuntada hoy (de verdad, no de muestra): la misión «Apunta una lectura»
    await page.waitForFunction(() => localStorage.getItem('bookshelf:v1'));
    await page.evaluate((hoy) => {
      const st = JSON.parse(localStorage.getItem('bookshelf:v1'));
      const libro = st.books.find((b) => b.status === 'reading') ?? st.books[0];
      st.progress.readingLog = [...st.progress.readingLog, { id: 'prueba-hoy', date: hoy, bookId: libro.id, kind: 'read', unit: 'pages', mode: 'added', from: null, to: null, pages: 18, delta: 18, total: null, active: true, source: 'quick', createdAt: new Date().toISOString() }];
      localStorage.setItem('bookshelf:v1', JSON.stringify(st));
    }, todayKey());
    await page.reload();
  }
  await alEdificio(page);
  const panel = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await panel.getByRole('button', { name: /^Entrar en tu piso/ }).click({ timeout: 15000 });
  return page.getByRole('dialog', { name: 'Tu piso' });
}

const piso = (page) => ({
  item: (id) => page.evaluate((x) => window.__edificioPiso.room.items.find((i) => i.id === x), id),
  screenOfItem: (uid) => page.evaluate((u) => window.__edificioPiso.screenOfItem(u), uid),
  screenOf: (x, y) => page.evaluate(([a, b]) => window.__edificioPiso.screenOf(a, b, 0), [x, y]),
});

async function decorating(mine, on) {
  const btn = mine.getByRole('button', { name: on ? 'Decorar' : 'Terminar' });
  if (await btn.count()) await btn.click();
}

/** Elige un mueble desde la pestaña «En el piso». */
async function pick(mine, name) {
  await decorating(mine, true);
  await mine.locator('.ep-chip[data-cat="lista"]').click();
  await mine.locator('.ep-inroom__item', { hasText: name }).first().click();
}

/** Cambia el color del sillón (se guarda poco después): la misión «Cambia algo de tu piso». */
async function decorar(mine) {
  await pick(mine, 'Sillón');
  await mine.getByRole('button', { name: 'Color' }).click();
  await mine.getByRole('button', { name: 'Listo' }).click();
}

/** Te cambias el pelo en el armario y lo guardas con «Listo»: la misión «Cámbiate de ropa». */
async function vestir(mine, pelo = 'Rizos') {
  await decorating(mine, true);
  await mine.locator('.ep-chip[data-cat="personaje"]').click();
  await mine.locator('.ep-dress').getByRole('tab', { name: 'Aspecto' }).click();
  await mine.locator('.ep-dress').getByRole('group', { name: 'Pelo' }).getByRole('button', { name: pelo }).click();
  await mine.locator('.ep-dress').getByRole('button', { name: 'Listo' }).click();
}

const vistas = (page) => page.evaluate(() => window.__misiones.vistas);

/** Las de hoy que faltan: las del piso, de verdad; las de otros sitios de la app, con el gancho de desarrollo. */
async function lasQueFaltan(page, mine, mock, today) {
  for (const m of today) {
    if ((mock.db.diarias[ANA.id].dias[todayKey()] ?? []).includes(m.id)) continue;
    if (m.id === 'decorar') await decorar(mine);
    else if (m.id === 'armario') await vestir(mine, 'Moño');
    else await page.evaluate((id) => window.__misiones.cumplir(id), m.id);
    await expect.poll(() => mock.db.diarias[ANA.id].dias[todayKey()] ?? [], { timeout: 10000 }).toContain(m.id);
  }
}

test('misiones del día: la hoja, las tres hechas y la prenda en el armario', async ({ page }, info) => {
  test.skip(true, '1.240 (punto 9): sin la vista isométrica de tu piso fuera de Decorar; el personaje, el armario antiguo, la hoja «Hoy», los «me gusta» y las mascotas de ahí ya no están');
  test.skip(!/320x640|390x844|1440x900/.test(info.project.name), '320, 390 (Chromium y WebKit) y escritorio');
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.personajes = true;
  mock.db.diarias = {};
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const mine = await openMyFlat(page, mock, { leido: true });
  const today = missionsOf(todayKey());
  expect(today[0].id).toBe('leer');

  // La hoja de hoy: la lectura de hoy ya cuenta (20 Plumas desde la 1.217); las otras dos, con dónde se hacen, y la prenda que llega
  const hoy = mine.getByRole('button', { name: /^Hoy en tu piso \(1 de 3\)/ });
  await expect(hoy).toBeVisible({ timeout: 15000 });
  await hoy.click();
  const card = mine.getByRole('region', { name: 'Hoy en tu piso' });
  for (const m of today) await expect(card.getByText(m.texto)).toBeVisible();
  for (const m of today.slice(1)) await expect(card.getByText(m.donde)).toBeVisible();
  await expect(card.locator('li.is-done')).toHaveCount(1);
  await expect(card.getByText('20 de 90 Plumas · leer +20, otras +10')).toBeVisible();
  await expect(card.getByText('Bufanda')).toBeVisible();
  await page.waitForTimeout(600);
  await shot(page, info, 'v1171-hoja-plumas');
  // En el armario, lo que se gana se ve apagado y no se pone
  await decorating(mine, true);
  await mine.locator('.ep-chip[data-cat="personaje"]').click();
  const extras = mine.locator('.ep-dress').getByRole('group', { name: 'Complemento' });
  await expect(extras.getByRole('button', { name: 'Bufanda (se gana con las misiones del día)' })).toHaveClass(/is-locked/);
  await extras.getByRole('button', { name: /^Bufanda/ }).click();
  await expect(mine.locator('.ep-status')).toHaveText('Bufanda: se gana con las misiones del día.');
  await shot(page, info, 'v170-hoja');
  await mine.getByRole('button', { name: 'Al piso' }).click();

  // Cambiar algo del piso y cambiarte de ropa avisan de su misión (cuentan si hoy tocan)
  await decorar(mine);
  await expect.poll(() => vistas(page), { timeout: 10000 }).toContain('decorar');
  await vestir(mine);
  await expect.poll(() => vistas(page), { timeout: 10000 }).toContain('armario');
  await lasQueFaltan(page, mine, mock, today);
  await expect(mine.getByRole('button', { name: /^Hoy en tu piso \(3 de 3\)/ })).toBeAttached({ timeout: 8000 });
  expect(mock.db.diarias[ANA.id].plumas).toBe(40);
  // La hoja se abre sola con la prenda ganada
  await expect(card.getByText('Nueva: Bufanda')).toBeVisible();
  expect(mock.db.diarias[ANA.id].prendas).toEqual(['complemento:bufanda']);
  // Ningún ticket por las misiones del día (la hucha, desde la 1.208, abre su cuenta con 0: lo que cuenta es que no hay tickets)
  expect(mock.db.piso_cuentas?.[ANA.id]?.tickets ?? 0).toBe(0);
  await expect(card.locator('li.is-done')).toHaveCount(3);
  await decorating(mine, false);
  if (!(await card.isVisible())) await mine.getByRole('button', { name: /^Hoy en tu piso/ }).click();
  await expect(card.getByText('40 de 90 Plumas · leer +20, otras +10')).toBeVisible();
  await shot(page, info, 'v170-hecho');
  await mine.getByRole('button', { name: /^Hoy en tu piso/ }).click();

  // La bufanda ya se puede poner (y se guarda); el gorro, todavía no
  await decorating(mine, true);
  await mine.locator('.ep-chip[data-cat="personaje"]').click();
  await extras.getByRole('button', { name: 'Bufanda', exact: true }).click();
  await expect(extras.getByRole('button', { name: 'Gorro de lana (se gana con las misiones del día)' })).toBeVisible();
  await mine.locator('.ep-dress').getByRole('button', { name: 'Listo' }).click();
  await expect.poll(() => mock.db.pisos.find((p) => p.user_id === ANA.id)?.personaje?.complemento, { timeout: 8000 }).toBe('bufanda');
  await shot(page, info, 'v170-bufanda');
  expect(errors).toEqual([]);
});

// 1.79: con todo el armario ya ganado, las tres del día dan 5 tickets en su lugar
test('misiones del día con toda la ropa: 5 tickets', async ({ page }, info) => {
  test.skip(true, '1.240 (punto 9): sin la vista isométrica de tu piso fuera de Decorar; el personaje, el armario antiguo, la hoja «Hoy», los «me gusta» y las mascotas de ahí ya no están');
  test.skip(!/chromium-(390x844|1440x900)$/.test(info.project.name), '390 y escritorio en Chromium');
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.personajes = true;
  mock.db.diarias = { [ANA.id]: { prendas: [...PRENDAS], dias: {} } };
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const mine = await openMyFlat(page, mock);
  const today = missionsOf(todayKey());
  const hoy = mine.getByRole('button', { name: /^Hoy en tu piso \(0 de 3\)/ });
  await expect(hoy).toBeVisible({ timeout: 15000 });
  await hoy.click();
  const card = mine.getByRole('region', { name: 'Hoy en tu piso' });
  await expect(card.getByText('5 Libocoins')).toBeVisible();
  await shot(page, info, 'v179-hoja-tickets');
  await hoy.click();
  await lasQueFaltan(page, mine, mock, today);
  await expect(mine.getByRole('button', { name: /^Hoy en tu piso \(3 de 3\)/ })).toBeAttached({ timeout: 8000 });
  await expect(card.getByText(/Hecho: \+5 Libocoins/)).toBeVisible();
  expect(mock.db.diarias_tickets).toBe(5);
  await shot(page, info, 'v179-hecho-tickets');
  expect(errors).toEqual([]);
});

test('sin la migración de las misiones, ni hoja ni prendas por ganar', async ({ page }, info) => {
  test.skip(true, '1.240 (punto 9): sin la vista isométrica de tu piso fuera de Decorar; el personaje, el armario antiguo, la hoja «Hoy», los «me gusta» y las mascotas de ahí ya no están');
  test.skip(!/390x844/.test(info.project.name) || /webkit/.test(info.project.name), 'una vez basta');
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.personajes = true;
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  const mine = await openMyFlat(page, mock);
  await expect(mine.locator('canvas.ep-canvas')).toHaveAttribute('data-actor', 'stand');
  await expect(mine.getByRole('button', { name: /^Hoy en tu piso/ })).toBeHidden();
  // El armario, desde su icono (1.78)
  await mine.getByRole('button', { name: 'Armario' }).click();
  await expect(mine.locator('.ep-dress').getByRole('group', { name: 'Complemento' }).getByRole('button')).toHaveCount(1);
  await expect(mine.locator('.ep-dress').getByRole('group', { name: 'Jersey' }).getByRole('button')).toHaveCount(8);
});
