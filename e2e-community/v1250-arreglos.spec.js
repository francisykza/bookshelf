// 1.250 · Arreglos pedidos el 13 y el 14-12-2026, con Supabase simulado y datos sintéticos: don Celestino no repite un encargo que ya
// estaba contado al volver a abrir la app; un piso guardado que esta versión no sabe leer no se pisa con el de estreno; y al
// mudarte con una llave tus muebles siguen donde estaban. Capturas en qa-report/v1250-arreglos/. Emulación, no un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { NEIGHBOURS } from '../src/features/edificio/demo.js';
import { missionsOf, todayKey } from '../src/features/edificio/dailyMissions';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';
import { ANA } from './sobreShop';

const BRUNO = '22222222-2222-4222-8222-222222222222';
const DIR = join('qa-report', 'v1250-arreglos');
const PISO = NEIGHBOURS.find((n) => n.id === '1a').room();

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  mkdirSync(DIR, { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});
const shot = (page, info, n) => page.screenshot({ path: join(DIR, `${n}-${info.project.name.replace('chromium-', '')}.png`) });

function semilla(layout = PISO) {
  const mock = createMockSupabase({ edificio_vecinos: [], edificio_llaves: [], piso_cuentas: {} });
  mock.db.profiles.push(
    { user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true },
    { user_id: BRUNO, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true },
  );
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-ana', puerta: '2B' }, { user_id: BRUNO, edificio: 'edificio-bruno', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.edificio_llaves.push({ codigo: 'PUERTA23', edificio: 'edificio-bruno', de: BRUNO, caduca: new Date(Date.now() + 5 * 86400000).toISOString() });
  return mock;
}

test('un encargo contado no se vuelve a anunciar al abrir la app otra vez', async ({ page }) => {
  const mock = semilla();
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 0, piezas: 0 } };
  const [, b] = missionsOf(todayKey());
  let contadas = 0;
  page.on('request', (r) => r.url().includes('piso_mision_diaria') && (contadas += 1));
  await mock.attach(page, ANA);
  const abrir = async () => {
    await page.goto('/?inicio=habitacion');
    await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
    await page.evaluate((id) => window.__misiones.cumplir(id), b.id);
  };
  await abrir();
  await expect(page.locator('.cel-rincon__bocadillo, .cel-aviso').filter({ hasText: 'Encargo hecho' })).toBeVisible({ timeout: 15000 });
  expect(contadas).toBe(1);
  await abrir();
  await page.waitForTimeout(6000);
  await expect(page.locator('.cel-rincon__bocadillo, .cel-aviso').filter({ hasText: 'Encargo hecho' })).toHaveCount(0);
  expect(contadas).toBe(1);
});

test('un piso guardado que esta versión no sabe leer se queda como está', async ({ page }, info) => {
  const raro = { ...PISO, suelo: 'un-suelo-del-futuro' };
  const mock = semilla(raro);
  await mock.attach(page, ANA);
  await page.goto('/');
  await alEdificio(page);
  await expect(page.getByText('sigue guardado con todos tus muebles', { exact: false }).first()).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(1500);
  await shot(page, info, '01-piso-sin-leer');
  expect(mock.db.pisos.find((p) => p.user_id === ANA.id).layout).toEqual(raro);
});

test('al mudarte, tus muebles siguen donde estaban', async ({ page }, info) => {
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.goto('/#llave=PUERTA23');
  const nota = page.locator('[data-llave="enlace"]');
  await expect(nota).toBeVisible({ timeout: 20000 });
  await shot(page, info, '02-mudanza-de-hoy');
  await nota.getByRole('button', { name: 'Mudarme' }).click();
  await expect(page.locator('[data-llave="hecho"]')).toContainText('Ya vives en el edificio de Bruno.');
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await shot(page, info, '03-tu-piso-tras-mudarte');
  expect(mock.db.edificio_vecinos.find((v) => v.user_id === ANA.id).edificio).toBe('edificio-bruno');
  const items = (l) => l.items.map((i) => `${i.id}@${i.x},${i.y}`).sort();
  expect(items(mock.db.pisos.find((p) => p.user_id === ANA.id).layout)).toEqual(items(PISO));
});
