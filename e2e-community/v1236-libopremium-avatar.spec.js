// 1.236 · LiboPremium, fase 1, bloque 5 (Francisco, 8-12-2026, «Sí, el bloque 5»): los avatares y marcos de LiboPremium+, solo de
// aspecto. «Tu identidad de socio» en la ficha de + y en tu perfil de la Comunidad: un retrato de gala (de sus dibujos) en lugar del
// busto y uno de los cuatro marcos; los demás lo ven mientras tengas +, y al dejarlo se guarda. Supabase simulado
// (`db.socio_aspecto`, `db.socio_planes`); no sustituye a la prueba en un móvil físico. Capturas y vídeos en qa-report/v1236/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const BRUNO = { id: '22222222-2222-4222-8222-222222222222' };
const CARLA = { id: '33333333-3333-4333-8333-333333333333' };
const W1 = { id: '55555555-5555-4555-8555-555555555555', kind: 'local', title: 'Circe', author: 'Madeline Miller' };
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const PJ = (o) => ({ piel: 1, pelo: 'melena', colorPelo: 1, jersey: 0, pantalon: 0, gafas: false, complemento: 'ninguno', ...o });
const dir = (info) => join('qa-report', 'v1236', info.project.name);
const shot = async (page, info, n) => {
  mkdirSync(dir(info), { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), `${n}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${n}`).toBe(true);
};
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const ficha = (page) => page.locator('.prem-modal');

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

function semilla({ plan = 'plus', aspecto = {} } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.works.push(W1);
  mock.db.profiles.push(
    { user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true },
    { user_id: BRUNO.id, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true },
    { user_id: CARLA.id, alias: 'Carla', avatar_id: 'gato-lector', community_enabled: true },
  );
  mock.db.follows.push({ follower: ANA.id, followed: BRUNO.id }, { follower: ANA.id, followed: CARLA.id });
  mock.db.public_reviews.push({
    id: '70000000-0000-4000-8000-000000000001',
    work_id: W1.id,
    user_id: BRUNO.id,
    rating_quarters: 16,
    body: 'Una historia que me ha acompañado durante días.',
    has_spoilers: false,
    status: 'published',
    published_at: new Date().toISOString(),
  });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push(
    { user_id: ANA.id, layout: starterRoom(), personaje: PJ({ jersey: 2 }) },
    { user_id: BRUNO.id, personaje: PJ({ piel: 3, pelo: 'rizos', colorPelo: 4, jersey: 1, gafas: true }) },
    { user_id: CARLA.id, personaje: PJ({ piel: 0, pelo: 'largo', colorPelo: 3, jersey: 3 }) },
  );
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.comunidadPersonajes = true;
  mock.db.socio_probador = true;
  mock.db.socio_plan = plan;
  // Bruno tiene + con Olmo y el marco de sakura; Carla lo eligió pero ya no tiene +: se le ve el busto
  mock.db.socio_planes = { [BRUNO.id]: 'plus', [CARLA.id]: null };
  mock.db.socio_aspecto = { [BRUNO.id]: { retrato: 'olmo', marco: 'sakura' }, [CARLA.id]: { retrato: 'libo-rey', marco: 'noche' }, ...aspecto };
  return mock;
}

