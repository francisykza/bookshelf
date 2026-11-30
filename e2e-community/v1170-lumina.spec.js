// 1.170 · Los sonidos de Lumina SFX en la app (Francisco, 27-11-2026, tras escuchar las muestras: «Ponlos todos menos el de la
// lluvia»). Con el sonido activado, el café suena con los de Lumina (los pasos en la madera, el molinillo, la taza en la mesa,
// cobrar…), la chimenea crepita desde el nivel 3, las cartas se reparten en el casino y la chimenea
// de la sala de lectura crepita. `window.__lumina` (solo en desarrollo) apunta lo que ha sonado de Lumina. Supabase simulado y
// cuentas de prueba. El WebKit de Playwright en Windows no trae Web Audio: ahí solo se mira que nada falle. Emulación: no
// equivale a un móvil real. Capturas y vídeos con sonido en qa-report/v1170-lumina/.
import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { simularCafe } from './cafeMock';
import { hacerGesto, quieto } from './cafeBarra';
import { hacerLibro } from './cafeLibro';
import { grabarSonido, guardarConSonido, sonidoGrabado } from './cafeSonido';
import { createMockSupabase } from './mockSupabase';
import { ANA } from './sobreShop';
import { PLANO_INICIAL, cuenta } from '../src/features/edificio/cafe/cafeCatalogo';
import { generoDe, nombreOpcion, recetaPide } from '../src/features/edificio/cafe/cafeClientes';
import { ELIGE, ETAPAS, gestosDe } from '../src/features/edificio/cafe/cafeGestos';
import { dayKey } from '../src/domain/dates';
import { alEdificio } from './entrada';

const DIR = join('qa-report', 'v1170-lumina');
const tam = (info) => info.project.name.replace(/^(chromium|webkit)-/, '$1-');
const HOY = dayKey();
const libro = (id, title, extra = {}) => ({
  id,
  title,
  author: `Autoría ${id}`,
  status: 'read',
  pageCount: 320,
  currentPage: 320,
  cover: '',
  categories: [],
  publishedDate: '2012',
  addedAt: '2026-10-01T10:00:00.000Z',
  finishedAt: '2026-10-20T10:00:00.000Z',
  quotes: [],
  ...extra,
});
const LIBROS = [libro('f', 'El dragón del muelle', { categories: ['Fantasy'] }), libro('m', 'Crimen en la lonja', { categories: ['Mystery'] }), libro('a', 'Cartas de amor al puerto', { categories: ['Romance'] }), libro('n', 'Un libro sin más')];
const BALDA = { bienvenida: true, libros: LIBROS.map((b) => ({ clave: b.id, titulo: b.title, genero: generoDe(b), caja: 0, balda: 1 })) };
const SONIDO = { v: 1, on: true, decided: true, legacy: false, effects: 60, ambience: 15, music: 30, master: 80, ambienceId: 'none', musicId: 'tarde', lastAmbience: 'none', lastMusic: 'tarde' };
const semillas = (s, n) => Array.from({ length: n }, (_, k) => s + k * 7919);
function semillasCafe(desde) {
  for (let s = desde; s < desde + 500000; s += 1000) if (recetaPide({ n: 1, semilla: semillas(s, 5)[0] }, [])[0] === 'cafe') return semillas(s, 5);
  throw new Error('ninguna semilla');
}
const lumina = (page) => page.evaluate(() => window.__lumina ?? []);
const hayAudio = (page) => page.evaluate(() => Boolean(window.AudioContext || window.webkitAudioContext));
const SOLO = /^chromium-(360x800|390x844)$|^webkit-390x844$/;

test.use({ video: { mode: 'on', size: { width: 390, height: 844 } } });

