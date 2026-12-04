// 1.206 · La casa, más casa (Francisco, 4-12-2026): la galería convertida en museo (cada miniatura en su peana o su columna, con
// placa y cordones; las que faltan, tapadas; la que está en tu cuarto, con la peana vacía diciendo dónde está), el acceso rápido a
// cada habitación, el tablón que ya no se ve a través de la pared, las vistas de la terracita en capas, los felpudos y las puertas
// de las salas en Decorar y el sofá como sitio desde el que mirar. Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 5, y: 2, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 5, y: 5, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 7, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
  { uid: 6, id: 'cuadro', pared: 'der', a: 6, tono: 0 },
  { uid: 8, id: 'tablon', pared: 'fondo', a: 6, tono: 0 },
  // Libo, en tu cuarto: su peana de la galería, vacía y diciendo dónde está
  { uid: 7, id: 'libo-bruma-miniatura', x: 9, y: 8, rot: 0, tono: 0 },
];
const COPIAS = { sillon: 1, sofa: 1, estanteria: 1, escritorio: 1, ventana: 1, cuadro: 1, tablon: 1, limonero: 1, 'mesa-baja': 1, 'libo-bruma-miniatura': 1, 'libreria-miniatura': 1, 'bar-sotano-miniatura': 1, 'maestro-miniatura': 1 };

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 12, items: JSON.parse(JSON.stringify(ITEMS)), salas: { terraza: [{ uid: 20, id: 'limonero', x: 0, y: 2, rot: 0, tono: 0 }], galeria: [] } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 3, reformas: 2 } };
  mock.db.piso_inventario = { [ANA.id]: { ...COPIAS } };
  // Unas acabadas, otras a medias y otras sin empezar (tapadas)
  const series = { libreria: 6, bar: 6, libo: 6, banos: 3, barco: 2 };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, series, piezas: 23 } };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const dir = (info) => join('qa-report', 'v1206-museo-y-accesos', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const suyo = (mock) => mock.db.pisos.find((p) => p.user_id === ANA.id).layout;
const debug = (page) => page.evaluate(() => window.__pisoLab().debug());
const quieto = (page) => expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando ?? false), { timeout: 20000 }).toBe(false);
const tablonVisible = (page) => page.evaluate(() => [...document.querySelectorAll('.plab-board-sharp')].some((b) => b.style.visibility === 'visible'));

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(() => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) {
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
    }
  });
});

