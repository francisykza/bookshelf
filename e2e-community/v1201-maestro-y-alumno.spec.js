// 1.201 · «El maestro y el alumno», la primera miniatura única (Francisco, 4-12-2026: «que sea una estatua única que solo se pueda
// conseguir al llegar al nivel intermedio de las reformas»; de cuatro poses, «La C»; el hito, «La segunda obra»). En la hoja de las
// obras, la segunda enseña su premio; hecha, lo dice y la estatua llega envuelta junto a la puerta: Libo la anuncia, se abre a mano
// y «Colocarla ahora» lleva a Decorar. Y la estatua, colocada en un piso de 11 × 11. Supabase simulado; no sustituye a la prueba
// en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { abrirLaCaja } from './cajaMiniatura';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
// Un piso como el de quien empieza (con su puerta), como en la prueba de la caja de la 1.193
const ITEMS = starterRoom().items;
const COPIAS = {};
for (const i of ITEMS) COPIAS[i.id] = (COPIAS[i.id] ?? 0) + 1;
const ACABADAS = { libreria: 'libreria-miniatura', bar: 'bar-sotano-miniatura', barco: 'barco-botella-miniatura' };
const NOMBRE = 'El maestro y el alumno';

// 1.204: con la terracita y la galería hechas (la segunda obra va después de ellas, docs/qa/casa-crece.md)
function seed({ tickets = 3000, obras = 1, tam = 10, items = ITEMS, copias = {} } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam, items: JSON.parse(JSON.stringify(items)), salas: { terraza: [], galeria: [] } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets, sin_raro: 0, obras, reformas: 2 } };
  mock.db.piso_inventario = { [ANA.id]: { ...COPIAS, ...Object.fromEntries(Object.values(ACABADAS).map((id) => [id, 1])), ...copias } };
  const series = Object.fromEntries(Object.keys(ACABADAS).map((s) => [s, 6]));
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, series, piezas: 18 } };
  // Los regalos de antes (las paredes de la hucha, 1.218, y los muebles de los pasos ya hechos, 1.219), fuera: aquí, la segunda obra
  mock.db.sinParedes = true;
  mock.db.regalosObra = { [ANA.id]: { 'baul-viaje': 'abierto', 'mesa-atril': 'abierto', ...(obras >= 2 ? { 'libreria-emplomada': 'abierto' } : null) } };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const DIR = join('qa-report', 'v1201-maestro-y-alumno');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const hoja = (page) => page.getByRole('dialog', { name: 'Las obras de tu piso' });
