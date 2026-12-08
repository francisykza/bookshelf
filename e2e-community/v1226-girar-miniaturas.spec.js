// 1.226 · Ver y girar las miniaturas (Francisco, 8-12-2026: «añadas una opción para que si pulsas la miniatura en cuestión o
// expositor puedas ver la miniatura, poder girar facilmente las miniaturas, ya que hay varias colocadas de manera que no se realzan
// del todo»). En la galería, al tocar una miniatura la cámara se acerca; arrastrando se mira por todos lados y con los botones se
// gira en su peana, y se queda guardada. En la ficha de la vitrina, el dibujo también se gira. Supabase simulado y cuentas de
// prueba (ninguna real). Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { idMiniatura, MINIATURAS, PIEZAS_MINIATURA } from '../src/features/edificio/miniatura';
import { nombreDeSitio } from '../src/features/edificio/galeriaMuseo';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1226-girar-miniaturas');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const ITEMS = [
  { uid: 1, id: 'sillon', x: 5, y: 2, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 5, y: 5, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 7, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
  { uid: 6, id: 'vitrina-miniaturas', x: 1, y: 8, rot: 2, tono: 0 },
];

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

/** Tu casa con la galería y todas las miniaturas acabadas (también el maestro y el bosque); `giros`, los que ya tenga guardados. */
function seed(giros = null) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 12, items: structuredClone(ITEMS), salas: { terraza: [], galeria: [] }, ...(giros ? { giros } : null) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 3, reformas: 2, hucha: 0 } };
  const inv = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, 'maestro-miniatura': 1, 'bosque-miniatura': 1, 'vitrina-miniaturas': 1 };
  const series = {};
  for (const c of MINIATURAS) {
    series[c.serie] = PIEZAS_MINIATURA;
    inv[idMiniatura(PIEZAS_MINIATURA, c.serie)] = 1;
  }
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 0, series, piezas: Object.values(series).reduce((n, v) => n + v, 0) } };
  mock.db.sinRegalosObra = true;
  mock.db.sinParedes = true;
  return mock;
}
const listo = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const quieto = (page) => expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando ?? false), { timeout: 20000 }).toBe(false);
const mini = (page) => page.evaluate(() => ({ vista: window.__pisoLab().miniatura.vistaForTest() }));
const giro = (page, serie) => page.evaluate((s) => window.__pisoLab().miniatura.giroForTest(s), serie);
const guardados = (mock) => mock.db.pisos.find((p) => p.user_id === ANA.id).layout.giros ?? null;

async function aLaGaleria(page) {
  const accesos = page.getByRole('group', { name: 'Ir a otra parte de tu casa' });
  await accesos.getByRole('button', { name: 'Galería' }).click();
  await expect(accesos.getByRole('button', { name: 'Galería' })).toHaveAttribute('aria-pressed', 'true', { timeout: 20000 });
  await quieto(page);
}
/** La primera de `series` que se ve bien en pantalla (lejos de los bordes y del HUD de abajo): { serie, x, y }. */
async function unaALaVista(page, series) {
  const alto = page.viewportSize().height;
  for (const serie of series) {
    const p = await page.evaluate((s) => window.__pisoLab().miniatura.punto(s), serie);
    if (p?.dentro && p.y > 140 && p.y < alto - 220 && p.x > 40 && p.x < page.viewportSize().width - 40) return { serie, ...p };
  }
  return null;
}
/** Arrastra en horizontal `dx` px por la capa de la vista de cerca. */
async function arrastrar(page, dx) {
  const r = await page.locator('.mne-toque').boundingBox();
  const x = r.x + r.width / 2;
  const y = r.y + r.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let k = 1; k <= 12; k += 1) await page.mouse.move(x + (dx * k) / 12, y);
  await page.mouse.up();
}

