// 1.184 · La primera vez en tu piso (docs/qa/app-intuitiva.md §6; Francisco, 1-12-2026, «Sí, así» a la maqueta de
// qa-report/primera-vez/). Una cuenta recién creada: su habitación de estreno trae el escritorio con el ordenador y el tablón;
// Libo la enseña en cuatro sitios (el libro de la mesa, el ordenador, la estantería con la cámara y «Al edificio»); después,
// «Arrastra para mirar alrededor» hasta que miras; y en la estantería, «Son libros de ejemplo» con «Empezar con los míos» (quita
// solo los de ejemplo y sus lecturas) y «Dejarlos por ahora». Supabase simulado, nunca una cuenta real. Capturas y vídeos en
// qa-report/v1184-primera-vez/. Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1184-primera-vez');

test.use({ video: 'on' });

/** Una cuenta nueva: perfil y puerta en el edificio, sin piso guardado ni biblioteca en la nube. */
function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  return mock;
}
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const biblioteca = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1') ?? '{}'));

/** La tarjeta de Libo y su hueco, si señala algo. */
const tarjeta = (page) =>
  page.evaluate(() => {
    const t = document.querySelector('.libo-tarjeta');
    const r = t.getBoundingClientRect();
    const h = document.querySelector('.libo-guia__hueco')?.getBoundingClientRect() ?? null;
    return {
      titulo: t.querySelector('h2, h3, strong')?.textContent ?? '',
      texto: t.textContent,
      dentro: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
      hueco: h && { x: h.x, y: h.y, w: h.width, h: h.height },
      velo: Boolean(document.querySelector('.libo-guia__velo')),
    };
  });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

/** A la balda de arriba (tras recargar, la app puede volver a ella o al sillón). */
async function aLaBalda(page) {
  const balda = page.getByRole('button', { name: 'Ver tu estantería' });
  if (await balda.isVisible()) await balda.click();
  await expect(page.locator('.plab-bar > .lt-volver').first()).toContainText('Volver al sillón');
}

/** Recarga dejando la pista y el aviso como estaban en la página. */
async function recargar(page) {
  await page.evaluate(() => sessionStorage.setItem('pv-keep', JSON.stringify(Object.fromEntries(['bookshelf:pista-mirar', 'bookshelf:ejemplos-dejados'].map((k) => [k, localStorage.getItem(k)])))));
  await page.reload();
}

async function entrar(page, mock, { libo = false } = {}) {
  await mock.attach(page, ANA);
  // El simulador da por vistos a Libo, la pista y el aviso (para que no tapen las demás pruebas); aquí, la primera vez de verdad
  // (el simulador vuelve a marcarlos en cada carga: al recargar, se deja lo que había antes, con `recargar`)
  await page.addInitScript((conLibo) => {
    const keep = JSON.parse(sessionStorage.getItem('pv-keep') ?? 'null');
    if (!keep && conLibo) localStorage.removeItem('bookshelf:libo');
    for (const k of ['bookshelf:pista-mirar', 'bookshelf:ejemplos-dejados']) {
      if (keep?.[k]) localStorage.setItem(k, keep[k]);
      else localStorage.removeItem(k);
    }
  }, libo);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
}

