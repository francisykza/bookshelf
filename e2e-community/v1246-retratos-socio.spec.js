// 1.246 · Los 8 retratos de personaje de LiboPremium+ (Francisco, 11-12-2026: «Mira así quiero que cambies los avatares», con su
// hoja): en «Tu identidad de socio», en los huecos de los de fantasía, se eligen, se ven en el pasaporte con su marco y se guardan.
// Supabase simulado (`db.socio_*`) y datos sintéticos (ninguna cuenta real); no sustituye a la prueba en un móvil físico.
// Capturas y vídeos en qa-report/v1246/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { idMiniatura } from '../src/features/edificio/miniatura.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1246');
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
async function abrirFicha(page) {
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'LiboPremium', exact: true }).click();
  await expect(ficha(page)).toBeVisible();
  await ficha(page).getByRole('tab', { name: 'LiboPremium+' }).click();
}
const bajarA = (page, loc) => loc.evaluate((el) => el.scrollIntoView({ block: 'start' }));

const NUEVOS = [
  ['La detective', 'bruja', 'Taller de alquimia', 'detective'],
  ['La amiga del dragoncito', 'elfa', 'Dragón dorado', 'amiga-dragoncito'],
  ['El guerrero de la luz', 'dragoncito', 'Caballero de fantasía', 'guerrero-luz'],
  ['La elfa de las trenzas', 'zorro', 'Bosque élfico', 'elfa-trenzas'],
  ['La viajera del desierto', 'caballera', 'Santuario kitsune', 'viajera'],
  ['El samurái', 'inventor', 'Sakura', 'samurai'],
  ['La elfa lectora', 'hechicera', 'Grimorio arcano', 'elfa-lectora'],
  ['El aviador', 'druida', 'Noche estrellada', 'aviador'],
];

test('los 8 retratos nuevos: se eligen, se ven en el pasaporte con su marco y se guardan', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed({ puente: 1 });
  mock.db.socio_regalo = { mueble: 'estanteria-arco', miniatura: 'victoriana' };
  // Con los personajes de la Comunidad (si no, el avatar es el antiguo y no lleva retrato de socio)
  mock.db.comunidadPersonajes = true;
  mock.db.socio_aspecto = {};
  mock.db.pisos[0].personaje = { piel: 1, pelo: 'melena', colorPelo: 1, jersey: 2, pantalon: 0, gafas: false, complemento: 'ninguno' };
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await listo(page);
  await abrirFicha(page);
  const zona = ficha(page).locator('.prem-aspecto');
  await bajarA(page, zona);
  const retratos = zona.getByRole('radiogroup', { name: 'Retrato de socio' }).getByRole('radio');
  await expect(retratos).toHaveCount(13);
  // Cada hueco, con su dibujo nuevo cargado
  for (const [nombre, , , archivo] of NUEVOS) {
    const r = zona.getByRole('radio', { name: nombre });
    await expect(r).toBeVisible();
    await expect.poll(() => r.locator('img').evaluate((img) => img.complete && img.naturalWidth)).toBe(192);
    await expect(r.locator('img')).toHaveAttribute('src', `/assets/premium/retrato-socio-${archivo}.webp`);
  }
  await shot(page, info, '01-los-retratos-nuevos');
  const vista = zona.locator('.prem-pasaporte .reader-avatar');
  for (const [i, [nombre, id, marco]] of NUEVOS.entries()) {
    await zona.getByRole('radio', { name: nombre }).click();
    await zona.getByRole('radio', { name: marco }).click();
    await expect(vista).toHaveAttribute('data-gala', id);
    if (i % 2 === 0) {
      await bajarA(page, zona);
      await shot(page, info, `0${2 + i / 2}-${id}`);
    }
  }
  await zona.getByRole('button', { name: 'Guardar cambios de socio' }).click();
  await expect(zona.getByRole('status')).toHaveText(/Guardado/);
  expect(mock.db.socio_aspecto?.[ANA.id]).toEqual({ retrato: 'druida', marco: 'noche' });
  expect(errores).toEqual([]);
});
