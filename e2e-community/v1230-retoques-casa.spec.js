// 1.230 · Retoques (Francisco, 8-12-2026): la hora a la que llegó cada aviso del ordenador («Hoy, 18:42», «Ayer, 9:05»,
// «3 dic, 18:42»), quitar de la lista los avisos que ya no quieres ver (la ×, en este aparato), sin el botón «Volver al sillón»
// de pie (se vuelve tocando el sillón o con «Tu cuarto») y, con los atajos de la casa, el personaje va deprisa. Supabase simulado;
// no sustituye a la prueba en un móvil físico. Capturas y vídeos en qa-report/v1230/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const uid = (h) => `${h.repeat(8)}-${h.repeat(4)}-4${h.repeat(3)}-8${h.repeat(3)}-${h.repeat(12)}`;
const BRUNO = uid('b');
const CARLA = uid('c');
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const hace = (h) => new Date(Date.now() - h * 3600000).toISOString();
const dir = (info) => join('qa-report', 'v1230', info.project.name);
const shot = async (page, info, n) => {
  mkdirSync(dir(info), { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), `${n}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${n}`).toBe(true);
};
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const HORA = /^(Hoy|Ayer), \d{1,2}:\d{2}$|^\d{1,2} [a-z]+( \d{4})?, \d{1,2}:\d{2}$/;

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

// ── Los avisos ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
function semillaAvisos() {
  const mock = createMockSupabase({ edificio_vecinos: [], edificio_llaves: [] });
  mock.db.vecinosSocial = true;
  const perfil = (user_id, alias, avatar_id) => mock.db.profiles.push({ user_id, alias, avatar_id, community_enabled: true });
  perfil(ANA.id, 'Ana lectora', 'gato-lector');
  perfil(BRUNO, 'Bruno', 'lector-farol');
  perfil(CARLA, 'Carla', 'gato-lector');
  const sigue = (a, b) => mock.db.follows.push({ follower: a, followed: b, created_at: '2026-11-20T10:00:00.000Z' });
  sigue(ANA.id, BRUNO);
  sigue(BRUNO, ANA.id);
  sigue(ANA.id, CARLA);
  sigue(CARLA, ANA.id);
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-ana', puerta: '2B' }, { user_id: BRUNO, edificio: 'edificio-bruno', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  inv.puf = 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.regalosAmigos = true;
  mock.db.amigos = { codigos: { [ANA.id]: 'ANAK7Q2M' }, lectura: {}, recomendaciones: [], juntos: [] };
  mock.db.piso_regalos = [{ id: 1, de: BRUNO, para: ANA.id, mueble: 'puf', creado: hace(3), abierto: null }];
  mock.db.amigos.recomendaciones.push({
    id: 'r1',
    de: BRUNO,
    para: ANA.id,
    titulo: 'Orgullo y prejuicio',
    autor: 'Jane Austen',
    frase: 'te_gustara',
    creada: hace(26),
    vista: false,
  });
  mock.db.amigos.juntos.push({
    id: 'j-carla',
    de: CARLA,
    para: ANA.id,
    titulo: 'Rebeca',
    autor: 'Daphne du Maurier',
    estado: 'invitada',
    avances: {},
    creada: hace(5),
  });
  mock.db.edificio_llaves.push({
    codigo: 'BRUNWK3Y',
    edificio: 'edificio-bruno',
    de: BRUNO,
    para: ANA.id,
    caduca: new Date(Date.now() + 5 * 86400000).toISOString(),
    creada: hace(30 * 24),
  });
  return mock;
}

async function ordenador(page) {
  // Al volver a entrar, la app puede abrir ya el ordenador donde lo dejaste
  if (await page.getByRole('heading', { name: 'Mi escritorio' }).isVisible()) return;
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Ordenador', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
}
const tarjeta = (page) => page.locator('.pp-av-card');
const app = (page) => page.locator('[data-pc-app="avisos"]');

test('cada aviso dice a qué hora llegó, y con la × lo quitas de la lista (y no vuelve)', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semillaAvisos();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(800);
  await ordenador(page);

  // La tarjeta del escritorio: cada fila con su hora debajo
  await expect(tarjeta(page).locator('.pp-av-nuevos')).toHaveText('4 nuevos', { timeout: 15000 });
  const horasTarjeta = await tarjeta(page).locator('.pp-av-hora').allTextContents();
  expect(horasTarjeta).toHaveLength(3);
  for (const h of horasTarjeta) expect(h).toMatch(HORA);
  await tarjeta(page).evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await shot(page, info, '01-tarjeta-con-la-hora');

  // La pantalla: todos con su hora; la llave, de hace un mes, con su día
  await tarjeta(page).getByRole('button', { name: 'Ver los 4 avisos' }).click();
  const items = app(page).locator('.pp-av-item');
  await expect(items).toHaveCount(4);
  const horas = await items.locator('.pp-av-hora').allTextContents();
  expect(horas).toHaveLength(4);
  for (const h of horas) expect(h).toMatch(HORA);
  const llave = items.filter({ hasText: 'te ha dado la llave' });
  await expect(llave.locator('.pp-av-hora')).toHaveText(/^\d{1,2} [a-z]+( \d{4})?, \d{1,2}:\d{2}$/);
  // La × de cada uno: del tamaño del dedo, dentro de su tarjeta y sin tapar el botón
  for (const it of await items.all()) {
    const [x, b, caja] = await Promise.all([it.locator('.pp-av-quitar').boundingBox(), it.locator('.pp-btn').boundingBox(), it.boundingBox()]);
    expect(x.width).toBeGreaterThanOrEqual(44);
    expect(x.height).toBeGreaterThanOrEqual(44);
    expect(x.x + x.width).toBeLessThanOrEqual(caja.x + caja.width + 0.5);
    expect(x.y + x.height <= b.y || x.x >= b.x + b.width).toBe(true);
  }
  await shot(page, info, '02-avisos-con-la-hora');

  // Quitar el del regalo: se va de la lista, pero el regalo sigue esperando en tu piso
  const regalo = items.filter({ hasText: 'regalo envuelto' });
  await regalo.getByRole('button', { name: /^Quitar el aviso: Bruno te ha dejado un regalo/ }).click();
  await expect(items).toHaveCount(3);
  await expect(app(page)).not.toContainText('regalo envuelto');
  expect(mock.db.piso_regalos[0].abierto).toBeNull();
  await shot(page, info, '03-quitado-el-del-regalo');

  // Al volver (otra vez la app entera), sigue quitado
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(800);
  await ordenador(page);
  await expect(tarjeta(page).locator('.pp-av-nuevos')).toHaveText('3 nuevos', { timeout: 15000 });
  await expect(tarjeta(page)).not.toContainText('regalo');
  await shot(page, info, '04-sigue-quitado-al-volver');
  expect(errores).toEqual([]);
});

