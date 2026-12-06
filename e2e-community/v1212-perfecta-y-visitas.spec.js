// 1.212 · Varios encargos de Francisco (6-12-2026):
// - «En la biblioteca no sale la lectura que estas leyendo, sale siempre la misma aunque la cambies»: apuntar en otro libro lo
//   hace el de ahora, y la sala lo trae la vez siguiente.
// - «añadir que puedas avanzar el porcentaje de lectura no las paginas»: en «¡Sesión completada!», Página o %, recordado.
// - «los accesos rapidos y el nombre del piso se solapan cuando visitas a alguien, no salen todas sus miniaturas, ni la hucha ni
//   las plantas»: de visita, la plaquita cuelga más abajo y se ven su hucha y su huerto (solo para mirar).
// - «Si consigues una planta perfecta [...] te de el doble de monedas y la puedas traspasar a tu hogar y te de un efecto durante un
//   día»: 1 de cada 5 con tres estrellas (aquí, la suerte la fija la prueba), cosecha doble, «Llevar a tu piso» y leer da 20.
// Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_AVATAR } from '../src/features/edificio/actor';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const BRUNO = { id: '22222222-2222-4222-8222-222222222222' };
const dia = (desplaza = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + desplaza);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const dir = (info) => join('qa-report', 'v1212-perfecta-y-visitas', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]').first()).toBeVisible({ timeout: 30000 });
const quieto = (page) => expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando ?? false), { timeout: 20000 }).toBe(false);

test.use({ video: 'on', serviceWorkers: 'block' });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/chromium-(390x844|360x800)$/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
});

const libro = (id, title, page, updatedAt) => ({ id, title, author: 'Autora de prueba', status: 'reading', pageCount: 552, currentPage: page, addedAt: '2026-11-01T10:00:00.000Z', updatedAt, quotes: [] });

test('la sala: apuntar en otro libro lo hace el de ahora, y se puede apuntar por porcentaje (recordado)', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.sala_personajes = [{ user_id: ANA.id, personaje: { ...DEFAULT_AVATAR }, companero: null }];
  mock.db.sala = { lomos: [], saludos: [] };
  await mock.attach(page, ANA);
  await page.addInitScript((books) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1'))
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books, settings: { sound: false, sfx: false, onboardingDone: true, currentBookId: 'niebla' }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
  }, [libro('niebla', 'Donde no haya niebla', 110, '2026-11-10T10:00:00.000Z'), libro('balada', 'La balada de los pájaros', 300, '2026-11-20T10:00:00.000Z')]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await alEdificio(page);
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await portal.getByRole('button', { name: 'Coger la limusina al Gran Hotel' }).click({ timeout: 15000 });
  const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
  await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 15000 });
  await hotel.getByRole('button', { name: /Café-biblioteca/ }).click();
  const sala = hotel.getByRole('region', { name: 'La sala de lectura' });
  await expect(sala).toHaveAttribute('data-ready', 'true', { timeout: 15000 });
  await page.waitForFunction(() => window.__sala3d?.settled());
  await page.waitForTimeout(400);
  await shot(page, info, '01-sala-entrada');

  await page.clock.install();
  await sala.locator('.sl3-tag', { hasText: 'Un sillón libre' }).click();
  await page.waitForFunction(() => window.__sala3d.sentadoEn() != null && window.__sala3d.settled());
  await sala.locator('.sl3-sit').getByRole('button', { name: 'Sentarme a leer' }).click();
  await expect(sala.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await page.waitForTimeout(300);
  await shot(page, info, '02-sala-leyendo');
  await page.clock.fastForward('55:00');
  await expect(sala.getByText('¡Sesión completada!')).toBeVisible();
  // Trae el de ahora (el elegido), con Página por defecto
  await expect(sala.locator('.tray__ask select')).toHaveValue('niebla');
  const modo = sala.getByRole('radiogroup', { name: 'Apuntar por' });
  await expect(modo.getByRole('radio', { name: 'Página' })).toHaveAttribute('aria-checked', 'true');
  await shot(page, info, '03-sesion-completada');

  // Otro libro, por porcentaje: el 60 % de 552 son 331 páginas (va por la 300)
  await sala.locator('.tray__ask select').selectOption('balada');
  await modo.getByRole('radio', { name: '%' }).click();
  await expect(sala.getByText('¿Por qué porcentaje vas?')).toBeVisible();
  const pct = sala.getByRole('textbox', { name: 'Porcentaje por el que vas' });
  await pct.fill('60');
  await expect(sala.locator('.tray__ask')).toContainText('pág. 331 de 552');
  await expect(sala.locator('.tray__ask')).toContainText('= 31 págs. leídas');
  await shot(page, info, '04-por-porcentaje');
  await sala.getByRole('button', { name: 'Apuntar' }).click();
  const guardado = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  await expect.poll(async () => (await guardado()).books.find((b) => b.id === 'balada').currentPage, { timeout: 8000 }).toBe(331);
  expect((await guardado()).settings.currentBookId).toBe('balada');
  expect(await page.evaluate(() => localStorage.getItem('bookshelf:apuntar-en'))).toBe('percent');

  // La sala ya lee con el nuevo libro de ahora (antes seguía con el de siempre)
  await sala.getByRole('button', { name: 'Seguir aquí' }).click();
  await expect(sala.getByText('¡Sesión completada!')).toHaveCount(0);
  // Pasado el descanso
  await page.clock.fastForward('06:00');
  await expect(sala.locator('.gh-lect__clock em')).toHaveText('La balada de los pájaros');
  await page.waitForTimeout(300);
  await shot(page, info, '05-la-siguiente-trae-el-de-ahora');
  expect(errores).toEqual([]);
});

