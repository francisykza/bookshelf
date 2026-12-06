// 1.199 · «Libo en la bruma», la cuarta especial (src/features/edificio/miniaturaLibo.js). Francisco, 4-12-2026, tras cuatro
// láminas: «Sí me convence» (partirla en piezas). En «¿Qué miniatura montas?», su tarjeta de la colección especial (150 Plumas
// por pieza, llega sobre su peana de luz); «Ver en tu piso» la enseña acabada sin guardar nada; al montarla con 150 Plumas, la
// primera pieza (la peana y sus anillos de luz) llega en su caja. Y una lámina con las seis fases. Supabase simulado y datos
// sintéticos (ninguna cuenta real). Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { abrirLaCaja } from './cajaMiniatura';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1199-libo-en-la-bruma');
const NOMBRE = 'la estatua de Libo en la bruma';

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

/** Tu piso: la librería acabada, la casa victoriana en su segunda pieza y 40 Plumas. */
function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  const room = starterRoom();
  room.items = room.items.filter((i) => i.id !== 'libros');
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  const inventario = { 'libreria-miniatura': 1, 'casa-victoriana-miniatura-dos': 1 };
  mock.db.piso_inventario = { [ANA.id]: { ...room.items.reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {}), ...inventario } };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 40, piezas: 8 } };
  return mock;
}
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const encargos = (page) => page.getByRole('dialog', { name: 'Encargos de don Celestino' });
const elegir = (page) => page.getByRole('dialog', { name: '¿Qué miniatura montas?' });
const bocadillo = (page) => page.locator('.libo-bocadillo[data-anuncio="paquete"]');
const imagenes = (page) => page.waitForFunction(() => [...document.querySelectorAll('.cel-encargos img')].every((i) => i.complete && i.naturalWidth > 0));
const prueba = (page) => page.evaluate(() => window.__pisoLab?.()?.pruebaForTest?.() ?? null);

test('Libo en la bruma: su tarjeta especial, verla en tu piso y la primera pieza en su caja', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });

  // 1 · «¿Qué miniatura montas?»: Libo en la bruma, la cuarta de la colección especial (1.216: detrás, la botica)
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Encargos de don Celestino' }).click();
  await expect(encargos(page)).toBeVisible();
  await encargos(page).locator('.cel-montas').getByRole('button', { name: 'Cambiar' }).click();
  await expect(elegir(page)).toBeVisible();
  await expect(elegir(page).locator('.cel-mini')).toHaveCount(10);
  const especiales = elegir(page).locator('.cel-mini--especial');
  await expect(especiales).toHaveCount(5);
  const libo = especiales.nth(3);
  await expect(libo).toContainText('La estatua de Libo en la bruma');
  await expect(libo).toContainText('Colección especial');
  await expect(libo).toContainText('Llega en su peana de luz. 150 Plumas por pieza.');
  await imagenes(page);
  await libo.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await shot(page, info, '01-su-tarjeta');

  // 2 · «Ver en tu piso»: acabada, sobre su peana, sin guardar nada
  const antes = JSON.stringify(mock.db.pisos[0].layout);
  await libo.getByRole('button', { name: `Ver ${NOMBRE} acabada en tu piso` }).click();
  await expect(elegir(page)).toHaveCount(0);
  const aviso = page.locator('.cel-prueba');
  await expect(aviso).toContainText(`Así quedaría ${NOMBRE}, acabada`);
  await expect.poll(() => prueba(page)).toMatchObject({ id: 'libo-bruma-miniatura' });
  await page.waitForTimeout(1500);
  await shot(page, info, '02-ver-en-tu-piso');
  expect(JSON.stringify(mock.db.pisos[0].layout)).toBe(antes);
  await aviso.getByRole('button', { name: 'Volver a elegir' }).click();
  await expect(elegir(page)).toBeVisible();

  // 3 · Montarla con 150 Plumas: la primera pieza llega de una vez
  mock.db.diarias[ANA.id].plumas = 150;
  await libo.scrollIntoViewIfNeeded();
  await libo.getByRole('button', { name: `Montar ${NOMBRE}` }).click();
  await expect(libo).toContainText('1 de 6 piezas');
  expect(mock.db.diarias[ANA.id]).toMatchObject({ elegida: 'libo', plumas: 0, series: { libo: 1 } });
  expect(mock.db.piso_inventario[ANA.id]['libo-bruma-miniatura-uno']).toBe(1);
  await page.waitForTimeout(400);
  await shot(page, info, '03-montas-libo');

  // 4 · Libo avisa del paquete y la caja trae la peana
  await elegir(page).getByRole('button', { name: 'Cerrar los encargos' }).click();
  await expect(bocadillo(page)).toContainText('Tus 150 Plumas ya son una miniatura nueva: una estatua de Libo. Y viene en su peana de luz.', { timeout: 15000 });
  await expect(bocadillo(page).locator('.libo-albaran')).toContainText('Pieza 1 de 6 · La peana y sus anillos de luz');
  await page.waitForTimeout(700);
  await shot(page, info, '04-aviso-de-libo');
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false, alPaso: (paso) => paso === 'pieza' && shot(page, info, '05-la-pieza') });
  await expect(mesa).toContainText('Viene en su peana de luz: lo tienes en tu balda de Decorar para ponerlo en el suelo.');
  expect(errores).toEqual([]);
});

test('las seis fases, una al lado de otra', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-390x844', 'una vez');
  test.setTimeout(120000);
  await page.goto('/');
  const lamina = await page.evaluate(async () => {
    const { renderThumb } = await import('/src/features/edificio/render.js');
    const { PASOS } = await import('/src/features/edificio/paquetesMiniatura.js');
    const { idMiniatura } = await import('/src/features/edificio/miniatura.js');
    const t0 = performance.now();
    const dibujos = [1, 2, 3, 4, 5, 6].map((f) => renderThumb(idMiniatura(f, 'libo'), 0, 440, null, 600));
    const ms = Math.round(performance.now() - t0);
    const c = document.createElement('canvas');
    c.width = 1400;
    c.height = 1140;
    const x = c.getContext('2d');
    x.fillStyle = '#efe6d4';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#3a2a1c';
    x.font = 'bold 44px Georgia, serif';
    x.fillText('Libo en la bruma, pieza a pieza', 50, 80);
    x.font = '26px Georgia, serif';
    x.fillStyle = '#5a4634';
    x.fillText('Cada pieza trae lo suyo encima de lo de antes; 150 Plumas cada una.', 50, 124);
    dibujos.forEach((d, k) => {
      const dx = 20 + (k % 3) * 455;
      const dy = 150 + Math.floor(k / 3) * 490;
      x.drawImage(d, dx, dy);
      x.font = 'italic 22px Georgia, serif';
      x.fillText(`${k + 1}. ${PASOS.libo[k]}`, dx + 20, dy + 470);
    });
    return { png: c.toDataURL('image/png'), ms };
  });
  writeFileSync(join(DIR, 'las-seis-fases.png'), Buffer.from(lamina.png.split(',')[1], 'base64'));
  console.log(`seis fases dibujadas en ${lamina.ms} ms`);
});
