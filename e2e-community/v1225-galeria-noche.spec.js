// 1.225 · Todas las miniaturas y la galería, un museo de noche (Francisco, 8-12-2026: «quiero que le des a mi cuenta todas las
// miniaturas completas y que al menos una venga en paquete para grabar como se monta una maqueta. Y si es necesario ajusta el
// tamaño de la sala de miniaturas y añade alguna decoración adicional que haga que se vea super cozy y impactante la sala»; eligió
// la botica en paquete y «Museo de noche»). Con 900 Plumas, elegir la botica trae sus seis piezas de golpe: cada una en su caja,
// todas en la caja grande, y cada una vuela a su peana de la galería y se monta allí. Supabase simulado y cuentas de prueba (ninguna
// real). Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { idMiniatura, MINIATURAS, PIEZAS_MINIATURA } from '../src/features/edificio/miniatura';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1225-galeria-noche');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const ITEMS = [
  { uid: 1, id: 'sillon', x: 5, y: 2, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 5, y: 5, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 7, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
];
const GALERIA = [
  { uid: 30, id: 'sofa', x: 3, y: 2, rot: 0, tono: 0 },
  { uid: 31, id: 'lampara-pie', x: 2, y: 5, rot: 0, tono: 0 },
];

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

/** Tu casa con la galería: todas las miniaturas acabadas menos la botica, sin empezar; el maestro y el bosque; 900 Plumas. */
function seed({ botica = 0, plumas = 900 } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 12, items: structuredClone(ITEMS), salas: { terraza: [], galeria: structuredClone(GALERIA) } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 3, reformas: 2, hucha: 0 } };
  const inv = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, sofa: 1, 'lampara-pie': 1, 'maestro-miniatura': 1, 'bosque-miniatura': 1, 'vitrina-miniaturas': 1 };
  const series = {};
  for (const c of MINIATURAS) {
    series[c.serie] = c.serie === 'botica' ? botica : PIEZAS_MINIATURA;
    if (series[c.serie]) inv[idMiniatura(series[c.serie], c.serie)] = 1;
  }
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas, series, piezas: Object.values(series).reduce((n, v) => n + v, 0) } };
  mock.db.sinRegalosObra = true;
  mock.db.sinParedes = true;
  return mock;
}
const listo = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const quieto = (page) => expect.poll(() => page.evaluate(() => window.__pisoLab().pieForTest()?.andando ?? false), { timeout: 20000 }).toBe(false);
const encargos = (page) => page.getByRole('dialog', { name: 'Encargos de don Celestino' });
const elegir = (page) => page.getByRole('dialog', { name: '¿Qué miniatura montas?' });
const bocadillo = (page) => page.locator('.libo-bocadillo[data-anuncio="paquete"]');
const caja = (page) => page.getByRole('dialog', { name: 'Tus paquetes' });
const bultos = (page) => page.evaluate(() => window.__pisoLab().caja.bultos());
const puntos = (page) => page.evaluate(() => window.__pisoLab().caja.puntos());
const peana = (page, serie) => page.evaluate((s) => window.__pisoLab().peanaForTest?.(s) ?? null, serie);

async function aLaGaleria(page) {
  const accesos = page.getByRole('group', { name: 'Ir a otra parte de tu casa' });
  await accesos.getByRole('button', { name: 'Galería' }).click();
  await expect(accesos.getByRole('button', { name: 'Galería' })).toHaveAttribute('aria-pressed', 'true', { timeout: 20000 });
  await quieto(page);
}
async function cortar(page) {
  await expect(caja(page)).toHaveAttribute('data-etapa', 'cinta', { timeout: 10000 });
  const p = await puntos(page);
  await page.mouse.move(p.cinta[0].x, p.cinta[0].y);
  await page.mouse.down();
  for (let k = 1; k <= 20; k += 1) await page.mouse.move(p.cinta[0].x + ((p.cinta[1].x - p.cinta[0].x) * k) / 20, p.cinta[0].y + ((p.cinta[1].y - p.cinta[0].y) * k) / 20, { steps: 2 });
  await page.mouse.up();
  await expect(caja(page)).toHaveAttribute('data-etapa', 'solapas');
  for (const s of ['atras', 'delante']) {
    const q = (await puntos(page))[s];
    await page.mouse.click(q.x, q.y);
    await page.waitForTimeout(500);
  }
  await expect(caja(page)).toHaveAttribute('data-etapa', 'dentro', { timeout: 8000 });
}

