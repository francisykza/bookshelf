// 1.186 · Libotown Design System, Fase 2 (docs/DESIGN_SYSTEM.md; Francisco, 1-12-2026, «Sí, Fase 2»): el HUD de las escenas.
// En tu piso, la calle, el café-librería, el hotel, el casino, el almacén, el vestíbulo y la sala de lectura: volver con
// `SceneBackButton` arriba a la izquierda y la divisa del sitio con `CurrencyPill` arriba a la derecha, las dos a 12 px de la zona
// segura y encima de todo lo de la escena; sin las franjas azul marino u oscuras; lo que cada sala ancla arriba, por debajo de
// la fila del HUD; los letreros de cada escena, marcados como etiquetas del mundo. La nota de la divisa se cierra con Escape sin
// cerrar la escena, y volver lleva a donde dice. Supabase simulado y datos sintéticos (ninguna cuenta real). Emulación: no
// equivale a un móvil real. Capturas y vídeos en qa-report/design-system/fase2/<proyecto>/ (con DS_FASE=antes, solo las
// capturas de antes de cambiar nada, sin comprobaciones).
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';
import { ANA, mockAlmacen } from './almacenHelpers';
import { simularCafe } from './cafeMock';
import { alEdificio } from './entrada';
import { PLANO_INICIAL, cuenta } from '../src/features/edificio/cafe/cafeCatalogo';
import { CATALOGO_LIBROS } from '../src/features/edificio/cafe/cafeCatalogoLibros';
import { dayKey } from '../src/domain/dates';

const DIR = join('qa-report', 'design-system', 'fase2');
const ANTES = process.env.DS_FASE === 'antes';
const PREFIJO = ANTES ? 'antes-' : '';
// La fila del HUD (--hud-alto, tokens.css): 12 px de zona segura y 52 de la fila
const HUD_ALTO = 64;

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
const shot = async (page, info, name) => {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(DIR, info.project.name, `${PREFIJO}${name}.png`) });
};

/**
 * El HUD de la escena: volver (`volver`, su texto) a 12 px de arriba y de la izquierda, de 44 px, con `data-atras` y sin nada
 * encima; las divisas (`divisas`, ids de divisas.js) a 12 px de arriba, la última a 12 px de la derecha, sin nada encima; y la
 * barra que lo lleva, sin fondo.
 */
async function hud(page, volver, divisas = []) {
  if (ANTES) return;
  const boton = page.getByRole('button', { name: volver, exact: true });
  await expect(boton).toBeVisible({ timeout: 15000 });
  // La pantalla de carga se va con un fundido: se mide cuando ya no está
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, { timeout: 20000 });
  await expect(boton).toHaveAttribute('data-atras', '');
  const m = await page.evaluate(
    ([volver, divisas]) => {
      // El que se ve: desde la 1.187 la biblioteca cerrada (montada, escondida) también lleva su «A tu piso»
      const visible = (e) => (e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : e.offsetParent !== null);
      const btn = [...document.querySelectorAll('[data-atras].lt-volver')].find((e) => e.textContent.trim() === volver && visible(e));
      const r = btn.getBoundingClientRect();
      const libre = (el) => {
        const q = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2));
      };
      const barra = btn.closest('.ed-bar, .plab-bar, .visita-lector__bar');
      const cs = barra && getComputedStyle(barra);
      return {
        izq: r.left,
        arriba: r.top,
        alto: r.height,
        libre: libre(btn),
        tapa: (() => {
          const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return t && !btn.contains(t) ? `${t.tagName}.${String(t.className).slice(0, 60)}` : null;
        })(),
        fondo: cs ? [cs.backgroundImage, cs.backgroundColor] : null,
        divisas: divisas.map((id) => {
          const d = document.querySelector(`.lt-divisa--${id}`);
          if (!d) return null;
          const q = d.getBoundingClientRect();
          return { arriba: q.top, der: innerWidth - q.right, libre: libre(d.querySelector('button')) };
        }),
      };
    },
    [volver, divisas],
  );
  expect(m.izq, 'volver, a 12 px de la izquierda').toBeCloseTo(12, 0);
  expect(m.arriba, 'volver, a 12 px de arriba').toBeCloseTo(12, 0);
  expect(m.alto).toBeGreaterThanOrEqual(43.5);
  expect(m.libre, `nada encima de volver (lo tapa: ${m.tapa})`).toBe(true);
  if (m.fondo) expect(m.fondo, 'la barra, sin franja').toEqual(['none', 'rgba(0, 0, 0, 0)']);
  m.divisas.forEach((d, i) => {
    expect(d, divisas[i]).toBeTruthy();
    expect(d.arriba, `${divisas[i]}, a 12 px de arriba`).toBeCloseTo(12, 0);
    expect(d.libre, `nada encima de ${divisas[i]}`).toBe(true);
  });
  if (m.divisas.length) {
    expect(m.divisas.at(-1).der).toBeGreaterThanOrEqual(12);
    expect(m.divisas.at(-1).der).toBeLessThanOrEqual(16);
  }
}

