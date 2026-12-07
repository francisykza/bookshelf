// 1.171 · La librería en miniatura, por piezas, con las Plumas de las misiones del día (docs/qa/miniatura-libreria.md).
// Recorrido grabado en tu piso: te faltan 10 Plumas y hoy apuntas una lectura (la misión que siempre está), así que llega la
// primera pieza (con la caja del kit) y Libo lo cuenta; la colocas desde Decorar sobre la mesa baja; otra misión del día te
// vuelve a llevar a 90 y la segunda se monta donde la tenías; la misma misión no cuenta dos veces; Libo enseña tus Plumas en
// «Lo de hoy»; y, días después, la sexta: acabada. Supabase simulado (las misiones y la pieza, como la migración) y una cuenta
// de prueba, nunca una real. Emulación: no equivale a un Android ni a un iPhone reales.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { missionsOf, todayKey } from '../src/features/edificio/dailyMissions.js';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { abrirLaCaja, seguirTrasLaPieza } from './cajaMiniatura';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1171-miniatura');

test.use({ video: 'on' });

function seed({ plumas = 80, piezas = 0, misiones = true } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  // El piso de partida, sin la pila de libros de la mesa baja (ahí irá la miniatura)
  const room = starterRoom();
  room.items = room.items.filter((i) => i.id !== 'libros');
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.piso_inventario = { [ANA.id]: room.items.reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {}) };
  if (misiones) mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas, piezas } };
  return mock;
}
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const bocadillo = (page) => page.locator('.libo-bocadillo[data-anuncio]');

/** 1.172 · La pieza llega en su caja de cartón: «Abrirlo» en el aviso de Libo, se abre (con toques) y se coloca. */
async function abrirElPaquete(page, boton, { nota = null } = {}) {
  await bocadillo(page).getByRole('button', { name: 'Abrirlo' }).click();
  const mesa = await abrirLaCaja(page, { gestos: false });
  if (nota) await expect(mesa).toContainText(nota);
  await mesa.getByRole('button', { name: boton }).click();
  await expect(mesa).toHaveCount(0);
  await expect(page.locator('.caja-mini__vuelo')).toHaveCount(0, { timeout: 15000 });
  if (boton !== 'Colocarla en Decorar') await seguirTrasLaPieza(page);
}
/** Gira la vista desde el sillón hasta tener la miniatura en el centro y saca la pantalla y un recorte de cerca. */
async function mirar(page, info, nombre, id) {
  const mejor = await page.evaluate((mueble) => {
    const api = window.__pisoLab?.();
    if (!api) return null;
    let elegido = null;
    for (let y = -1.6; y <= 1.6; y += 0.05) {
      api.setYawForTest(y);
      const p = api.probe(mueble);
      if (p && (!elegido || Math.abs(p.x - innerWidth / 2) < Math.abs(elegido.x - innerWidth / 2))) elegido = { ...p, y };
    }
    if (elegido) api.setYawForTest(elegido.y);
    return elegido;
  }, id);
  await page.waitForTimeout(600);
  await shot(page, info, nombre);
  if (!mejor) return;
  // Con la cámara ya quieta, dónde cae de verdad
  const ahora = (await page.evaluate((mueble) => window.__pisoLab?.()?.probe(mueble), id)) ?? mejor;
  const vp = page.viewportSize();
  const lado = 220;
  const x = Math.max(0, Math.min(vp.width - lado, ahora.x - lado / 2));
  const y = Math.max(0, Math.min(vp.height - lado, ahora.y - lado * 0.6));
  await page.screenshot({ path: join(DIR, info.project.name, `${nombre}-cerca.png`), clip: { x, y, width: lado, height: lado } });
}
const enPiso = (mock) =>
  mock.db.pisos
    .find((p) => p.user_id === ANA.id)
    .layout.items.filter((i) => i.id.startsWith('libreria-miniatura'))
    .map((i) => i.id);
const yo = (mock) => mock.db.diarias[ANA.id];
const hechasHoy = (mock) => yo(mock).dias[todayKey()] ?? [];