const dibujado = (loc) => expect.poll(() => loc.evaluate((img) => img.complete && img.naturalWidth > 0), { timeout: 15000 }).toBe(true);

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page: _page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await _page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('la segunda obra trae la estatua: su premio en el presupuesto, hecha, envuelta junto a la puerta y abierta a mano', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);

  // 1 · El presupuesto de la segunda obra enseña su premio
  await page.getByRole('button', { name: 'Decorar' }).click();
  await page.locator('.ep-chip[data-cat="casa"]').click();
  await page.getByRole('button', { name: 'Ver las obras' }).click();
  const h = hoja(page);
  await expect(h.getByText('Segunda obra')).toBeVisible();
  // 1.219 · Y debajo, el regalo de la obra (la librería de cristal emplomado)
  await expect(h.locator('.obp-premio', { hasText: 'Regalo' })).toContainText('Librería de cristal emplomado');
  const premio = h.locator('.obp-premio', { hasText: 'Premio' });
  await expect(premio).toContainText('Premio');
  await expect(premio).toContainText(NOMBRE);
  await expect(premio).toContainText('Miniatura única: solo se gana con esta obra');
  await dibujado(premio.locator('img'));
  await page.waitForTimeout(300);
  await shot(page, info, '01-el-premio-en-el-presupuesto');

  // 2 · Hecha: lo dice, y la estatua ya es tuya (una)
  await h.getByRole('button', { name: 'Hacer la obra por 2800 Libocoins' }).click();
  await expect(h.getByText('¡Obra hecha!')).toBeVisible();
  const hecha = h.locator('.obp-premio--hecha', { hasText: 'Y tu premio' });
  await expect(hecha).toContainText(`Y tu premio: ${NOMBRE}`);
  await expect(hecha).toContainText('Una miniatura única. Te espera envuelta junto a la puerta.');
  await dibujado(hecha.locator('img'));
  expect(mock.db.piso_cuentas[ANA.id]).toMatchObject({ obras: 2, tickets: 200 });
  expect(mock.db.piso_inventario[ANA.id]['maestro-miniatura']).toBe(1);
  await page.waitForTimeout(300);
  await shot(page, info, '02-obra-hecha-con-premio');

  // 3 · Al volver al sillón, Libo lo anuncia con su albarán
  await h.getByRole('button', { name: 'Decorar lo nuevo' }).click();
  await expect(hoja(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);
  const bocadillo = page.locator('.libo-bocadillo[data-anuncio="paquete"]');
  await expect(bocadillo).toBeVisible({ timeout: 15000 });
  await expect(bocadillo).toContainText('¡Tu obra trae premio! Una miniatura única, de las que no se montan con Plumas.');
  await expect(bocadillo.locator('.libo-albaran')).toContainText('las obras de tu piso');
  await expect(bocadillo.locator('.libo-albaran')).toContainText(NOMBRE);
  await expect(bocadillo).toContainText('Solo se gana con las obras. Te la he dejado junto a la puerta.');
  // 1.202 · Con su aviso de miniatura única: cinta, «¡Logro completado!», la estatua en su vitrina, la placa y «¡Única!»
  await expect(bocadillo).toHaveAttribute('data-logro', 'unica');
  const logro = bocadillo.locator('.libo-logro[data-nivel="unica"]');
  await expect(logro.locator('.libo-logro__cinta')).toHaveText('¡Nueva miniatura!');
  await expect(logro).toContainText('¡Logro completado!');
  await expect(logro.locator('.libo-logro__placa')).toHaveText(NOMBRE);
  await expect(logro.locator('.libo-logro__etiqueta')).toHaveText('¡Única!');
  await dibujado(logro.locator('.libo-logro__vitrina img'));
  await expect(bocadillo.getByRole('button', { name: '¡Ver mi premio!' })).toBeVisible();
  await page.waitForTimeout(1800);
  await shot(page, info, '03-libo-lo-anuncia');

  // 4 · Envuelta, junto a la puerta
  await bocadillo.getByRole('button', { name: 'Luego' }).click();
  const suelo = page.getByRole('button', { name: 'Abrir el premio de tu obra' });
  await expect(suelo).toBeVisible({ timeout: 8000 });
  // 1.220: la miniatura única va aparte y primero; lo demás (la librería de cristal emplomado) espera detrás
  await expect(suelo).toContainText('Tu premio');
  await expect.poll(() => page.evaluate(() => window.__pisoLab().caja.tema()), { timeout: 8000 }).toBe('regalo');
  await page.waitForTimeout(500);
  await shot(page, info, '04-junto-a-la-puerta');
  await suelo.click();

  // 5 · Se abre a mano, como un regalo
  const mesa = page.getByRole('dialog', { name: 'Tu premio de las obras' });
  await expect(mesa).toBeVisible({ timeout: 10000 });
  await expect(mesa.locator('.caja-mini__banda')).toContainText('El premio de tu obra');
  await expect(mesa.locator('.caja-mini__banda')).toContainText('Una miniatura única');
  await abrirLaCaja(page, {
    mesa,
    alPaso: async (paso) => {
      if (['cerrada', 'cortando', 'abierta'].includes(paso)) await shot(page, info, `05-${paso}`);
      if (paso === 'cortada') await expect(mesa.locator('.caja-mini__paso')).toHaveText('Rasga el papel: abre las dos solapas');
    },
  });
  const pie = mesa.locator('.caja-mini__pie');
  await expect(pie).toContainText('Miniatura única · el premio de tu obra');
  await expect(pie.getByRole('heading', { name: NOMBRE })).toBeVisible();
  await expect(pie).toContainText('Solo se gana con las obras. Ya es tuya: colócala ahora o déjala en tu balda de Decorar.');
  await expect(pie.getByRole('button', { name: 'A la balda' })).toBeVisible();
  await page.waitForTimeout(600);
  await shot(page, info, '06-la-estatua');

  // 6 · «Colocarla ahora», a Decorar; la caja ya no espera
  await pie.getByRole('button', { name: 'Colocarla ahora' }).click();
  await expect(mesa).toHaveCount(0);
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0);
  await expect(page.locator('.ep-shelf')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(600);
  await shot(page, info, '07-a-decorar');
  expect(errores).toEqual([]);
});

test('la estatua, colocada en un piso de 11 × 11', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const items = [...ITEMS, { uid: 99, id: 'maestro-miniatura', x: 9, y: 9, rot: 0, tono: 0 }];
  const mock = seed({ obras: 2, tam: 11, items, copias: { 'maestro-miniatura': 1 } });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(1500);
  await shot(page, info, '08-en-tu-piso');
  await page.getByRole('button', { name: 'Decorar' }).click();
  await expect(page.locator('.ep-shelf')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1500);
  await shot(page, info, '09-en-decorar');
  expect(errores).toEqual([]);
});
