// 1.223 · Buscar portada y la foto de la portada (Francisco, 7-12-2026; maqueta aprobada, qa-report/portadas-propuesta/), con
// Supabase, Google Books y Open Library simulados: un libro sin portada la busca y eliges una (de su edición o de otra); si no
// hay ninguna, se le hace una foto, se encuadra y se sube a tu carpeta del almacén (la que deja de usarse se borra); y la búsqueda
// semanal pone sola la de su edición y lo avisa. Capturas en qa-report/v1223-portadas/; con PORTADAS_VIDEO=1, vídeos.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const DIR = join('qa-report', 'v1223-portadas');
const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const ISBN = '9788433920423';
const SALA = { v: 1, pared: 'yeso', suelo: 'tablas', items: [{ uid: 1, id: 'sillon', tono: 1, x: 4, y: 6, rot: 2 }, { uid: 2, id: 'estanteria', x: 2, y: 0, rot: 0, tono: 0 }] };
const FOTO = join('e2e-community', 'fixtures', 'portada-foto.jpg');
const libro = (id, title, extra) => ({ id, title, author: 'Irene Solano', status: 'reading', pageCount: 312, currentPage: 96, cover: '', isbn: ISBN, addedAt: '2026-11-01T10:00:00.000Z', synopsis: '', categories: ['Novela'], quotes: [], ...extra });

/** Una portada inventada, de un color por id (SVG, con CORS como las de verdad). */
const portadaSvg = (color, texto) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600" fill="${color}"/><rect x="24" y="24" width="352" height="552" fill="none" stroke="#f4e6c8" stroke-width="6"/><text x="200" y="300" fill="#f4e6c8" font-family="Georgia,serif" font-size="40" text-anchor="middle">${texto}</text></svg>`;
const COLORES = { A: ['#2f6f7a', 'Su edición'], B: ['#c0563b', 'Bolsillo'], C: ['#1b2340', 'Tide'], 42: ['#5b7a3c', 'La suya'] };
const item = (title, isbn, img, extra = {}) => ({ volumeInfo: { title, authors: ['Irene Solano'], industryIdentifiers: [{ type: 'ISBN_13', identifier: isbn }], imageLinks: { thumbnail: `http://books.google.com/books/content?id=${img}&zoom=1` }, ...extra } });

async function preparar(page, { libros, hay = true, semanal = false, cuenta = true }) {
  const datos = { version: 8, books: libros, settings: { sound: false, sfx: false, onboardingDone: true, currentBookId: libros[0].id }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana de prueba', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
  mock.db.libraries.push({ user_id: ANA.id, data: datos, updated_at: new Date().toISOString(), version: 5 });
  await page.addInitScript(
    ([d, s]) => {
      localStorage.setItem('bookshelf:signs-hint-done', 'true');
      if (s) localStorage.setItem('bookshelf:portadas-semanal-pruebas', '400');
      if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
    },
    [datos, semanal],
  );
  if (cuenta) await mock.attach(page, ANA);
  const pedidas = [];
  // Google Books y Open Library, simulados (después de attach: estas rutas mandan)
  await page.route('https://www.googleapis.com/books/v1/volumes**', (route) => {
    const u = route.request().url();
    pedidas.push(u);
    const q = decodeURIComponent(new URL(u).searchParams.get('q') ?? '');
    const items = !hay ? [] : q.startsWith('isbn:') ? [item('Las horas de la marea', ISBN, 'A')] : [item('Las horas de la marea', ISBN, 'A'), item('Las horas de la marea', '9780000000002', 'B', { publisher: 'Bolsillo', publishedDate: '2027' }), item('Las horas de la marea', '9780000000003', 'C', { language: 'en', publishedDate: '2026' })];
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items }) });
  });
  await page.route('https://openlibrary.org/**', (route) => {
    const u = route.request().url();
    pedidas.push(u);
    if (u.includes('/isbn/')) return semanal ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ covers: [42] }) }) : route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ docs: [] }) });
  });
  await page.route(/books\.google\.com\/books\/content|covers\.openlibrary\.org\/b\/id\//, (route) => {
    const u = route.request().url();
    const id = /id=(\w+)/.exec(u)?.[1] ?? /\/id\/(\d+)-/.exec(u)?.[1];
    const [color, texto] = COLORES[id] ?? ['#777', '?'];
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: portadaSvg(color, texto) });
  });
  return { mock, pedidas };
}

async function alPiso(page) {
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
}

async function aLaFicha(page) {
  await page.getByRole('button', { name: 'Ver tu estantería' }).click();
  await page.waitForTimeout(900);
  await page.mouse.click(215, 430);
  await page.getByRole('button', { name: 'Abrir ficha' }).click();
  await expect(page.locator('.lit-ficha')).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(400);
}

const guardado = (page, id = 'l1') => page.evaluate((i) => JSON.parse(localStorage.getItem('bookshelf:v1')).books.find((b) => b.id === i), id);
const foto = (page, info, nombre) => page.screenshot({ path: join(DIR, `${info.project.name.replace('chromium-', '')}-${nombre}.png`) });

test.beforeAll(() => mkdirSync(DIR, { recursive: true }));

