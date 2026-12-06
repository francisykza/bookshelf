// 1.214 · El huerto, bloque 3 (Francisco, 6-12-2026: «Uno al día» y «Al cosechar entera»):
// - El sobre de don Celestino: con los tres encargos del día, su aviso dice qué semilla trae para tu huerto (primero, de lo que aún
//   no está en tu herbario) y el sobre aparece en tu huerto sin salir del piso.
// - Cosechar entera guarda un ramito; el huerto dice cuántos tienes para regalar. El herbario dice de dónde salen las semillas que
//   faltan.
// - Regalar el ramito: en la hoja «Un regalo» de la visita, aparte del mueble del día. A quien lo recibe le llega envuelto y, al
//   abrirlo, sale el jarrito con su ramito.
// Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';
import { SALA } from './v190-apoyo';
import { abrirLaCaja, luegoAlAnuncio } from './cajaMiniatura';
import { missionsOf, todayKey } from '../src/features/edificio/dailyMissions';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const BRUNO = { id: '22222222-2222-4222-8222-222222222222', email: 'bruno@ejemplo.test' };
const dir = (info) => join('qa-report', 'v1214-sobres-ramitos', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]').first()).toBeVisible({ timeout: 30000 });
const quieto = (page) => expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando ?? false), { timeout: 20000 }).toBe(false);
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };

test.use({ video: 'on', serviceWorkers: 'block' });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/chromium-(390x844|360x800)$/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(
    ([d, hoy]) => {
      localStorage.setItem('bookshelf:signs-hint-done', 'true');
      // Don Celestino ya se ha asomado hoy (no entra andando a mitad de la prueba)
      localStorage.setItem('bookshelf:celestino-asomo', hoy);
      if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
    },
    [DATOS, todayKey()],
  );
});

const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 2, tono: 0 },
];