test('en la ficha de LiboPremium+: elegir el retrato de gala y el marco, verlo antes y guardarlo', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'LiboPremium', exact: true }).click();
  await expect(ficha(page)).toBeVisible();

  // En la pestaña de LiboPremium no está; en la de +, sí
  await expect(ficha(page).getByRole('heading', { name: 'Tu identidad de socio' })).toHaveCount(0);
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  const zona = ficha(page).locator('.prem-aspecto');
  await zona.scrollIntoViewIfNeeded();
  await expect(zona.getByRole('radiogroup', { name: 'Retrato de socio' }).getByRole('radio')).toHaveCount(13);
  await expect(zona.getByRole('radiogroup', { name: 'Marco de socio' }).getByRole('radio')).toHaveCount(9);
  const vista = zona.locator('.prem-pasaporte .reader-avatar');
  await expect(vista).toHaveAttribute('data-retrato', 'personaje', { timeout: 10000 });
  await expect(zona.getByRole('button', { name: 'Guardar cambios de socio' })).toBeDisabled();
  await shot(page, info, '01-tu-identidad-de-socio');

  // Libo de rey con estrellas: se ve antes de guardar
  await zona.getByRole('radio', { name: 'Libo de rey' }).click();
  await zona.getByRole('radio', { name: 'Noche estrellada' }).click();
  await expect(vista).toHaveAttribute('data-gala', 'libo-rey');
  await expect(vista).toHaveAttribute('data-marco', 'noche');
  expect(mock.db.socio_aspecto[ANA.id]).toBeUndefined();
  await zona.scrollIntoViewIfNeeded();
  await shot(page, info, '02-libo-de-rey-noche-estrellada');
  await zona.getByRole('button', { name: 'Guardar cambios de socio' }).click();
  await expect(zona.getByRole('status')).toHaveText(/Guardado/);
  expect(mock.db.socio_aspecto[ANA.id]).toEqual({ retrato: 'libo-rey', marco: 'noche' });

  // Los cuatro retratos y los cuatro marcos, de cerca
  for (const [r, m, n] of [
    ['La detective', 'Bosque élfico', '03-bruja-bosque'],
    ['El guerrero de la luz', 'Dragón dorado', '04-dragoncito-dragon'],
    ['La elfa de las trenzas', 'Santuario kitsune', '05-zorro-kitsune'],
    ['La elfa lectora', 'Grimorio arcano', '05b-hechicera-grimorio'],
    ['Don Celestino de gala', 'Caballero de fantasía', '05c-celestino-caballero'],
  ]) {
    await zona.getByRole('radio', { name: r }).click();
    await zona.getByRole('radio', { name: m }).click();
    await zona.scrollIntoViewIfNeeded();
    await shot(page, info, n);
  }
  expect(errores).toEqual([]);
});

test('en la Comunidad: los demás ven tu avatar de socio y, desde tu perfil, se cambia', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla({ aspecto: { [ANA.id]: { retrato: 'elfa', marco: 'grimorio' } } });
  await mock.attach(page, ANA);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('v1236-nav')) return;
    sessionStorage.setItem('v1236-nav', '1');
    history.replaceState({ bookshelf: { loc: { view: 'room', panel: { type: 'social', tab: 'lectores' } }, depth: 0, parent: null } }, '');
  });
  await page.goto('/');
  const tabs = page.getByRole('tablist', { name: 'Secciones de la comunidad' });
  await expect(tabs).toBeVisible({ timeout: 20000 });
  await tabs.getByRole('tab', { name: 'Lectores' }).click();

  // Bruno (con +): Olmo con sakura; Carla (sin +): su busto, sin marco; tú: la elfa con el grimorio
  const retrato = (nombre) =>
    page
      .getByRole('button', { name: `Ver el perfil de ${nombre}` })
      .first()
      .locator('.reader-avatar');
  await expect(retrato('Bruno')).toHaveAttribute('data-gala', 'olmo', { timeout: 10000 });
  await expect(retrato('Bruno')).toHaveAttribute('data-marco', 'sakura');
  await expect(retrato('Carla')).toHaveAttribute('data-retrato', 'personaje');
  await expect(retrato('Carla')).not.toHaveAttribute('data-marco', /.+/);
  const tuyo = page.getByRole('button', { name: 'Tu perfil', exact: true }).locator('.reader-avatar');
  await expect(tuyo).toHaveAttribute('data-gala', 'elfa');
  await expect(tuyo).toHaveAttribute('data-marco', 'grimorio');
  await shot(page, info, '06-lectores-con-marcos');

  // Tu perfil (1.239: la hoja «Tu perfil», pestaña «De socio»): cambias el marco y se ve al momento, también en el emblema
  await page.getByRole('button', { name: 'Tu perfil', exact: true }).click();
  const hoja = page.getByRole('dialog', { name: /Tu perfil/ });
  await hoja.getByRole('tab', { name: 'De socio' }).click();
  const zona = hoja.locator('.perfil-estante');
  await expect(zona.getByRole('radio', { name: 'La amiga del dragoncito' })).toHaveAttribute('aria-checked', 'true', { timeout: 10000 });
  await zona.getByRole('radio', { name: 'Taller de alquimia' }).click();
  await hoja.getByRole('button', { name: 'Guardar' }).click();
  await expect(hoja.locator('.perfil-pie__nota')).toHaveText(/Guardado/);
  expect(mock.db.socio_aspecto[ANA.id]).toEqual({ retrato: 'elfa', marco: 'alquimia' });
  await expect(page.locator('.perfil-emblema .reader-avatar')).toHaveAttribute('data-marco', 'alquimia', { timeout: 10000 });
  await shot(page, info, '07-tu-perfil');
  await zona.scrollIntoViewIfNeeded();
  await shot(page, info, '08-tu-perfil-avatar-de-socio');
  expect(errores).toEqual([]);
});

