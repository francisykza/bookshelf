// 1.200 · Encargo de Francisco del 4-12-2026: «querría que mejorases la vista de los objetos cuando los ves en el almacén porque
// a veces se tapan los unos con los otros, añadas una cama…». 1) Al mirar un mueble de cerca, lo que queda entre la cámara y él
// se vuelve un velo transparente (y no se puede tocar) hasta que vuelves; 2) la cama, rehecha (cama.js), vuelve de la reforma
// al dormitorio azul de las habitaciones, a la venta. Supabase simulado y datos sintéticos (ninguna cuenta real). Emulación:
// no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { alAlmacen, mockAlmacen } from './almacenHelpers';

const DIR = join('qa-report', 'v1200-almacen-y-cama');
const settled = (page) => page.waitForFunction(() => window.__almacen3d.settled());
const apartados = (page) => page.evaluate(() => window.__almacen3d.apartados());

test.use({ video: 'on' });

test.beforeEach(async ({ page: _page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
});
const shot = async (page, info, name) => {
  await page.mouse.move(0, 0);
  await page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
};

async function aLaFicha(page, alm, nombre) {
  await alm.locator('.alm-bar').getByRole('button', { name: 'Directorio' }).click();
  await alm.locator('.alm-dir__item').filter({ has: page.getByText(nombre, { exact: true }) }).first().click();
  await expect(alm.locator('.alm-card--ficha h4')).toHaveText(nombre, { timeout: 30000 });
  await settled(page);
  await page.waitForTimeout(300);
}

test('mirar un mueble: lo que lo tapa se aparta; y la cama, en su dormitorio y a la venta', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const { alm } = await alAlmacen(page, mockAlmacen({ tickets: 300 }), undefined, { reduced: false });
  const ficha = alm.locator('.alm-card--ficha');

  // 1 · La chimenea de ladrillo: el orejero de delante se vuelve velo
  await aLaFicha(page, alm, 'Chimenea de ladrillo');
  const tapan = await apartados(page);
  expect(tapan.length).toBeGreaterThan(0);
  expect(tapan).not.toContain('hogar-ladrillo');
  await shot(page, info, '01-chimenea');

  // Al volver, todo vuelve a verse
  await alm.locator('.alm-card__back').click();
  await settled(page);
  await expect.poll(() => apartados(page)).toEqual([]);

  // 2 · El chéster de terciopelo
  await aLaFicha(page, alm, 'Chéster de terciopelo');
  expect(await apartados(page)).not.toContain('chester-terciopelo');
  await shot(page, info, '02-chester');
  await alm.locator('.alm-card__back').click();
  await settled(page);

  // 3 · La cama: en el Directorio, su ficha (nueva, con sus cuatro tonos) y, al añadirla, al carrito
  await aLaFicha(page, alm, 'Cama');
  await expect(ficha).toContainText('Libocoins');
  expect(await apartados(page)).not.toContain('cama');
  await shot(page, info, '03-ficha-cama');
  await alm.getByRole('button', { name: 'Añadir al carrito' }).click();
  await expect(alm.getByRole('button', { name: /^Carrito: / })).toBeVisible();
  await alm.locator('.alm-card__back').click();
  await settled(page);

  // 4 · El dormitorio azul visto desde el pasillo
  await page.evaluate(() => window.__almacen3d.place(23.9, 12.9, -Math.PI / 2));
  await settled(page);
  await page.waitForTimeout(300);
  await shot(page, info, '04-dormitorio');
  expect(errores).toEqual([]);
});

test('la cama en sus cuatro tonos', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-390x844', 'una vez');
  test.setTimeout(120000);
  await page.goto('/');
  const png = await page.evaluate(async () => {
    const { renderThumb } = await import('/src/features/edificio/render.js');
    const { catalogItem } = await import('/src/features/edificio/catalog.js');
    const n = catalogItem('cama').tonos.length;
    const dibujos = Array.from({ length: n }, (_, t) => renderThumb('cama', t, 420, null, 600));
    const c = document.createElement('canvas');
    c.width = 1760;
    c.height = 620;
    const x = c.getContext('2d');
    x.fillStyle = '#efe6d4';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#3a2a1c';
    x.font = 'bold 44px Georgia, serif';
    x.fillText('La cama, rehecha', 50, 80);
    x.font = '26px Georgia, serif';
    x.fillStyle = '#5a4634';
    x.fillText('Nogal, edredón acolchado, sábana vuelta, almohadas y manta de cuadros. Sus cuatro tonos.', 50, 124);
    dibujos.forEach((d, k) => x.drawImage(d, 20 + k * 430, 160));
    return c.toDataURL('image/png');
  });
  writeFileSync(join(DIR, 'la-cama-en-sus-cuatro-tonos.png'), Buffer.from(png.split(',')[1], 'base64'));
});