test('los tres encargos traen un sobre para el huerto, y cosechar entera guarda un ramito', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const hoy = missionsOf(todayKey());
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 10, items: JSON.parse(JSON.stringify(ITEMS)), salas: { terraza: [{ uid: 20, id: 'limonero', x: 0, y: 0, rot: 0, tono: 0 }] } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 1, reformas: 1 } };
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, limonero: 1 } };
  // Dos encargos hechos; falta el tercero
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: { [todayKey()]: [hoy[0].id, hoy[1].id] }, plumas: 20, piezas: 0 } };
  // En el herbario, la albahaca y el girasol; una menta de tres estrellas, madura (y ya recogida hoy). Sin semillas de tomatitos ni lavanda
  mock.db.huerto = {
    [ANA.id]: {
      semillas: { albahaca: 0, fresas: 1, girasol: 0, menta: 0 },
      macetas: { 1: { planta: 'menta', fase: 4, riegos: 4, mimo: 12, regada: todayKey(), recogida: todayKey() } },
      herbario: { albahaca: { dia: '2026-11-20', veces: 1, estrellas: 2, perfecta: false }, girasol: { dia: '2026-11-28', veces: 1, estrellas: 3, perfecta: true } },
      dia: null,
      hoy: 0,
    },
  };
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);

  // El tercer encargo, con su hoja abierta: el aviso trae el premio y el sobre (de tomatitos: no los tiene ni en el herbario ni plantados)
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Encargos de don Celestino' }).click();
  const hoja = page.getByRole('dialog', { name: 'Encargos de don Celestino' });
  await expect(hoja.getByRole('list', { name: 'Encargos de hoy, 2 de 3 hechos' })).toBeVisible({ timeout: 10000 });
  await page.evaluate((id) => window.__misiones.cumplir(id), hoy[2].id);
  const aviso = page.locator('.cel-aviso');
  await expect(aviso).toContainText('¡Los tres encargos de hoy!', { timeout: 10000 });
  await expect(aviso).toContainText('Y un sobre para tu huerto: una semilla de tomatitos.');
  expect(mock.db.huerto[ANA.id].semillas.tomatitos).toBe(1);
  await page.waitForTimeout(900);
  await shot(page, info, '01-aviso-con-sobre');
  await expect(aviso).toBeHidden({ timeout: 12000 });
  await hoja.getByRole('button', { name: 'Cerrar los encargos' }).click();
  await expect(hoja).toBeHidden();

  // A la terracita y al huerto (sin salir del piso: el sobre ya está)
  const salas = page.getByRole('group', { name: 'Ir a otra parte de tu casa' });
  await salas.getByRole('button', { name: 'Terracita' }).click();
  await expect(salas.getByRole('button', { name: 'Terracita' })).toHaveAttribute('aria-pressed', 'true', { timeout: 20000 });
  await quieto(page);
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /Tu huerto:/ }).click();
  const c = page.getByRole('dialog', { name: 'Tu huerto' });
  await page.waitForTimeout(1200);
  // En una maceta vacía, el sobre nuevo de tomatitos ya se puede sembrar
  await c.getByRole('button', { name: /Maceta 2:/ }).click();
  const sobres = c.getByRole('list', { name: 'Tus semillas' });
  await expect(sobres.getByRole('button', { name: /Sembrar Tomatitos \(te quedan 1/ })).toBeEnabled({ timeout: 8000 });
  await page.waitForTimeout(800);
  await shot(page, info, '02-sobre-de-tomatitos');

  // Cosechar entera la menta: dos semillas, su lámina y un ramito
  await c.getByRole('button', { name: /Maceta 1:/ }).click();
  await expect(c.getByText('1. Menta')).toBeVisible();
  const si = c.locator('.hue-cosechar__si');
  await expect(si).toContainText('+2 semillas de menta · un ramito · lámina nueva');
  await si.click();
  await expect(c.locator('.hcp-indica')).toHaveText('¿Cosecharla entera? Se arranca y la maceta queda libre · 2 semillas de menta y un ramito');
  await c.getByRole('button', { name: /Sí, cosecharla entera/ }).click();
  await expect(c.locator('.hcp-indica')).toHaveText('¡Cosechada! +2 semillas de menta y un ramito para regalar · Lámina nueva en tu herbario', { timeout: 8000 });
  await expect(c.locator('.hue-ramitos')).toHaveText('✿ Un ramito para regalar · uno al día, al visitar a un amigo o a un vecino');
  expect(mock.db.huerto[ANA.id].ramitos).toEqual({ menta: 1 });
  await page.waitForTimeout(1100);
  await shot(page, info, '03-cosechada-con-ramito');

  // El herbario: lo que falta, con de dónde sale su semilla
  await c.getByRole('button', { name: 'Ver tu herbario' }).click();
  const hb = page.getByRole('dialog', { name: 'Tu herbario' });
  const laminas = hb.locator('.hue-lamina');
  await expect(laminas.filter({ hasText: 'Lavanda' }).getByText('Te la trae don Celestino en su sobre, el día que haces sus tres encargos')).toBeVisible();
  await expect(laminas.filter({ hasText: 'Tomatitos' }).getByText('Ya tienes su semilla: plántala y coséchala entera')).toBeVisible();
  await page.waitForTimeout(1500);
  await shot(page, info, '04-herbario');
  expect(errores).toEqual([]);
});

/** Ana y Bruno son amigos (se siguen los dos) y viven en edificios distintos; Ana tiene la terracita y dos ramitos de menta y uno de lavanda. */
function amigos({ ramitoPendiente = false } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.vecinosSocial = true;
  mock.db.regalosAmigos = true;
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true }, { user_id: BRUNO.id, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true });
  mock.db.follows.push({ follower: ANA.id, followed: BRUNO.id }, { follower: BRUNO.id, followed: ANA.id });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' }, { user_id: BRUNO.id, edificio: 'edificio-2', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA }, { user_id: BRUNO.id, layout: SALA });
  const inv = () => Object.fromEntries(SALA.items.map((i) => [i.id, 1]));
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0, reformas: 1 }, [BRUNO.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: { ...inv(), puf: 2 }, [BRUNO.id]: inv() };
  mock.db.huerto = { [ANA.id]: { semillas: { albahaca: 1, fresas: 1, girasol: 1 }, macetas: {}, herbario: {}, ramitos: { menta: 2, lavanda: 1 } } };
  if (ramitoPendiente) {
    mock.db.piso_inventario[BRUNO.id]['ramito-menta'] = 1;
    mock.db.piso_regalos = [{ id: 1, de: ANA.id, para: BRUNO.id, mueble: 'ramito-menta', creado: new Date().toISOString(), abierto: null }];
  }
  return mock;
}

