// 1.195 · Eliges qué miniatura montas (docs/qa/miniaturas-elegir.md). Francisco, 3-12-2026: «añade el selector de miniatura para
// elegir cual quieres conseguir» (maqueta aprobada), «añade una manera para que de manera limitada puedas cambiar libocoins por
// plumas» («2 por 1, 30 a la semana») y «añade una opción de preview de como quedaría la miniatura en tu hogar». En los encargos
// de don Celestino, la que montas con «Cambiar»; en «¿Qué miniatura montas?», las seis (la casa de baños, de la colección
// especial, a 150 Plumas por pieza), el cambio con su tope y «Ver en tu piso», que la enseña acabada sin guardar nada. Con 150
// Plumas, la primera pieza de la casa de baños llega en su caja, dentro de su pabellón. Supabase simulado y datos sintéticos
// (ninguna cuenta real). Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { abrirLaCaja } from './cajaMiniatura';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1195-miniaturas-elegir');
const VITRINA = { uid: 91, id: 'vitrina-miniaturas', x: 1, y: 8, rot: 2, tono: 0 };

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

/** Tu piso: la librería acabada, la casa victoriana en su segunda pieza, 40 Plumas y 60 Libocoins. */
function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  const room = starterRoom();
  room.items = room.items.filter((i) => i.id !== 'libros');
  room.items.push(VITRINA);
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  const inventario = { 'libreria-miniatura': 1, 'casa-victoriana-miniatura-dos': 1 };
  mock.db.piso_inventario = { [ANA.id]: { ...room.items.reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {}), ...inventario } };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 40, piezas: 8 } };
  return mock;
}
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const encargos = (page) => page.getByRole('dialog', { name: 'Encargos de don Celestino' });
const elegir = (page) => page.getByRole('dialog', { name: '¿Qué miniatura montas?' });
const bocadillo = (page) => page.locator('.libo-bocadillo[data-anuncio="paquete"]');
const imagenes = (page) => page.waitForFunction(() => [...document.querySelectorAll('.cel-encargos img')].every((i) => i.complete && i.naturalWidth > 0));
const prueba = (page) => page.evaluate(() => window.__pisoLab?.()?.pruebaForTest?.() ?? null);
/** Todo dentro de la pantalla a lo ancho y los toques de 36 px como poco (los de la hoja, de 44). */
const medir = (page) =>
  page.evaluate(() => {
    const h = document.querySelector('.cel-encargos');
    const r = h.getBoundingClientRect();
    const fuera = [...h.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.className);
    return { ancho: r.left >= 0 && r.right <= innerWidth + 0.5, fuera, botones: [...h.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => Math.round(Math.min(b.getBoundingClientRect().height, b.getBoundingClientRect().width))) };
  });