const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 2, tono: 0 },
];

test('de visita: la plaquita no pisa el nombre del piso, y se ven su galería, su hucha y sus plantas', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true }, { user_id: BRUNO.id, alias: 'Bruno Fernández de la Vega', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' }, { user_id: BRUNO.id, edificio: 'edificio-1', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', items: [ITEMS[0], ITEMS[1], ITEMS[2]] } });
  mock.db.pisos.push({ user_id: BRUNO.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 10, items: ITEMS, salas: { terraza: [], galeria: [] } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 }, [BRUNO.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0, obras: 1, reformas: 1, hucha: 40 } };
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, 'mesa-baja': 1, estanteria: 1 }, [BRUNO.id]: {} };
  mock.db.diarias = { [BRUNO.id]: { prendas: [], dias: {}, series: { libreria: 6, bar: 6, libo: 6, banos: 3 }, piezas: 21 } };
  mock.db.huerto = {
    [BRUNO.id]: {
      semillas: { albahaca: 0, fresas: 0, girasol: 0 },
      macetas: {
        1: { planta: 'albahaca', fase: 4, riegos: 4, mimo: 12, regada: dia(), recogida: null },
        2: { planta: 'fresas', fase: 2, riegos: 2, mimo: 5, regada: dia(-1), recogida: null },
        4: { planta: 'girasol', fase: 6, riegos: 6, mimo: 18, regada: dia(), recogida: null, perfecta: true },
      },
    },
  };
  await mock.attach(page, ANA);
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
  await page.goto('/');
  await alEdificio(page);
  const panel = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await panel.getByRole('button', { name: /piso de Bruno/ }).click({ timeout: 15000 });
  await expect(page.locator('.ed-visita3d .plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1500);
  // La plaquita de las salas y el nombre del piso, sin pisarse
  const accesos = page.getByRole('group', { name: 'Ir a otra parte de la casa' });
  const nombre = page.locator('p', { hasText: 'Bruno Fernández de la Vega' }).first();
  const [a, n] = [await accesos.boundingBox(), await nombre.boundingBox()];
  const solapan = a && n && a.x < n.x + n.width && n.x < a.x + a.width && a.y < n.y + n.height && n.y < a.y + a.height;
  expect(solapan).toBeFalsy();
  // Su hucha, encima de su estantería, y su huerto (solo para mirar: sin cartel ni nada que tocar)
  await expect.poll(() => page.evaluate(() => window.__pisoLab().hucha.hay()), { timeout: 10000 }).toBe(true);
  expect((mock.db.llamadasHucha ?? []).filter((l) => l !== 'piso_hucha')).toEqual([]);
  await shot(page, info, '06-visita-llegada');

  await accesos.getByRole('button', { name: 'Galería' }).click();
  await page.waitForTimeout(3500);
  await shot(page, info, '07-visita-galeria');

  await accesos.getByRole('button', { name: 'Terracita' }).click();
  await expect(accesos.getByRole('button', { name: 'Terracita' })).toHaveAttribute('aria-pressed', 'true', { timeout: 20000 });
  await quieto(page);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__pisoLab().huerto.hay())).toBe(true);
  await expect(page.getByRole('button', { name: /Tu huerto/ })).toHaveCount(0);
  await shot(page, info, '08-visita-terracita');
  expect(errores).toEqual([]);
});

