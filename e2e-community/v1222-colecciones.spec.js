// 1.222 · Las colecciones nuevas del almacén, C2 (Francisco, 7-12-2026): «El rincón de la abuela» y el «Estudio del escritor», en
// dos habitaciones nuevas al fondo del ala nueva, con Supabase simulado. Se llega andando al final del pasillo 4, cada habitación
// se ve montada con sus cinco muebles, el directorio las tiene y las fichas dicen su precio de colección (40 y 80) y que nunca se
// rebajan. Capturas en qa-report/almacen/; con ALMACEN_VIDEO=1, un vídeo corto por habitación en qa-report/almacen/video-1222/.
import { expect, test } from '@playwright/test';
import { ANA, alAlmacen, mockAlmacen, shot } from './almacenHelpers';

const settled = (page) => page.waitForFunction(() => window.__almacen3d.settled());
const O = -Math.PI / 2;
const E = Math.PI / 2;
// [nombre de la captura, x, y, hacia dónde mira]
const VISTAS = [
  ['1222-08-al-fondo-del-pasillo', 23.5, 20.6, 0],
  ['1222-10-abuela', 24.3, 26.85, O],
  ['1222-11-abuela-cerca', 23.7, 25.5, -0.85],
  ['1222-12-abuela-fondo', 23.5, 28.1, -2.3],
  ['1222-13-escritor', 22.7, 26.85, E],
  ['1222-14-escritor-cerca', 23.3, 25.5, 0.85],
  ['1222-15-escritor-fondo', 23.5, 28.1, 2.3],
];

async function aLaFicha(page, alm, nombre) {
  await alm.locator('.alm-bar').getByRole('button', { name: 'Directorio' }).click();
  await alm
    .locator('.alm-dir__item')
    .filter({ has: page.getByText(nombre, { exact: true }) })
    .first()
    .click();
  await expect(alm.locator('.alm-card--ficha h4')).toHaveText(nombre, {
    timeout: 30000,
  });
  await settled(page);
}

test('las dos habitaciones del fondo del ala, montadas, y se llega andando', async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), '360 y 390');
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await alAlmacen(page, mockAlmacen());
  // Andando: desde la entrada hasta el final del pasillo 4, que ahora llega a las dos nuevas
  await page.evaluate(() => window.__almacen3d.place(23.5, 17.1, 0));
  await settled(page);
  await page.evaluate(() => window.__almacen3d.go('pasillo4'));
  await settled(page);
  await shot(page, info, '1222-09-final-del-pasillo');
  for (const [name, x, y, yaw] of VISTAS) {
    await page.evaluate(([x, y, yaw]) => window.__almacen3d.place(x, y, yaw), [x, y, yaw]);
    await settled(page);
    await page.waitForTimeout(250);
    await shot(page, info, name);
  }
  expect(errors).toEqual([]);
});

test('el directorio y las fichas: al doble y sin rebajas', async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), '360 y 390');
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const { alm } = await alAlmacen(page, mockAlmacen({ tickets: 300 }));
  await alm.locator('.alm-bar').getByRole('button', { name: 'Directorio' }).click();
  for (const seccion of ['El rincón de la abuela', 'Estudio del escritor']) await expect(alm.locator('.alm-dir__seccion', { hasText: seccion })).toHaveCount(1);
  await alm.locator('.alm-bar').getByRole('button', { name: 'Directorio' }).click();
  const ficha = alm.locator('.alm-card--ficha');
  for (const [nombre, precio, captura] of [
    ['Costurero', '40 Libocoins', '1222-20-ficha-costurero'],
    ['Mecedora de rejilla', '80 Libocoins', '1222-21-ficha-mecedora'],
    ['Radio de válvulas', '80 Libocoins', '1222-22-ficha-radio'],
    ['Reloj de cuco', '40 Libocoins', '1222-23-ficha-cuco'],
    ['Secreter de persiana', '80 Libocoins', '1222-24-ficha-secreter'],
    ['Lámpara de banquero', '40 Libocoins', '1222-25-ficha-lampara'],
    ['Corcho de ideas', '40 Libocoins', '1222-26-ficha-corcho'],
  ]) {
    await aLaFicha(page, alm, nombre);
    await expect(ficha).toContainText(precio);
    await expect(ficha).toContainText('De habitación especial · nunca se rebaja');
    await shot(page, info, captura);
    await alm.locator('.alm-card__back').click();
  }
  expect(errors).toEqual([]);
});

test('vídeo: el paseo hasta el fondo y por delante de cada habitación', async ({ browser }, info) => {
  test.skip(!process.env.ALMACEN_VIDEO || !/^chromium-390x844$/.test(info.project.name), 'solo con ALMACEN_VIDEO=1');
  test.setTimeout(400000);
  const { copyFileSync, mkdirSync } = await import('node:fs');
  const { join } = await import('node:path');
  const bruto = join('qa-report', 'almacen', 'bruto-1222');
  const dir = join('qa-report', 'almacen', 'video-1222');
  mkdirSync(dir, { recursive: true });
  // [nombre, desde, hasta, su mueble estrella]: por el pasillo 4 hasta las dos nuevas; luego, despacio por delante de cada una
  const PASEOS = [
    ['pasillo', [23.5, 18.4, 0], [23.5, 24.6, 0], null],
    ['abuela', [24.4, 25.3, -1.0], [24.0, 28.1, -2.25], 'Mecedora de rejilla'],
    ['escritor', [22.6, 25.3, 1.0], [23.0, 28.1, 2.25], 'Secreter de persiana'],
  ];
  for (const [nombre, de, a, estrella] of PASEOS) {
    const context = await browser.newContext({ ...info.project.use, recordVideo: { dir: bruto, size: { width: 390, height: 844 } } });
    const page = await context.newPage();
    const { alm } = await alAlmacen(page, mockAlmacen({ tickets: 300 }), ANA, { reduced: false });
    await page.evaluate(([x, y, yaw]) => window.__almacen3d.place(x, y, yaw), de);
    await settled(page);
    await page.waitForTimeout(700);
    const pasos = 150;
    for (let i = 1; i <= pasos; i += 1) {
      const t = i / pasos;
      const k = t * t * (3 - 2 * t);
      await page.evaluate(([x, y, yaw]) => window.__almacen3d.place(x, y, yaw), [de[0] + (a[0] - de[0]) * k, de[1] + (a[1] - de[1]) * k, de[2] + (a[2] - de[2]) * k]);
      await page.waitForTimeout(33);
    }
    await page.waitForTimeout(900);
    if (estrella) {
      await aLaFicha(page, alm, estrella);
      await page.waitForTimeout(2600);
    }
    const video = page.video();
    await context.close();
    copyFileSync(await video.path(), join(dir, `1222-${nombre}.webm`));
  }
});