test('el ramito se deja en la visita, aparte del regalo del día, y a quien lo recibe le llega envuelto', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = amigos();
  await mock.attach(page, ANA);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('v1214-nav')) return;
    sessionStorage.setItem('v1214-nav', '1');
    history.replaceState({ bookshelf: { loc: { view: 'room', panel: { type: 'social', tab: 'lectores' } }, depth: 0, parent: null } }, '');
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visitar el piso de Bruno' }).click({ timeout: 20000 });
  const piso = page.getByRole('dialog', { name: 'Piso de Bruno' });
  await expect(piso.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await piso.getByRole('button', { name: 'Dejarle un regalo a Bruno' }).click({ timeout: 10000 });
  const nota = piso.getByRole('dialog', { name: 'Un regalo para Bruno' });
  const ramos = nota.getByRole('region', { name: 'Un ramito para Bruno' });
  await expect(ramos.getByRole('heading', { name: /Y un ramito de tu huerto/ })).toBeVisible({ timeout: 10000 });
  await expect(ramos.getByRole('button', { name: 'Ramito de menta (tienes 2)' })).toBeVisible();
  await expect(ramos.getByRole('button', { name: 'Ramito de lavanda (tienes 1)' })).toBeVisible();
  await expect(ramos.getByRole('button', { name: 'Dejarle el ramito' })).toBeDisabled();
  await ramos.getByRole('button', { name: /Ramito de menta/ }).click();
  await ramos.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await shot(page, info, '05-elegir-ramito');
  await ramos.getByRole('button', { name: 'Dejarle el ramito' }).click();
  await expect(ramos.getByText('Le has dejado un ramito de menta. Le llegará envuelto a su piso. Mañana podrás regalar otro.')).toBeVisible({ timeout: 8000 });
  expect(mock.db.piso_regalos).toEqual([expect.objectContaining({ de: ANA.id, para: BRUNO.id, mueble: 'ramito-menta', abierto: null })]);
  expect(mock.db.piso_inventario[BRUNO.id]['ramito-menta']).toBe(1);
  expect(mock.db.huerto[ANA.id].ramitos.menta).toBe(1);
  // El regalo de mueble del día sigue libre
  await nota.getByRole('button', { name: /^Puf/ }).click();
  await nota.getByRole('button', { name: 'Envolverlo y dejárselo' }).click();
  await expect(nota.getByText('Le has regalado: puf. Le llegará envuelto a su piso. Mañana podrás regalar otro.')).toBeVisible({ timeout: 8000 });
  await expect(nota.getByText('Hoy ya has regalado tu ramito. Mañana, otro.')).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, info, '06-ramito-y-mueble-dejados');
  expect(errores).toEqual([]);
});

test('el ramito envuelto en tu piso: se abre y sale el jarrito con su ramito', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = amigos({ ramitoPendiente: true });
  await mock.attach(page, BRUNO);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await luegoAlAnuncio(page);
  await page.getByRole('button', { name: 'Abrir el regalo de Ana lectora' }).click({ timeout: 10000 });
  const nota = page.getByRole('dialog', { name: 'Un regalo de Ana lectora' });
  await expect(nota).toBeVisible();
  await abrirLaCaja(page, { mesa: nota, gestos: false });
  await expect(nota.getByRole('heading', { name: 'Ramito de menta' })).toBeVisible({ timeout: 5000 });
  await page.waitForTimeout(900);
  await shot(page, info, '07-ramito-abierto');
  expect(mock.db.piso_regalos[0].abierto).toBeTruthy();
  await nota.getByRole('button', { name: 'Gracias' }).click();
  await expect(nota).toHaveCount(0);
  expect(errores).toEqual([]);
});
