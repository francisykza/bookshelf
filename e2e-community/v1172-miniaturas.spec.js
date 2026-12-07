// 1.172 · Las miniaturas en cola (docs/qa/miniaturas-cola.md): después de la librería, la casa victoriana y el barco en botella,
// con las mismas Plumas. Recorrido grabado en tu piso: con la librería acabada sobre la mesa baja, la lectura de hoy trae la caja
// de la casa (la librería se queda); la colocas desde Decorar; otra misión trae la segunda pieza, montada donde la tenías; y,
// más adelante, la sexta del barco: ya tienes todas. Además, las seis fases de la casa y del barco sobre la mesa baja. Supabase
// simulado (las piezas, como la migración) y una cuenta de prueba, nunca una real. Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { missionsOf, todayKey } from '../src/features/edificio/dailyMissions.js';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';
import { abrirLaCaja, seguirTrasLaPieza } from './cajaMiniatura';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1172-miniaturas');
const SUF = ['-uno', '-dos', '-tres', '-cuatro', '-cinco', ''];
const esMini = (id) => /miniatura/.test(id);

test.use({ video: 'on' });

function seed({ plumas = 80, piezas = 0, misiones = true } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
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
const pisoDe = (mock) => mock.db.pisos.find((x) => x.user_id === ANA.id);
const enPiso = (mock) =>
  pisoDe(mock)
    .layout.items.filter((i) => esMini(i.id))
    .map((i) => i.id)
    .sort();
const yo = (mock) => mock.db.diarias[ANA.id];
const hechasHoy = (mock) => yo(mock).dias[todayKey()] ?? [];

/** Gira la vista desde el sillón hasta tener el mueble en el centro y saca la pantalla y un recorte de cerca. */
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
  const ahora = (await page.evaluate((mueble) => window.__pisoLab?.()?.probe(mueble), id)) ?? mejor;
  const vp = page.viewportSize();
  const lado = 220;
  const x = Math.max(0, Math.min(vp.width - lado, ahora.x - lado / 2));
  const y = Math.max(0, Math.min(vp.height - lado, ahora.y - lado * 0.6));
  await page.screenshot({ path: join(DIR, info.project.name, `${nombre}-cerca.png`), clip: { x, y, width: lado, height: lado } });
}

/** Tu piso, con una lectura apuntada hoy (la misión «Apunta una lectura»). */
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

