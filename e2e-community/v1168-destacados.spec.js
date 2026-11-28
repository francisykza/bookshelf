// 1.168 · El buscador de gente (docs/qa/comunidad-amigos.md, bloque 3; Francisco, 28-11-2026: «añadas un buscador de gente con
// reseñas más valoradas o nivel de cafeterías que te salgan»). En Lectores, bajo el buscador, «Descubre lectores»: por los «me
// gusta» de sus reseñas en 30 días o por el nivel de su café, con «Seguir» y, si ya le sigues, «Visitar piso»; y el «me gusta»
// nuevo en cada reseña pública (uno por persona, nunca en la tuya). Supabase simulado, nunca una cuenta real: Ana sigue a Bruno y a
// Carla; Dani, Elena y Fede no los sigue. Reseñas: Dani (5 «me gusta»), Bruno (2), Elena (1) y Carla (0). Cafés: Elena nivel 5,
// Dani 3 y Bruno 2. Las reglas de verdad, en src/features/social/__tests__/lectoresDestacados.rls.test.js. Capturas y vídeos en
// qa-report/v1168-destacados/. Emulación: no equivale a un iPhone real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';
import { ANA, SALA } from './v190-apoyo';

const DIR = join('qa-report', 'v1168-destacados');
const uid = (h) => `${h.repeat(8)}-${h.repeat(4)}-4${h.repeat(3)}-8${h.repeat(3)}-${h.repeat(12)}`;
const BRUNO = uid('b');
const CARLA = uid('c');
const DANI = uid('d');
const ELENA = uid('e');
const FEDE = uid('f');
const OTROS = ['a', '2', '3', '4', '5'].map(uid); // (Ana es la de los unos)
const R = { bruno: uid('7'), carla: uid('8'), dani: uid('9'), elena: uid('6'), ana: uid('0') };

const BIBLIOTECA = {
  version: 8,
  books: [{ id: 'dracula', title: 'Drácula', author: 'Bram Stoker', status: 'reading', pageCount: 300, currentPage: 120, addedAt: '2026-10-01T10:00:00.000Z', finishedAt: null, quotes: [] }],
  settings: { sound: false, sfx: false, onboardingDone: true },
  progress: { readingLog: [], pomodoros: [], claimed: {} },
};

function seed({ migracion = true } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  const perfil = (user_id, alias, avatar_id) => mock.db.profiles.push({ user_id, alias, avatar_id, community_enabled: true });
  perfil(ANA.id, 'Ana lectora', 'gato-lector');
  perfil(BRUNO, 'Bruno', 'lector-farol');
  perfil(CARLA, 'Carla', 'gato-lector');
  perfil(DANI, 'Dani', 'lector-farol');
  perfil(ELENA, 'Elena', 'gato-lector');
  perfil(FEDE, 'Fede', 'lector-farol');
  OTROS.forEach((id, i) => perfil(id, `Lector ${i + 1}`, 'gato-lector'));
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-ana', puerta: '2B' });
  mock.db.edificio_vecinos.push({ user_id: DANI, edificio: 'edificio-dani', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
  mock.db.pisos.push({ user_id: DANI, layout: SALA });
  mock.db.libraries.push({ user_id: ANA.id, data: BIBLIOTECA, updated_at: new Date().toISOString(), version: 5 });
  const sigue = (follower, followed) => mock.db.follows.push({ follower, followed, created_at: '2026-11-20T10:00:00.000Z' });
  sigue(ANA.id, BRUNO);
  sigue(BRUNO, ANA.id);
  sigue(ANA.id, CARLA);
  const obra = (id, title, author) => mock.db.works.push({ id, kind: 'local', title, author });
  obra('11111111-1111-4111-8111-111111111111', 'Circe', 'Madeline Miller');
  obra('22222222-2222-4222-8222-222222222222', 'Rebeca', 'Daphne du Maurier');
  obra('33333333-3333-4333-8333-333333333333', 'Kindred', 'Octavia E. Butler');
  obra('44444444-4444-4444-8444-444444444444', 'Drácula', 'Bram Stoker');
  obra('55555555-5555-4555-8555-555555555555', 'El nombre del viento', 'Patrick Rothfuss');
  const hace = (h) => new Date(Date.now() - h * 3600000).toISOString();
  const resena = (id, user_id, work_id, body, h) => mock.db.public_reviews.push({ id, work_id, user_id, rating_quarters: 16, body, has_spoilers: false, status: 'published', published_at: hace(h) });
  resena(R.bruno, BRUNO, '11111111-1111-4111-8111-111111111111', 'Una diosa que por fin cuenta su historia. La releería mañana.', 2);
  resena(R.carla, CARLA, '22222222-2222-4222-8222-222222222222', 'Manderley me ha perseguido toda la semana.', 5);
  resena(R.dani, DANI, '33333333-3333-4333-8333-333333333333', 'Breve, dura y necesaria.', 30);
  resena(R.elena, ELENA, '44444444-4444-4444-8444-444444444444', 'Mejor de noche y con vela.', 40);
  resena(R.ana, ANA.id, '55555555-5555-4555-8555-555555555555', 'La releo cada invierno.', 50);
  if (migracion) {
    const like = (review_id, user_id, h = 3) => ({ review_id, user_id, created_at: hace(h) });
    mock.db.megusta = {
      likes: [...OTROS.map((u) => like(R.dani, u)), like(R.bruno, OTROS[0]), like(R.bruno, OTROS[1]), like(R.elena, OTROS[2]), like(R.ana, BRUNO)],
      cafes: [
        { user_id: ELENA, nombre: 'Tinta y Canela', nivel: 5, reputacion: 9200 },
        { user_id: DANI, nombre: 'El Rincón del Faro', nivel: 3, reputacion: 3100 },
        { user_id: BRUNO, nombre: 'Taza y Lomo', nivel: 2, reputacion: 1400 },
      ],
    };
  }
  return mock;
}

async function lectores(page, mock) {
  await page.addInitScript((datos) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(datos));
  }, BIBLIOTECA);
  await mock.attach(page, ANA);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('v1168-nav')) return;
    sessionStorage.setItem('v1168-nav', '1');
    history.replaceState({ bookshelf: { loc: { view: 'room', panel: { type: 'social', tab: 'lectores' } }, depth: 0, parent: null } }, '');
  });
  await page.goto('/');
  await expect(page.getByRole('tab', { name: 'Lectores' })).toHaveAttribute('aria-selected', 'true', { timeout: 30000 });
}