test('sin LiboPremium+, tu perfil no tiene «De socio» y se te ve el busto', async ({ page }) => {
  const mock = semilla({ plan: 'premium', aspecto: { [ANA.id]: { retrato: 'elfa', marco: 'grimorio' } } });
  await mock.attach(page, ANA);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('v1236-nav')) return;
    sessionStorage.setItem('v1236-nav', '1');
    history.replaceState({ bookshelf: { loc: { view: 'room', panel: { type: 'social', tab: 'lectores' } }, depth: 0, parent: null } }, '');
  });
  await page.goto('/');
  await expect(page.getByRole('tablist', { name: 'Secciones de la comunidad' })).toBeVisible({ timeout: 20000 });
  const tuyo = page.getByRole('button', { name: 'Tu perfil', exact: true }).locator('.reader-avatar');
  await expect(tuyo).toHaveAttribute('data-retrato', 'personaje', { timeout: 10000 });
  await expect(tuyo).not.toHaveAttribute('data-marco', /.+/);
  await page.getByRole('button', { name: 'Tu perfil', exact: true }).click();
  const hoja = page.getByRole('dialog', { name: /Tu perfil/ });
  await expect(hoja.getByRole('tab', { name: 'Ropa' })).toBeVisible({ timeout: 10000 });
  await expect(hoja.getByRole('tab', { name: 'De socio' })).toHaveCount(0);
  await expect(page.locator('.perfil-emblema .reader-avatar')).not.toHaveAttribute('data-marco', /.+/);
});

// 1.237 (Francisco, 9-12-2026: «Los avatares y marcos no se ven para la otra persona correctamente»): lo sabido de los demás ya no
// se guarda para toda la sesión. Si Bruno cambia de retrato y de marco, Ana lo ve al volver a abrir la Comunidad (y al volver a la
// app tras un rato fuera), sin cerrar la app.
test('si otro cambia su avatar de socio, se ve el nuevo al volver a abrir la Comunidad', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('v1237-nav')) return;
    sessionStorage.setItem('v1237-nav', '1');
    history.replaceState({ bookshelf: { loc: { view: 'room', panel: { type: 'social', tab: 'lectores' } }, depth: 0, parent: null } }, '');
  });
  await page.goto('/');
  const tabs = page.getByRole('tablist', { name: 'Secciones de la comunidad' });
  await expect(tabs).toBeVisible({ timeout: 20000 });
  await tabs.getByRole('tab', { name: 'Lectores' }).click();
  const bruno = page.getByRole('button', { name: 'Ver el perfil de Bruno' }).first().locator('.reader-avatar');
  await expect(bruno).toHaveAttribute('data-marco', 'sakura', { timeout: 10000 });
  await expect(bruno).toHaveAttribute('data-gala', 'olmo');

  // Bruno, en su móvil, se pone el zorro con el santuario kitsune
  mock.db.socio_aspecto[BRUNO.id] = { retrato: 'zorro', marco: 'kitsune' };
  // Ana cierra la Comunidad y la vuelve a abrir, sin salir de la app
  await page.getByRole('button', { name: /Cerrar/ }).first().click();
  await expect(tabs).toHaveCount(0);
  await page.getByRole('button', { name: 'Menú de accesos' }).click({ timeout: 30000 });
  await page.getByRole('button', { name: /^Amigos/ }).click();
  await expect(tabs).toBeVisible({ timeout: 20000 });
  await tabs.getByRole('tab', { name: 'Lectores' }).click();
  await expect(bruno).toHaveAttribute('data-marco', 'kitsune', { timeout: 10000 });
  await expect(bruno).toHaveAttribute('data-gala', 'zorro');
  await shot(page, info, '09-bruno-cambia-y-se-ve');

  // Y vuelve a cambiar mientras Ana está fuera de la app un rato: al volver, el nuevo
  mock.db.socio_aspecto[BRUNO.id] = { retrato: 'druida', marco: 'bosque' };
  await page.evaluate(() => {
    const real = Date.now;
    let estado = 'hidden';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => estado });
    document.dispatchEvent(new Event('visibilitychange'));
    Date.now = () => real() + 60000;
    estado = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(bruno).toHaveAttribute('data-marco', 'bosque', { timeout: 10000 });
  await expect(bruno).toHaveAttribute('data-gala', 'druida');
});
