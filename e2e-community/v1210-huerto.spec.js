// 1.210 · Tu huertecito (Francisco, 5-12-2026: «ve con el huertecito, y además quiero que el huertecito tenga otra función, que si
// la persona cuida sus plantas y hace los minijuegos bien cuando las coseche recoja monedas extra diarias como recompensa»; eligió
// «La terracita», «Riego y sol», «Cosecha diaria» y «Hasta 20 al día»):
// - La jardinera va sobre la barandilla de la terracita, con su cartel colgado encima («¡A recoger! 1», «2 por regar»…).
// - Al tocarla, la cámara se pone delante de una maceta y todo pasa ahí: se recoge (saltan los Libocoins), se riega manteniendo el
//   dedo (la franja verde da 3 estrellas) y la planta crece; en una maceta vacía se elige la semilla, el sobre siembra y el primer
//   riego.
// - Las cifras las cuenta el servidor: 2, 3 o 4 según las estrellas, uno más con sol, y como mucho 20 al día.
// - Sin la terracita, o sin la migración, no sale.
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
const COPIAS = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, limonero: 1 };
const dia = (desplaza = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + desplaza);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

function seed({ reformas = 1, huerto = true, macetas = {}, semillas = { albahaca: 1, fresas: 0, girasol: 1 }, hoy = 0, leido = false, tickets = 100 } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 10, items: JSON.parse(JSON.stringify(ITEMS)), ...(reformas ? { salas: { terraza: [{ uid: 20, id: 'limonero', x: 0, y: 0, rot: 0, tono: 0 }] } } : null) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets, sin_raro: 0, obras: 1, reformas } };
  mock.db.piso_inventario = { [ANA.id]: { ...COPIAS } };
  if (huerto) mock.db.huerto = { [ANA.id]: { semillas: { ...semillas }, macetas: JSON.parse(JSON.stringify(macetas)), dia: hoy ? dia() : null, hoy } };
  if (leido) mock.db.ganados = { [ANA.id]: [{ clave: `leer:${dia()}` }] };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const dir = (info) => join('qa-report', 'v1210-huerto', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const capa = (page) => page.getByRole('dialog', { name: 'Tu huerto' });
const cuentaDe = (mock) => mock.db.piso_cuentas[ANA.id];
const maceta = (mock, k) => mock.db.huerto[ANA.id].macetas[k];
const quieto = (page) => expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando ?? false), { timeout: 20000 }).toBe(false);

async function aLaTerracita(page) {
  const accesos = page.getByRole('group', { name: 'Ir a otra parte de tu casa' });
  await accesos.getByRole('button', { name: 'Terracita' }).click();
  await expect(accesos.getByRole('button', { name: 'Terracita' })).toHaveAttribute('aria-pressed', 'true', { timeout: 20000 });
  await quieto(page);
  await page.waitForTimeout(600);
  // El reparto de Libo oculta los carteles de la terraza hasta que se cierra.
  const luego = page.getByRole('dialog', { name: 'Libo', exact: true }).getByRole('button', { name: 'Luego' });
  if (await luego.isVisible()) await luego.click();
}
/** Mantiene el botón de regar hasta que el agua llega a `hasta` (0 a 1) y lo suelta. */
async function regar(page, hasta) {
  const boton = capa(page).locator('.hue-regar');
  const caja = await boton.boundingBox();
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.down();
  await expect.poll(async () => Number(await capa(page).getByRole('meter', { name: 'El agua' }).getAttribute('aria-valuenow')), { timeout: 5000, intervals: [16] }).toBeGreaterThanOrEqual(Math.round(hasta * 100));
  await page.mouse.up();
}

test.use({ video: 'off', serviceWorkers: 'block' });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/chromium-(390x844|360x800)$/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(() => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) {
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
    }
  });
});