test('en cola: tras la librería acabada llega la casa (la librería se queda), se monta, y la sexta del barco las acaba todas', async ({ page }, info) => {
  test.setTimeout(240000);
  const mock = seed({ plumas: 80, piezas: 6 });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  // La librería, acabada y sobre la mesa baja
  const p = pisoDe(mock);
  const mesa = p.layout.items.find((i) => i.id === 'mesa-baja');
  p.layout.items.push({ uid: 99, id: 'libreria-miniatura', x: mesa.x, y: mesa.y, rot: 2, tono: 0 });
  mock.db.piso_inventario[ANA.id]['libreria-miniatura'] = 1;
  await piso(page, mock);

  // 1 · La lectura de hoy da las 90 Plumas: llega la caja de la casa victoriana, con su primera pieza
  await expect(bocadillo(page)).toContainText('ya son una miniatura nueva: una casa victoriana en miniatura', { timeout: 15000 });
  await expect(bocadillo(page)).toContainText('Pieza 1 de 6');
  expect(yo(mock)).toMatchObject({ plumas: 10, piezas: 7 });
  expect(mock.db.piso_inventario[ANA.id]).toMatchObject({ 'libreria-miniatura': 1, 'casa-victoriana-miniatura-uno': 1 });
  expect(enPiso(mock)).toEqual(['libreria-miniatura']);
  await page.waitForTimeout(700);
  await shot(page, info, '1-caja-de-la-casa');

  // 2 · Se abre su caja y, desde Decorar, se coloca la casa (la librería sigue en la mesa baja)
  await abrirElPaquete(page, 'Colocarla en Decorar', { nota: 'La tienes en tu balda de Decorar' });
  await expect(page.locator('.ep-shelf')).toBeVisible({ timeout: 15000 });
  await page.locator('.ep-chip[data-cat="salon"]').click();
  const casa = page.getByRole('button', { name: /^Añadir casa victoriana en miniatura, 1 de 6/i });
  await expect(casa).toBeVisible();
  await page.waitForTimeout(500);
  await shot(page, info, '2-balda');
  await casa.click();
  await expect.poll(() => enPiso(mock), { timeout: 10000 }).toEqual(['casa-victoriana-miniatura-uno', 'libreria-miniatura']);
  await page.waitForTimeout(800);
  await shot(page, info, '3-colocada');

  // 3 · De vuelta al sillón, otra misión del día: la segunda pieza, montada donde la tenías; la librería, igual
  await page.getByRole('button', { name: /Volver al sillón/ }).click();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
  const otra = missionsOf(todayKey()).find((m) => !hechasHoy(mock).includes(m.id));
  yo(mock).plumas = 80;
  await page.evaluate((id) => window.__misiones.cumplir(id), otra.id);
  await expect(bocadillo(page)).toContainText('ya son una pieza nueva de tu casa victoriana en miniatura', { timeout: 15000 });
  await expect(bocadillo(page)).toContainText('Pieza 2 de 6');
  expect(enPiso(mock)).toEqual(['casa-victoriana-miniatura-dos', 'libreria-miniatura']);
  expect(yo(mock)).toMatchObject({ plumas: 0, piezas: 8 });
  await page.waitForTimeout(800);
  await shot(page, info, '4-segunda-pieza');
  await abrirElPaquete(page, 'Montarla en su sitio');
  await mirar(page, info, '4-segunda-pieza-vista', 'casa-victoriana-miniatura-dos');

  // 4 · Más adelante: la casa acabada y el barco en su quinta pieza, sobre la mesa baja; la lectura de hoy trae la sexta
  yo(mock).dias = {};
  Object.assign(yo(mock), { plumas: 80, piezas: 17 });
  Object.assign(mock.db.piso_inventario[ANA.id], { 'casa-victoriana-miniatura-dos': 0, 'casa-victoriana-miniatura': 1, 'barco-botella-miniatura-cinco': 1 });
  p.layout = {
    ...p.layout,
    items: p.layout.items.map((i) =>
      i.id === 'casa-victoriana-miniatura-dos' ? { ...i, id: 'casa-victoriana-miniatura' } : i.id === 'libreria-miniatura' ? { ...i, id: 'barco-botella-miniatura-cinco', tono: 0 } : i,
    ),
    ocultos: [{ uid: 99, id: 'libreria-miniatura', x: 0, y: 0, rot: 2, tono: 0 }],
  };
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await expect(bocadillo(page)).toContainText('Trae la última pieza de tu barco en botella.', { timeout: 15000 });
  expect(enPiso(mock)).toEqual(['barco-botella-miniatura', 'casa-victoriana-miniatura']);
  expect(yo(mock)).toMatchObject({ plumas: 10, piezas: 18 });
  await page.waitForTimeout(800);
  await shot(page, info, '5-todas');
  await abrirElPaquete(page, 'Montarla en su sitio', { nota: 'Con ella, tu barco en botella queda acabado.' });
  await mirar(page, info, '5-barco-acabado-vista', 'barco-botella-miniatura');

  // 5 · Con el barco acabado (18), desde la 1.177 la siguiente pieza empieza la torre del dragón; el barco se queda
  const tercera = missionsOf(todayKey()).find((m) => !hechasHoy(mock).includes(m.id));
  yo(mock).plumas = 80;
  await page.evaluate((id) => window.__misiones.cumplir(id), tercera.id);
  await expect(bocadillo(page)).toContainText('ya son una miniatura nueva: una torre del dragón', { timeout: 15000 });
  expect(yo(mock)).toMatchObject({ plumas: 0, piezas: 19 });
  expect(mock.db.piso_inventario[ANA.id]).toMatchObject({ 'barco-botella-miniatura': 1, 'torre-dragon-miniatura-uno': 1 });
  expect(enPiso(mock)).toEqual(['barco-botella-miniatura', 'casa-victoriana-miniatura']);
  expect(errores).toEqual([]);
});