/** Tu piso, con una lectura apuntada hoy (de verdad, no de muestra): la misión «Apunta una lectura». */
async function piso(page, mock) {
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForFunction(() => localStorage.getItem('bookshelf:v1'));
  await page.addInitScript((hoy) => {
    try {
      const st = JSON.parse(localStorage.getItem('bookshelf:v1'));
      if (!st || st.progress.readingLog.some((e) => e.id === 'prueba-hoy')) return;
      const libro = st.books.find((b) => b.status === 'reading') ?? st.books[0];
      st.progress.readingLog = [
        ...st.progress.readingLog,
        {
          id: 'prueba-hoy',
          date: hoy,
          bookId: libro.id,
          kind: 'read',
          unit: 'pages',
          mode: 'added',
          from: null,
          to: null,
          pages: 18,
          delta: 18,
          total: null,
          active: true,
          source: 'quick',
          createdAt: new Date().toISOString(),
        },
      ];
      localStorage.setItem('bookshelf:v1', JSON.stringify(st));
    } catch {
      // Sin estado guardado, la prueba fallará más abajo con un mensaje claro
    }
  }, todayKey());
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
}

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('con las Plumas de las misiones: la primera con la caja, se coloca, la segunda se monta donde está y la sexta la acaba', async ({ page }, info) => {
  test.setTimeout(240000);
  // 1.217: la de leer da 20, así que se empieza con 70
  const mock = seed({ plumas: 70 });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await piso(page, mock);

  // 1 · Hoy has leído: la misión de leer da 20 Plumas (desde la 1.217), llegas a 90 y llega la primera pieza; Libo lo cuenta
  await expect(bocadillo(page)).toContainText('Pieza 1 de 6', { timeout: 15000 });
  await expect(bocadillo(page)).toContainText('Tus 90 Plumas ya son una miniatura nueva');
  expect(hechasHoy(mock)).toEqual(['leer']);
  expect(yo(mock)).toMatchObject({ plumas: 0, piezas: 1 });
  expect(mock.db.piso_inventario[ANA.id]['libreria-miniatura-uno']).toBe(1);
  await page.waitForTimeout(700);
  await shot(page, info, '1-primera-pieza');

  // 2 · Su caja se abre y, sin sitio aún, «Colocarla en Decorar» lleva a la balda, donde está «Librería en miniatura, 1 de 6»;
  //     al tocarla se pone en la mesa baja
  await abrirElPaquete(page, 'Colocarla en Decorar', { nota: 'en tu balda de Decorar' });
  await expect(page.locator('.ep-shelf')).toBeVisible({ timeout: 15000 });
  await page.locator('.ep-chip[data-cat="salon"]').click();
  const mini = page.getByRole('button', { name: /^Añadir librería en miniatura, 1 de 6/i });
  await expect(mini).toBeVisible();
  await page.waitForTimeout(500);
  await shot(page, info, '2-balda');
  await mini.click();
  await expect.poll(() => enPiso(mock), { timeout: 10000 }).toEqual(['libreria-miniatura-uno']);
  // Se gira hacia el sillón (dos veces): con el frente a la vista
  for (let k = 0; k < 2; k += 1) {
    await page.getByRole('button', { name: 'Girar' }).click();
    await page.waitForTimeout(300);
  }
  await expect.poll(() => mock.db.pisos.find((p) => p.user_id === ANA.id).layout.items.find((i) => i.id === 'libreria-miniatura-uno')?.rot, { timeout: 10000 }).toBe(2);
  // Guardar el piso avisa de la misión «Cambia algo de tu piso» (cuenta solo los días que toca)
  await expect.poll(() => page.evaluate(() => window.__misiones.vistas.includes('decorar'))).toBe(true);
  await page.waitForTimeout(800);
  await shot(page, info, '3-colocada');

  // 3 · De vuelta al sillón, otra misión del día (hecha en otro sitio de la app) te vuelve a llevar a 90: la segunda pieza,
  //     montada donde la tenías
  await page.getByRole('button', { name: /Volver al sillón/ }).click();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
  const otra = missionsOf(todayKey()).find((m) => !hechasHoy(mock).includes(m.id));
  yo(mock).plumas = 80;
  await page.evaluate((id) => window.__misiones.cumplir(id), otra.id);
  await expect(bocadillo(page)).toContainText('Pieza 2 de 6', { timeout: 15000 });
  await expect(bocadillo(page)).toContainText('Tus 90 Plumas ya son una pieza nueva');
  expect(enPiso(mock)).toEqual(['libreria-miniatura-dos']);
  expect(mock.db.piso_inventario[ANA.id]).toMatchObject({ 'libreria-miniatura-uno': 0, 'libreria-miniatura-dos': 1 });
  expect(yo(mock)).toMatchObject({ plumas: 0, piezas: 2 });
  await page.waitForTimeout(800);
  await shot(page, info, '4-segunda-pieza');
  await abrirElPaquete(page, 'Montarla en su sitio');
  await mirar(page, info, '4-segunda-pieza-vista', 'libreria-miniatura-dos');
  await expect(bocadillo(page)).toHaveCount(0);

  // La misma misión no cuenta dos veces: ni en esta sesión ni al volver a abrir la app
  const antes = hechasHoy(mock).length;
  await page.evaluate((id) => window.__misiones.cumplir(id), otra.id);
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(2500);
  await expect(bocadillo(page)).toHaveCount(0);
  expect(hechasHoy(mock)).toHaveLength(antes);
  expect(yo(mock)).toMatchObject({ plumas: 0, piezas: 2 });

  // 4 · Libo, en «Lo de hoy», cuenta tus Plumas
  await page.locator('.libo-rincon__gato').click();
  await expect(page.locator('[data-aviso="misiones"]')).toContainText('0 de 90 Plumas', { timeout: 10000 });
  await page.waitForTimeout(500);
  await shot(page, info, '5-lo-de-hoy-plumas');

  // 5 · Días después: ya van cinco piezas, te faltan 20 Plumas y la lectura de hoy trae la sexta, la acabada
  yo(mock).dias = {};
  Object.assign(yo(mock), { plumas: 70, piezas: 5 });
  mock.db.piso_inventario[ANA.id]['libreria-miniatura-dos'] = 0;
  mock.db.piso_inventario[ANA.id]['libreria-miniatura-cinco'] = 1;
  const p = mock.db.pisos.find((x) => x.user_id === ANA.id);
  p.layout = { ...p.layout, items: p.layout.items.map((i) => (i.id === 'libreria-miniatura-dos' ? { ...i, id: 'libreria-miniatura-cinco' } : i)) };
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await expect(bocadillo(page)).toContainText('Trae la última pieza de tu', { timeout: 15000 });
  expect(enPiso(mock)).toEqual(['libreria-miniatura']);
  expect(yo(mock)).toMatchObject({ plumas: 0, piezas: 6 });
  await page.waitForTimeout(800);
  await shot(page, info, '6-acabada');
  await abrirElPaquete(page, 'Montarla en su sitio', { nota: 'queda acabada' });
  await mirar(page, info, '6-acabada-vista', 'libreria-miniatura');
  expect(errores).toEqual([]);
});

