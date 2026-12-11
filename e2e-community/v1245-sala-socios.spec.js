// 1.245 · El resto de la maqueta de la ficha de LiboPremium+ (Francisco, 11-12-2026, «Sí, constrúyela»): quien ya tiene + ve
// «Ventajas exclusivas desbloqueadas» en tres, «Tu identidad de socio» y la «Sala de socios», una balda con lo que ser socio le ha
// dado de verdad (el mueble y la miniatura de bienvenida y el puente de los jinetes con sus piezas). Sin + sigue la ficha de venta.
// Supabase simulado (`db.socio_*`) y datos sintéticos (ninguna cuenta real); no sustituye a la prueba en un móvil físico.
// Capturas y vídeos en qa-report/v1245/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { idMiniatura } from '../src/features/edificio/miniatura.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1245');
const shot = async (page, info, name) => {
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${name}`).toBe(true);
};
const ITEMS = [
  { uid: 1, id: 'sillon', x: 5, y: 2, rot: 0, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 5, y: 5, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 7, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 3, tono: 0 },
];

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

const hoy = () => new Date().toISOString().slice(0, 10);
const hace = (dias) => new Date(Date.now() - dias * 864e5).toISOString().slice(0, 10);

/** Ana, que prueba LiboPremium+ (o ningún plan) y lleva `puente` piezas del puente. */
function seed({ plan = 'plus', puente = 3 } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', items: structuredClone(ITEMS) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 600, sin_raro: 0 } };
  const inv = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1 };
  const series = {};
  if (puente) {
    series.puente = puente;
    inv[idMiniatura(puente, 'puente')] = 1;
  }
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 0, series, piezas: 0 } };
  mock.db.sinRegalosObra = true;
  mock.db.sinParedes = true;
  mock.db.sinSocioSerie = true;
  mock.db.socio_probador = true;
  mock.db.socio_plan = plan;
  // Lo de este mes y de hoy, ya cobrado (sin la lluvia de Libocoins al entrar)
  if (plan) mock.db.socio_cobros = { mes_desde: hace(4), mes_pagado: plan === 'plus' ? 500 : 200, dia: hoy(), dia_pagado: plan === 'plus' ? 30 : 15 };
  return mock;
}
const listo = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const ficha = (page) => page.locator('.prem-modal');
const sala = (page) => ficha(page).locator('.prem-sala');
async function abrirFicha(page) {
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'LiboPremium', exact: true }).click();
  await expect(ficha(page)).toBeVisible();
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
}
const cuerpo = (page) => ficha(page).locator('.lt-modal__cuerpo');
const bajarA = (page, loc) => loc.evaluate((el) => el.scrollIntoView({ block: 'start' }));

test('con LiboPremium+, la ficha es la de socio: tres ventajas, tu identidad y la Sala de socios', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);
  await abrirFicha(page);

  // 1 · Sin la miniatura elegida, su carrusel sigue arriba; debajo, las tres ventajas desbloqueadas
  await expect(ficha(page).getByRole('heading', { name: 'Una miniatura a tu elección' })).toBeVisible();
  const ventajas = ficha(page).locator('.prem-socio__ventaja');
  await expect(ventajas).toHaveCount(3);
  await expect(ventajas.nth(0)).toContainText('Cofre de bienvenida');
  await expect(ventajas.nth(0)).toContainText(/500 Libocoins ya en tu monedero; \+500 el \d+ [a-z]+/);
  await expect(ventajas.nth(1)).toContainText('Colección exclusiva');
  await expect(ventajas.nth(2)).toContainText('+30 Libocoins cada día que entras');
  await expect(ficha(page).locator('.prem-ventajas')).toHaveCount(0);
  await expect(ficha(page).locator('.prem-incluye')).toHaveCount(0);
  await expect(ficha(page).locator('.prem-pie__activo')).toHaveText(/Estás probando LiboPremium\+ ★$/);
  await expect(ficha(page).locator('.prem-pie__nota')).toHaveText('Prueba sin precios ni pagos. Si lo dejas, lo que ya has recibido se queda.');
  await expect(ficha(page).getByText('Explorar mis ventajas')).toHaveCount(0);
  await shot(page, info, '01-la-ficha-de-socio');
  await bajarA(page, ficha(page).locator('.prem-socio'));
  await shot(page, info, '02-ventajas-desbloqueadas');

  // 2 · La Sala de socios: el puente con sus piezas; el mueble y la miniatura, por elegir
  await expect(sala(page)).toContainText('Sala de socios');
  const puente = sala(page).locator('[data-cosa="puente"]');
  await expect(puente).toContainText('El puente de los jinetes');
  await expect(puente).toContainText('Llevas 3 de 6');
  await expect(puente.locator('img')).toBeVisible();
  await expect(sala(page).locator('[data-cosa="mueble"]')).toContainText('Aún por elegir');
  await expect(sala(page).locator('[data-cosa="miniatura"]')).toContainText('Elígela arriba');
  await bajarA(page, sala(page));
  await shot(page, info, '03-sala-por-llenar');

  // 3 · Se elige la miniatura: el carrusel se va y su sitio de la balda la enseña
  await bajarA(page, ficha(page).locator('.prem-escaparate'));
  await ficha(page).getByRole('button', { name: 'Elegir La casa victoriana' }).click();
  await expect(ficha(page).locator('.prem-escaparate')).toHaveCount(0);
  await expect(sala(page).locator('[data-cosa="miniatura"]')).toContainText('La casa victoriana');
  await expect(sala(page).locator('[data-cosa="miniatura"] img')).toBeVisible();
  expect(mock.db.socio_regalo?.miniatura).toBe('victoriana');

  // 4 · «Elegirlo» lleva al mueble de bienvenida; recogido, vuelve a la balda
  await sala(page).getByRole('button', { name: 'Elegirlo' }).click();
  await expect(ficha(page).getByRole('tab', { name: 'LiboPremium', exact: true })).toHaveAttribute('aria-selected', 'true');
  await ficha(page).getByRole('button', { name: /^Quedarme con / }).click();
  await expect(ficha(page).locator('.prem-recogido')).toContainText('Ya elegiste');
  expect(mock.db.socio_regalo?.mueble).toBeTruthy();
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
  await expect(sala(page).locator('[data-cosa="mueble"] img')).toBeVisible();
  await expect(sala(page).locator('[data-cosa="mueble"]')).toContainText('Tu regalo de bienvenida');
  await expect(sala(page).getByRole('button', { name: 'Elegirlo' })).toHaveCount(0);
  await shot(page, info, '04-la-ficha-con-todo');
  await bajarA(page, sala(page));
  await shot(page, info, '05-sala-llena');
  await cuerpo(page).evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await shot(page, info, '06-el-pie');
  expect(errores).toEqual([]);
});

test('sin LiboPremium+, la pestaña de + sigue siendo la de venta', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed({ plan: 'premium', puente: 0 });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);
  await abrirFicha(page);
  await expect(ficha(page).locator('.prem-ventaja')).toHaveCount(4);
  await expect(ficha(page).locator('.prem-incluye')).toBeVisible();
  await expect(ficha(page).locator('.prem-socio')).toHaveCount(0);
  await expect(ficha(page).locator('.prem-sala')).toHaveCount(0);
  await expect(ficha(page).getByRole('button', { name: 'Cambiar a LiboPremium+' })).toBeVisible();
  await shot(page, info, '07-sin-plus-la-de-venta');
});