/** Lo que la escena ancla arriba (selectores visibles) empieza debajo de la fila del HUD. */
async function debajoDelHud(page, selectores) {
  if (ANTES) return;
  for (const sel of selectores) {
    const caja = await page.locator(sel).first().boundingBox();
    expect(caja, sel).toBeTruthy();
    expect(caja.y, `${sel}, debajo del HUD`).toBeGreaterThanOrEqual(HUD_ALTO - 0.5);
  }
}

/** Los letreros de la escena, marcados como etiquetas del mundo. */
async function etiquetas(page, sel) {
  if (ANTES) return;
  await expect(page.locator(`${sel}[data-capa="etiquetas-mundo"]`)).toHaveCount(1);
}

function mockBase() {
  const mock = createMockSupabase({
    edificio_vecinos: [],
    piso_cuentas: { [ANA.id]: { inicio_elegido: true, tickets: 6313, sin_raro: 0 } },
    piso_inventario: { [ANA.id]: { sillon: 1 } },
  });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  return mock;
}

async function alHotel(page, mock) {
  await mock.attach(page, ANA);
  await page.goto('/');
  await alEdificio(page);
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await portal.getByRole('button', { name: 'Coger la limusina al Gran Hotel' }).click({ timeout: 15000 });
  const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
  await expect(hotel.locator('canvas.hotel-canvas')).toBeVisible({ timeout: 15000 });
  return hotel;
}
async function porDirectorio(hotel, nombre) {
  await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 15000 });
  await hotel.getByRole('dialog', { name: 'Directorio' }).getByRole('button', { name: nombre }).click();
}

// Fase 3: «Plano» es el Button del sistema (pequeño: se dibuja en 36 px y se toca en 44); abre y cierra su mapa
async function planoDelSistema(plano, mapa) {
  await expect(plano).toHaveClass(/lt-btn/);
  expect(await plano.evaluate((n) => getComputedStyle(n).fontFamily)).toMatch(/Lora/);
  await plano.click();
  await expect(plano).toHaveAttribute('aria-expanded', 'true');
  await expect(mapa).toBeVisible();
  await plano.click();
  await expect(mapa).toHaveCount(0);
}

test('tu piso y la calle: volver, sin franja; «A tu piso» vuelve a casa', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = mockBase();
  await mock.attach(page, ANA);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Al edificio', exact: true })).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(2500);
  await hud(page, 'Al edificio');
  await shot(page, info, '1-piso');
  const portal = await alEdificio(page);
  await expect(portal.locator('.ed-facade:not(.is-arriving)')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1500);
  await hud(page, 'A tu piso');
  await etiquetas(page, '.ed-facade__flats');
  await shot(page, info, '2-calle');
  if (!ANTES) {
    await portal.getByRole('button', { name: 'A tu piso', exact: true }).click();
    await expect(portal).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Al edificio', exact: true })).toBeVisible();
  }
  expect(errores).toEqual([]);
});

test('la librería: los granos en su cápsula y Libo debajo, sin tapar nada', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = mockBase();
  await mock.attach(page, ANA);
  const libros = CATALOGO_LIBROS.filter((c) => c.genero === 'novela')
    .slice(0, 4)
    .map((c) => ({ clave: c.clave, titulo: c.titulo, genero: 'novela', balda: 1 }));
  await simularCafe(
    page,
    { inaugurado: true, nombre: 'Taza y Lomo', nivel: 3, reputacion: 2400, granos: 1240, plano: structuredClone(PLANO_INICIAL), inventario: cuenta(PLANO_INICIAL), libros: { bienvenida: true, libros } },
    { clientes: { hoy: dayKey(), semillas: [2100, 1000, 8919], quienes: [3], frases: [10] } },
  );
  await page.goto('/');
  const portal = await alEdificio(page);
  await portal.getByRole('button', { name: 'Entrar en el café-librería del bajo' }).click({ timeout: 15000 });
  const cafe = page.getByRole('dialog', { name: 'El café-librería del bajo' });
  await expect(cafe.locator('.cf3[data-ready="true"]')).toBeVisible({ timeout: 20000 });
  await page.waitForFunction(() => window.__cafe3d?.settled() && window.__cafe3d.renders() > 0);
  await page.waitForTimeout(1500);
  await hud(page, 'Al edificio', ['granos']);
  await debajoDelHud(page, ['.cf3-placa', '.libo-rincon', '.cf3-hud__der button']);
  await etiquetas(page, '.cf3-tags');
  if (!ANTES) {
    await expect(cafe.locator('.cf3-granos button')).toHaveAttribute('aria-label', '1.240 granos');
    await expect(cafe.locator('.cf3-granos .lt-divisa__cifra')).toHaveText('1.240');
    // Libo, debajo de la cápsula y sin montarse en los botones del café
    const granos = await cafe.locator('.cf3-granos').boundingBox();
    const libo = await page.locator('.libo-rincon').boundingBox();
    expect(libo.y).toBeGreaterThanOrEqual(granos.y + granos.height);
  }
  await shot(page, info, '3-libreria');
  expect(errores).toEqual([]);
});