test('el huerto de la terracita: recoger, regar en su punto y crecer, y sembrar con su primer riego', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const macetas = {
    1: { planta: 'albahaca', fase: 4, riegos: 4, mimo: 12, regada: dia(), recogida: null },
    2: { planta: 'fresas', fase: 3, riegos: 3, mimo: 8, regada: dia(-1), recogida: null },
    3: { planta: 'girasol', fase: 6, riegos: 6, mimo: 17, regada: dia(-1), recogida: dia(-1) },
    5: { planta: 'fresas', fase: 5, riegos: 5, mimo: 15, regada: dia(), recogida: dia() },
  };
  const mock = seed({ macetas, leido: true });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await aLaTerracita(page);
  // El cartel, colgado encima de la jardinera: hay algo por recoger
  const cartel = page.getByRole('button', { name: 'Tu huerto: ¡A recoger! 1' });
  await expect(cartel).toBeVisible({ timeout: 15000 });
  await shot(page, info, '01-la-jardinera-en-la-terracita');

  await cartel.click();
  const c = capa(page);
  await expect(c).toBeVisible();
  await page.waitForTimeout(1200);
  // Empieza por lo que se puede recoger: la albahaca, hecha, con tres estrellas y su sol
  await expect(c.getByText('1. Albahaca')).toBeVisible();
  await expect(c.getByLabel('3 de 3 estrellas')).toBeVisible();
  await expect(c.getByText('☀ Hoy has leído: +1 por cosecha')).toBeVisible();
  await expect(c.getByText('Hoy: 0 de 20 Libocoins del huerto')).toBeVisible();
  await expect(c.getByRole('list', { name: 'Tus macetas' }).getByRole('listitem')).toHaveCount(6);
  await shot(page, info, '02-de-cerca-la-albahaca');

  // Recoger: saltan los Libocoins (4 por sus tres estrellas, y uno más con sol)
  await c.getByRole('button', { name: /¡Recoger!/ }).click();
  await page.waitForTimeout(350);
  await shot(page, info, '03-recogiendo');
  await expect(c.locator('.hcp-indica')).toHaveText('¡+5 Libocoins, con su sol!', { timeout: 8000 });
  expect(cuentaDe(mock).tickets).toBe(105);
  await expect(c.getByText('Hoy: 5 de 20 Libocoins del huerto')).toBeVisible();
  await page.waitForTimeout(700);
  await shot(page, info, '04-recogida');

  // Las fresas, por regar: el minijuego. En la franja verde, tres estrellas, y crecen una fase
  await c.getByRole('button', { name: 'Maceta 2: Fresas, por regar' }).click();
  await expect(c.getByText('2. Fresas')).toBeVisible();
  await page.waitForTimeout(800);
  await expect(c.getByRole('button', { name: /Mantén para regar/ })).toBeVisible();
  await shot(page, info, '05-las-fresas-por-regar');
  const boton = c.locator('.hue-regar');
  const caja = await boton.boundingBox();
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.down();
  await expect.poll(async () => Number(await c.getByRole('meter', { name: 'El agua' }).getAttribute('aria-valuenow')), { timeout: 5000, intervals: [16] }).toBeGreaterThanOrEqual(45);
  await shot(page, info, '06-regando');
  await expect.poll(async () => Number(await c.getByRole('meter', { name: 'El agua' }).getAttribute('aria-valuenow')), { timeout: 5000, intervals: [16] }).toBeGreaterThanOrEqual(68);
  await page.mouse.up();
  await expect(c.locator('.hcp-indica')).toHaveText('¡En su punto! · ¡Ha crecido!', { timeout: 8000 });
  expect(maceta(mock, 2)).toMatchObject({ fase: 4, riegos: 4, mimo: 11 });
  expect(mock.db.llamadasHuerto.find((l) => l.fn === 'piso_huerto_regar')).toMatchObject({ maceta: 2, punto: 3 });
  await page.waitForTimeout(700);
  await shot(page, info, '07-han-crecido');

  // Un toque suelto no riega
  await c.getByRole('button', { name: 'Maceta 3: Girasol enano, por regar' }).click();
  await page.waitForTimeout(700);
  await c.locator('.hue-regar').click();
  await expect(c.locator('.hcp-indica')).toHaveText('Mantén el dedo para que salga el agua y suelta en la franja verde');
  expect(mock.db.llamadasHuerto.filter((l) => l.fn === 'piso_huerto_regar')).toHaveLength(1);
  // De más: rebosa, una estrella, pero se riega igual y ya se puede recoger
  await regar(page, 0.99);
  await page.waitForTimeout(150);
  await expect(c.locator('.hcp-indica')).toHaveText('Demasiada agua · Regada', { timeout: 8000 });
  await expect(c.getByRole('button', { name: /¡Recoger!/ })).toBeVisible();
  await shot(page, info, '08-el-girasol-regado');

  // En una maceta vacía: se elige la semilla, el sobre siembra y el primer riego
  await c.getByRole('button', { name: 'Maceta 4: Maceta vacía, vacía' }).click();
  await page.waitForTimeout(700);
  await expect(c.getByText('Elige una semilla para esta maceta')).toBeVisible();
  await expect(c.getByRole('button', { name: /Sembrar Fresas/ })).toBeDisabled();
  await shot(page, info, '09-las-semillas');
  await c.getByRole('button', { name: /Sembrar Albahaca/ }).click();
  await page.waitForTimeout(450);
  await shot(page, info, '10-el-sobre');
  await expect(c.locator('.hcp-indica')).toHaveText('El primer riego: mantén el dedo y suelta en la franja verde', { timeout: 6000 });
  await regar(page, 0.66);
  await expect(c.locator('.hcp-indica')).toHaveText(/Sembrada\. Riégala cada día y crecerá/, { timeout: 8000 });
  expect(maceta(mock, 4)).toMatchObject({ planta: 'albahaca', fase: 1, riegos: 1 });
  expect(mock.db.huerto[ANA.id].semillas.albahaca).toBe(0);
  await page.waitForTimeout(700);
  await shot(page, info, '11-sembrada');

  // Las fresas de la 5, ya recogidas hoy: mañana vuelven a dar fruto
  await c.getByRole('button', { name: 'Maceta 5: Fresas, al día' }).click();
  await expect(c.locator('.hcp-indica')).toHaveText('Mañana vuelve a dar fruto si la riegas, o cosecharla entera'); // 1.213: y se puede cosechar entera
  await page.waitForTimeout(800);
  await shot(page, info, '12-las-fresas-de-ayer');

  await c.getByRole('button', { name: 'Cerrar (volver)' }).click();
  await expect(c).toBeHidden();
  await expect(page.getByRole('button', { name: 'Tu huerto: ¡A recoger! 1' })).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(700);
  await shot(page, info, '13-de-vuelta');
  expect(errores).toEqual([]);
});

