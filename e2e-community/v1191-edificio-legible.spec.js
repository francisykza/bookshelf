// 1.191 · El edificio, legible (bloque 5 de docs/qa/app-intuitiva.md; Francisco eligió la maqueta A, «con su nombre»): el
// telefonillo y el buzón una vez y media más grandes y lo que se toca con ellos también, con sus plaquitas «Telefonillo» y
// «Buzón» en el zócalo, a la misma altura, que no se pisan con nada y que, al tocarlas, abren lo suyo; el aviso del café, «Se traspasa ·
// Puede ser tuyo»; y volver al portal siempre «Al edificio» (del café y del hotel), y de una sala del hotel, «Al Gran Hotel».
// En la calle 3D y en la fachada 2D sin WebGL, a 360 y 390. Capturas y vídeo en qa-report/v1191-edificio-legible/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';
import { SALA } from './v190-apoyo';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1191-edificio-legible');
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };

test.use({ video: { mode: 'on', size: { width: 390, height: 844 } } });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

const shot = async (page, info, n, clip) => {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(DIR, info.project.name, `${n}.png`), clip });
};

async function alPortal(page, { sinWebgl = false } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: { [ANA.id]: { inicio_elegido: true, tickets: 30 } }, edificio_llaves: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
  mock.db.libraries.push({ user_id: ANA.id, data: DATOS, updated_at: new Date().toISOString(), version: 5 });
  await page.addInitScript((d) => {
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
  if (sinWebgl)
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return /webgl/.test(kind) ? null : get.call(this, kind, ...rest);
      };
    });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  // Sin WebGL, tu piso dice que no puede dibujar el interior, pero «Al edificio» sigue ahí
  if (!sinWebgl) await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.getByRole('button', { name: 'Al edificio', exact: true }).click();
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await expect(portal.getByRole('button', { name: /El telefonillo del portal/ })).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(2500);
  return portal;
}

/** Las dos plaquitas: texto, cajas, si están a la misma altura, si pisan otro cartel y si el toque llega a ellas. */
const medirPlacas = (page) =>
  page.evaluate(() => {
    const caja = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height, x1: r.right, y1: r.bottom };
    };
    const tel = document.querySelector('.ed-telefonillo');
    const buz = document.querySelector('.ed-mailbox');
    const pt = tel.querySelector('.ed-placa--nombre');
    const pb = buz.querySelector('.ed-placa--nombre');
    const otros = [...document.querySelectorAll('.ed-facade .ed-placa, .ed-facade .ed-cartel__tabla, .ed-facade .ed-cartel__aviso')].filter((el) => el !== pt && el !== pb && el.getBoundingClientRect().width > 0 && !el.closest('.is-off'));
    const pisa = (a) => otros.filter((o) => {
      const b = caja(o);
      return a.x < b.x1 - 1 && b.x < a.x1 - 1 && a.y < b.y1 - 1 && b.y < a.y1 - 1;
    }).map((o) => o.textContent);
    // Lo que hay bajo el centro de cada plaquita: ella (es parte de su botón), no otra cosa encima
    const debajo = (p) => {
      const r = p.getBoundingClientRect();
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return Boolean(el && p.contains(el));
    };
    return {
      tel: caja(tel),
      buz: caja(buz),
      placaTel: { ...caja(pt), texto: pt.textContent, letra: parseFloat(getComputedStyle(pt).fontSize), pisa: pisa(caja(pt)), llegaElToque: debajo(pt) },
      placaBuz: { ...caja(pb), texto: pb.textContent, letra: parseFloat(getComputedStyle(pb).fontSize), pisa: pisa(caja(pb)), llegaElToque: debajo(pb) },
      ancho: innerWidth,
    };
  });

const comprobarPlacas = (m, { mismaAltura = true } = {}) => {
  expect(m.placaTel.texto).toBe('Telefonillo');
  expect(m.placaBuz.texto).toBe('Buzón');
  for (const p of [m.placaTel, m.placaBuz]) {
    expect(p.letra).toBeGreaterThanOrEqual(12);
    expect(p.pisa).toEqual([]);
    expect(p.llegaElToque).toBe(true);
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.x1).toBeLessThanOrEqual(m.ancho);
  }
  // A la misma altura, en el zócalo (por debajo de lo que nombran); en la fachada 2D, la del telefonillo baja bajo el aviso
  if (mismaAltura) expect(Math.abs(m.placaTel.y - m.placaBuz.y)).toBeLessThanOrEqual(6);
  expect(m.placaTel.y).toBeGreaterThan(m.tel.y + m.tel.h * 0.6);
  expect(m.placaBuz.y).toBeGreaterThan(m.buz.y + m.buz.h * 0.6);
  // Más grandes que antes (en la calle, a 390, 35 × 47 y 40 × 50 px), y siempre a la medida del dedo
  if (mismaAltura) for (const b of [m.tel, m.buz]) expect(b.h).toBeGreaterThanOrEqual(56);
  for (const b of [m.tel, m.buz]) {
    expect(b.w).toBeGreaterThanOrEqual(44);
    expect(b.h).toBeGreaterThanOrEqual(44);
  }
};