test('la planta perfecta: sale al madurar con tres estrellas, da el doble, se lleva a tu piso y ese día leer da 20', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  // En la terracita, ya hay una albahaca perfecta que trajo otro día (de adorno)
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 10, items: [...JSON.parse(JSON.stringify(ITEMS)), { uid: 22, id: 'planta-perfecta-fresas', x: 3, y: 2, rot: 0, tono: 0 }], salas: { terraza: [{ uid: 20, id: 'limonero', x: 0, y: 0, rot: 0, tono: 0 }, { uid: 21, id: 'planta-perfecta-albahaca', x: 3, y: 1, rot: 0, tono: 0 }] } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 1, reformas: 1 } };
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, limonero: 1, 'planta-perfecta-albahaca': 1, 'planta-perfecta-fresas': 1 } };
  mock.db.huerto = { [ANA.id]: { semillas: { albahaca: 0, fresas: 0, girasol: 0 }, macetas: { 3: { planta: 'girasol', fase: 5, riegos: 5, mimo: 15, regada: dia(-1), recogida: null } }, dia: null, hoy: 0 } };
  mock.db.huertoSuerte = 0.05;
  // Ya ha leído hoy (cobrado a 10): al llevarla, los 10 que faltan
  mock.db.calendario = { [ANA.id]: { visitas: 3, dia: dia(-1) } };
  mock.db.ganados = { [ANA.id]: [{ clave: `leer:${dia()}`, tickets: 10 }] };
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
  await expect(c.getByText('3. Girasol enano')).toBeVisible();

  // El riego con el que madura, en su punto: ¡planta perfecta!
  const boton = c.locator('.hue-regar');
  const caja = await boton.boundingBox();
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.down();
  await expect.poll(async () => Number(await c.getByRole('meter', { name: 'El agua' }).getAttribute('aria-valuenow')), { timeout: 5000, intervals: [16] }).toBeGreaterThanOrEqual(68);
  await page.mouse.up();
  await expect(c.locator('.hcp-indica')).toHaveText('¡En su punto! · ¡Planta perfecta! Da el doble y puedes llevarla a tu piso', { timeout: 8000 });
  expect(mock.db.huerto[ANA.id].macetas[3]).toMatchObject({ fase: 6, perfecta: true });
  await expect(c.getByText('✦ Perfecta: el doble cada día que la riegas')).toBeVisible();
  await page.waitForTimeout(900);
  await shot(page, info, '09-planta-perfecta');

  // El doble: 4 por sus tres estrellas y 1 por su sol, por dos
  await expect(c.getByRole('button', { name: /¡Recoger!/ })).toContainText('+10');
  await c.getByRole('button', { name: /¡Recoger!/ }).click();
  await expect(c.locator('.hcp-indica')).toHaveText('¡+10 Libocoins, con su sol!', { timeout: 8000 });
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(110);
  await page.waitForTimeout(700);

  // Llevarla a tu piso: la maceta queda libre, llega a Decorar, y como ya había leído hoy, +10
  await c.getByRole('button', { name: /Llevar a tu piso/ }).click();
  await expect(c.locator('.hcp-indica')).toHaveText('¡Ya está en tu piso! Colócala en Decorar · Hoy, leer da +20 (+10 ya)', { timeout: 8000 });
  expect(mock.db.huerto[ANA.id].macetas[3]).toBeUndefined();
  expect(mock.db.piso_inventario[ANA.id]['planta-perfecta-girasol']).toBe(1);
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(120);
  await expect(c.getByText('✦ Lectura con premio: hoy, leer da +20')).toBeVisible();
  await page.waitForTimeout(700);
  await shot(page, info, '10-llevada-a-tu-piso');
  await c.getByRole('button', { name: 'Cerrar (volver)' }).click();
  await expect(c).toBeHidden();
  // Las plantas perfectas de tu casa (las fresas del cuarto y la albahaca de la terracita), con su brillo de hoy
  await salas.getByRole('button', { name: /cuarto/i }).click();
  await quieto(page);
  await expect.poll(() => page.evaluate(() => window.__pisoLab().halosForTest()), { timeout: 10000 }).toBe(2);
  await page.waitForTimeout(1500);
  await shot(page, info, '11-brilla-en-tu-cuarto');
  expect(errores).toEqual([]);
});
