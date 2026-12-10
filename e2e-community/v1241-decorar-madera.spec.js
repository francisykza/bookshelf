// 1.241 · Decorar, «Modo Catálogo de Madera» (Francisco, 10-12-2026, con maqueta en qa-report/v1241/maqueta.jpeg): «← Volver»,
// «Obras · usados/máximo» y el ojo arriba; el carril de caoba con Deshacer, la cuadrícula y «En el piso»; la barra del mueble
// elegido encima del cajón; el cajón de madera con las pestañas de archivador, las categorías en iconos (la elegida, en píldora con
// su nombre), «Objetos | Pintura» en Paredes y Suelos, y la balda de tarjetas con «×N»; el aviso se va a los 3 s. Sin tocar la
// lógica de colocar ni guardar. Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 5, y: 2, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 5, y: 5, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 7, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
  // Colgado en la pared que comparte con la galería: desde la galería no tiene que verse
  { uid: 6, id: 'cuadro', pared: 'der', a: 6, tono: 0 },
  // Una miniatura especial en tu cuarto: «A la galería» la lleva allí
  { uid: 7, id: 'libo-bruma-miniatura', x: 9, y: 8, rot: 0, tono: 0 },
];
const COPIAS = { sillon: 1, estanteria: 1, escritorio: 1, ventana: 1, cuadro: 1, limonero: 1, 'mesa-baja': 1, 'vitrina-miniaturas': 1, 'libo-bruma-miniatura': 1, 'libreria-miniatura': 1, 'bar-sotano-miniatura': 1 };
const GOOGLE = 'https://books.google.com/books/content?id=prueba1205&printsec=frontcover&img=1&zoom=1&fife=w600-h900';
const PORTADA = readFileSync('public/icons/libotown-512.png');

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', tam: 12, items: JSON.parse(JSON.stringify(ITEMS)), salas: { terraza: [{ uid: 20, id: 'limonero', x: 0, y: 2, rot: 0, tono: 0 }], galeria: [] } } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0, obras: 3, reformas: 2 } };
  mock.db.piso_inventario = { [ANA.id]: { ...COPIAS } };
  // Con la casa hecha esperarían los regalos de la hucha (1.218) y de las obras (1.219), con el aviso de Libo encima: tienen sus pruebas
  mock.db.sinParedes = true;
  mock.db.sinRegalosObra = true;
  const series = { libreria: 6, bar: 6, libo: 6 };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, series, piezas: 18 } };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const dir = (info) => join('qa-report', 'v1241', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript((cover) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) {
      const libro = { id: 'acosf', title: 'A Court of Silver Flames', author: 'Sarah J. Maas', status: 'reading', pageCount: 750, currentPage: 200, cover, addedAt: '2026-11-20T10:00:00.000Z', quotes: [] };
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books: [libro], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
    }
  }, GOOGLE);
});

const piso = (page) => page.evaluate(() => window.__edificioPiso.room.items.map((i) => i.id));
const sinCortes = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.ep--madera .ep-item span, .ep--madera .ep-shelf__nombre, .ep--madera .ep-mbtn__txt, .ep--madera .ep-seg__btn, .ep--madera .plab-casa .lt-chip')]
      .filter((e) => e.getClientRects().length && getComputedStyle(e).display !== 'none')
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => e.textContent),
  );

