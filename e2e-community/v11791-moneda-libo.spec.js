// 1.179.1 · Las monedas ya no tapan a Libo (Francisco, 29-11-2026: «muy frecuentemente pulsas las monedas en lugar de a libo»).
// Hasta la 1.179.0 la moneda del saldo y su cifra se dibujaban sobre las patas de Libo y su zona de toque (44 px) cubría la mitad
// de abajo de su cuerpo: tocarle ahí abría la nota de los Libocoins. Aquí se comprueba, en tu piso, el portal, tu piso del
// edificio y el café, que todo lo que se ve de Libo es de Libo al tocarlo, que la moneda se sigue tocando en 44 px junto a su
// pata y que ninguna de las dos zonas pisa a la otra. Supabase simulado y una cuenta de prueba (ninguna cuenta real).
// Emulación: no equivale a un Android ni a un iPhone reales.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { NEIGHBOURS } from '../src/features/edificio/demo.js';
import { simularCafe } from './cafeMock';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v11791-moneda-libo');

test.use({ video: 'on' });

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: NEIGHBOURS.find((n) => n.id === '1a').room() });
  // Cuatro cifras: la más ancha que se ve normalmente
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 1250, sin_raro: 0 };
  return mock;
}
const moneda = (page) => page.locator('.libo-saldo');
const nota = (page) => page.getByRole('dialog', { name: 'Tus Libocoins' });
const hoy = (page) => page.getByRole('dialog', { name: /^Libo/ });

/**
 * Mide a Libo píxel a píxel: de su dibujo (la pose que se ve), los puntos opacos en una rejilla de 4 px, y a quién le llega un
 * toque en cada uno. Devuelve cuántos van a la moneda, la caja de la moneda y la del dibujo opaco de Libo.
 */
async function medir(page) {
  return page.evaluate(async () => {
    const img = document.querySelector('.libo-rincon__gato img');
    await img.decode().catch(() => {});
    const r = img.getBoundingClientRect();
    const c = document.createElement('canvas');
    c.width = Math.round(r.width);
    c.height = Math.round(r.height);
    const ctx = c.getContext('2d');
    // object-fit: contain, abajo y centrado
    const k = Math.min(c.width / img.naturalWidth, c.height / img.naturalHeight);
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    const ox = (c.width - w) / 2;
    const oy = c.height - h;
    ctx.drawImage(img, ox, oy, w, h);
    const datos = ctx.getImageData(0, 0, c.width, c.height).data;
    const gato = document.querySelector('.libo-rincon__gato');
    const saldo = document.querySelector('.libo-saldo');
    let total = 0;
    const aMoneda = [];
    const fuera = [];
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (let y = 2; y < c.height; y += 4)
      for (let x = 2; x < c.width; x += 4) {
        if (datos[(y * c.width + x) * 4 + 3] < 200) continue;
        total += 1;
        const px = r.left + x;
        const py = r.top + y;
        x0 = Math.min(x0, px);
        y0 = Math.min(y0, py);
        x1 = Math.max(x1, px);
        y1 = Math.max(y1, py);
        const el = document.elementFromPoint(px, py);
        if (saldo?.contains(el)) aMoneda.push([Math.round(px), Math.round(py)]);
        else if (!gato.contains(el)) fuera.push([Math.round(px), Math.round(py), el?.className?.baseVal ?? el?.className ?? el?.tagName]);
      }
    const s = saldo?.getBoundingClientRect();
    // Otros controles visibles que pisa la caja de la moneda
    const pisa = [];
    for (const el of document.querySelectorAll('button, a[href], [role=button], input, select')) {
      if (el.closest('.libo-rincon') || !s) continue;
      const b = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (!b.width || !b.height || cs.visibility === 'hidden' || cs.pointerEvents === 'none') continue;
      if (b.x < s.x + s.width - 0.5 && s.x < b.x + b.width - 0.5 && b.y < s.y + s.height - 0.5 && s.y < b.y + b.height - 0.5) pisa.push(el.getAttribute('aria-label') || el.textContent.trim().slice(0, 30) || el.className);
    }
    return {
      total,
      aMoneda,
      fuera,
      cuerpo: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 },
      pisa,
      saldo: s && { x: s.x, y: s.y, width: s.width, height: s.height },
      gato: (({ x, y, width, height }) => ({ x, y, width, height }))(gato.getBoundingClientRect()),
      // La zona de toque de Libo empieza donde su ::before (se alarga a la izquierda según la pose)
      zona: { x: gato.getBoundingClientRect().x + parseFloat(getComputedStyle(gato, '::before').left) },
      // Lo que se alarga de pie (la variable del rincón; las poses anchas la cambian solo en el botón)
      base: parseFloat(getComputedStyle(gato.closest('.libo-rincon')).getPropertyValue('--libo-toque-izq')) || 11,
    };
  });
}