test('la botica llega en seis piezas, cada una en su caja, y se monta en su peana de la galería', async ({ page }, info) => {
  test.setTimeout(400000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);

  // 1 · En la galería, la peana de la botica espera tapada
  await aLaGaleria(page);
  await page.waitForTimeout(1200);
  await shot(page, info, '01-la-galeria');
  expect(await peana(page, 'botica')).toMatchObject({ estado: 'tapada' });
  expect(await peana(page, 'bosque')).toMatchObject({ estado: 'aqui', id: 'bosque-miniatura' });

  // 2 · Con las demás acabadas, la botica es «la que montas»; con lo siguiente que da Plumas (aquí, cambiar 10), sus seis piezas
  //     llegan de golpe
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Encargos de don Celestino' }).click();
  await expect(encargos(page)).toBeVisible();
  await encargos(page).locator('.cel-montas').getByRole('button', { name: /Cambiar|Elegir/ }).click();
  await expect(elegir(page)).toBeVisible();
  const botica = elegir(page).locator('.cel-mini--especial').filter({ hasText: 'La botica del palacio' });
  await botica.scrollIntoViewIfNeeded();
  await expect(botica).toHaveAttribute('data-montas', 'true');
  await page.waitForTimeout(600);
  await shot(page, info, '02-la-que-montas');
  await elegir(page).getByRole('button', { name: 'Conseguir más' }).click();
  const cambio = elegir(page).getByRole('region', { name: 'Cambiar Libocoins por Plumas' });
  await cambio.getByRole('radio', { name: '+10' }).click();
  await cambio.getByRole('button', { name: 'Cambiar 20 Libocoins por 10 Plumas' }).click();
  await expect.poll(() => mock.db.diarias[ANA.id].series.botica).toBe(6);
  expect(mock.db.diarias[ANA.id].plumas).toBe(10);
  await page.waitForTimeout(600);
  await elegir(page).getByRole('button', { name: 'Cerrar los encargos' }).click();

  // 3 · Libo: un paquete grande, con las seis
  await expect(bocadillo(page)).toContainText('¡Ha llegado un paquete grande del taller de Olmo! Tus 900 Plumas ya son una botica del palacio entera: 6 piezas para montar. Y viene en su vitrina de palacio.', { timeout: 15000 });
  await expect(bocadillo(page).locator('.libo-albaran')).toContainText('Piezas 1 a 6 de 6 · de «La vitrina, el patio y la terraza de mármol» a «Libo de aprendiz, el mortero y los farolillos»');
  await page.waitForTimeout(800);
  await shot(page, info, '03-aviso-de-libo');
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();

  // 4 · La caja grande, con una caja por pieza
  await cortar(page);
  await page.waitForTimeout(900);
  await shot(page, info, '04-seis-cajas');
  expect((await bultos(page)).map((b) => b.id)).toEqual([1, 2, 3, 4, 5, 6].map((f) => idMiniatura(f, 'botica')));

  // 5 · De una en una: cada pieza vuela a su peana y se monta allí
  for (let f = 1; f <= 6; f += 1) {
    const id = idMiniatura(f, 'botica');
    const b = (await bultos(page)).find((x) => x.id === id);
    expect(b, id).toBeTruthy();
    await page.mouse.click(b.x, b.y);
    await expect(page.locator('.caja-mini__num')).toHaveText(`Pieza ${f} de 6`, { timeout: 10000 });
    await expect(page.locator('.caja-mini__colocar')).toHaveText('Montarla en su peana');
    await page.waitForTimeout(700);
    if (f === 1 || f === 6) await shot(page, info, `05-pieza-${f}`);
    await page.locator('.caja-mini__colocar').click();
    const vista = page.locator('.caja-mini__capa--vista');
    await expect(vista).toBeVisible({ timeout: 15000 });
    await expect(vista.locator('.caja-mini__donde')).toHaveText('En su peana de la galería');
    await expect.poll(() => peana(page, 'botica')).toMatchObject({ estado: 'aqui', id });
    await page.waitForTimeout(1400);
    await shot(page, info, `06-montada-${f}`);
    await vista.getByRole('button', { name: 'Seguir', exact: true }).click();
    if (f < 6) await expect(caja(page)).toHaveAttribute('data-etapa', 'dentro', { timeout: 15000 });
  }
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0, { timeout: 15000 });

  // 6 · Acabada, en su peana; y al recargar sigue ahí, sin cajas
  await aLaGaleria(page);
  await page.waitForTimeout(1500);
  await shot(page, info, '07-acabada');
  await page.reload();
  await listo(page);
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0);
  await aLaGaleria(page);
  expect(await peana(page, 'botica')).toMatchObject({ estado: 'aqui', id: 'botica-palacio-miniatura' });
  expect(errores).toEqual([]);
});

test('la galería de noche: más grande, con todas en su sitio, bancos, cuadros y focos', async ({ page }, info) => {
  test.setTimeout(200000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ botica: 6, plumas: 0 });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);
  await aLaGaleria(page);
  // Todas, en su sitio: las diez, el maestro y el bosque; los muebles de antes que no pisan nada, también
  for (const c of MINIATURAS) expect(await peana(page, c.serie), c.serie).toMatchObject({ estado: 'aqui', id: idMiniatura(6, c.serie) });
  expect(await peana(page, 'maestro')).toMatchObject({ estado: 'aqui' });
  expect(await peana(page, 'bosque')).toMatchObject({ estado: 'aqui' });
  expect(mock.db.pisos[0].layout.salas.galeria.map((i) => i.uid)).toEqual([30, 31]);
  await page.evaluate(() => window.__pisoLab().setHora('noche'));
  await page.waitForTimeout(1200);
  await shot(page, info, '11-desde-el-arco');
  // Hasta el fondo, y una vuelta mirando
  await page.evaluate(() => window.__pisoLab().andarForTest(21.6, 5.6));
  await quieto(page);
  await page.locator('canvas.plab-canvas').focus();
  for (let k = 1; k <= 5; k += 1) {
    for (let i = 0; i < 5; i += 1) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(800);
    await shot(page, info, `1${k + 1}-vuelta-${k}`);
  }
  expect(errores).toEqual([]);
});