const shot = async (page, info, nombre) => {
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.waitForTimeout(350);
  await page.screenshot({ path: join(DIR, info.project.name, `${nombre}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${nombre}`).toBe(true);
};
const tira = (page) => page.getByRole('region', { name: 'Lectores destacados' });
const nombres = (page) => tira(page).locator('.destacado__nombre');
const subir = (loc) => loc.evaluate((n) => n.scrollIntoView({ block: 'start' }));

test.use({ video: 'on' });

test.beforeEach(({}, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
});

test('Descubre lectores: las reseñas más valoradas y los mejores cafés, con «Seguir» y «Visitar piso»', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await lectores(page, mock);
  await expect(tira(page)).toBeVisible();
  await expect(tira(page).getByRole('heading')).toHaveText('Descubre lectores');
  // Por «me gusta» de 30 días: Dani 5, Bruno 2, Elena 1 (Carla no tiene; Ana, nunca ella misma)
  await expect(nombres(page)).toHaveText(['Dani', 'Bruno', 'Elena']);
  const primera = tira(page).locator('.destacado').first();
  await expect(primera).toContainText('5 me gusta · «Kindred»');
  // A Bruno ya le sigue: «Visitar piso»; a Dani y Elena, «Seguir»
  await expect(tira(page).getByRole('button', { name: 'Visitar el piso de Bruno' })).toBeVisible();
  await expect(tira(page).getByRole('button', { name: 'Seguir a Dani' })).toBeVisible();
  // Cabe a 360 px: la tira se desliza de lado y nada se sale de la pantalla; 44 px para el dedo
  const geo = await tira(page).evaluate((s) => ({
    ancho: s.getBoundingClientRect().right <= innerWidth + 1,
    botones: [...s.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.offsetHeight),
  }));
  expect(geo.ancho).toBe(true);
  for (const alto of geo.botones) expect(alto).toBeGreaterThanOrEqual(44);
  await shot(page, info, '1-resenas-mas-valoradas');

  // Seguir a Dani desde la tira: su botón pasa a «Visitar piso» y Dani sale en «A quienes sigues»
  await tira(page).getByRole('button', { name: 'Seguir a Dani' }).click();
  await expect(tira(page).getByRole('status')).toHaveText('Sigues a Dani. Si te sigue, ya sois amigos.');
  await expect(tira(page).getByRole('button', { name: 'Visitar el piso de Dani' })).toBeVisible();
  expect(mock.db.follows.some((f) => f.follower === ANA.id && f.followed === DANI)).toBe(true);
  await expect(page.getByRole('region', { name: 'Lectores que sigo' }).getByRole('button', { name: 'Ver el perfil de Dani' })).toBeVisible();
  await shot(page, info, '2-seguir-desde-la-tira');

  // Mejores cafés: por nivel (Elena 5, Dani 3, Bruno 2), con el nombre del café
  await tira(page).getByRole('button', { name: 'Mejores cafés' }).click();
  await expect(tira(page).getByRole('button', { name: 'Mejores cafés' })).toHaveAttribute('aria-pressed', 'true');
  await expect(nombres(page)).toHaveText(['Elena', 'Dani', 'Bruno']);
  await expect(tira(page).locator('.destacado').first()).toContainText('Tinta y Canela · nivel 5');
  await shot(page, info, '3-mejores-cafes');

  // Visitar el piso de Dani (ya le sigue): se abre su piso, y volver lleva a Lectores
  await tira(page).getByRole('button', { name: 'Visitar el piso de Dani' }).click();
  await expect(page.getByRole('button', { name: /Volver/ }).first()).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1200);
  await shot(page, info, '4-visita-desde-la-tira');
  await page.getByRole('button', { name: /Volver/ }).first().click();
  await expect(page.getByRole('tab', { name: 'Lectores' })).toHaveAttribute('aria-selected', 'true', { timeout: 30000 });

  // Al buscar, la tira se aparta (salen los resultados) y vuelve al borrar
  const buscar = page.getByRole('searchbox', { name: 'Buscar lectoras y lectores' });
  await buscar.fill('Fede');
  await expect(page.getByRole('region', { name: 'Resultados de la búsqueda' })).toContainText('Fede');
  await expect(tira(page)).toBeHidden();
  await page.getByRole('button', { name: 'Limpiar la búsqueda' }).click();
  await expect(tira(page)).toBeVisible();
  expect(errores).toEqual([]);
});