test('la calle: telefonillo y buzón con su nombre, el café dice qué es y volver dice adónde', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const portal = await alPortal(page);
  await expect(portal.locator('canvas.calle-canvas')).toBeVisible();
  await shot(page, info, '1-portal');
  const m = await medirPlacas(page);
  console.log(info.project.name, 'calle', JSON.stringify({ tel: m.tel, buz: m.buz }));
  comprobarPlacas(m);
  const zona = { x: Math.max(0, m.buz.x - 30), y: m.tel.y - 50, width: Math.min(m.ancho - Math.max(0, m.buz.x - 30), 300), height: m.placaBuz.y1 - m.tel.y + 90 };
  await shot(page, info, '2-de-cerca', zona);

  // El café dice qué es
  const aviso = portal.locator('.ed-shop .ed-cartel__aviso');
  await expect(aviso.locator('.ed-cartel__linea')).toHaveText(['Se traspasa', 'Puede ser tuyo']);
  const cortado = await aviso.evaluate((el) => [...el.querySelectorAll('.ed-cartel__linea')].some((l) => l.scrollWidth > el.clientWidth + 1));
  expect(cortado).toBe(false);

  // El buzón y el telefonillo se abren igual, y también tocando su plaquita
  await portal.locator('.ed-mailbox .ed-placa--nombre').click();
  await expect(page.locator('#ed-mailnote')).toBeVisible();
  await shot(page, info, '3-buzon');
  await portal.getByRole('button', { name: /^Tu buzón/ }).click();
  await expect(page.locator('#ed-mailnote')).toBeHidden();
  await portal.locator('.ed-telefonillo .ed-placa--nombre').click();
  await expect(page.locator('.ed-tel__placa')).toBeVisible({ timeout: 10000 });
  await shot(page, info, '4-telefonillo');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ed-tel__placa')).toHaveCount(0);
  await page.waitForTimeout(600);

  // Del café, «Al edificio»: al portal
  await portal.locator('.ed-shop').first().click();
  const cafe = page.getByRole('dialog', { name: 'El café-librería del bajo' });
  await expect(cafe).toBeVisible({ timeout: 20000 });
  const volverCafe = cafe.getByRole('button', { name: 'Al edificio', exact: true });
  await expect(volverCafe).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(2500);
  await shot(page, info, '5-cafe');
  await volverCafe.click();
  await expect(portal.getByRole('button', { name: /El telefonillo del portal/ })).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(1500);

  // Del hotel, «Al edificio»; de una sala del hotel, «Al Gran Hotel»
  await portal.getByRole('button', { name: 'Coger la limusina al Gran Hotel' }).click();
  const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
  await expect(hotel.locator('canvas.hotel-canvas')).toBeVisible({ timeout: 20000 });
  await expect(hotel.getByRole('button', { name: 'Al edificio', exact: true })).toBeVisible();
  await page.waitForTimeout(2500);
  await shot(page, info, '6-hotel');
  await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 15000 });
  await hotel.getByRole('dialog', { name: 'Directorio' }).getByRole('button', { name: /Vestíbulo/ }).click();
  await expect(hotel.getByRole('region', { name: 'El vestíbulo' })).toBeVisible({ timeout: 15000 });
  const volverSala = hotel.getByRole('button', { name: 'Al Gran Hotel', exact: true });
  await expect(volverSala).toBeVisible();
  await page.waitForTimeout(2000);
  await shot(page, info, '7-sala');
  await volverSala.click();
  await expect(hotel.getByRole('region', { name: 'El vestíbulo' })).toHaveCount(0);
  await hotel.getByRole('button', { name: 'Al edificio', exact: true }).click();
  await expect(portal.getByRole('button', { name: /El telefonillo del portal/ })).toBeVisible({ timeout: 20000 });
  expect(errores).toEqual([]);
});

test('la fachada 2D sin WebGL: las mismas plaquitas, sin pisar el aviso', async ({ page }, info) => {
  test.setTimeout(90000);
  const portal = await alPortal(page, { sinWebgl: true });
  await expect(portal.locator('canvas.calle-canvas')).toHaveCount(0);
  await shot(page, info, '8-fachada-2d');
  const m = await medirPlacas(page);
  console.log(info.project.name, '2d', JSON.stringify({ tel: m.tel, buz: m.buz }));
  comprobarPlacas(m, { mismaAltura: false });
  // El aviso, entero
  expect(await portal.locator('.ed-shop .ed-cartel__aviso').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await expect(portal.locator('.ed-shop .ed-cartel__aviso .ed-cartel__linea')).toHaveText(['Se traspasa', 'Puede ser tuyo']);
  await portal.getByRole('button', { name: /El telefonillo del portal/ }).click();
  await expect(page.locator('.ed-tel__placa')).toBeVisible({ timeout: 10000 });
});
