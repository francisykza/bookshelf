// 1.234 · Libo socio (Francisco, 8-12-2026: «cuando tienes el plan de libopremium al libo que hay en tu habitación y en el resto
// de salas le aparezca una corona y con el plus sea algo más reluciente»): con LiboPremium, sus poses con la corona; con
// LiboPremium+, la de gala, un halo dorado y destellos; sin plan, el de siempre. En tu habitación y en el edificio. Supabase
// simulado; no sustituye a la prueba en un móvil físico. En qa-report/v1234/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { alEdificio } from './entrada';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const dir = (info) => join('qa-report', 'v1234', info.project.name);
const gato = (page) => page.locator('.libo-rincon__gato:visible').first();
async function shotLibo(page, info, n) {
  mkdirSync(dir(info), { recursive: true });
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(dir(info), `${n}.png`) });
  const b = await gato(page).boundingBox();
  const vp = page.viewportSize();
  const x = Math.max(0, b.x - 70);
  const y = Math.max(0, b.y - 50);
  await page.screenshot({
    path: join(dir(info), `${n}-de-cerca.png`),
    clip: { x, y, width: Math.min(160, vp.width - x), height: Math.min(150, vp.height - y) },
  });
}

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

function semilla(plan) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.socio_probador = true;
  mock.db.socio_plan = plan;
  return mock;
}

for (const [plan, nombre] of [
  [null, 'sin plan'],
  ['premium', 'LiboPremium'],
  ['plus', 'LiboPremium+'],
]) {
  test(`Libo ${nombre}: en tu habitación y en el edificio`, async ({ page }, info) => {
    test.setTimeout(150000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(String(e)));
    const mock = semilla(plan);
    await mock.attach(page, ANA);
    await page.goto('/?inicio=habitacion');
    await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
    const carpeta = plan ? `/assets/libo/poses-${plan}/` : '/assets/libo/poses/';
    await expect(gato(page).locator('img')).toHaveAttribute('src', new RegExp(`^${carpeta.replace(/[/]/g, '\/')}`), { timeout: 15000 });
    expect(
      await gato(page)
        .locator('img')
        .evaluate((i) => i.complete && i.naturalWidth === 420),
    ).toBe(true);
    await expect(gato(page).locator('.libo-rincon__brillo i')).toHaveCount(plan === 'plus' ? 3 : 0);
    await shotLibo(page, info, `01-habitacion-${plan ?? 'sin-plan'}`);
    // Al tocarle cambia de pose, con su corona
    await gato(page).click();
    await expect(gato(page).locator('img')).toHaveAttribute('src', new RegExp(carpeta.replace(/[/]/g, '\/')));
    await page.keyboard.press('Escape');
    // En el edificio, igual
    await alEdificio(page);
    await expect(gato(page).locator('img')).toHaveAttribute('src', new RegExp(`^${carpeta.replace(/[/]/g, '\/')}`), { timeout: 15000 });
    await shotLibo(page, info, `02-edificio-${plan ?? 'sin-plan'}`);
    if (plan === 'plus') {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      expect(
        await gato(page)
          .locator('.libo-rincon__brillo i')
          .first()
          .evaluate((el) => getComputedStyle(el).animationName),
      ).toBe('none');
    }
    expect(errores).toEqual([]);
  });
}