test('eliges la miniatura, cambias Libocoins por Plumas, la ves en tu piso y la casa de baños llega en su pabellón', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = seed();
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });

  // 1 · Los encargos: la que montas (la casa victoriana, 2 de 6) con «Cambiar», y sus Plumas, 40 de 90
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Encargos de don Celestino' }).click();
  await expect(encargos(page)).toBeVisible();
  const montas = encargos(page).locator('.cel-montas');
  await expect(montas).toContainText('Montas');
  await expect(montas).toContainText('La casa victoriana');
  await expect(montas.locator('.cel-pips i[data-llena]')).toHaveCount(2);
  await expect(encargos(page).locator('.cel-encargos__plumas')).toContainText('40 de 90 Plumas');
  await imagenes(page);
  await page.waitForTimeout(900);
  await shot(page, info, '01-encargos-montas');

  // 2 · «Cambiar»: las seis, con sus piezas; la librería acabada, la casa la que montas y la casa de baños en su tarjeta especial
  await montas.getByRole('button', { name: 'Cambiar' }).click();
  await expect(elegir(page)).toBeVisible();
  const filas = elegir(page).locator('.cel-mini');
  // 1.196: ocho, con el duelo en la bruma y la arena de la laguna detrás de la casa de baños; 1.199: y Libo en la bruma, nueve;
  // 1.216: y la botica del palacio, diez
  await expect(filas).toHaveCount(10);
  await expect(filas.nth(0)).toContainText('Acabada');
  await expect(filas.nth(1)).toContainText('La quemontas');
  await expect(filas.nth(1)).toContainText('2 de 6 piezas · 90 Plumas por pieza');
  const especiales = elegir(page).locator('.cel-mini--especial');
  await expect(especiales).toHaveCount(5);
  const banos = especiales.nth(0);
  await expect(banos).toContainText('Colección especial');
  await expect(banos).toContainText('Llega en su pabellón con luces. 150 Plumas por pieza.');
  await expect(especiales.nth(1)).toContainText('Llega en su urna de cristal ahumado. 150 Plumas por pieza.');
  await expect(especiales.nth(2)).toContainText('Llega en su cúpula de paneles. 150 Plumas por pieza.');
  await expect(especiales.nth(3)).toContainText('Llega en su peana de luz. 150 Plumas por pieza.');
  await imagenes(page);
  await page.waitForTimeout(400);
  await shot(page, info, '02-elegir');
  const m = await medir(page);
  expect(m.ancho, JSON.stringify(m.fuera)).toBe(true);
  expect(Math.min(...m.botones)).toBeGreaterThanOrEqual(36);

  // 3 · «Conseguir más»: Libocoins por Plumas, 2 cada una, de 10 en 10 y con lo que queda de la semana
  await elegir(page).getByRole('button', { name: 'Conseguir más' }).click();
  const cambio = elegir(page).locator('.cel-cambio');
  await expect(cambio).toContainText('2 Libocoins cada Pluma, de 10 en 10. Esta semana puedes cambiar 30 más.');
  await expect(cambio).toContainText('Tienes 60 Libocoins.');
  await cambio.getByRole('radio', { name: '+20' }).click();
  await cambio.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await shot(page, info, '03-cambio');
  await cambio.getByRole('button', { name: 'Cambiar 40 Libocoins por 20 Plumas' }).click();
  await expect(elegir(page).locator('.cel-elegir__pie')).toContainText('60 Plumas');
  await expect(cambio).toContainText('Esta semana puedes cambiar 10 más.');
  await expect(cambio).toContainText('Tienes 20 Libocoins.');
  await expect(cambio.getByRole('radio', { name: '+20' })).toBeDisabled();
  expect(mock.db.piso_cuentas[ANA.id].tickets).toBe(20);
  expect(mock.db.diarias[ANA.id]).toMatchObject({ plumas: 60, cambiadas: 20 });
  await page.waitForTimeout(300);
  await shot(page, info, '04-cambiadas');

  // 4 · Montar la casa de baños: pasa a ser la que montas (60 de 150, aún no llega pieza)
  await banos.scrollIntoViewIfNeeded();
  await banos.getByRole('button', { name: 'Montar la casa de baños de los farolillos' }).click();
  await expect(banos).toContainText('La quemontas');
  await expect(filas.nth(1).getByRole('button', { name: 'Montar la casa victoriana' })).toBeVisible();
  expect(mock.db.diarias[ANA.id]).toMatchObject({ elegida: 'banos', plumas: 60 });
  await page.waitForTimeout(300);
  await shot(page, info, '05-montas-banos');

  // 5 · «Ver en tu piso»: la hoja se cierra y la casa de baños, acabada en su pabellón, se ve en tu piso; no se guarda nada
  const antes = JSON.stringify(mock.db.pisos[0].layout);
  await banos.getByRole('button', { name: 'Ver la casa de baños de los farolillos acabada en tu piso' }).click();
  await expect(elegir(page)).toHaveCount(0);
  const aviso = page.locator('.cel-prueba');
  await expect(aviso).toContainText('Así quedaría la casa de baños de los farolillos, acabada');
  await expect(aviso).toContainText('Es solo para verla: no se coloca ni se guarda nada.');
  await expect.poll(() => prueba(page)).toMatchObject({ id: 'casa-banos-miniatura' });
  await page.waitForTimeout(1500);
  await shot(page, info, '06-ver-en-tu-piso');
  expect(JSON.stringify(mock.db.pisos[0].layout)).toBe(antes);

  // Y la casa victoriana, que ya está en tu vitrina pero no puesta: en un hueco encima de una mesa
  await aviso.getByRole('button', { name: 'Volver a elegir' }).click();
  await expect(elegir(page)).toBeVisible();
  await expect.poll(() => prueba(page)).toBeNull();
  await filas.nth(1).getByRole('button', { name: 'Ver la casa victoriana acabada en tu piso' }).click();
  await expect(aviso).toContainText('Así quedaría la casa victoriana, acabada');
  await expect.poll(() => prueba(page)).toMatchObject({ id: 'casa-victoriana-miniatura' });
  await page.waitForTimeout(1500);
  await shot(page, info, '07-ver-la-casa');
  await aviso.getByRole('button', { name: 'Volver a elegir' }).click();

  // 6 · Atrás, a los encargos: la que montas es la casa de baños, 60 de 150 Plumas (quince plumillas)
  await elegir(page).getByRole('button', { name: 'Volver a los encargos' }).click();
  await expect(encargos(page).locator('.cel-montas')).toContainText('La casa de baños de los farolillos');
  await expect(encargos(page).locator('.cel-encargos__plumas')).toContainText('60 de 150 Plumas');
  await expect(encargos(page).locator('.cel-plumillas i')).toHaveCount(15);
  await imagenes(page);
  await page.waitForTimeout(300);
  await shot(page, info, '08-encargos-banos');

  // 7 · Con 140 Plumas, las 10 que quedan de la semana llegan a las 150: la primera pieza, en su caja y dentro de su pabellón
  mock.db.diarias[ANA.id].plumas = 140;
  await encargos(page).locator('.cel-montas').getByRole('button', { name: 'Cambiar' }).click();
  await elegir(page).getByRole('button', { name: 'Conseguir más' }).click();
  await elegir(page).locator('.cel-cambio').getByRole('button', { name: 'Cambiar 20 Libocoins por 10 Plumas' }).click();
  await expect(elegir(page).locator('.cel-cambio')).toContainText('Esta semana ya has cambiado las 30');
  expect(mock.db.diarias[ANA.id]).toMatchObject({ plumas: 0, series: { banos: 1 } });
  expect(mock.db.piso_inventario[ANA.id]['casa-banos-miniatura-uno']).toBe(1);
  await expect(banos).toContainText('1 de 6 piezas');
  await page.waitForTimeout(300);
  await shot(page, info, '09-ya-llega');
  await elegir(page).getByRole('button', { name: 'Cerrar los encargos' }).click();
  await expect(bocadillo(page)).toContainText('Tus 150 Plumas ya son una miniatura nueva: una casa de baños. Y viene en su pabellón con luces.', { timeout: 15000 });
  await expect(bocadillo(page).locator('.libo-albaran')).toContainText('Pieza 1 de 6 · El pabellón, el agua, el risco y el puente');
  await page.waitForTimeout(700);
  await shot(page, info, '10-aviso-de-libo');
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false, alPaso: (paso) => paso === 'pieza' && shot(page, info, '11-la-pieza') });
  await expect(mesa).toContainText('Viene en su pabellón con luces: lo tienes en tu balda de Decorar para ponerlo en el suelo.');
  await expect(mesa.getByRole('button', { name: 'Colocarla en Decorar' })).toBeVisible();
  expect(errores).toEqual([]);
});
