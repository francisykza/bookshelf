// 1.244 · La serie de socio de LiboPremium+ (docs/qa/libopremium.md §2.4 y §2.6; Francisco, 11-12-2026, «Sí, pártela»): «El
// puente de los jinetes», en seis piezas que no se montan con Plumas. Al pasarte a LiboPremium+, la primera llega al momento en
// su caja, con su expositor, y Libo lo cuenta; se abre a mano y su sitio de la galería la enseña. Al mes siguiente de socio, la
// siguiente. Supabase simulado (`db.socio_*`, `db.diarias`) y datos sintéticos (ninguna cuenta real); no sustituye a la prueba en
// un móvil físico. Capturas y vídeos en qa-report/v1244/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { idMiniatura } from '../src/features/edificio/miniatura.js';
import { abrirLaCaja } from './cajaMiniatura';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1244');
const shot = async (page, info, name) => {
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${name}`).toBe(true);
};
const ITEMS = [
  { uid: 1, id: 'sillon', x: 5, y: 2, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 5, y: 5, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 7, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
];

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

const hace = (dias) => new Date(Date.now() - dias * 864e5).toISOString().slice(0, 10);

/** Tu casa con la galería (la sala con su sitio del puente) y la librería acabada; `puente`, las piezas que ya tienes. */
function seed({ puente = 0, plan = null } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 12, items: structuredClone(ITEMS), salas: { terraza: [], galeria: [] } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 3, reformas: 2, hucha: 0 } };
  const inv = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, 'libreria-miniatura': 1, 'vitrina-miniaturas': 1 };
  const series = { libreria: 6 };
  if (puente) {
    series.puente = puente;
    inv[idMiniatura(puente, 'puente')] = 1;
  }
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 0, series, piezas: 6 } };
  mock.db.sinRegalosObra = true;
  mock.db.sinParedes = true;
  mock.db.socio_probador = true;
  mock.db.socio_plan = plan;
  return mock;
}
const listo = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const quieto = (page) => expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando ?? false), { timeout: 20000 }).toBe(false);
const bocadillo = (page) => page.locator('.libo-bocadillo[data-anuncio="paquete"]');
const ficha = (page) => page.locator('.prem-modal');
const peana = (page, serie) => page.evaluate((s) => window.__pisoLab().peanaForTest?.(s) ?? null, serie);
async function aLaGaleria(page) {
  const accesos = page.getByRole('group', { name: 'Ir a otra parte de tu casa' });
  await accesos.getByRole('button', { name: 'Galería' }).click();
  await expect(accesos.getByRole('button', { name: 'Galería' })).toHaveAttribute('aria-pressed', 'true', { timeout: 20000 });
  await quieto(page);
}

test('al pasarte a LiboPremium+, la primera pieza del puente llega en su caja y se ve en la galería', async ({ page }, info) => {
  test.setTimeout(300000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);

  // 1 · Con LiboPremium no llega
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'LiboPremium', exact: true }).click();
  await expect(ficha(page)).toBeVisible();
  await ficha(page).getByRole('button', { name: 'Probar LiboPremium', exact: true }).click();
  await expect(ficha(page).locator('.prem-pie__activo')).toHaveText(/Estás probando LiboPremium$/);
  expect(mock.db.piso_inventario[ANA.id]['puente-jinetes-miniatura-uno']).toBeUndefined();

  // 2 · La pestaña de + lo cuenta y, al pasarte a +, la primera pieza al momento
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  const nota = ficha(page).getByText('El puente de los jinetes: una pieza al unirte y otra cada mes');
  await nota.scrollIntoViewIfNeeded();
  await expect(nota).toBeVisible();
  await shot(page, info, '01-la-serie-en-la-ficha');
  await ficha(page).getByRole('button', { name: 'Cambiar a LiboPremium+' }).click();
  await expect(ficha(page).locator('.prem-pie__activo')).toHaveText(/Estás probando LiboPremium\+( ★)?$/);
  expect(mock.db.piso_inventario[ANA.id]['puente-jinetes-miniatura-uno']).toBe(1);
  await ficha(page).getByRole('button', { name: 'Cerrar LiboPremium' }).click();

  // 3 · Libo avisa con su albarán de la serie de socio, y la caja espera junto a la puerta
  await expect(bocadillo(page)).toContainText('¡Empieza tu serie de socio de LiboPremium+! Llega la primera pieza del puente de los jinetes. Y viene en su expositor de roca y bronce. Cada mes, otra.', { timeout: 20000 });
  await expect(bocadillo(page).locator('.libo-albaran')).toContainText('Pieza 1 de 6 · El expositor, el acantilado y el abismo con niebla');
  await expect(page.getByRole('button', { name: /Abrir el paquete de tu serie de socio/ })).toBeVisible();
  // La lluvia de Libocoins del mes de socio, primero; luego, el aviso a la vista
  await expect(page.locator('.socio-lluvia')).toHaveCount(0, { timeout: 20000 });
  await page.waitForTimeout(700);
  await shot(page, info, '02-aviso-de-libo');

  // 4 · Se abre a mano: de LiboPremium+, no del taller de Olmo
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = page.getByRole('dialog', { name: 'Un paquete de tu serie de socio' });
  await expect(mesa.locator('.caja-mini__de')).toContainText('De LiboPremium+, tu serie de socio');
  await abrirLaCaja(page, {
    mesa,
    alPaso: async (paso) => {
      if (paso === 'cerrada') await shot(page, info, '03-la-caja');
      if (paso === 'pieza') await shot(page, info, '04-la-pieza');
    },
  });
  await expect(mesa).toContainText('Viene en su expositor de roca y bronce: se monta en su peana de la galería.');
  await mesa.getByRole('button', { name: 'Montarla en su peana' }).click();
  const vista = page.getByText('La siguiente pieza llega el mes que viene, con LiboPremium+.');
  await expect(vista).toBeVisible({ timeout: 20000 });
  await shot(page, info, '05-ya-en-su-peana');
  await page.getByRole('button', { name: 'Seguir', exact: true }).click();

  // 5 · En la galería, su sitio junto al arco ya la enseña; al tocarla, de cerca
  await aLaGaleria(page);
  await page.evaluate(() => window.__pisoLab().setHora('noche'));
  await expect.poll(() => peana(page, 'puente')).toMatchObject({ estado: 'aqui', id: 'puente-jinetes-miniatura-uno' });
  await page.evaluate(() => window.__pisoLab().andarForTest(19.5, 5.2));
  await quieto(page);
  // Se gira la cámara hasta tener el puente (junto al arco) en el centro de la pantalla
  const { width, height } = page.viewportSize();
  let p = null;
  let mejor = Infinity;
  for (let k = 0; k < 24; k += 1) {
    const yaw = -Math.PI + (k * Math.PI) / 12;
    const q = await page.evaluate((y) => {
      window.__pisoLab().setYawForTest(y);
      return window.__pisoLab().miniatura.punto('puente');
    }, yaw);
    const lejos = q?.dentro ? Math.abs(q.x - width / 2) : Infinity;
    if (lejos < mejor && q.y > 140 && q.y < height - 220) [mejor, p] = [lejos, { ...q, yaw }];
  }
  expect(p, 'el puente, a la vista').toBeTruthy();
  p = await page.evaluate((y) => {
    window.__pisoLab().setYawForTest(y);
    return window.__pisoLab().miniatura.punto('puente');
  }, p.yaw);
  await page.waitForTimeout(1000);
  await shot(page, info, '06-en-la-galeria');
  await page.mouse.click(p.x, p.y);
  await expect(page.getByRole('dialog', { name: 'El puente de los jinetes, de cerca' })).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(1500);
  await shot(page, info, '06b-de-cerca');
  expect(errores).toEqual([]);
});

test('al mes siguiente de socio, la siguiente pieza', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ puente: 2, plan: 'plus' });
  // El mes de socio empezó hace 31 días, y la pieza de ese mes ya llegó
  mock.db.socio_cobros = { mes_desde: hace(31), mes_pagado: 500, dia: hace(1), dia_pagado: 30 };
  mock.db.socio_serie = { mes: hace(31), pieza: null, desde: null };
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);
  await expect(bocadillo(page)).toContainText('¡La pieza de este mes de tu serie de socio! Ya llevas 3 de 6 del puente de los jinetes.', { timeout: 30000 });
  await expect(bocadillo(page).locator('.libo-albaran')).toContainText('Pieza 3 de 6 · El puente y el jinete de capa granate');
  expect(mock.db.piso_inventario[ANA.id]['puente-jinetes-miniatura-tres']).toBe(1);
  expect(mock.db.piso_inventario[ANA.id]['puente-jinetes-miniatura-dos']).toBe(0);
  await page.waitForTimeout(700);
  await shot(page, info, '07-la-pieza-del-mes');
  expect(errores).toEqual([]);
});
