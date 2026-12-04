// 1.197 · Las obras de tu piso (docs/qa/obras-piso.md; Francisco, 3-12-2026: «La obra debería ser más cara y tener una interfaz
// más sofisticada sin perder nuestro diseño», maqueta aprobada con «Sí, adelante»): en Decorar → «Paredes y suelo», lo que mide
// tu piso y «Ver las obras»; la hoja del plano de obra con su presupuesto; hecha, Decorar y tu sillón ya están en el piso más
// grande, lo de antes no se mueve y se guarda con su lado. Supabase simulado; no sustituye a la prueba en un móvil físico.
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
  { uid: 6, id: 'limonero', x: 8, y: 8, rot: 0, tono: 0 },
];
const COPIAS = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, 'limonero': 1 };
const ACABADA = { libreria: 'libreria-miniatura', bar: 'bar-sotano-miniatura', barco: 'barco-botella-miniatura' };

// 1.204: `reformas` (la terracita y la galería, docs/qa/casa-crece.md): la segunda obra va después de las dos
function seed({ tickets, series, obras = 0, tam = null, reformas = 0 }) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', ...(tam ? { tam } : null), items: JSON.parse(JSON.stringify(ITEMS)), ...(reformas ? { salas: Object.fromEntries(['terraza', 'galeria'].slice(0, reformas).map((s) => [s, []])) } : null) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets, sin_raro: 0, obras, reformas } };
  const copias = { ...COPIAS };
  for (const s of Object.keys(series)) copias[ACABADA[s]] = 1;
  mock.db.piso_inventario = { [ANA.id]: copias };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, series, piezas: Object.values(series).reduce((n, v) => n + v, 0) } };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const dir = (info) => join('qa-report', 'v1197-obras', info.project.name);
const hoja = (page) => page.getByRole('dialog', { name: 'Las obras de tu piso' });
// Recargar desde la vista del sillón (desde Decorar, la app vuelve a Decorar)
async function recargar(page) {
  await hoja(page).getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  await page.reload();
  await ready3d(page);
}
async function abrirObras(page) {
  await page.getByRole('button', { name: 'Decorar' }).click();
  await page.locator('.ep-chip[data-cat="casa"]').click();
}

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('la primera obra: el plano y el presupuesto; hecha, el piso es de 10 × 10 y lo de antes sigue donde estaba', async ({ page }, info) => {
  test.setTimeout(180000);
  mkdirSync(dir(info), { recursive: true });
  const mock = seed({ tickets: 1340, series: { libreria: 6 } });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await abrirObras(page);
  await expect(page.getByText('9 × 9, caben 40 muebles')).toBeVisible();
  await page.getByRole('button', { name: 'Ver las obras' }).click();
  const h = hoja(page);
  await expect(h.getByText('Primera obra')).toBeVisible();
  for (const t of ['9 × 9 → 10 × 10', '+19 casillas', '40 → 46 muebles', 'Una miniatura acabada', 'Tienes 1340 Libocoins', 'obra 1 de 3', 'La obra se hace al momento. Lo que tienes no se mueve.']) await expect(h.getByText(t)).toBeVisible();
  await expect(h.locator('.obp-paso[data-ahora]')).toHaveCount(1);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), '1-la-primera-obra.png') });
  await h.getByRole('button', { name: 'Hacer la obra por 1200 Libocoins' }).click();
  await expect(h.getByText('¡Obra hecha!')).toBeVisible();
  await expect(h.getByText('Tu piso ya es de 10 × 10: caben 46 muebles. Lo que tenías está donde lo dejaste.')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), '2-obra-hecha.png') });
  const suyo = () => mock.db.pisos.find((p) => p.user_id === ANA.id).layout;
  expect(suyo().tam).toBe(10);
  expect(mock.db.piso_cuentas[ANA.id]).toMatchObject({ tickets: 140, obras: 1 });
  await h.getByRole('button', { name: 'Decorar lo nuevo' }).click();
  await expect(hoja(page)).toHaveCount(0);
  // Decorar, otra vez montado, ya en el piso de 10 × 10
  await page.locator('.ep-chip[data-cat="casa"]').click();
  await expect(page.getByText('10 × 10, caben 46 muebles')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(dir(info), '3-decorar-10x10.png') });
  // Lo de antes, donde estaba (el limonero de la esquina, en 8,8), en Decorar y en lo guardado
  expect(await page.evaluate(() => window.__edificioPiso.room.items.find((i) => i.uid === 6))).toMatchObject({ id: 'limonero', x: 8, y: 8 });
  expect(suyo().items.find((i) => i.uid === 6)).toMatchObject({ x: 8, y: 8 });
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(dir(info), '4-desde-el-sillon-10x10.png') });
  await page.waitForTimeout(2500);
  expect(suyo().tam).toBe(10);
  await page.reload();
  await ready3d(page);
  await abrirObras(page);
  await expect(page.getByText('10 × 10, caben 46 muebles')).toBeVisible();
});

test('lo que falta: antes, las miniaturas; luego, los Libocoins; con las tres hechas, lo dice', async ({ page }, info) => {
  test.setTimeout(180000);
  mkdirSync(dir(info), { recursive: true });
  const mock = seed({ tickets: 3100, series: { libreria: 6, bar: 6 }, obras: 1, tam: 10, reformas: 2 });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await abrirObras(page);
  await page.getByRole('button', { name: 'Ver las obras' }).click();
  let h = hoja(page);
  await expect(h.getByText('Segunda obra')).toBeVisible();
  await expect(h.getByText('2 de 3', { exact: true })).toBeVisible();
  await expect(h.getByRole('button', { name: 'Antes: tres miniaturas acabadas' })).toBeDisabled();
  // 1.204: la primera obra y las dos reformas
  await expect(h.locator('.obp-paso[data-hecho]')).toHaveCount(3);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), '5-faltan-miniaturas.png') });

  // Con la tercera acabada pero sin Libocoins bastantes
  mock.db.piso_cuentas[ANA.id].tickets = 1940;
  mock.db.diarias[ANA.id].series = { libreria: 6, bar: 6, barco: 6 };
  mock.db.diarias[ANA.id].piezas = 18;
  mock.db.piso_inventario[ANA.id][ACABADA.barco] = 1;
  await recargar(page);
  await abrirObras(page);
  await page.getByRole('button', { name: 'Ver las obras' }).click();
  h = hoja(page);
  await expect(h.getByRole('button', { name: 'Te faltan 860 Libocoins' })).toBeDisabled();
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), '6-faltan-libocoins.png') });

  // Con las tres hechas
  mock.db.piso_cuentas[ANA.id].obras = 3;
  mock.db.pisos.find((p) => p.user_id === ANA.id).layout.tam = 12;
  await recargar(page);
  await abrirObras(page);
  await expect(page.getByText('12 × 12, caben 60 muebles')).toBeVisible();
  await page.getByRole('button', { name: 'Ver las obras' }).click();
  h = hoja(page);
  await expect(h.getByText('Tu casa ya tiene todas las obras y reformas: tu cuarto es de 12 × 12, con la terracita y la galería.')).toBeVisible();
  await expect(h.locator('.obp-paso[data-hecho]')).toHaveCount(5);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), '7-las-tres-hechas.png') });
  await h.getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(dir(info), '8-desde-el-sillon-12x12.png') });
});