test('como mucho 20 al día: llegado al tope, se recoge igual pero sin Libocoins', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const macetas = { 1: { planta: 'girasol', fase: 6, riegos: 6, mimo: 18, regada: dia(), recogida: null } };
  const mock = seed({ macetas, hoy: 18 });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await aLaTerracita(page);
  await page.getByRole('button', { name: 'Tu huerto: ¡A recoger! 1' }).click();
  const c = capa(page);
  await page.waitForTimeout(1200);
  // Vale 4, pero solo quedan 2 para el tope
  await expect(c.getByRole('button', { name: /¡Recoger!/ })).toContainText('+2');
  await expect(c.getByText('☀ Lee hoy y cada cosecha da +1')).toBeVisible();
  await c.getByRole('button', { name: /¡Recoger!/ }).click();
  await expect(c.locator('.hcp-indica')).toHaveText('¡+2 Libocoins!', { timeout: 8000 });
  await expect(c.getByText('Hoy: 20 de 20 Libocoins del huerto')).toBeVisible();
  expect(cuentaDe(mock).tickets).toBe(102);
  await page.waitForTimeout(600);
  await shot(page, info, '14-el-tope');
  expect(errores).toEqual([]);
});

for (const [n, opciones] of [
  ['sin-terracita', { reformas: 0 }],
  ['sin-migracion', { huerto: false }],
]) {
  test(`${n}: no hay huerto`, async ({ page }, info) => {
    test.setTimeout(120000);
    const mock = seed(opciones);
    await mock.attach(page, ANA);
    await page.goto('/?inicio=habitacion');
    await ready3d(page);
    await page.waitForTimeout(1500);
    await expect(page.getByRole('button', { name: /Tu huerto/ })).toHaveCount(0);
    expect(await page.evaluate(() => window.__pisoLab().huerto.hay())).toBe(false);
    await shot(page, info, `15-${n}`);
  });
}