test('sin la migración no pasa nada: ni pieza ni aviso', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed({ misiones: false });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await piso(page, mock);
  await page.waitForTimeout(3000);
  await expect(bocadillo(page)).toHaveCount(0);
  await shot(page, info, '7-sin-migracion');
  expect(errores).toEqual([]);
});

test('las seis fases, sobre la mesa baja, vistas desde el sillón', async ({ page }, info) => {
  test.setTimeout(240000);
  const mock = seed({ misiones: false });
  const p = mock.db.pisos.find((x) => x.user_id === ANA.id);
  const mesa = p.layout.items.find((i) => i.id === 'mesa-baja');
  await mock.attach(page, ANA);
  const FASES = ['libreria-miniatura-uno', 'libreria-miniatura-dos', 'libreria-miniatura-tres', 'libreria-miniatura-cuatro', 'libreria-miniatura-cinco', 'libreria-miniatura'];
  for (const [k, id] of FASES.entries()) {
    for (const f of FASES) mock.db.piso_inventario[ANA.id][f] = f === id ? 1 : 0;
    p.layout = { ...p.layout, items: [...p.layout.items.filter((i) => !i.id.startsWith('libreria-miniatura')), { uid: 99, id, x: mesa.x, y: mesa.y, rot: 2, tono: 0 }] };
    await page.goto('/?inicio=habitacion');
    await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
    await page.waitForTimeout(1500);
    await mirar(page, info, `fase-${k + 1}`, id);
  }
});