// ── La casa: sin «Volver al sillón» y los atajos, deprisa ─────────────────────────────────────────────────────────────────────
const ITEMS = [
  { uid: 1, id: 'sillon', x: 5, y: 2, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 5, y: 5, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 7, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
  { uid: 8, id: 'tablon', pared: 'fondo', a: 6, tono: 0 },
];
function semillaCasa() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({
    user_id: ANA.id,
    layout: {
      v: 1,
      pared: 'yeso',
      suelo: 'tablas',
      tam: 12,
      items: structuredClone(ITEMS),
      salas: { terraza: [{ uid: 20, id: 'limonero', x: 0, y: 2, rot: 0, tono: 0 }], galeria: [] },
    },
  });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 3, reformas: 2 } };
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, estanteria: 1, escritorio: 1, ventana: 1, tablon: 1, limonero: 1, 'mesa-baja': 1 } };
  return mock;
}
const volverBoton = (page) => page.getByRole('button', { name: /^Volver al (sillón|sitio)$/ });

/** Pulsa un atajo y mide, en la página, cuánto tarda en llegar (hasta quedarse quieto). */
const conAtajo = (page, nombre) =>
  page.evaluate(
    (n) =>
      new Promise((ok) => {
        const b = [...document.querySelectorAll('.plab-salas__sitio')].find((x) => x.getAttribute('aria-label') === n);
        const t0 = performance.now();
        b.click();
        let visto = false;
        const mira = () => {
          const p = window.__pisoLab().pieForTest();
          if (p?.andando) visto = true;
          if (visto && !p?.andando) return ok(Math.round(performance.now() - t0));
          if (performance.now() - t0 > 15000) return ok(-1);
          requestAnimationFrame(mira);
        };
        requestAnimationFrame(mira);
      }),
    nombre,
  );

test('de pie ya no sale «Volver al sillón», y los atajos llevan deprisa (y «Tu cuarto» te sienta)', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = semillaCasa();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(1500);
  const accesos = page.getByRole('group', { name: 'Ir a otra parte de tu casa' });
  await expect(accesos).toBeVisible();

  // Andar por el cuarto (como con un toque en el suelo): de pie, y sin el botón
  await page.evaluate(() => window.__pisoLab().andarForTest(2, 8));
  await expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando ?? true), { timeout: 20000 }).toBe(false);
  expect(await page.evaluate(() => Boolean(window.__pisoLab().pieForTest()))).toBe(true);
  await expect(volverBoton(page)).toHaveCount(0);
  await shot(page, info, '05-de-pie-sin-volver-al-sillon');

  // A la galería con su atajo: deprisa (antes, a 1,7 m/s, eran varios segundos)
  const aGaleria = await conAtajo(page, 'Galería');
  expect(aGaleria).toBeGreaterThan(0);
  expect(aGaleria).toBeLessThan(2600);
  await expect(accesos.getByRole('button', { name: 'Galería' })).toHaveAttribute('aria-pressed', 'true');
  await expect(volverBoton(page)).toHaveCount(0);
  await shot(page, info, '06-en-la-galeria-deprisa');

  // A la terracita, también deprisa
  const aTerraza = await conAtajo(page, 'Terracita');
  expect(aTerraza).toBeGreaterThan(0);
  expect(aTerraza).toBeLessThan(2600);
  await expect(accesos.getByRole('button', { name: 'Terracita' })).toHaveAttribute('aria-pressed', 'true');
  await shot(page, info, '07-en-la-terracita-deprisa');

  // «Tu cuarto»: de vuelta, sentado en el sillón
  await accesos.getByRole('button', { name: 'Tu cuarto' }).click();
  await expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()), { timeout: 8000 }).toBeNull();
  await expect(accesos.getByRole('button', { name: 'Tu cuarto' })).toHaveAttribute('aria-pressed', 'true');
  await shot(page, info, '08-sentado-otra-vez');
  test.info().annotations.push({ type: 'tiempos', description: `galería ${aGaleria} ms · terracita ${aTerraza} ms` });
  console.log(`[${info.project.name}] atajos: galería ${aGaleria} ms, terracita ${aTerraza} ms`);
  expect(errores).toEqual([]);
});