test('el museo, los accesos, la terracita en capas, los felpudos y el sofá', async ({ page }, info) => {
  test.setTimeout(300000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(1200);
  await shot(page, info, '01-sentado-con-los-accesos');

  // El acceso rápido: un botón por habitación
  const accesos = page.getByRole('group', { name: 'Ir a otra parte de tu casa' });
  await expect(accesos).toBeVisible();
  // Una plaquita colgada arriba a la derecha, con un dibujo por sitio (sin letras a la vista: el nombre, en aria-label)
  expect(await accesos.getByRole('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')))).toEqual(['Tu cuarto', 'Terracita', 'Galería']);
  const [placa, barra, canvas] = await Promise.all([accesos.boundingBox(), page.locator('.plab-bar').boundingBox(), page.locator('canvas.plab-canvas').boundingBox()]);
  expect(placa.x + placa.width).toBeGreaterThan(canvas.x + canvas.width - 70);
  expect(placa.width).toBeLessThan(64);
  // Nada la tapa: cada botón recibe el toque
  for (const b of await accesos.getByRole('button').all()) await b.click({ trial: true, timeout: 3000 });
  void barra;
  await shot(page, info, '01b-la-placa-de-cerca');
  await expect(accesos.getByRole('button', { name: 'Tu cuarto' })).toHaveAttribute('aria-pressed', 'true');

  // A la galería, andando: el museo
  await accesos.getByRole('button', { name: 'Galería' }).click();
  await expect(accesos.getByRole('button', { name: 'Galería' })).toHaveAttribute('aria-pressed', 'true', { timeout: 20000 });
  await quieto(page);
  await page.waitForTimeout(1500);
  await shot(page, info, '02-el-museo-al-entrar');
  expect(await tablonVisible(page)).toBe(false);
  await page.locator('canvas.plab-canvas').focus();
  for (const [n, k, tecla] of [['03-museo-a-la-izquierda', 6, 'ArrowLeft'], ['04-museo-al-fondo', 6, 'ArrowRight'], ['05-museo-a-la-derecha', 6, 'ArrowRight'], ['06-museo-hacia-tu-cuarto', 12, 'ArrowRight']]) {
    for (let i = 0; i < k; i += 1) await page.keyboard.press(tecla);
    await page.waitForTimeout(700);
    await shot(page, info, n);
    // El tablón de tu cuarto no asoma a través de la pared
    expect(await tablonVisible(page), n).toBe(false);
  }

  // A la terracita: el fondo en capas
  await accesos.getByRole('button', { name: 'Terracita' }).click();
  await expect(accesos.getByRole('button', { name: 'Terracita' })).toHaveAttribute('aria-pressed', 'true', { timeout: 20000 });
  await quieto(page);
  await page.waitForTimeout(1500);
  expect((await debug(page)).exterior.vista.capas).toEqual(['medio', 'cerca']);
  await shot(page, info, '07-la-terracita');
  await page.locator('canvas.plab-canvas').focus();
  for (const [n, k, tecla] of [['08-terracita-a-la-izquierda', 5, 'ArrowLeft'], ['09-terracita-a-la-derecha', 10, 'ArrowRight']]) {
    for (let i = 0; i < k; i += 1) await page.keyboard.press(tecla);
    await page.waitForTimeout(900);
    await shot(page, info, n);
  }
  // De noche, el faro y las ventanas
  await page.evaluate(() => window.__pisoLab().setHora?.('noche'));
  await page.waitForTimeout(1200);
  await shot(page, info, '10-terracita-de-noche');
  await page.evaluate(() => window.__pisoLab().setHora?.('dia'));

  // Y de vuelta a tu sitio
  await accesos.getByRole('button', { name: 'Tu cuarto' }).click();
  await expect(page.getByRole('button', { name: 'Volver al sillón' })).toHaveCount(0, { timeout: 20000 });

  // Decorar: los felpudos de las puertas de las salas, y en cada sala su puerta
  await page.getByRole('button', { name: 'Decorar' }).click();
  const pestanas = page.getByRole('tablist', { name: 'Qué parte de tu casa decoras' });
  await expect(pestanas).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1500);
  await shot(page, info, '11-decorar-los-felpudos');
  await pestanas.getByRole('tab', { name: 'Galería' }).click();
  await page.waitForTimeout(1800);
  await shot(page, info, '12-decorar-la-galeria');
  await pestanas.getByRole('tab', { name: 'Terracita' }).click();
  await page.waitForTimeout(1800);
  await shot(page, info, '13-decorar-la-terracita');
  await pestanas.getByRole('tab', { name: 'Tu cuarto' }).click();
  await page.waitForTimeout(1200);

  // El sofá, entre los sillones desde los que mirar
  const sillon = page.locator('.ep-ess__card[data-rol="sillon"]');
  await sillon.getByRole('button', { name: 'Cambiar sillón' }).click();
  const sofa = page.getByRole('button', { name: 'Sentarme en Sofá' });
  await expect(sofa).toBeVisible();
  await page.waitForTimeout(500);
  await shot(page, info, '14-el-sofa-entre-los-sillones');
  await sofa.click();
  await expect.poll(() => suyo(mock).items.some((i) => i.id === 'sofa'), { timeout: 15000 }).toBe(true);
  await page.waitForTimeout(1200);
  await shot(page, info, '15-el-sofa-puesto');
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  await page.waitForTimeout(2000);
  await shot(page, info, '16-desde-el-sofa');
  expect(errores).toEqual([]);
});
