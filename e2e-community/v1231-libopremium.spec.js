// 1.231 · LiboPremium, fase 1 (Francisco, 8-12-2026, «Sí, el bloque 1»; docs/qa/libopremium.md §3 y §4): la ficha de LiboPremium y
// LiboPremium+ con sus dos pestañas y el aviso pequeño bajo la barra de arriba, solo para las cuentas que lo prueban, sin precios ni
// pagos. Supabase simulado (`db.socio_probador`); no sustituye a la prueba en un móvil físico. Capturas y vídeos en qa-report/v1231/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const dir = (info) => join('qa-report', 'v1231', info.project.name);
const shot = async (page, info, n) => {
  mkdirSync(dir(info), { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(dir(info), `${n}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${n}`).toBe(true);
};
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

function semilla(probador) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() });
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.socio_probador = probador;
  return mock;
}

const aviso = (page) => page.locator('.prem-aviso');
const ficha = (page) => page.locator('.prem-modal');
const abrirMenu = (page) => page.getByRole('button', { name: 'Menú de accesos' }).click();

/** Nada de lo que se lee en la ficha, por debajo de 12 px, y lo que se toca, de 44 px como poco. */
async function reglas(page) {
  const pequenos = await ficha(page).evaluate((f) =>
    [...f.querySelectorAll('*')]
      .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.getClientRects().length)
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12)
      .map((el) => el.textContent.trim()),
  );
  expect(pequenos).toEqual([]);
  const tocables = await ficha(page).evaluate((f) =>
    [...f.querySelectorAll('button')]
      .filter((b) => b.getClientRects().length)
      .map((b) => {
        const r = b.getBoundingClientRect();
        // La × se dibuja en 36 y se toca en 44 (su ::after)
        const extra = b.classList.contains('lt-modal__cerrar') ? 12 : 0;
        return { n: b.getAttribute('aria-label') || b.textContent.trim(), w: r.width + extra, h: r.height + extra };
      })
      .filter((b) => b.w < 44 || b.h < 44),
  );
  expect(tocables).toEqual([]);
}

test('quien no lo prueba no ve ni el aviso ni LiboPremium en el Menú', async ({ page }) => {
  test.setTimeout(120000);
  const mock = semilla(false);
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(1200);
  await expect(aviso(page)).toHaveCount(0);
  await abrirMenu(page);
  await expect(page.getByRole('button', { name: 'Encargos de don Celestino' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'LiboPremium', exact: true })).toHaveCount(0);
});

test('la cuenta de prueba ve el aviso y la ficha con sus dos pestañas, sin precios ni pagos', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla(true);
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);

  // El aviso, bajo la barra de arriba, sin tapar «Al edificio» ni el mapa
  await expect(aviso(page)).toBeVisible({ timeout: 15000 });
  const [a, volver] = await Promise.all([aviso(page).boundingBox(), page.getByRole('button', { name: 'Al edificio' }).boundingBox()]);
  expect(a.y).toBeGreaterThanOrEqual(volver.y + volver.height);
  const cerrarAviso = await aviso(page).getByRole('button', { name: 'Ocultar el aviso de LiboPremium' }).boundingBox();
  expect(cerrarAviso.width).toBeGreaterThanOrEqual(44);
  expect(cerrarAviso.height).toBeGreaterThanOrEqual(44);
  await shot(page, info, '01-aviso');

  // La ficha de LiboPremium: el regalo de bienvenida y las cuatro ventajas
  await aviso(page)
    .getByRole('button', { name: /LiboPremium/ })
    .first()
    .click();
  await expect(ficha(page)).toBeVisible();
  await expect(ficha(page).getByRole('tab', { name: 'LiboPremium', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(ficha(page)).toContainText('Regalo de bienvenida');
  await expect(ficha(page).locator('.prem-ventaja')).toHaveCount(4);
  await expect(ficha(page)).toContainText('200 Libocoins al mes');
  await expect(ficha(page)).toContainText('Mesa de socio en el casino');
  await expect(ficha(page)).not.toContainText('€');
  await expect(ficha(page).getByRole('button', { name: 'Activar para probar' })).toBeDisabled();
  await expect(ficha(page).locator('.prem-carrusel__nombre')).toHaveText('Estantería de arco');
  for (const img of await ficha(page).locator('img').all()) expect(await img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  await reglas(page);
  await shot(page, info, '02-ficha-libopremium');

  // El carrusel: la flecha pasa a la siguiente; las mesitas, con su pestaña
  await ficha(page).getByRole('button', { name: 'Estanterías siguiente' }).click();
  await expect(ficha(page).locator('.prem-carrusel__nombre')).toHaveText('Estantería del santuario en flor');
  await ficha(page).getByRole('radio', { name: 'Mesita' }).click();
  await expect(ficha(page).locator('.prem-carrusel__nombre')).toHaveText('Kotatsu con su edredón');
  await shot(page, info, '03-mesitas');

  // La pestaña de LiboPremium+: la miniatura, la cinta de lo que incluye y sus cuatro ventajas
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  await expect(ficha(page)).toHaveClass(/prem-modal--plus/);
  await expect(ficha(page)).toContainText('Una miniatura a tu elección');
  await expect(ficha(page).locator('.prem-incluye')).toContainText('Incluye todo lo de LiboPremium');
  await expect(ficha(page)).toContainText('500 Libocoins al mes');
  await expect(ficha(page)).toContainText('en vez de 200');
  await expect(ficha(page)).not.toContainText('€');
  for (const img of await ficha(page).locator('img').all()) expect(await img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  await reglas(page);
  await shot(page, info, '04-ficha-libopremium-plus');
  await ficha(page)
    .locator('.lt-modal__cuerpo')
    .evaluate((c) => c.scrollTo(0, c.scrollHeight));
  await shot(page, info, '05-plus-abajo');

  // La × cierra y vuelve a tu piso; desde el Menú se abre otra vez
  await ficha(page).getByRole('button', { name: 'Cerrar LiboPremium' }).click();
  await expect(ficha(page)).toHaveCount(0);
  await abrirMenu(page);
  await page.getByRole('button', { name: 'LiboPremium', exact: true }).click();
  await expect(ficha(page)).toBeVisible();
  await shot(page, info, '06-desde-el-menu');
  // El Atrás del móvil la cierra
  await page.goBack();
  await expect(ficha(page)).toHaveCount(0);
  await expect(page.locator('.plab-stage')).toBeVisible();

  // La × del aviso lo oculta, y no vuelve al entrar otra vez
  await aviso(page).getByRole('button', { name: 'Ocultar el aviso de LiboPremium' }).click();
  await expect(aviso(page)).toHaveCount(0);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await page.waitForTimeout(1500);
  await expect(aviso(page)).toHaveCount(0);
  await shot(page, info, '07-aviso-oculto');
  expect(errores).toEqual([]);
});
