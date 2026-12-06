// 1.213 · La sala de lectura (Francisco, 6-12-2026: «cuando eliges un libro en la biblioteca aunque lo cambies despues al leer no
// cambia y no se puede quitar el timer»):
// - El libro que eliges al sentarte («Sentarme a leer») pasa a ser el de ahora: el reloj, la mesita y «¡Sesión completada!» lo traen.
// - Si cambias de libro sentada (apuntando otro), tu asiento comparte el nuevo.
// - «Quitar el reloj» acaba la sesión sin apuntar nada; en el descanso, «Saltar el descanso».
// Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_AVATAR } from '../src/features/edificio/actor';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const dir = (info) => join('qa-report', 'v1213-sala-libro-reloj', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });

test.use({ video: 'on', serviceWorkers: 'block' });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/chromium-(390x844|360x800)$/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
});

const libro = (id, title, page, updatedAt) => ({ id, title, author: 'Autora de prueba', status: 'reading', pageCount: 552, currentPage: page, addedAt: '2026-11-01T10:00:00.000Z', updatedAt, quotes: [] });

test('el libro que eliges al sentarte es el de ahora, el asiento sigue al libro y el reloj se puede quitar', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.sala_personajes = [{ user_id: ANA.id, personaje: { ...DEFAULT_AVATAR }, companero: null }];
  mock.db.sala = { lomos: [], saludos: [] };
  await mock.attach(page, ANA);
  await page.addInitScript((books) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1'))
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books, settings: { sound: false, sfx: false, onboardingDone: true, currentBookId: 'niebla', focusMinutes: 25 }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
  }, [libro('niebla', 'Donde no haya niebla', 110, '2026-11-10T10:00:00.000Z'), libro('balada', 'La balada de los pájaros', 300, '2026-11-20T10:00:00.000Z')]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await alEdificio(page);
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await portal.getByRole('button', { name: 'Coger la limusina al Gran Hotel' }).click({ timeout: 15000 });
  const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
  await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 15000 });
  await hotel.getByRole('button', { name: /Café-biblioteca/ }).click();
  const sala = hotel.getByRole('region', { name: 'La sala de lectura' });
  await expect(sala).toHaveAttribute('data-ready', 'true', { timeout: 15000 });
  await page.waitForFunction(() => window.__sala3d?.settled());
  await page.clock.install();
  const guardado = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  const asiento = () => (mock.db.reading_presence ?? []).find((r) => r.user_id === ANA.id);

  // Al sentarte eliges «La balada…» (el de ahora era «Donde no haya niebla»): pasa a ser el de ahora
  await sala.locator('.sl3-tag', { hasText: 'Un sillón libre' }).click();
  await page.waitForFunction(() => window.__sala3d.sentadoEn() != null && window.__sala3d.settled());
  const sit = sala.locator('.sl3-sit');
  await sit.locator('.seat-choice__select').selectOption('balada');
  await expect(sit.getByText('Lectura actual · La balada de los pájaros')).toBeVisible();
  await page.waitForTimeout(300);
  await shot(page, info, '01-eliges-otro-libro');
  await sit.getByRole('button', { name: 'Sentarme a leer' }).click();
  await expect(sala.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await expect(sala.locator('.gh-lect__clock em')).toHaveText('La balada de los pájaros');
  await expect.poll(async () => (await guardado()).settings.currentBookId).toBe('balada');
  expect(asiento()).toMatchObject({ share_book: true, book_title: 'La balada de los pájaros' });
  await page.waitForTimeout(300);
  await shot(page, info, '02-lees-el-elegido');

  // Quitar el reloj: la sesión se acaba sin apuntar nada y vuelve a sus 25 minutos
  await expect(sala.getByRole('button', { name: 'Quitar el reloj' })).toBeVisible();
  await page.clock.fastForward('03:00');
  await sala.getByRole('button', { name: 'Quitar el reloj' }).click();
  await expect(sala.locator('.gh-lect__clock strong')).toHaveText('25:00');
  await expect(sala.getByRole('button', { name: 'Pausar' })).toHaveCount(0);
  await expect(sala.getByRole('button', { name: 'Quitar el reloj' })).toHaveCount(0);
  await expect(sala.getByText('Reloj quitado. Cuando quieras, empieza otra sesión.')).toBeVisible();
  await expect(sala.getByRole('group', { name: 'Duración de la sesión' })).toBeVisible();
  expect((await guardado()).progress.readingLog).toEqual([]);
  await page.waitForTimeout(300);
  await shot(page, info, '03-reloj-quitado');

  // Otra sesión entera: «¡Sesión completada!» trae el elegido; si apuntas el otro, tu asiento lo comparte
  await sala.getByRole('button', { name: 'Empezar a leer' }).click();
  await page.clock.fastForward('26:00');
  await expect(sala.getByText('¡Sesión completada!')).toBeVisible();
  await expect(sala.locator('.tray__ask select')).toHaveValue('balada');
  await sala.locator('.tray__ask select').selectOption('niebla');
  await sala.getByRole('spinbutton', { name: 'Página por la que vas' }).or(sala.getByRole('textbox', { name: 'Página por la que vas' })).fill('130');
  await sala.getByRole('button', { name: 'Apuntar' }).click();
  await expect.poll(async () => (await guardado()).settings.currentBookId, { timeout: 8000 }).toBe('niebla');
  await expect.poll(() => asiento()?.book_title, { timeout: 8000 }).toBe('Donde no haya niebla');

  // En el descanso, «Saltar el descanso»
  await sala.getByRole('button', { name: 'Seguir aquí' }).click();
  await expect(sala.locator('.gh-lect__clock')).toContainText('Descanso');
  await page.waitForTimeout(300);
  await shot(page, info, '04-descanso');
  await sala.getByRole('button', { name: 'Saltar el descanso' }).click();
  await expect(sala.locator('.gh-lect__clock')).toContainText('Sesión de lectura');
  await expect(sala.locator('.gh-lect__clock em')).toHaveText('Donde no haya niebla');
  await expect(sala.locator('.gh-lect__clock strong')).toHaveText('25:00');
  await page.waitForTimeout(300);
  await shot(page, info, '05-descanso-saltado');
  expect(errores).toEqual([]);
});