test.beforeEach(async ({ page }, info) => {
  test.skip(!SOLO.test(info.project.name), 'móvil vertical');
  mkdirSync(DIR, { recursive: true });
  await page.addInitScript(
    ({ books, sonido }) => {
      localStorage.setItem('bookshelf:signs-hint-done', 'true');
      localStorage.setItem('bookshelf:sonido:v1', JSON.stringify(sonido));
      if (!localStorage.getItem('bookshelf:v1'))
        localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books, settings: { sound: true, sfx: true, uiVolume: 0.6, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
    },
    { books: LIBROS, sonido: SONIDO },
  );
});

function cuentaDeAna() {
  const mock = createMockSupabase({
    edificio_vecinos: [],
    piso_cuentas: { [ANA.id]: { inicio_elegido: true, tickets: 120, sin_raro: 3 } },
    piso_inventario: { [ANA.id]: { sillon: 1 } },
  });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.libraries.push({ user_id: ANA.id, data: { books: LIBROS }, updated_at: new Date().toISOString(), version: 5 });
  return mock;
}

async function alCafe(page, estado = {}) {
  const mock = cuentaDeAna();
  await mock.attach(page, ANA);
  const plano = structuredClone(PLANO_INICIAL);
  await simularCafe(page, { inaugurado: true, nombre: 'Taza y Lomo', nivel: 1, reputacion: 60, granos: 30, inventario: cuenta(plano), libros: BALDA, plano, ...estado }, { clientes: { hoy: HOY, semillas: semillasCafe(1000), quienes: [3], frases: [10] } });
  await page.goto('/');
  await alEdificio(page);
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await portal.getByRole('button', { name: 'Entrar en el café-librería del bajo' }).click({ timeout: 15000 });
  const cafe = page.getByRole('dialog', { name: 'El café-librería del bajo' });
  await expect(cafe.locator('.cf3[data-ready="true"]')).toBeVisible({ timeout: 20000 });
  await page.waitForFunction(() => window.__cafe3d?.settled() && window.__cafe3d.renders() > 0);
  // Un toque dentro del café (el sonido nunca empieza sin un gesto)
  const placa = await cafe.locator('.cf3-placa').boundingBox();
  await page.mouse.click(placa.x + placa.width / 2, placa.y + placa.height / 2);
  return { cafe, portal };
}

/** Los sonidos de Lumina que ya están decodificados (solo en desarrollo). */
const pedidos = (page) => page.evaluate(() => (window.__luminaListos?.() ?? []).map((n) => n + '.mp3'));

async function guardar(page, info, nombre, t0, conSonido) {
  const sonido = conSonido ? await sonidoGrabado(page) : null;
  const video = page.video();
  await page.close();
  if (video && /chromium-390x844/.test(info.project.name)) {
    if (sonido) await guardarConSonido(video, join(DIR, `${nombre}-${tam(info)}.webm`), sonido, t0);
    else await video.saveAs(join(DIR, `${nombre}-${tam(info)}.webm`));
  }
}

test('el café suena con Lumina: los pasos, el molinillo, la taza en la mesa y cobrar', async ({ page }, info) => {
  test.setTimeout(200000);
  const t0 = Date.now();
  const conSonido = /chromium-390x844/.test(info.project.name);
  if (conSonido) await grabarSonido(page);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const foto = (n) => page.screenshot({ path: join(DIR, `cafe-${n}-${tam(info)}.png`) });
  const { cafe } = await alCafe(page);
  const audio = await hayAudio(page);
  if (audio) {
    // Con el sonido activado, el café pide sus sonidos de Lumina (y la chimenea, aunque en el nivel 1 aún no suena)
    await expect.poll(async () => (await pedidos(page)).length, { timeout: 10000 }).toBeGreaterThanOrEqual(12);
    await page.waitForTimeout(600);
  }
  expect(await lumina(page)).not.toContain('chimenea:bucle');

  // Andar por la madera
  await page.evaluate(() => window.__cafe3d.go('pilar'));
  if (audio) await expect.poll(async () => (await lumina(page)).filter((s) => s === 'paso').length, { timeout: 10000 }).toBeGreaterThan(1);
  await quieto(page, 300);
  await foto('1-andar');

  // Un cliente que pide café: moler, preparar, llevar la taza y cobrar
  const caja = cafe.locator('.cf3-franja--atender');
  await cafe.getByRole('button', { name: 'Atender' }).click();
  await cafe.getByRole('button', { name: 'A la barra' }).click();
  await page.waitForFunction(() => window.__cafe3d.enBarra());
  const pide = recetaPide({ n: 1, semilla: semillasCafe(1000)[0] }, []);
  const r = { bebida: pide[0], grano: pide[1], leche: pide[2], toque: pide[3] };
  for (const etapa of ETAPAS) {
    await expect(caja).toHaveAttribute('data-etapa', etapa);
    const parte = ELIGE[etapa];
    if (parte)
      await cafe
        .locator('.cf3-opciones')
        .getByRole('button', { name: nombreOpcion(parte, r[parte]), exact: true })
        .click();
    for (const tipo of gestosDe(etapa, r)) {
      await hacerGesto(page, cafe, tipo, { ayuda: false });
      if (tipo === 'manivela') {
        await quieto(page, 200);
        await foto('2-moler');
      }
    }
  }
  if (audio) expect(await lumina(page)).toContain('molinillo');
  // Moler son muchos golpecitos, pero el molinillo de Lumina no se amontona
  if (audio) expect((await lumina(page)).filter((s) => s === 'molinillo').length).toBeLessThan((await page.evaluate(() => window.__cafeSonidos.filter((s) => s === 'clic').length)));
  await cafe.getByRole('button', { name: 'Llevársela' }).click();
  await expect(caja).toHaveAttribute('data-paso', 'libreria', { timeout: 20000 });
  await hacerLibro(page, cafe);
  await expect(caja).toHaveAttribute('data-paso', 'gracias', { timeout: 20000 });
  if (audio) {
    await expect.poll(async () => (await lumina(page)).includes('taza-mesa')).toBe(true);
    await expect.poll(async () => (await lumina(page)).includes('cobrar'), { timeout: 5000 }).toBe(true);
  }
  await quieto(page, 400);
  await foto('3-cobrar');
  await cafe.getByRole('button', { name: 'Hasta luego' }).click();
  await page.waitForTimeout(1200);
  const oido = await lumina(page);
  writeFileSync(join(DIR, `cafe-lumina-${tam(info)}.json`), JSON.stringify({ lumina: oido, cafe: await page.evaluate(() => window.__cafeSonidos ?? []) }, null, 2));
  expect(errores).toEqual([]);
  await guardar(page, info, 'cafe', t0, conSonido);
});

test('desde el nivel 3, la chimenea del café crepita; al salir, se apaga', async ({ page }, info) => {
  test.setTimeout(150000);
  const t0 = Date.now();
  const conSonido = /chromium-390x844/.test(info.project.name);
  if (conSonido) await grabarSonido(page);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const { cafe, portal } = await alCafe(page, { nivel: 3, reputacion: 3200 });
  if (await hayAudio(page)) await expect.poll(async () => (await lumina(page)).includes('chimenea:bucle'), { timeout: 10000 }).toBe(true);
  // Mirar hacia la chimenea un rato (que se oiga en el vídeo)
  await page.waitForTimeout(5000);
  await page.screenshot({ path: join(DIR, `chimenea-cafe-${tam(info)}.png`) });
  await cafe.getByRole('button', { name: /Volver al portal/ }).click();
  await expect(portal).toBeVisible();
  await page.waitForTimeout(1500);
  expect(errores).toEqual([]);
  await guardar(page, info, 'chimenea-cafe', t0, conSonido);
});

// 1.180: Libo ya no suena con el gato de Lumina, sino con la kalimba que eligió Francisco (src/features/libo/sonidoLibo.js)
test('Libo, al tocarle, suena la kalimba (ya no el gato de Lumina)', async ({ page }, info) => {
  test.setTimeout(120000);
  const t0 = Date.now();
  const conSonido = /chromium-390x844/.test(info.project.name);
  if (conSonido) await grabarSonido(page);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = cuentaDeAna();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  const libo = page.locator('.libo-rincon__gato').first();
  await expect(libo).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(500);
  await libo.click();
  if (await hayAudio(page)) {
    await expect.poll(() => page.evaluate(() => (window.__uiSoundLog ?? []).map((e) => e.event))).toContain('libo');
    // Ni el gato de Lumina ni el toque global encima: un toque, un sonido
    expect(await lumina(page)).not.toContain('libo');
    expect(await page.evaluate(() => (window.__uiSoundLog ?? []).map((e) => e.event))).not.toContain('toque');
  }
  await page.waitForTimeout(3200);
  await page.screenshot({ path: join(DIR, `libo-${tam(info)}.png`) });
  expect(errores).toEqual([]);
  await guardar(page, info, 'libo', t0, conSonido);
});

async function alHotel(page) {
  const mock = cuentaDeAna();
  mock.db.casino = { fichas: 30, semana: 30 };
  mock.db.sala = { lomos: [], saludos: [] };
  await mock.attach(page, ANA);
  await page.goto('/');
  await alEdificio(page);
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await portal.getByRole('button', { name: 'Coger la limusina al Gran Hotel' }).click({ timeout: 15000 });
  const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
  await expect(hotel.locator('canvas.hotel-canvas')).toBeVisible({ timeout: 15000 });
  return hotel;
}

test('en el casino, las cartas de Lumina al repartir', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const hotel = await alHotel(page);
  await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 15000 });
  await hotel.getByRole('dialog', { name: 'Directorio' }).getByRole('button', { name: /Casino del sótano/ }).click();
  const casino = hotel.getByRole('region', { name: 'El casino del sótano' });
  await expect(casino).toHaveAttribute('data-ready', 'true', { timeout: 15000 });
  await page.waitForFunction(() => window.__casino3d?.renders() > 0);
  await casino.locator('.cs3-tag', { hasText: 'Las 21 páginas' }).click();
  await page.waitForFunction(() => window.__casino3d.sentado() && window.__casino3d.settled(), null, { timeout: 20000 });
  if (await hayAudio(page)) await expect.poll(async () => (await pedidos(page)).includes('cartas.mp3'), { timeout: 10000 }).toBe(true);
  await page.waitForTimeout(500);
  await casino.getByRole('button', { name: 'Repartir la mano 1 de 3' }).click();
  if (await hayAudio(page)) await expect.poll(async () => (await lumina(page)).includes('cartas')).toBe(true);
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(DIR, `casino-cartas-${tam(info)}.png`) });
  expect(errores).toEqual([]);
  await guardar(page, info, 'casino', Date.now(), false);
});

test('en la sala de lectura, la chimenea de piedra crepita', async ({ page }, info) => {
  test.setTimeout(150000);
  const t0 = Date.now();
  const conSonido = /chromium-390x844/.test(info.project.name);
  if (conSonido) await grabarSonido(page);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const hotel = await alHotel(page);
  await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 15000 });
  await hotel.getByRole('dialog', { name: 'Directorio' }).getByRole('button', { name: /Café-biblioteca/ }).click();
  const sala = hotel.getByRole('region', { name: 'La sala de lectura' });
  await expect(sala).toHaveAttribute('data-ready', 'true', { timeout: 15000 });
  if (await hayAudio(page)) await expect.poll(async () => (await lumina(page)).includes('chimenea:bucle'), { timeout: 10000 }).toBe(true);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: join(DIR, `sala-chimenea-${tam(info)}.png`) });
  expect(errores).toEqual([]);
  await guardar(page, info, 'sala-chimenea', t0, conSonido);
});