test('en la galería: tocar una miniatura la acerca, se mira por todos lados y se gira en su peana', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);
  await aLaGaleria(page);
  await page.evaluate(() => window.__pisoLab().setHora('noche'));
  // Hasta el centro de la galería, mirando al fondo
  await page.evaluate(() => window.__pisoLab().andarForTest(19.5, 5.2));
  await quieto(page);
  await page.waitForTimeout(800);
  await shot(page, info, '01-la-galeria');

  // 1 · Al tocarla, la cámara se acerca: su nombre, cómo va y cómo se mira
  const una = await unaALaVista(page, ['maestro', 'bosque', 'botica', 'bar', 'victoriana', 'libo', 'bruma', 'banos', 'arena', 'dragon', 'barco', 'libreria']);
  expect(una, 'una miniatura a la vista').toBeTruthy();
  await page.mouse.click(una.x, una.y);
  const nombre = nombreDeSitio(una.serie);
  const vista = page.getByRole('dialog', { name: `${nombre}, de cerca` });
  await expect(vista).toBeVisible({ timeout: 10000 });
  await expect(vista.getByRole('heading')).toHaveText(nombre);
  await expect(vista).toContainText(una.serie === 'maestro' || una.serie === 'bosque' ? 'Pieza única' : 'Completa: 6 de 6 piezas');
  await expect(vista.locator('.mne-indica')).toBeVisible();
  expect((await mini(page)).vista).toEqual({ serie: una.serie, az: 0 });
  await page.waitForTimeout(1200);
  await shot(page, info, '02-de-cerca');

  // 2 · Arrastrando, la cámara le da la vuelta (sin salirse de la galería); la indicación se va
  await arrastrar(page, -160);
  await expect.poll(async () => (await mini(page)).vista.az).toBeGreaterThan(0.5);
  await expect(vista.locator('.mne-indica')).toHaveAttribute('data-movida', 'true');
  await page.waitForTimeout(500);
  await shot(page, info, '03-por-un-lado');
  await arrastrar(page, 320);
  await expect.poll(async () => (await mini(page)).vista.az).toBeLessThan(-0.5);
  await page.waitForTimeout(500);
  await shot(page, info, '04-por-el-otro');
  await arrastrar(page, -160);

  // 3 · Girarla en su peana: un cuarto de vuelta a cada lado, y se guarda en tu piso
  expect(await giro(page, una.serie)).toBe(0);
  const media = una.serie === 'dragon';
  if (media) {
    await vista.getByRole('button', { name: 'Darle la vuelta' }).click();
    await expect.poll(() => giro(page, una.serie)).toBe(2);
  } else {
    await vista.getByRole('button', { name: 'Girarla a la derecha' }).click();
    await expect.poll(() => giro(page, una.serie)).toBe(1);
    await page.waitForTimeout(700);
    await shot(page, info, '05-girada-1');
    await vista.getByRole('button', { name: 'Girarla a la derecha' }).click();
    await expect.poll(() => giro(page, una.serie)).toBe(2);
    await page.waitForTimeout(700);
    await shot(page, info, '06-girada-2');
    await vista.getByRole('button', { name: 'Girarla a la izquierda' }).click();
    await expect.poll(() => giro(page, una.serie)).toBe(1);
  }
  const queda = media ? 2 : 1;
  await expect.poll(() => guardados(mock), { timeout: 10000 }).toEqual({ [una.serie]: queda });
  await page.waitForTimeout(700);
  await shot(page, info, '07-asi-se-queda');

  // 4 · Cerrar: de vuelta a la galería, con ella girada
  await vista.getByRole('button', { name: 'Cerrar (volver a la galería)' }).click();
  await expect(vista).toHaveCount(0);
  await expect.poll(async () => (await mini(page)).vista).toBeNull();
  await page.waitForTimeout(1200);
  await shot(page, info, '08-de-vuelta');

  // 5 · Al recargar, sigue girada
  await page.reload();
  await listo(page);
  await aLaGaleria(page);
  expect(await giro(page, una.serie)).toBe(queda);
  expect(errores).toEqual([]);
});

test('la ficha de la vitrina: el dibujo de cada miniatura se gira con ⟲ y ⟳, y arrastrando', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);
  await page.waitForTimeout(1500);
  // De cara a la vitrina, y tocarla
  const p = await page.evaluate(() => {
    const api = window.__pisoLab();
    let mejor = null;
    for (let y = -1.6; y <= 1.6; y += 0.05) {
      api.setYawForTest(y);
      const q = api.probe('vitrina-miniaturas');
      if (q && (!mejor || Math.abs(q.x - innerWidth / 2) < Math.abs(mejor.x - innerWidth / 2))) mejor = { ...q, y };
    }
    if (mejor) api.setYawForTest(mejor.y);
    return mejor && api.probe('vitrina-miniaturas');
  });
  expect(p, 'se ve la vitrina').toBeTruthy();
  await page.mouse.click(p.x, p.y);
  const nota = page.getByRole('dialog', { name: 'Tus miniaturas' });
  await expect(nota).toBeVisible({ timeout: 10000 });
  await expect(nota.getByRole('heading')).toHaveText('Librería en miniatura');
  const peana = nota.locator('.vitrina-vista__peana');
  const src = () => peana.locator('img').getAttribute('src');
  const antes = await src();
  await shot(page, info, '11-ficha');
  await nota.getByRole('button', { name: 'Girarla a la derecha' }).click();
  await expect(peana).toHaveAttribute('data-giro', '1');
  expect(await src()).not.toBe(antes);
  await shot(page, info, '12-ficha-girada');
  await nota.getByRole('button', { name: 'Girarla a la izquierda' }).click();
  await expect(peana).toHaveAttribute('data-giro', '0');
  expect(await src()).toBe(antes);
  // Arrastrando sobre la peana, también
  const r = await peana.boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  for (let k = 1; k <= 8; k += 1) await page.mouse.move(r.x + r.width / 2 - k * 8, r.y + r.height / 2);
  await page.mouse.up();
  await expect(peana).toHaveAttribute('data-giro', '3');
  await shot(page, info, '13-ficha-arrastrada');
  // La siguiente empieza sin girar; en la vitrina no se cambia nada
  await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(peana).toHaveAttribute('data-giro', '0');
  await page.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);
  expect(guardados(mock)).toBeNull();
  expect(errores).toEqual([]);
});