test('buscar portada: aparecen la de su edición y las de otras, y eliges una', async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), '360 y 390');
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await preparar(page, { libros: [libro('l1', 'Las horas de la marea')] });
  await alPiso(page);
  await aLaFicha(page);
  const boton = page.locator('.lit-cab__portada .por-boton');
  await expect(boton).toHaveText('Buscar portada');
  await foto(page, info, '1-ficha-sin-portada');
  await boton.click();
  const hoja = page.getByRole('dialog', { name: 'Portada' });
  const ops = hoja.getByRole('radio');
  await expect(ops).toHaveCount(3);
  await expect(ops.nth(0)).toHaveAttribute('aria-checked', 'true');
  await expect(ops.nth(0)).toContainText('Tu edición');
  await expect(ops.nth(1)).toContainText('Otra edición');
  await expect(ops.nth(1)).toContainText('Bolsillo, 2027');
  await expect(ops.nth(2)).toContainText('en inglés, 2026');
  await expect(hoja.getByRole('button', { name: 'Hacer foto' })).toBeVisible();
  await page.waitForTimeout(400);
  await foto(page, info, '2-elegir');
  await ops.nth(1).click();
  await hoja.getByRole('button', { name: 'Usar esta portada' }).click();
  await expect(hoja).toHaveCount(0);
  await expect(page.locator('.lit-cab__portada img')).toHaveAttribute('src', /id=B/);
  await expect(page.locator('.lit-cab__portada .por-etiqueta')).toHaveText('Otra edición');
  await expect(page.getByText('Portada guardada')).toBeVisible();
  await foto(page, info, '3-elegida');
  await expect.poll(() => guardado(page)).toMatchObject({ cover: expect.stringContaining('id=B'), coverOrigen: 'otra', coverRuta: null });
  // Con portada, desde «Más acciones» se puede cambiar
  await page.getByRole('button', { name: 'Más acciones' }).click();
  await expect(page.locator('.lit-menu').getByRole('button', { name: 'Cambiar portada' })).toBeVisible();
  expect(errores).toEqual([]);
});

test('sin portada en ningún sitio: foto, encuadre y a tu carpeta; al cambiarla, la vieja se borra', async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), '360 y 390');
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const { mock } = await preparar(page, { libros: [libro('l1', 'Las horas de la marea')], hay: false });
  await alPiso(page);
  await aLaFicha(page);
  await page.locator('.lit-cab__portada .por-boton').click();
  const hoja = page.getByRole('dialog', { name: 'Portada' });
  await expect(hoja).toContainText('Todavía no hay portada de Las horas de la marea ni en Google Books ni en Open Library');
  await expect(hoja).toContainText('la seguiremos buscando sola una vez a la semana');
  await foto(page, info, '4-sin-resultados');
  await expect(hoja.locator('input[data-portada-camara]')).toHaveAttribute('capture', 'environment');
  await hoja.locator('input[data-portada-galeria]').setInputFiles(FOTO);
  const recorte = page.getByRole('dialog', { name: 'Encuadra la portada' });
  await expect(recorte.locator('.por-encuadre__marco')).toBeVisible();
  await page.waitForTimeout(300);
  // Se encoge desde la esquina de abajo a la derecha y se mueve un poco: sigue siendo 2:3
  const se = await recorte.locator('.por-encuadre__esquina--se').boundingBox();
  await page.mouse.move(se.x + 22, se.y + 22);
  await page.mouse.down();
  await page.mouse.move(se.x + 2, se.y + 2, { steps: 6 });
  await page.mouse.up();
  const m = await recorte.locator('.por-encuadre__marco').boundingBox();
  expect(m.width / m.height).toBeCloseTo(2 / 3, 1);
  await foto(page, info, '5-encuadre');
  await recorte.getByRole('button', { name: 'Usar esta foto' }).click();
  await expect(recorte).toHaveCount(0, { timeout: 10000 });
  await expect(page.locator('.lit-cab__portada .por-etiqueta')).toHaveText('Tu foto');
  await expect(page.locator('.lit-cab__portada img')).toHaveAttribute('src', /\/storage\/v1\/object\/public\/portadas\/11111111-1111-4111-8111-111111111111\/l1-/);
  const fotos = Object.entries(mock.db.storage);
  expect(fotos).toHaveLength(1);
  expect(fotos[0][1].tipo).toBe('image/webp');
  expect(fotos[0][1].datos.length).toBeLessThan(256 * 1024);
  await expect.poll(() => guardado(page)).toMatchObject({ coverOrigen: 'foto' });
  const primera = await guardado(page);
  expect(primera).toMatchObject({ coverOrigen: 'foto', coverRuta: expect.stringMatching(/^11111111-1111-4111-8111-111111111111\/l1-.*\.webp$/) });
  await page.waitForTimeout(500);
  await foto(page, info, '6-con-foto');
  // Otra foto: la vieja se borra del almacén
  await page.getByRole('button', { name: 'Más acciones' }).click();
  await page.locator('.lit-menu').getByRole('button', { name: 'Cambiar portada' }).click();
  await page.getByRole('dialog', { name: 'Portada' }).locator('input[data-portada-galeria]').setInputFiles(FOTO);
  // Girar cuatro veces la deja como estaba, y el marco sigue siendo 2:3
  for (let i = 0; i < 4; i += 1) await page.getByRole('dialog', { name: 'Encuadra la portada' }).getByRole('button', { name: 'Girar la foto' }).click();
  const g = await page.getByRole('dialog', { name: 'Encuadra la portada' }).locator('.por-encuadre__marco').boundingBox();
  expect(g.width / g.height).toBeCloseTo(2 / 3, 1);
  await page.getByRole('dialog', { name: 'Encuadra la portada' }).getByRole('button', { name: 'Usar esta foto' }).click();
  await expect(page.getByRole('dialog', { name: 'Encuadra la portada' })).toHaveCount(0, { timeout: 10000 });
  await expect.poll(async () => (await guardado(page)).coverRuta).not.toBe(primera.coverRuta);
  await expect.poll(() => Object.keys(mock.db.storage)).toEqual([`portadas/${(await guardado(page)).coverRuta}`]);
  // En la estantería, con su foto
  await page.locator('.lit-ficha').getByRole('button', { name: 'Volver' }).click();
  await page.waitForTimeout(1500);
  await expect(page.locator('.plab-pick__note')).toContainText('Tu foto de la portada');
  await foto(page, info, '7-estanteria-con-foto');
  expect(errores).toEqual([]);
});