test('la primera vez: el escritorio de estreno, Libo enseña la habitación y luego «Arrastra para mirar alrededor»', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await entrar(page, mock, { libo: true });

  // El piso de estreno se guarda con su escritorio (sin copia en el inventario: es esencial desde la 1.89)
  await expect.poll(() => mock.db.pisos.find((p) => p.user_id === ANA.id)?.layout?.items?.some((i) => i.id === 'escritorio') ?? false).toBe(true);
  const items = mock.db.pisos.find((p) => p.user_id === ANA.id).layout.items.map((i) => i.id);
  expect(items).toEqual(expect.arrayContaining(['sillon', 'mesa-baja', 'estanteria', 'escritorio']));

  await expect(page.locator('.libo-tarjeta[data-paso="hola"]')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.libo-tarjeta')).toContainText('Son cuatro sitios');
  // Mientras Libo habla, la pista espera
  await expect(page.locator('.pv-pista')).toHaveCount(0);
  await page.waitForTimeout(400);
  await shot(page, info, '1-hola');
  await page.getByRole('button', { name: 'Enséñame' }).click();

  const escena = await page.locator('.plab-stage').boundingBox();
  const barra = await page.locator('.plab-controls').boundingBox();
  const enLaEscena = (h) => h && h.y >= escena.y - 8 && h.y + h.h <= barra.y + 4 && h.w > 20 && h.h > 20;

  // 1 · El libro, en la mesa: se señala en la escena, no en el botón
  await expect(page.locator('.libo-tarjeta[data-paso="libro"]')).toBeVisible();
  await page.waitForTimeout(600);
  let t = await tarjeta(page);
  expect(t.texto).toContain('Tu libro, en la mesa');
  expect(t.texto).toMatch(/Circe es de ejemplo/);
  expect(t.dentro).toBe(true);
  expect(enLaEscena(t.hueco)).toBe(true);
  await shot(page, info, '2-libro');
  await page.locator('.libo-tarjeta .libo-btn--principal').click();

  // 2 · El ordenador y el tablón, en el escritorio de enfrente
  await expect(page.locator('.libo-tarjeta[data-paso="ordenador"]')).toBeVisible();
  await page.waitForTimeout(600);
  t = await tarjeta(page);
  expect(t.texto).toContain('El ordenador y tu tablón');
  expect(t.dentro).toBe(true);
  expect(enLaEscena(t.hueco)).toBe(true);
  await shot(page, info, '3-ordenador');
  await page.locator('.libo-tarjeta .libo-btn--principal').click();

  // 3 · La estantería: la cámara va a ella, sin velo ni hueco, y la tarjeta abajo
  await expect(page.locator('.libo-tarjeta[data-paso="estanteria"]')).toBeVisible();
  await page.waitForTimeout(1400);
  t = await tarjeta(page);
  expect(t.texto).toContain('Tu estantería');
  expect(t.texto).toMatch(/de ejemplo/);
  expect(t.hueco).toBeNull();
  expect(t.velo).toBe(false);
  expect(t.dentro).toBe(true);
  await shot(page, info, '4-estanteria');
  await page.locator('.libo-tarjeta .libo-btn--principal').click();

  // 4 · Al edificio: el botón de arriba (y la cámara ha vuelto al sillón)
  await expect(page.locator('.libo-tarjeta[data-paso="puerta"]')).toBeVisible();
  await page.waitForTimeout(900);
  t = await tarjeta(page);
  expect(t.texto).toContain('Al edificio');
  const boton = await page.locator('.plab-bar > .lt-volver').first().boundingBox();
  expect(Math.abs(t.hueco.x + 6 - boton.x)).toBeLessThan(2);
  await shot(page, info, '5-puerta');
  await page.locator('.libo-tarjeta .libo-btn--principal').click();
  await expect(page.locator('.libo-guia')).toHaveCount(0);

  // Después, la pista: no recibe toques y se va al mirar alrededor (y no vuelve)
  const pista = page.locator('.pv-pista');
  await expect(pista).toBeVisible();
  await expect(pista).toContainText('Arrastra para mirar alrededor');
  await expect(pista).toContainText('Toca el suelo para ir andando');
  expect(await pista.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  await page.waitForTimeout(500);
  await shot(page, info, '6-arrastra');
  const x0 = escena.x + escena.width * 0.3;
  const y0 = escena.y + escena.height * 0.3;
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let k = 1; k <= 12; k += 1) await page.mouse.move(x0 + k * 18, y0, { steps: 2 });
  await page.mouse.up();
  await expect(pista).toHaveCount(0, { timeout: 3000 });
  expect(await page.evaluate(() => localStorage.getItem('bookshelf:pista-mirar'))).toBe('1');
  await page.waitForTimeout(400);
  await shot(page, info, '7-tras-mirar');
  await recargar(page);
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
  await expect(page.locator('.pv-pista')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('los libros de ejemplo: el aviso en la estantería y «Empezar con los míos» quita solo los de ejemplo', async ({ page }, info) => {
  test.setTimeout(90000);
  const mock = seed();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await entrar(page, mock);
  const antes = await biblioteca(page);
  const ejemplos = antes.books.filter((b) => b.source === 'sample').length;
  expect(ejemplos).toBe(14);
  expect(antes.progress.readingLog.length).toBeGreaterThan(0);

  await aLaBalda(page);
  const aviso = page.locator('.pv-aviso');
  await expect(aviso).toBeVisible();
  await expect(aviso).toContainText('Son libros de ejemplo');
  // Dentro de la pantalla y debajo de «Volver al sillón»
  const a = await aviso.boundingBox();
  const volver = await page.locator('.plab-bar > .lt-volver').first().boundingBox();
  expect(a.y).toBeGreaterThan(volver.y + volver.height);
  expect(a.x).toBeGreaterThanOrEqual(0);
  expect(a.x + a.width).toBeLessThanOrEqual(page.viewportSize().width);
  for (const b of await aviso.getByRole('button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(900);
  await shot(page, info, '8-aviso');

  // La hoja: cuántos y cuáles; Escape (y «Seguir con los de ejemplo») la cierran sin tocar nada
  await aviso.getByRole('button', { name: 'Empezar con los míos' }).click();
  const hoja = page.getByRole('dialog', { name: 'Empezar con tus libros' });
  await expect(hoja).toBeVisible();
  await expect(hoja).toContainText('Quito los 14 libros de ejemplo');
  await expect(hoja).toContainText('Lo que hayas hecho tú no se toca');
  await expect(hoja.getByRole('heading', { name: 'Empezar con tus libros' })).toBeFocused();
  await page.waitForTimeout(400);
  await shot(page, info, '9-hoja');
  await page.keyboard.press('Escape');
  await expect(hoja).toHaveCount(0);
  await expect(aviso).toBeVisible();
  await aviso.getByRole('button', { name: 'Empezar con los míos' }).click();
  await hoja.getByRole('button', { name: 'Seguir con los de ejemplo' }).click();
  await expect(hoja).toHaveCount(0);
  expect((await biblioteca(page)).books.filter((b) => b.source === 'sample').length).toBe(14);

  // Un libro tuyo y una lectura tuya, para ver que no se tocan
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('bookshelf:v1'));
    s.books.push({ id: 'mio-1', title: 'Mi libro', author: 'Ana', status: 'want', source: 'manual', pageCount: 200, quotes: [], addedAt: '2026-11-30T10:00:00.000Z' });
    s.progress.readingLog.push({ id: 'r-mio', bookId: 'mio-1', date: '2026-11-30', pages: 12 });
    localStorage.setItem('bookshelf:v1', JSON.stringify(s));
  });
  await recargar(page);
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await aLaBalda(page);

  // «Añadir mi primer libro»: fuera los 14 y sus lecturas; lo tuyo sigue; y se abre la ficha para añadir
  await page.locator('.pv-aviso').getByRole('button', { name: 'Empezar con los míos' }).click();
  await hoja.getByRole('button', { name: /Añadir mi primer libro/ }).click();
  await expect(page.getByRole('heading', { name: 'Añadir un libro' })).toBeVisible();
  // Se guarda un momento después
  await expect.poll(async () => (await biblioteca(page)).books.map((b) => b.id)).toEqual(['mio-1']);
  const despues = await biblioteca(page);
  expect(despues.books.map((b) => b.id)).toEqual(['mio-1']);
  expect(despues.progress.readingLog.map((e) => e.bookId)).toEqual(['mio-1']);
  expect(despues.settings.currentBookId ?? null).toBeNull();
  await page.waitForTimeout(400);
  await shot(page, info, '10-anadir');
  // Al volver, la estantería ya no avisa
  await page.getByRole('button', { name: 'Cerrar' }).first().click();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible();
  await expect(page.locator('.pv-aviso')).toHaveCount(0);
  await page.waitForTimeout(600);
  await shot(page, info, '11-sin-ejemplos');
  expect(errores).toEqual([]);
});

test('«Dejarlos por ahora» esconde el aviso en el dispositivo; «Traer mi biblioteca» lleva a Goodreads', async ({ page }, info) => {
  test.setTimeout(90000);
  const mock = seed();
  await entrar(page, mock);
  await aLaBalda(page);
  await page.locator('.pv-aviso').getByRole('button', { name: 'Dejarlos por ahora' }).click();
  await expect(page.locator('.pv-aviso')).toHaveCount(0);
  await recargar(page);
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(600);
  await expect(page.locator('.pv-aviso')).toHaveCount(0);
  expect((await biblioteca(page)).books.filter((b) => b.source === 'sample').length).toBe(14);

  // Otra vez la primera vez: «Traer mi biblioteca»
  await page.evaluate(() => localStorage.removeItem('bookshelf:ejemplos-dejados'));
  await recargar(page);
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await aLaBalda(page);
  await page.locator('.pv-aviso').getByRole('button', { name: 'Empezar con los míos' }).click();
  await page.getByRole('dialog', { name: 'Empezar con tus libros' }).getByRole('button', { name: /Traer mi biblioteca/ }).click();
  await expect(page.getByRole('heading', { name: 'Traer mis libros de Goodreads' })).toBeVisible();
  await expect.poll(async () => (await biblioteca(page)).books.filter((b) => b.source === 'sample').length).toBe(0);
  await page.waitForTimeout(400);
  await shot(page, info, '12-traer');
});