test('Decorar, el catálogo de madera: arriba, el carril, la barra del mueble, el cajón y el ojo', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.route('https://books.google.com/**', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: PORTADA }));
  await page.route('**/api/portada?**', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: PORTADA }));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Decorar', exact: true }).click();
  await expect(page.locator('.ep-canvas--3d canvas')).toHaveCount(1, { timeout: 15000 });
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, { timeout: 30000 });

  // Arriba: «← Volver» (al sillón, para el lector de pantalla), las obras con lo usado y el ojo
  const volver = page.getByRole('button', { name: 'Volver al sillón' });
  await expect(volver).toHaveText('Volver');
  await expect(page.locator('.ep-obras-pill')).toHaveText('Obras · 7/60');
  await expect(page.getByRole('button', { name: 'Esconder la interfaz' })).toBeVisible();
  // Sin el cartel fijo: la pista sale y se va sola a los 3 s
  const aviso = page.locator('.ep--madera .ep-status');
  await expect(aviso).toHaveText('Arrastra algo de la balda o toca un mueble.');
  await expect(aviso).toHaveCSS('opacity', '1');
  await page.waitForTimeout(1200);
  await shot(page, info, '01-decorar');
  await expect(aviso).toHaveCSS('opacity', '0', { timeout: 4000 });
  // Las categorías: cuadrados iguales con su dibujo, todos dentro de la fila; el nombre de la elegida, debajo (1.242)
  const todasDentro = () =>
    page.evaluate(() => {
      const fila = document.querySelector('.ep--madera .ep-cats').getBoundingClientRect();
      return [...document.querySelectorAll('.ep--madera .ep-chip')].filter((c) => c.getClientRects().length).every((c) => {
        const r = c.getBoundingClientRect();
        return r.left >= fila.left - 0.5 && r.right <= fila.right + 0.5 && r.height >= 44;
      });
    });
  expect(await todasDentro()).toBe(true);
  await expect(page.locator('.ep-shelf__nombre')).toHaveText('Esenciales');
  // Deshacer, apagado hasta que cambies algo
  const deshacer = page.getByRole('button', { name: 'Deshacer' });
  await expect(deshacer).toBeDisabled();

  // De la balda al cuarto, y Deshacer lo devuelve
  await page.locator('.ep-chip[data-cat="salon"]').click();
  await expect(page.locator('.ep-shelf__nombre')).toHaveText('Salón');
  expect(await todasDentro()).toBe(true);
  const tarjeta = page.locator('.ep-item[data-id="libreria-miniatura"]');
  await expect(tarjeta.locator('.ep-item__count')).toHaveText('×1');
  await page.waitForTimeout(400);
  await shot(page, info, '02-la-balda');
  expect(await sinCortes(page)).toEqual([]);
  await tarjeta.click();
  await expect.poll(() => piso(page)).toContain('libreria-miniatura');
  await expect(page.locator('.ep-obras-pill')).toHaveText('Obras · 8/60');
  await expect(tarjeta.locator('.ep-item__count')).toHaveText('×0');
  // Con el mueble elegido, la barra de encima del cajón: Girar, Guardar y «Listo» en verde (Color, si tiene colores)
  const barra = page.getByRole('group', { name: 'Mueble elegido' });
  await expect(barra.getByRole('button', { name: 'Girar' })).toBeVisible();
  await expect(barra.getByRole('button', { name: 'Guardar' })).toBeVisible();
  await expect(barra.getByRole('button', { name: 'Listo' })).toBeVisible();
  await page.waitForTimeout(900);
  await shot(page, info, '03-el-mueble-elegido');
  expect(await sinCortes(page)).toEqual([]);
  // En una sola fila, encima del cajón
  const filas = await barra.locator('.ep-mbtn:visible').evaluateAll((bs) => new Set(bs.map((b) => Math.round(b.getBoundingClientRect().top))).size);
  expect(filas).toBe(1);
  const cajon = await page.locator('.ep-shelf').boundingBox();
  const b = await barra.boundingBox();
  expect(b.y + b.height).toBeLessThanOrEqual(cajon.y);
  await expect(deshacer).toBeEnabled();
  await deshacer.click();
  await expect.poll(() => piso(page)).not.toContain('libreria-miniatura');
  await expect(page.locator('.ep-obras-pill')).toHaveText('Obras · 7/60');
  await expect(tarjeta.locator('.ep-item__count')).toHaveText('×1');
  await expect(deshacer).toBeDisabled();
  await expect(barra).toBeHidden();

  // Guardar un mueble y deshacerlo: vuelve a su sitio
  await page.evaluate(() => window.__edificioPiso.selectItem(2));
  await barra.getByRole('button', { name: 'Guardar' }).click();
  await expect.poll(() => piso(page)).not.toContain('mesa-baja');
  await deshacer.click();
  await expect.poll(() => page.evaluate(() => window.__edificioPiso.room.items.find((i) => i.uid === 2))).toMatchObject({ id: 'mesa-baja', x: 5, y: 5 });

  // Paredes: «Objetos | Pintura» en la misma fila; pintar y deshacer
  await page.getByRole('button', { name: 'Paredes', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Objetos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.ep-item[data-id="cuadro"]')).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, info, '04-paredes-objetos');
  await page.getByRole('button', { name: 'Pintura', exact: true }).click();
  await page.locator('.ep-swatch[data-pared="salvia"]').click();
  await expect.poll(() => page.evaluate(() => window.__edificioPiso.room.pared)).toBe('salvia');
  await page.waitForTimeout(1500);
  await shot(page, info, '05-paredes-pintura');
  expect(await sinCortes(page)).toEqual([]);
  await deshacer.click();
  await expect.poll(() => page.evaluate(() => window.__edificioPiso.room.pared)).toBe('yeso');
  // Suelos: sin alfombras, se abre en «Pintura»
  await page.getByRole('button', { name: 'Suelos', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pintura', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('group', { name: 'Suelo', exact: true })).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, info, '06-suelos');

  // El carril: «En el piso» y la cuadrícula
  const enPiso = page.getByRole('button', { name: 'En el piso' });
  await enPiso.click();
  await expect(enPiso).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.ep-inroom__item')).toHaveCount(7);
  await expect(page.locator('.ep-shelf__title')).toHaveText('En el piso (7)');
  const rejilla = page.getByRole('button', { name: 'Cuadrícula' });
  await rejilla.click();
  await expect(rejilla).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(1200);
  await shot(page, info, '07-en-el-piso-y-cuadricula');
  // Otra vez «En el piso»: vuelve a la categoría de antes
  await enPiso.click();
  await expect(page.locator('.ep-chip[data-cat="suelos"]')).toHaveAttribute('aria-pressed', 'true');

  // El ojo: solo queda él (semitransparente); Escape y el Atrás del móvil lo devuelven todo, sin salir de Decorar
  await page.evaluate(() => window.__edificioPiso.selectItem(2));
  await page.getByRole('button', { name: 'Esconder la interfaz' }).click();
  const ojo = page.getByRole('button', { name: 'Enseñar la interfaz' });
  await expect(ojo).toHaveCSS('opacity', '0.55');
  await expect(page.locator('.ep-shelf')).toBeHidden();
  await expect(page.locator('.ep-carril')).toBeHidden();
  await expect(page.locator('.ep-obras-pill')).toBeHidden();
  await expect(volver).toBeHidden();
  expect(await page.evaluate(() => window.__edificioPiso.selected)).toBeNull();
  await page.waitForTimeout(1500);
  await shot(page, info, '08-el-ojo');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ep-shelf')).toBeVisible();
  await expect(volver).toBeVisible();
  // Lo que se hace a la vez que el historial se pone al día (useAtras) espera un momento, como una persona
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Esconder la interfaz' }).click();
  await expect(page.locator('.ep-shelf')).toBeHidden();
  await page.waitForTimeout(600);
  await page.goBack();
  await expect(page.locator('.ep-shelf')).toBeVisible();
  await expect(page.locator('.ep-canvas--3d')).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, info, '09-de-vuelta');

  // «← Volver» sale de Decorar, como siempre
  await volver.click();
  await expect(page.locator('.ep--madera')).toHaveCount(0, { timeout: 15000 });
  expect(errores).toEqual([]);
});