test('la búsqueda semanal pone sola la portada de su edición y lo avisa', async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), '360 y 390');
  const { pedidas } = await preparar(page, { libros: [libro('l1', 'Las horas de la marea'), libro('l2', 'Con foto', { cover: 'https://covers.openlibrary.org/b/id/A-L.jpg', coverOrigen: 'foto' })], semanal: true });
  await alPiso(page);
  await expect(page.getByText('Ya tiene portada: Las horas de la marea')).toBeVisible({ timeout: 15000 });
  await foto(page, info, '8-aviso-semanal');
  // La de su edición (mismo ISBN), sea de Open Library o de Google Books
  await expect.poll(() => guardado(page)).toMatchObject({ cover: expect.stringMatching(/b\/id\/42-L\.jpg|content\?id=A&/), coverOrigen: 'edicion' });
  expect(await guardado(page, 'l2')).toMatchObject({ coverOrigen: 'foto' });
  // Solo por ISBN, y no vuelve a buscar el mismo día
  expect(pedidas.every((u) => u.includes(ISBN))).toBe(true);
  const antes = pedidas.length;
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1500);
  expect(pedidas.length).toBe(antes);
});

test('vídeo: de «Buscar portada» a la foto en la estantería', async ({ browser }, info) => {
  test.skip(!process.env.PORTADAS_VIDEO || !/^chromium-390x844$/.test(info.project.name), 'solo con PORTADAS_VIDEO=1');
  test.setTimeout(240000);
  const { copyFileSync } = await import('node:fs');
  for (const [nombre, hay] of [
    ['elegir', true],
    ['foto', false],
  ]) {
    const context = await browser.newContext({ ...info.project.use, recordVideo: { dir: join(DIR, 'bruto'), size: { width: 390, height: 844 } } });
    const page = await context.newPage();
    await preparar(page, { libros: [libro('l1', 'Las horas de la marea')], hay });
    await alPiso(page);
    await aLaFicha(page);
    await page.waitForTimeout(900);
    await page.locator('.lit-cab__portada .por-boton').click();
    const hoja = page.getByRole('dialog', { name: 'Portada' });
    await page.waitForTimeout(1800);
    if (hay) {
      await hoja.getByRole('radio').nth(1).click();
      await page.waitForTimeout(900);
      await hoja.getByRole('radio').nth(0).click();
      await page.waitForTimeout(900);
      await hoja.getByRole('button', { name: 'Usar esta portada' }).click();
    } else {
      await hoja.locator('input[data-portada-galeria]').setInputFiles(FOTO);
      const recorte = page.getByRole('dialog', { name: 'Encuadra la portada' });
      await page.waitForTimeout(1200);
      const se = await recorte.locator('.por-encuadre__esquina--se').boundingBox();
      await page.mouse.move(se.x + 22, se.y + 22);
      await page.mouse.down();
      await page.mouse.move(se.x - 8, se.y - 8, { steps: 25 });
      await page.mouse.up();
      const mm = await recorte.locator('.por-encuadre__marco').boundingBox();
      await page.mouse.move(mm.x + mm.width / 2, mm.y + mm.height / 2);
      await page.mouse.down();
      await page.mouse.move(mm.x + mm.width / 2 + 6, mm.y + mm.height / 2 + 4, { steps: 20 });
      await page.mouse.up();
      await page.waitForTimeout(800);
      await recorte.getByRole('button', { name: 'Usar esta foto' }).click();
    }
    await page.waitForTimeout(2200);
    await page.locator('.lit-ficha').getByRole('button', { name: 'Volver' }).click();
    await page.waitForTimeout(2500);
    const video = page.video();
    await context.close();
    copyFileSync(await video.path(), join(DIR, `1223-${nombre}.webm`));
  }
});