test('el «me gusta» de una reseña: uno por persona, se quita, y se piden juntos', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed();
  await lectores(page, mock);
  const comparten = page.getByRole('region', { name: 'Lo que comparten' });
  const bruno = comparten.getByRole('article', { name: /Opinión de Bruno/ });
  const carla = comparten.getByRole('article', { name: /Opinión de Carla/ });
  const mgBruno = bruno.getByRole('button', { name: /Me gusta la reseña de Bruno/ });
  await expect(mgBruno).toHaveAccessibleName('Me gusta la reseña de Bruno · 2 me gusta');
  await expect(mgBruno).toHaveAttribute('aria-pressed', 'false');
  await expect(carla.getByRole('button', { name: /Me gusta la reseña de Carla/ })).toHaveAccessibleName('Me gusta la reseña de Carla · 0 me gusta');
  // Las dos reseñas, en una sola llamada
  expect(mock.db.megusta.llamadas.filter((l) => l.rpc === 'resenas_megusta')).toHaveLength(1);
  await subir(comparten);
  await shot(page, info, '5-me-gusta-sin-dar');

  await mgBruno.click();
  await expect(mgBruno).toHaveAttribute('aria-pressed', 'true');
  await expect(mgBruno).toHaveAccessibleName('Me gusta la reseña de Bruno · 3 me gusta');
  expect(mock.db.megusta.likes.filter((l) => l.review_id === R.bruno && l.user_id === ANA.id)).toHaveLength(1);
  await shot(page, info, '6-me-gusta-dado');

  // La ficha de la reseña sabe que ya le has dado (el mismo estado)
  await bruno.getByRole('button', { name: 'Leer reseña' }).click();
  const ficha = page.locator('.review-card').filter({ hasText: 'Una diosa' });
  await expect(ficha.getByRole('button', { name: /Me gusta la reseña de Bruno/ })).toHaveAttribute('aria-pressed', 'true');
  await shot(page, info, '7-ficha-de-la-resena');
  // Quitarlo desde la ficha
  await ficha.getByRole('button', { name: /Me gusta la reseña de Bruno/ }).click();
  await expect(ficha.getByRole('button', { name: /Me gusta la reseña de Bruno/ })).toHaveAccessibleName('Me gusta la reseña de Bruno · 2 me gusta');
  expect(mock.db.megusta.likes.some((l) => l.review_id === R.bruno && l.user_id === ANA.id)).toBe(false);
});

test('en el perfil de alguien de la tira, sus reseñas con su «me gusta» (y si la retira, no se da)', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed();
  await lectores(page, mock);
  await tira(page).getByRole('button', { name: 'Ver el perfil de Dani' }).click();
  const mg = page.getByRole('button', { name: /Me gusta la reseña de Dani/ }).first();
  await expect(mg).toBeVisible({ timeout: 30000 });
  await expect(mg).toHaveAccessibleName('Me gusta la reseña de Dani · 5 me gusta');
  await mg.evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await shot(page, info, '8-perfil-de-dani');
  // Si Dani la retira mientras la miras, el «me gusta» no se da: vuelve como estaba y lo explica
  mock.db.public_reviews.find((r) => r.id === R.dani).status = 'withdrawn';
  await mg.click();
  await expect(page.getByRole('status').filter({ hasText: 'Esta reseña ya no está disponible.' })).toBeVisible();
  await expect(mg).toHaveAccessibleName('Me gusta la reseña de Dani · 5 me gusta');
  await expect(mg).toHaveAttribute('aria-pressed', 'false');
  await shot(page, info, '9-resena-retirada');
});

test('sin la migración, ni tira ni «me gusta»: Lectores sigue como antes', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed({ migracion: false });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await lectores(page, mock);
  const comparten = page.getByRole('region', { name: 'Lo que comparten' });
  await expect(comparten.getByRole('article', { name: /Opinión de Bruno/ })).toBeVisible();
  await page.waitForTimeout(800);
  await expect(tira(page)).toHaveCount(0);
  await expect(page.locator('.me-gusta')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Lectores que sigo' }).getByRole('button', { name: 'Ver el perfil de Bruno' })).toBeVisible();
  await shot(page, info, '10-sin-migracion');
  expect(errores).toEqual([]);
});
