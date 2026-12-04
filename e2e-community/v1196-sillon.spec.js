// 1.196 · Elige tu sillón (Francisco, 3-12-2026: «cambiar el sillón desde el que tienes la vista principal por si te compras otro
// que te guste más en el almacen»): en Decorar → Esenciales, «Cambiar» abre la lista de tus butacas; la elegida ocupa el sitio
// del sillón, la cámara se sienta en ella y se guarda. Supabase simulado; no sustituye a la prueba en un móvil físico.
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
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
];
const COPIAS = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, orejero: 1, 'nido-lectura': 1, 'chester-terciopelo': 1 };

function seed(copias = COPIAS) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', items: JSON.parse(JSON.stringify(ITEMS)) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: { ...copias } };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const asiento = (page) => page.evaluate(() => window.__pisoLab().debug().camera.seat);
const dir = (info) => join('qa-report', 'v1196-sillon', info.project.name);

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('cambiar de sillón: la lista, la cámara en el nuevo y guardado tras recargar', async ({ page }, info) => {
  test.setTimeout(150000);
  mkdirSync(dir(info), { recursive: true });
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  expect(await asiento(page)).toMatchObject({ uid: 1, id: 'sillon' });
  await page.getByRole('button', { name: 'Decorar' }).click();
  await expect(page.locator('.ep-ess')).toBeVisible();
  await page.locator('.ep-ess__card[data-rol="sillon"]').getByRole('button', { name: 'Cambiar' }).click();
  await expect(page.getByText('Elige tu sillón')).toBeVisible();
  // El de ahora, marcado; las tres butacas que tienes, cada una con su nombre y «Sentarme aquí»
  await expect(page.locator('.ep-sil__fila[data-ahora]')).toHaveAttribute('data-id', 'sillon');
  for (const n of ['Butacón orejero', 'Nido de lectura', 'Chéster de terciopelo']) await expect(page.getByRole('button', { name: `Sentarme en ${n}` })).toBeVisible();
  await page.screenshot({ path: join(dir(info), '1-elige-tu-sillon.png') });
  await page.getByRole('button', { name: 'Sentarme en Butacón orejero' }).click();
  await expect(page.getByText('Ahora te sientas en: Butacón orejero.')).toBeVisible();
  await page.screenshot({ path: join(dir(info), '2-orejero-puesto.png') });
  await expect.poll(() => mock.db.pisos.find((p) => p.user_id === ANA.id).layout.items.find((i) => i.uid === 1)?.id, { timeout: 8000 }).toBe('orejero');
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  await expect.poll(() => asiento(page)).toMatchObject({ uid: 1, id: 'orejero', x: 4, y: 6, rot: 2 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(dir(info), '3-vista-desde-el-orejero.png') });
  await page.reload();
  await ready3d(page);
  await expect.poll(() => asiento(page)).toMatchObject({ uid: 1, id: 'orejero' });
});

test('sin otra butaca: lo dice y señala el almacén', async ({ page }, info) => {
  test.setTimeout(120000);
  mkdirSync(dir(info), { recursive: true });
  await seed({ sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1 }).attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.getByRole('button', { name: 'Decorar' }).click();
  await page.locator('.ep-ess__card[data-rol="sillon"]').getByRole('button', { name: 'Cambiar' }).click();
  await expect(page.getByText('Aún no tienes otra butaca. Las hay en el almacén, en Lectura.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Sentarme en/ })).toHaveCount(0);
  await page.screenshot({ path: join(dir(info), '4-sin-otra-butaca.png') });
  await page.getByRole('button', { name: 'Volver a Esenciales' }).click();
  await expect(page.locator('.ep-ess__card[data-rol="sillon"]')).toBeVisible();
});
