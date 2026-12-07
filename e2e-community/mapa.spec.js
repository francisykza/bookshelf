// 1.188 · Mapa de Libotown (docs/qa/mapa/; Francisco, 1-12-2026, «Si adelante»): el botón «Mapa» al lado de volver en tu piso y
// en las escenas del edificio; el diálogo con los seis sitios (donde estás, marcado; el elegido, reforzado) e «Ir ahora», que va
// directamente con un fundido a madera oscura. Comprueba: se abre y se cierra en cada escena sin etiquetas del mundo visibles
// detrás; los carteles no se salen ni se pisan (360, 375 y 390 px); volver y el Atrás del móvil deshacen después el camino de
// siempre; y tras diez viajes no se queda ningún lienzo WebGL vivo de más. Supabase simulado y datos sintéticos (ninguna cuenta
// real). Emulación: no equivale a un móvil real. Capturas y vídeos en qa-report/mapa/<proyecto>/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ANA, mockAlmacen } from './almacenHelpers';
import { simularCafe } from './cafeMock';
import { PLANO_INICIAL, cuenta } from '../src/features/edificio/cafe/cafeCatalogo';

const DIR = join('qa-report', 'mapa');

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    // Los contextos WebGL que se crean, para contar los que siguen vivos (cada escena libera el suyo al desmontarse)
    const contextos = new Set();
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
      const ctx = original.call(this, tipo, ...resto);
      if (ctx && /webgl/i.test(tipo)) contextos.add(ctx);
      return ctx;
    };
    window.__glVivos = () => [...contextos].filter((g) => !g.isContextLost()).length;
    window.__glCreados = () => contextos.size;
  });
});

const shot = async (page, info, name) => {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
};

function mockMapa() {
  const mock = mockAlmacen({ tickets: 6313 });
  mock.db.casino = { fichas: 30, semana: 30 };
  return mock;
}
const CAFE = { inaugurado: true, nombre: 'La Última Página', nivel: 3, reputacion: 2400, granos: 1240, plano: structuredClone(PLANO_INICIAL), inventario: cuenta(PLANO_INICIAL) };

async function empezar(page, { movimiento = false } = {}) {
  const mock = mockMapa();
  await mock.attach(page, ANA);
  await simularCafe(page, structuredClone(CAFE));
  if (!movimiento) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await llegada(page, 'piso');
  return mock;
}

/** Espera a que la escena de `id` esté puesta (y el telón, quitado). */
async function llegada(page, id) {
  const t = { timeout: 30000 };
  if (id === 'piso') await expect(page.getByRole('button', { name: 'Al edificio', exact: true })).toBeVisible(t);
  if (id === 'vecinos') await expect(page.getByRole('dialog', { name: 'El edificio del puerto' }).locator('.ed-facade:not(.is-arriving)')).toBeVisible(t);
  if (id === 'cafe') await expect(page.locator('.cf3[data-ready="true"]')).toBeVisible(t);
  if (id === 'hotel') await expect(page.locator('canvas.hotel-canvas')).toBeVisible(t);
  if (id === 'almacen') await expect(page.locator('section.alm')).toHaveAttribute('data-ready', 'true', t);
  if (id === 'casino') await expect(page.getByRole('region', { name: 'El casino del sótano' })).toHaveAttribute('data-ready', 'true', t);
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, t);
  await expect(page.locator('.mapa-telon')).toHaveCount(0, t);
  await expect(page.locator('.mapa-boton:visible')).toHaveCount(1, t);
}

async function abrirMapa(page) {
  await page.locator('.mapa-boton:visible').click({ timeout: 15000 });
  const mapa = page.getByRole('dialog', { name: 'Mapa de Libotown' });
  await expect(mapa).toBeVisible();
  return mapa;
}

