// 1.180 · Todo lo que se toca suena (Francisco, 30-11-2026: «quiero que todo cuando lo toques suene, incluso si es un sonido
// global para no sobrecargar de tantos sonidos diferentes la app»; eligió «Madera y kalimba»). Lo que ya tenía su sonido suena con
// el suyo; lo demás, con el mismo toque de madera (`toque`); Libo, con la kalimba. Un toque, un solo sonido, y nada antes del
// primer toque. Los efectos vienen encendidos de entrada. `window.__uiSoundLog` (solo en desarrollo) apunta lo que suena.
// Supabase simulado y una cuenta de prueba (ninguna cuenta real). Emulación: no equivale a un Android ni a un iPhone reales; el
// WebKit de Playwright en Windows no trae Web Audio, así que el sonido grabado solo sale de Chromium. Vídeo con sonido.
import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NEIGHBOURS } from '../src/features/edificio/demo.js';
import { grabarSonido, guardarConSonido, sonidoGrabado } from './cafeSonido';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1180-toques');
const tam = (info) => info.project.name.replace(/^(chromium|webkit)-/, '$1-');

test.use({ video: { mode: 'on', size: { width: 390, height: 844 } } });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
  mkdirSync(DIR, { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: NEIGHBOURS.find((n) => n.id === '1a').room() });
  return mock;
}

const sonidos = (page) => page.evaluate(() => (window.__uiSoundLog ?? []).map((e) => e.event));

/** Toca y devuelve lo que ha sonado con ese toque (lo apuntado en el registro de sonidos). */
async function toca(page, objetivo) {
  const antes = (await sonidos(page)).length;
  await objetivo.click();
  await page.waitForTimeout(500);
  return (await sonidos(page)).slice(antes);
}

test('un toque, un sonido: madera en lo que no tenía, el suyo en lo que sí, la kalimba en Libo', async ({ page }, info) => {
  test.setTimeout(120000);
  const t0 = Date.now();
  const conSonido = info.project.name === 'chromium-390x844';
  if (conSonido) await grabarSonido(page);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await seed().attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  const libo = page.getByRole('button', { name: 'Libo, el gato guía' });
  await expect(libo).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(800);

  // 1 · Sin preferencias guardadas, los efectos vienen encendidos (sin música ni ambiente) y nada ha sonado todavía
  const audio = await page.evaluate(() => window.__portAudio());
  expect(audio.prefs).toMatchObject({ on: true, effects: 25, ambienceId: 'none', musicId: 'none' });
  expect(audio.unlocked, 'nada antes del primer toque').toBe(false);
  expect(await sonidos(page), 'nada suena sin un toque').toEqual([]);

  // 2 · El menú ya tenía su sonido: suena el suyo, no la madera encima
  const menu = page.getByRole('button', { name: 'Menú de accesos' });
  expect(await toca(page, menu)).toEqual(['panel-open']);

  // 3 · Una opción del menú sin sonido propio (la luz de la habitación): la madera, una vez
  const luz = page.locator('.port-menu').getByRole('button', { name: /^Ver (de noche|de día|al atardecer)/ }).first();
  await expect(luz).toBeVisible();
  expect(await toca(page, luz)).toEqual(['toque']);
  await expect(page.locator('.port-menu')).toHaveCount(0);
  await page.waitForTimeout(600);

  // 4 · Libo: la kalimba (ni el gato ni la madera encima)
  await expect(libo).toBeVisible();
  // (sin Web Audio, como el WebKit de Playwright en Windows, Libo no puede sonar: entonces nada, tampoco la madera)
  const kalimba = (await page.evaluate(() => Boolean(window.AudioContext || window.webkitAudioContext))) ? ['libo'] : [];
  expect(await toca(page, libo)).toEqual(kalimba);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(DIR, `libo-${tam(info)}.png`) });

  // 5 · La «×» del bocadillo de Libo: un solo sonido (el suyo o la madera)
  const bocadillo = page.getByRole('dialog', { name: 'Libo' });
  await expect(bocadillo).toBeVisible();
  expect(await toca(page, bocadillo.getByRole('button', { name: 'Cerrar' }).first()), 'un toque, un sonido').toHaveLength(1);
  await expect(bocadillo).toHaveCount(0);
  await page.waitForTimeout(400);

  // 6 · Herramientas del piso: cada toque, un solo sonido
  const balda = page.locator('.plab-tools .plab-tool').first();
  const deLaBalda = await toca(page, balda);
  expect(deLaBalda, 'un toque, un sonido').toHaveLength(1);
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(DIR, `balda-${tam(info)}.png`) });

  // 7 · A Libo, dos toques muy seguidos: una sola kalimba, sin madera en el segundo (no se amontona)
  await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
  if (await libo.isVisible()) {
    await page.waitForTimeout(400);
    const antes = (await sonidos(page)).length;
    await libo.click();
    await page.waitForTimeout(120);
    await libo.click();
    await page.waitForTimeout(500);
    expect((await sonidos(page)).slice(antes)).toEqual(kalimba);
  }

  // Lo que ha sonado en toda la prueba (para el informe)
  writeFileSync(join(DIR, `registro-${tam(info)}.json`), JSON.stringify(await page.evaluate(() => window.__uiSoundLog ?? []), null, 2));
  expect(errores).toEqual([]);
  const sonido = conSonido ? await sonidoGrabado(page) : null;
  const video = page.video();
  await page.close();
  if (video && conSonido) await guardarConSonido(video, join(DIR, `recorrido-${tam(info)}.webm`), sonido, t0);
});