/** Libo es de Libo en todo su dibujo; la moneda, tocable en 44 px, junto a él y sin pisarle. */
async function comprobar(page, donde, info) {
  await page.waitForTimeout(700);
  const m = await medir(page);
  // Captura de cerca con las zonas de toque marcadas (verde, Libo; rojo, la moneda) y los puntos de Libo que se lleva la moneda
  await page.evaluate((puntos) => {
    const capa = document.createElement('div');
    capa.id = 'zonas-prueba';
    capa.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999';
    const caja = (sel, color) => {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      // Con lo que se alarga su ::before (la zona de Libo, desde la 1.179.1); en la moneda, nada
      const pb = getComputedStyle(el, '::before');
      const izq = pb.content === 'none' ? 0 : Math.max(0, -parseFloat(pb.left) || 0);
      const arr = pb.content === 'none' ? 0 : Math.max(0, -parseFloat(pb.top) || 0);
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;left:${r.x - izq}px;top:${r.y - arr}px;width:${r.width + izq}px;height:${r.height + arr}px;outline:1px solid ${color};background:${color}22`;
      capa.append(d);
    };
    caja('.libo-rincon__gato', '#1db954');
    caja('.libo-saldo', '#e0245e');
    for (const [x, y] of puntos) {
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;left:${x - 1}px;top:${y - 1}px;width:3px;height:3px;background:#e0245e`;
      capa.append(d);
    }
    document.body.append(capa);
  }, m.aMoneda);
  const x = Math.max(0, Math.min(m.saldo.x, m.gato.x) - 40);
  const y = Math.max(0, Math.min(m.saldo.y, m.gato.y) - 30);
  const vp = page.viewportSize();
  await page.screenshot({
    path: join(DIR, info.project.name, `zonas-${donde.replaceAll(' ', '-')}.png`),
    clip: { x, y, width: Math.min(160, vp.width - x), height: Math.min(130, vp.height - y) },
    scale: 'device',
  });
  await page.evaluate(() => document.getElementById('zonas-prueba')?.remove());
  info.annotations.push({ type: donde, description: `${m.aMoneda.length} de ${m.total} puntos de Libo abren la moneda; otros: ${[...new Set(m.fuera.map((p) => p[2]))].join(" | ")}` });
  expect(m.total, `${donde}: se ve a Libo`).toBeGreaterThan(40);
  expect(m.aMoneda, `${donde}: puntos de Libo que abren la moneda`).toEqual([]);
  expect(m.fuera, `${donde}: puntos de Libo que se lleva otra cosa`).toEqual([]);
  expect(m.pisa, `${donde}: controles que pisa la moneda`).toEqual([]);
  expect(m.saldo.width, `${donde}: moneda de 44 px`).toBeGreaterThanOrEqual(44);
  expect(m.saldo.height, `${donde}: moneda de 44 px`).toBeGreaterThanOrEqual(44);
  // Las dos zonas de toque no se pisan: la de Libo (su botón más lo que se alarga a la izquierda para cubrir su dibujo) y la moneda
  // (con las poses anchas la de Libo se alarga más y pasa por encima: eso lo cubre la comprobación de los puntos)
  const borde = m.gato.x - m.base;
  expect(m.saldo.x + m.saldo.width, `${donde}: la moneda acaba donde empieza Libo`).toBeLessThanOrEqual(borde + 0.5);
  expect(m.zona.x, `${donde}: la zona de Libo llega al menos a ese borde`).toBeLessThanOrEqual(borde + 0.5);
  // Y sigue junto a su pata: pegada a la zona de Libo y a la altura de sus pies
  expect(borde - (m.saldo.x + m.saldo.width), `${donde}: pegada a Libo`).toBeLessThanOrEqual(1);
  expect(m.saldo.y + m.saldo.height, `${donde}: a la altura de sus pies`).toBeGreaterThanOrEqual(m.cuerpo.y + m.cuerpo.height - 8);
  // Un toque en el centro de la moneda abre su nota (se cierra con su cruz)
  await page.mouse.click(m.saldo.x + m.saldo.width / 2, m.saldo.y + m.saldo.height / 2);
  await expect(nota(page)).toBeVisible();
  await nota(page).getByRole('button', { name: 'Cerrar' }).click();
  await expect(nota(page)).toHaveCount(0);
  return m;
}

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('tocar a Libo es tocar a Libo, y la moneda sigue a mano junto a su pata', async ({ page }, info) => {
  test.setTimeout(180000);
  const shot = (name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
  const mock = seed();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await mock.attach(page, ANA);
  await simularCafe(page, { inaugurado: true, nombre: 'El Rincón', nivel: 1, granos: 12 });
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await expect(moneda(page)).toHaveAttribute('data-saldo', '1250', { timeout: 15000 });

  // 1 · Tu piso
  await comprobar(page, 'tu piso', info);
  await shot('1-piso');
  // Tocar las patas de Libo (lo más bajo de su dibujo, a la izquierda) abre su tarjeta, no la nota
  const m = await medir(page);
  await page.mouse.click(m.cuerpo.x + 6, m.cuerpo.y + m.cuerpo.height - 6);
  await expect(hoy(page)).toBeVisible();
  await expect(nota(page)).toHaveCount(0);
  await shot('2-patas-abren-libo');
  await page.keyboard.press('Escape');
  await expect(hoy(page)).toHaveCount(0);
  await expect(nota(page)).toHaveCount(0);

  // 2 · El portal
  await page.locator('.plab-bar > .px-btn').click();
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await expect(portal.locator('.ed-facade')).toBeVisible({ timeout: 20000 });
  await expect(portal.locator('.ed-facade')).not.toHaveClass(/is-arriving/, { timeout: 8000 });
  await expect(moneda(page)).toBeVisible();
  await comprobar(page, 'portal', info);
  await shot('3-portal');

  // 3 · Tu piso del edificio (a la izquierda, Decorar y el armario: la moneda no los tapa)
  await portal.locator('.ed-window--mine').click();
  await expect(page.locator('.ep-corner--right')).toBeVisible({ timeout: 20000 });
  await expect(moneda(page)).toBeVisible();
  const p = await comprobar(page, 'tu piso del edificio', info);
  for (const b of await page.locator('.ep-corner--left3, .ep-corner--left').all()) {
    if (!(await b.isVisible())) continue;
    const bb = await b.boundingBox();
    expect(bb.x + bb.width, 'Decorar y el armario quedan fuera de la moneda').toBeLessThanOrEqual(p.saldo.x + 0.5);
  }
  await shot('4-tu-piso');
  await page.getByRole('button', { name: 'Volver al portal' }).click();
  await expect(portal.locator('.ed-facade')).toBeVisible({ timeout: 20000 });

  // 4 · El café, con Libo arriba
  await portal.getByRole('button', { name: 'Entrar en el café-librería del bajo' }).click();
  const cafe = page.getByRole('dialog', { name: 'El café-librería del bajo' });
  await expect(cafe.locator('.cf3[data-ready="true"]')).toBeVisible({ timeout: 25000 });
  await expect(moneda(page)).toBeVisible();
  await comprobar(page, 'café', info);
  await shot('5-cafe');
  expect(errores).toEqual([]);
});