/** Con el mapa abierto: elige `id` e «Ir ahora»; espera a la escena. */
async function irA(page, mapa, id) {
  await mapa.locator(`.mapa-pin[data-lugar="${id}"]`).click();
  await expect(mapa.locator(`.mapa-pin[data-lugar="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
  await mapa.getByRole('button', { name: 'Ir ahora' }).click();
  await expect(mapa).toHaveCount(0);
  await llegada(page, id);
}

/**
 * El botón, junto a volver: en su fila, a su derecha, o (el casino en un móvil estrecho) justo debajo; siempre de 44 px, dentro
 * de la pantalla, sin nada encima y sin pisar volver, las divisas, el Directorio ni el «Plano» de la sala.
 */
async function alLadoDeVolver(page) {
  const m = await page.evaluate(() => {
    const visible = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const caja = (e) => {
      const r = e.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, h: r.height };
    };
    const boton = [...document.querySelectorAll('.mapa-boton')].find(visible);
    const volver = [...document.querySelectorAll('[data-atras].lt-volver')].find(visible);
    const a = caja(boton);
    const libre = boton.contains(document.elementFromPoint((a.l + a.r) / 2, (a.t + a.b) / 2));
    const vecinos = [volver, ...document.querySelectorAll('.lt-divisa, .ed-bar__dir, .cs3-plano, .sl3-plano')].filter((e) => e !== boton && visible(e)).map((e) => ({ que: e.className.toString().slice(0, 30), ...caja(e) }));
    return { a, v: caja(volver), vecinos, ancho: innerWidth, libre };
  });
  // Libo sube un poco sobre la fila (margin-top: -4 px; en el piso, la barra lo alinea a 2 px): a 4 px como mucho de volver
  const fila = Math.abs(m.a.t - m.v.t) <= 4.5 && m.a.l >= m.v.r;
  const debajo = Math.abs(m.a.l - m.v.l) < 1 && m.a.t >= m.v.b;
  expect(fila || debajo, `en la fila de volver o justo debajo: ${JSON.stringify({ mapa: m.a, volver: m.v })}`).toBe(true);
  expect(m.a.r).toBeLessThanOrEqual(m.ancho - 12);
  expect(m.a.h).toBeGreaterThanOrEqual(43.5);
  expect(m.libre, 'nada encima del botón').toBe(true);
  for (const o of m.vecinos) {
    const pisa = m.a.l < o.r + 4 && o.l < m.a.r + 4 && m.a.t < o.b + 4 && o.t < m.a.b + 4;
    expect(pisa, `no pisa ${o.que}`).toBe(false);
  }
  return fila ? 'fila' : 'debajo';
}

/** Con el mapa abierto: ninguna etiqueta del mundo de la escena se ve detrás. */
async function sinEtiquetasDetras(page) {
  const visibles = await page.evaluate(() =>
    [...document.querySelectorAll('[data-capa="etiquetas-mundo"], .lt-etiqueta-mundo')].flatMap((c) =>
      [c, ...c.querySelectorAll('*')].filter((e) => e.textContent.trim() && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getClientRects().length).map((e) => e.textContent.trim().slice(0, 30)),
    ),
  );
  expect(visibles, 'etiquetas del mundo visibles detrás del mapa').toEqual([]);
}

/** Los carteles: dentro del lienzo, sin pisarse y sin cortar su nombre; y la página sin scroll de lado. */
async function cartelesEnSuSitio(mapa) {
  const m = await mapa.evaluate((d) => {
    const L = d.querySelector('.mapa-lienzo').getBoundingClientRect();
    const pins = [...d.querySelectorAll('.mapa-pin')].map((p) => {
      const r = p.getBoundingClientRect();
      const n = p.querySelector('.mapa-pin__nombre');
      return { id: p.dataset.lugar, l: r.left, t: r.top, r: r.right, b: r.bottom, cortado: n.scrollWidth > n.clientWidth + 0.5, texto: n.textContent };
    });
    return { L: { l: L.left, t: L.top, r: L.right, b: L.bottom }, pins, scroll: document.documentElement.scrollWidth - innerWidth };
  });
  expect(m.scroll, 'sin scroll de lado').toBeLessThanOrEqual(0);
  for (const p of m.pins) {
    expect(p.cortado, `${p.texto}, entero`).toBe(false);
    expect(p.l, `${p.id} dentro (izq.)`).toBeGreaterThanOrEqual(m.L.l + 2);
    expect(p.r, `${p.id} dentro (der.)`).toBeLessThanOrEqual(m.L.r - 2);
    expect(p.t, `${p.id} dentro (arriba)`).toBeGreaterThanOrEqual(m.L.t + 2);
    expect(p.b, `${p.id} dentro (abajo)`).toBeLessThanOrEqual(m.L.b - 2);
  }
  for (let i = 0; i < m.pins.length; i += 1)
    for (let j = i + 1; j < m.pins.length; j += 1) {
      const a = m.pins[i];
      const b = m.pins[j];
      // 8 px de aire (el borde de píxel y la sombra dura van por fuera de la caja)
      const pisan = a.l < b.r + 8 && b.l < a.r + 8 && a.t < b.b + 8 && b.t < a.b + 8;
      expect(pisan, `${a.id} y ${b.id} no se pisan`).toBe(false);
    }
  return m.pins;
}

test('se abre y se cierra en cada escena, sin etiquetas detrás, y viaja directamente a los seis sitios', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await empezar(page);
  await alLadoDeVolver(page);
  await shot(page, info, '1-piso-boton');
  let mapa = await abrirMapa(page);
  await expect(mapa.locator('.mapa-pin[aria-current="location"]')).toHaveAttribute('data-lugar', 'piso');
  await expect(mapa.getByRole('button', { name: 'Ir ahora' })).toBeDisabled();
  // Hasta entrar una vez en tu café (en este aparato), el mapa no sabe cómo lo llamaste
  await expect(mapa.locator('.mapa-pin[data-lugar="cafe"] .mapa-pin__nombre')).toHaveText('Tu café');
  await cartelesEnSuSitio(mapa);
  // 1.221 · El marco artesanal no se sale a lo ancho: ni la página ni el diálogo pasan del borde de la pantalla
  const ancho = await page.evaluate(() => {
    const r = document.querySelector('.mapa-modal').getBoundingClientRect();
    return { pagina: document.documentElement.scrollWidth <= innerWidth, dialogo: r.left >= 0 && r.right <= innerWidth };
  });
  expect(ancho).toEqual({ pagina: true, dialogo: true });
  await shot(page, info, '2-mapa-en-tu-piso');
  // Elegir no viaja: el pie cambia y «Ir ahora» se enciende
  await mapa.locator('.mapa-pin[data-lugar="hotel"]').click();
  await expect(mapa.locator('.mapa-pie__nombre')).toHaveText('Gran Hotel');
  await expect(mapa.getByRole('button', { name: 'Ir ahora' })).toBeEnabled();
  await shot(page, info, '3-mapa-elegido-hotel');
  // Escape lo cierra y deja la escena como estaba
  await page.keyboard.press('Escape');
  await expect(mapa).toHaveCount(0);
  await llegada(page, 'piso');

  const ruta = ['vecinos', 'cafe', 'hotel', 'almacen', 'casino', 'piso'];
  let n = 4;
  for (const id of ruta) {
    mapa = await abrirMapa(page);
    await irA(page, mapa, id);
    await page.waitForTimeout(800);
    if (id !== 'piso') await alLadoDeVolver(page);
    // Abierto aquí: donde estás, marcado; nada del mundo detrás; la × lo cierra
    mapa = await abrirMapa(page);
    await expect(mapa.locator('.mapa-pin[aria-current="location"]')).toHaveAttribute('data-lugar', id);
    // Al abrir se elige lo primero pendiente de otro sitio; tocando el de aquí, el pie lo dice y no deja ir
    await mapa.locator(`.mapa-pin[data-lugar="${id}"]`).click();
    await expect(mapa.locator('.mapa-pie__linea')).toHaveText('Estás aquí ahora mismo');
    await expect(mapa.getByRole('button', { name: 'Ir ahora' })).toBeDisabled();
    // Después de entrar en él, tu café ya se llama como lo llamaste
    if (id !== 'vecinos') await expect(mapa.locator('.mapa-pin[data-lugar="cafe"] .mapa-pin__nombre')).toHaveText('La Última Página');
    await sinEtiquetasDetras(page);
    await shot(page, info, `${n}-mapa-en-${id}`);
    await mapa.getByRole('button', { name: 'Cerrar el mapa' }).click();
    await expect(mapa).toHaveCount(0);
    await llegada(page, id);
    await shot(page, info, `${n}b-${id}`);
    n += 1;
  }
  expect(errores).toEqual([]);
});

test('volver y el Atrás del móvil deshacen el camino de siempre (casino → hotel → calle → tu piso)', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await empezar(page);
  // Con los botones de volver
  await irA(page, await abrirMapa(page), 'casino');
  const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
  // Llegar por el mapa no es el modo «directo» de Libo: volver dice «Al Gran Hotel», no «A tu piso»
  await expect(hotel.getByRole('button', { name: 'Al Gran Hotel', exact: true })).toBeVisible();
  await shot(page, info, '10-casino-por-el-mapa');
  await hotel.getByRole('button', { name: 'Al Gran Hotel', exact: true }).click();
  await llegada(page, 'hotel');
  // Sin la limusina: directamente en la plaza
  await expect(hotel.getByRole('button', { name: 'Al edificio', exact: true })).toBeVisible();
  await shot(page, info, '11-volver-plaza-del-hotel');
  await hotel.getByRole('button', { name: 'Al edificio', exact: true }).click();
  await llegada(page, 'vecinos');
  await page.getByRole('dialog', { name: 'El edificio del puerto' }).getByRole('button', { name: 'A tu piso', exact: true }).click();
  await llegada(page, 'piso');
  await shot(page, info, '12-volver-tu-piso');
  // Con el Atrás del móvil
  await irA(page, await abrirMapa(page), 'casino');
  await page.goBack();
  await llegada(page, 'hotel');
  await expect(page.getByRole('region', { name: 'El casino del sótano' })).toHaveCount(0);
  await page.goBack();
  await llegada(page, 'vecinos');
  await page.goBack();
  await llegada(page, 'piso');
  // Y de un sitio a otro sin pasar por casa: del almacén al café, Atrás vuelve a la calle (el camino del café)
  await irA(page, await abrirMapa(page), 'almacen');
  await irA(page, await abrirMapa(page), 'cafe');
  await page.goBack();
  await llegada(page, 'vecinos');
  await page.goBack();
  await llegada(page, 'piso');
  // En tu piso no queda historial de la app por debajo
  expect(await page.evaluate(() => history.state?.bookshelf?.depth)).toBe(0);
  expect(errores).toEqual([]);
});

test('a 375 px los carteles caben y no se pisan', async ({ page }, info) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 375, height: 812 });
  await empezar(page);
  const mapa = await abrirMapa(page);
  const pins = await cartelesEnSuSitio(mapa);
  expect(pins).toHaveLength(6);
  await shot(page, info, '13-mapa-375');
});

test('diez viajes con fundido: como mucho un lienzo WebGL vivo', async ({ page }, info) => {
  test.setTimeout(300000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await empezar(page, { movimiento: true });
  const vivos = [];
  const ruta = ['casino', 'cafe', 'almacen', 'vecinos', 'hotel', 'piso', 'casino', 'almacen', 'cafe', 'piso'];
  for (const [i, id] of ruta.entries()) {
    const mapa = await abrirMapa(page);
    await mapa.locator(`.mapa-pin[data-lugar="${id}"]`).click();
    await mapa.getByRole('button', { name: 'Ir ahora' }).click();
    // El telón: madera oscura por encima de todo
    if (i === 0) {
      const telon = page.locator('.mapa-telon');
      await expect(telon).toBeAttached();
      const z = await telon.evaluate((t) => [getComputedStyle(t).zIndex, getComputedStyle(t).backgroundColor]);
      expect(z).toEqual(['1070', 'rgb(43, 29, 22)']);
      // Casi al final del fundido de entrada (250 ms): echado del todo dura lo que tarda en ponerse la escena, a veces un fotograma
      await page.waitForTimeout(200);
      await page.screenshot({ path: join(DIR, info.project.name, '14-telon.png') });
    }
    await llegada(page, id);
    await page.waitForTimeout(600);
    vivos.push(await page.evaluate(() => window.__glVivos()));
  }
  const creados = await page.evaluate(() => window.__glCreados());
  test.info().annotations.push({ type: 'webgl', description: `vivos tras cada viaje: ${vivos.join(', ')}; creados: ${creados}` });
  console.log(`[${info.project.name}] WebGL vivos tras cada viaje: ${vivos.join(', ')} · creados en total: ${creados}`);
  for (const v of vivos) expect(v).toBeLessThanOrEqual(1);
  expect(errores).toEqual([]);
});
