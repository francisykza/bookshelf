// 1.203 · La barra de tu habitación como la maqueta de Francisco (4-12-2026, «me gustaría que los menus de la pagina principal en
// tu habitación se vean asi»): el marco de madera, «Registrar lectura» como la tapa verde de un libro con su cinta y lo que
// llevas leído al pie, y Estantería, Decorar y Menú en baldosas con su dibujo de píxel a color. A 360 cabe en una línea y la
// letra de las baldosas no baja de 12 px. Supabase simulado; no sustituye a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1203-barra');

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('la barra de tu habitación: el libro con su progreso y las tres baldosas con su dibujo', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 300, sin_raro: 0 } };
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });

  const barra = page.locator('.plab-controls');
  const libro = barra.locator('.plab-primary');
  await expect(libro).toContainText('Registrar lectura');
  // El título, en una línea y sin cortarse
  const titulo = await libro.locator('span').first().evaluate((el) => ({ cabe: el.scrollWidth <= el.clientWidth, alto: el.getBoundingClientRect().height }));
  expect(titulo.cabe).toBe(true);
  expect(titulo.alto).toBeLessThan(24);
  // Lo que llevas leído: la barrita al pie, del ancho de tu progreso
  const progreso = libro.locator('.plab-primary__progreso i');
  await expect(progreso).toHaveCount(1);
  const ancho = await progreso.evaluate((el) => el.style.width);
  expect(ancho).toMatch(/^\d+%$/);
  // El canto se dora con lo leído: el tanto por ciento, en dorado junto al libro, y la cinta colgando de esa página
  await expect(libro.locator('.plab-primary__pct')).toHaveText(ancho.replace('%', ' %'));
  await expect(libro.locator('.plab-primary__marca')).toHaveCount(1);
  // Las tres baldosas, cada una con su dibujo de píxel a color y su nombre en 12 px
  for (const nombre of ['Ver tu estantería', 'Decorar', 'Menú de accesos']) {
    const b = barra.getByRole('button', { name: nombre });
    await expect(b.locator('.plab-tool__dibujo')).toBeVisible();
    expect(await b.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(12);
    // y el nombre cabe dentro de la baldosa, con aire a los lados (la referencia es limpia: nada toca el borde)
    const aire = await b.evaluate((el) => (el.clientWidth - el.querySelector(':scope > span').getBoundingClientRect().width) / 2);
    expect(aire, nombre).toBeGreaterThanOrEqual(2);
  }
  // El dorado tarda algo más de un segundo en llegar a tu página
  await page.waitForTimeout(2000);
  await page.screenshot({ path: join(DIR, info.project.name, '1-tu-habitacion.png') });
  await barra.screenshot({ path: join(DIR, info.project.name, '2-la-barra.png') });
  // El menú se sigue abriendo desde su baldosa
  await barra.getByRole('button', { name: 'Menú de accesos' }).click();
  await expect(barra.getByRole('button', { name: 'Menú de accesos' })).toHaveAttribute('aria-expanded', 'true');
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(DIR, info.project.name, '3-menu-abierto.png') });
  expect(errores).toEqual([]);
});