test('las seis fases de la casa y del barco, sobre la mesa baja, vistas desde el sillón', async ({ page }, info) => {
  test.setTimeout(300000);
  const mock = seed({ misiones: false });
  const p = pisoDe(mock);
  const mesa = p.layout.items.find((i) => i.id === 'mesa-baja');
  await mock.attach(page, ANA);
  for (const [base, nombre, tono] of [
    ['casa-victoriana-miniatura', 'casa', 0],
    ['barco-botella-miniatura', 'barco', 0],
  ]) {
    for (const [k, suf] of SUF.entries()) {
      const id = base + suf;
      for (const s of SUF) mock.db.piso_inventario[ANA.id][base + s] = s === suf ? 1 : 0;
      p.layout = { ...p.layout, items: [...p.layout.items.filter((i) => !esMini(i.id)), { uid: 99, id, x: mesa.x, y: mesa.y, rot: 2, tono }] };
      await page.goto('/?inicio=habitacion');
      await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
      await page.waitForTimeout(1500);
      await mirar(page, info, `${nombre}-fase-${k + 1}`, id);
      // La acabada, también de noche, con sus luces encendidas
      if (k === SUF.length - 1) {
        await page.evaluate(() => window.__pisoLab?.()?.setHora?.('noche'));
        await page.waitForTimeout(800);
        await mirar(page, info, `${nombre}-noche`, id);
      }
    }
  }
});

// ── Las vitrinas: enseñan solas tus miniaturas y, al tocarlas, se ven de cerca; en una visita, las de quien te recibe ──
const BRUNO = { id: '22222222-2222-4222-8222-222222222222', email: 'bruno@ejemplo.test' };
const ACABADAS = ['libreria-miniatura', 'casa-victoriana-miniatura', 'barco-botella-miniatura'];
const EXPOSITORES = [
  { uid: 91, id: 'vitrina-miniaturas', x: 1, y: 8, rot: 2, tono: 0 },
  { uid: 92, id: 'aparador-miniaturas', x: 4, y: 8, rot: 2, tono: 0 },
  { uid: 93, id: 'torre-miniaturas', x: 8, y: 8, rot: 2, tono: 0 },
];

/** Toca un mueble de la escena 3D donde cae su centro (tras girar la vista hacia él). */
async function tocar(page, id) {
  const p = await page.evaluate((mueble) => window.__pisoLab?.()?.probe(mueble), id);
  expect(p, `se ve ${id}`).toBeTruthy();
  await page.mouse.click(p.x, p.y);
}