test('el hotel y el casino: Directorio en la fila; fichas y garbanzos arriba; el plano, debajo', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = mockBase();
  mock.db.casino = { fichas: 30, semana: 30 };
  const hotel = await alHotel(page, mock);
  await expect(hotel.locator('.gh-art')).not.toHaveClass(/is-walking/, { timeout: 8000 });
  await page.waitForTimeout(1000);
  await hud(page, 'Al edificio');
  await etiquetas(page, '.gh-zones');
  if (!ANTES) {
    const dir = await hotel.getByRole('button', { name: 'Directorio' }).boundingBox();
    expect(dir.y).toBeCloseTo(12, 0);
    expect(info.project.use.viewport.width - (dir.x + dir.width)).toBeCloseTo(12, 0);
  }
  await shot(page, info, '4-hotel');
  await porDirectorio(hotel, /Casino del sótano/);
  const casino = hotel.getByRole('region', { name: 'El casino del sótano' });
  await expect(casino).toHaveAttribute('data-ready', 'true', { timeout: 15000 });
  await page.waitForFunction(() => window.__casino3d?.renders() > 0 && window.__casino3d.settled());
  await page.waitForTimeout(800);
  await hud(page, 'Al Gran Hotel', ['fichas', 'garbanzos']);
  await debajoDelHud(page, ['.cs3-plano']);
  if (!ANTES) await planoDelSistema(casino.locator('.cs3-plano'), casino.locator('.cs3-mapa'));
  await etiquetas(page, '.cs3-tags');
  if (!ANTES) {
    await expect(casino.locator('.lt-divisa--fichas button')).toHaveAttribute('aria-label', '30 fichas');
    // Las cifras ya no se repiten en el marcador de abajo
    await expect(casino.locator('.gh-21__purse')).toHaveCount(0);
  }
  await shot(page, info, '5-casino');
  expect(errores).toEqual([]);
});

test('el almacén: los Libocoins arriba; la nota se cierra con Escape y volver lleva a la calle del hotel', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = mockAlmacen({ tickets: 6313 });
  const hotel = await alHotel(page, mock);
  await porDirectorio(hotel, /almacén/i);
  const alm = hotel.locator('section.alm');
  await expect(alm).toHaveAttribute('data-ready', 'true', { timeout: 15000 });
  await page.waitForFunction(() => window.__almacen3d?.renders() > 0);
  await page.waitForTimeout(1500);
  await hud(page, 'Al Gran Hotel', ['libocoins']);
  await etiquetas(page, '.alm-tags');
  await shot(page, info, '6-almacen');
  if (ANTES) return;
  await expect(alm.locator('.lt-divisa--libocoins button')).toHaveAttribute('aria-label', '6.313 Libocoins');
  // La nota: se abre debajo, dentro de la pantalla; Escape la cierra a ella y no a la escena
  await alm.locator('.lt-divisa--libocoins button').click();
  const nota = alm.getByRole('note');
  await expect(nota).toBeVisible();
  await expect(nota).toContainText('Libocoins.');
  const caja = await nota.boundingBox();
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(info.project.use.viewport.width);
  await shot(page, info, '6b-almacen-nota');
  await page.keyboard.press('Escape');
  await expect(nota).toBeHidden();
  await expect(alm).toBeVisible();
  await expect(hotel).toBeVisible();
  // Volver: a la calle del hotel (la fachada)
  await hotel.getByRole('button', { name: 'Al Gran Hotel', exact: true }).click();
  await expect(alm).toHaveCount(0);
  await expect(hotel.locator('canvas.hotel-canvas')).toBeVisible();
  await hud(page, 'Al edificio');
  expect(errores).toEqual([]);
});

test('el vestíbulo y la sala de lectura: volver arriba y lo de la sala, debajo', async ({ page }, info) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = mockBase();
  mock.db.sala = { lomos: [{ id: 'l1', titulo: 'El faro del fin', alias: 'Alguien', mio: false }], saludos: [] };
  const hotel = await alHotel(page, mock);
  await porDirectorio(hotel, /Vestíbulo/);
  const vest = hotel.getByRole('region', { name: 'El vestíbulo' });
  await expect(vest).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(2500);
  await hud(page, 'Al Gran Hotel');
  await etiquetas(page, '.rcp-tags');
  await shot(page, info, '7-vestibulo');
  await hotel.getByRole('button', { name: 'Al Gran Hotel' }).click();
  await porDirectorio(hotel, /Café-biblioteca/);
  const sala = hotel.getByRole('region', { name: 'La sala de lectura' });
  await expect(sala).toHaveAttribute('data-ready', 'true', { timeout: 15000 });
  await page.waitForFunction(() => window.__sala3d?.renders() > 0 && window.__sala3d.settled());
  await page.waitForTimeout(800);
  await hud(page, 'Al Gran Hotel');
  await debajoDelHud(page, ['.sl3-plano']);
  if (!ANTES) await planoDelSistema(sala.locator('.sl3-plano'), sala.locator('.sl3-mapa'));
  await etiquetas(page, '.sl3-tags');
  await shot(page, info, '8-sala-lectura');
  expect(errores).toEqual([]);
});