test('las vitrinas: tus tres miniaturas acabadas, de día y de noche, y de cerca al tocarlas', async ({ page }, info) => {
  test.setTimeout(180000);
  const mock = seed({ plumas: 0, piezas: 18 });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const p = pisoDe(mock);
  p.layout = { ...p.layout, items: [...p.layout.items, ...EXPOSITORES] };
  for (const id of [...ACABADAS, ...EXPOSITORES.map((e) => e.id)]) mock.db.piso_inventario[ANA.id][id] = 1;
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1500);
  for (const e of EXPOSITORES) await mirar(page, info, `expositor-${e.id}`, e.id);
  await page.evaluate(() => window.__pisoLab?.()?.setHora?.('noche'));
  await page.waitForTimeout(800);
  await mirar(page, info, 'expositor-vitrina-noche', 'vitrina-miniaturas');

  // Al tocar la vitrina, tus miniaturas de cerca, una a una
  await tocar(page, 'vitrina-miniaturas');
  const nota = page.getByRole('dialog', { name: 'Tus miniaturas' });
  await expect(nota).toBeVisible({ timeout: 10000 });
  await expect(nota.getByRole('heading')).toHaveText('Librería en miniatura');
  await expect(nota).toContainText('Acabada');
  await page.waitForTimeout(400);
  await shot(page, info, 'vitrina-de-cerca-1');
  await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota.getByRole('heading')).toHaveText('Casa victoriana en miniatura');
  await shot(page, info, 'vitrina-de-cerca-2');
  await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota.getByRole('heading')).toHaveText('Barco en botella');
  await expect(nota).toContainText('Acabado');
  await shot(page, info, 'vitrina-de-cerca-3');
  await page.keyboard.press('Escape');
  await expect(nota).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('la vitrina llega con la primera pieza, y en una visita enseña las del vecino', async ({ page }, info) => {
  test.setTimeout(180000);
  const mock = seed({ plumas: 80, piezas: 0 });
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  // Bruno, vecino del edificio, con la librería acabada y la casa en la segunda pieza, en su vitrina
  mock.db.vecinosSocial = true;
  mock.db.profiles.push({ user_id: BRUNO.id, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: BRUNO.id, edificio: 'edificio-1', puerta: '1B' });
  const suyo = starterRoom();
  suyo.items = [...suyo.items.filter((i) => i.id !== 'libros'), EXPOSITORES[0]];
  mock.db.pisos.push({ user_id: BRUNO.id, layout: suyo });
  mock.db.piso_cuentas[BRUNO.id] = { inicio_elegido: true, tickets: 10, sin_raro: 0 };
  mock.db.piso_inventario[BRUNO.id] = { 'vitrina-miniaturas': 1, 'libreria-miniatura': 1, 'casa-victoriana-miniatura-dos': 1 };
  mock.db.diarias[BRUNO.id] = { prendas: [], dias: {}, plumas: 0, piezas: 8 };

  // Tu primera pieza: Libo lo cuenta, con la vitrina
  await piso(page, mock);
  await expect(bocadillo(page)).toContainText('Y viene con una vitrina de cristal para enseñarlas.', { timeout: 15000 });
  expect(mock.db.piso_inventario[ANA.id]).toMatchObject({ 'libreria-miniatura-uno': 1, 'vitrina-miniaturas': 1 });
  await page.waitForTimeout(600);
  await shot(page, info, 'vitrina-llega');

  // Se abre su caja y, en la balda de Decorar, la vitrina
  await abrirElPaquete(page, 'Colocarla en Decorar', { nota: 'La caja traía también una vitrina de cristal' });
  await expect(page.locator('.ep-shelf')).toBeVisible({ timeout: 15000 });
  await page.locator('.ep-chip[data-cat="salon"]').click();
  await expect(page.getByRole('button', { name: /^Añadir vitrina de miniaturas/i })).toHaveCount(1);
  await page.getByRole('button', { name: /Volver al sillón/ }).click();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });

  // De visita en el piso de Bruno: su vitrina enseña las suyas (la librería acabada y la casa en la 2.ª pieza; el barco, tapado)
  await page.goto('/');
  const portal = await alEdificio(page);
  await portal.getByRole('button', { name: /Llamar y entrar en el piso de Bruno/ }).click({ timeout: 15000 });
  const visita = page.getByRole('dialog', { name: 'Piso de Bruno' });
  await expect(visita.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1200);
  await mirar(page, info, 'vitrina-de-bruno', 'vitrina-miniaturas');
  await tocar(page, 'vitrina-miniaturas');
  const nota = page.getByRole('dialog', { name: 'Las miniaturas de Bruno' });
  await expect(nota).toBeVisible({ timeout: 10000 });
  await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota.getByRole('heading')).toHaveText('Casa victoriana en miniatura');
  await expect(nota).toContainText('Pieza 2 de 6');
  await shot(page, info, 'vitrina-de-bruno-cerca');
  await nota.getByRole('button', { name: 'La siguiente' }).click();
  await expect(nota).toContainText('Llega con las Plumas, cuando acabe la casa victoriana en miniatura.');
  expect(errores).toEqual([]);
});
