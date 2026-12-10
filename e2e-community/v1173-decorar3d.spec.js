// 1.173 · Decorar en 3D (Francisco, 29-11-2026: «cuando le das a decorar te abre la versión antigua de app», la isométrica, con
// el personaje y las mascotas de antes, y confunde). Decorar es la misma habitación 3D vista desde arriba, con la balda para
// arrastrar muebles: se elige un mueble tocándolo, se arrastra, se gira y se cambia de color, y lo nuevo sale de la balda.
// Nada isométrico ni tu personaje de antes.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1174-decorar-camara');

test.use({ video: 'on' });

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  const room = starterRoom();
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  // Lo del piso y una copia más de algunos muebles, para sacarlos de la balda
  const inv = room.items.reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {});
  inv['lampara-pie'] = (inv['lampara-pie'] ?? 0) + 1;
  mock.db.piso_inventario = { [ANA.id]: inv };
  return mock;
}
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const layout = (mock) => mock.db.pisos.find((p) => p.user_id === ANA.id).layout;
const escena = (page) => page.evaluate(() => window.__edificioPiso?.escena3d?.estado() ?? null);
/** 1.174 · La cámara se mueve (al elegir se acerca; con algo en la mano, se aleja): se espera a que se pare. */
const quieta = (page) => expect.poll(async () => (await escena(page))?.quieta, { timeout: 5000 }).toBe(true);
const camara = async (page) => (await escena(page)).camara;

async function decorar(page, mock) {
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.getByRole('button', { name: 'Decorar', exact: true }).click();
  await expect(page.locator('.ep-canvas--3d')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.pantalla-carga')).toHaveCount(0, { timeout: 30000 });
  await expect(page.locator('.ep-canvas--3d canvas')).toHaveCount(1);
  await page.waitForTimeout(600);
}
/** Dónde se ve un mueble (por su id del catálogo) en la pantalla. */
const dondeEsta = (page, id) =>
  page.evaluate((mueble) => {
    const v = window.__edificioPiso;
    const item = v.room.items.find((i) => i.id === mueble);
    return item ? { uid: item.uid, ...v.screenOfItem(item.uid) } : null;
  }, id);
/** Un punto de la pantalla sobre el suelo, en celdas del piso. */
const suelo = (page, x, y) => page.evaluate(([a, b]) => window.__edificioPiso.screenOf(a, b, 0), [x, y]);

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('Decorar abre la habitación 3D desde arriba, sin la isométrica ni el personaje de antes', async ({ page }, info) => {
  const mock = seed();
  await decorar(page, mock);
  await shot(page, info, '1-decorar-3d');
  // Ni el lienzo isométrico ni su menú (luz, «Hoy», armario) ni tu personaje
  await expect(page.locator('canvas.ep-canvas')).toHaveCount(0);
  await expect(page.locator('.ep-menu')).toBeHidden();
  expect(await page.evaluate(() => window.__edificioPiso.actor)).toBeNull();
  // La balda, abajo, como siempre
  await expect(page.locator('.ep-shelf')).toBeVisible();
  expect(await escena(page)).toMatchObject({ montajes: 1 });
});

test('se elige un mueble tocándolo, se arrastra por el suelo, se gira y la escena se rehace sola', async ({ page }, info) => {
  const mock = seed();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await decorar(page, mock);
  const status = page.locator('.ep-status');
  const mesa = await dondeEsta(page, 'mesa-baja');
  const antes = layout(mock).items.find((i) => i.uid === mesa.uid);
  await page.mouse.click(mesa.x, mesa.y);
  await expect(page.locator('.ep-tools')).toBeVisible();
  await expect(page.locator('.ep-tools__name')).toContainText(/mesa baja/i);
  // 1.174 · Al elegirla, la cámara se le acerca
  await quieta(page);
  expect((await camara(page)).zoom).toBeGreaterThan(1.2);
  await page.waitForTimeout(150);
  await shot(page, info, '2-elegida');
  // Ya elegida, se arrastra sin esperar: en la mano se ve levantada, con su huella y su contorno, donde caería; la cámara se
  // aleja para ver la habitación entera
  const desde = await dondeEsta(page, 'mesa-baja');
  await page.mouse.move(desde.x, desde.y);
  await page.mouse.down();
  await page.mouse.move(desde.x + 12, desde.y + 12, { steps: 3 });
  await quieta(page);
  expect((await camara(page)).zoom).toBe(1);
  const hasta = await suelo(page, 2.5, 6.8);
  await page.mouse.move((desde.x + hasta.x) / 2, (desde.y + hasta.y) / 2, { steps: 6 });
  await page.mouse.move(hasta.x, hasta.y, { steps: 6 });
  await page.waitForTimeout(250);
  await shot(page, info, '3-en-la-mano');
  // Encima del sillón no cabe: el contorno se pone rojo; al seguir, vuelve a ámbar
  const sillon = await dondeEsta(page, 'sillon');
  await page.mouse.move(sillon.x, sillon.y + 10, { steps: 8 });
  await page.waitForTimeout(250);
  await shot(page, info, '3b-no-cabe');
  await page.mouse.move(hasta.x, hasta.y, { steps: 8 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(status).toContainText('en su sitio nuevo');
  // Cae con un rebote y la cámara vuelve a acercarse a ella
  await page.waitForTimeout(60);
  await shot(page, info, '3c-cae');
  await quieta(page);
  await expect
    .poll(
      () => {
        const m = layout(mock).items.find((i) => i.uid === mesa.uid);
        return [m.x, m.y];
      },
      { timeout: 10000 },
    )
    .not.toEqual([antes.x, antes.y]);
  // La escena se vuelve a montar por detrás con el piso nuevo
  await expect.poll(async () => (await escena(page)).montajes, { timeout: 20000 }).toBeGreaterThanOrEqual(2);
  await expect.poll(async () => (await escena(page)).pendiente, { timeout: 20000 }).toBe(false);
  await page.waitForTimeout(300);
  await shot(page, info, '4-movida');
  // Girar y cambiar de color, con sus herramientas de siempre
  await page.getByRole('button', { name: 'Girar' }).click();
  await expect.poll(() => layout(mock).items.find((i) => i.uid === mesa.uid).rot ?? 0, { timeout: 10000 }).not.toBe(antes.rot ?? 0);
  await page.getByRole('button', { name: 'Color' }).click();
  await expect.poll(() => layout(mock).items.find((i) => i.uid === mesa.uid).tono ?? 0, { timeout: 10000 }).not.toBe(antes.tono ?? 0);
  await expect.poll(async () => (await escena(page)).pendiente, { timeout: 20000 }).toBe(false);
  await page.waitForTimeout(300);
  await shot(page, info, '5-girada');
  // Tocar el suelo vacío la suelta, y la cámara vuelve a verlo todo
  await quieta(page);
  const hueco = await suelo(page, 7.5, 7.5);
  await page.mouse.click(hueco.x, hueco.y);
  await expect(page.locator('.ep-tools')).toBeHidden();
  await quieta(page);
  expect((await camara(page)).zoom).toBe(1);
  expect(errors).toEqual([]);
});

test('arrastrar por un hueco gira la habitación sin soltar lo elegido, y la rueda acerca', async ({ page }, info) => {
  const mock = seed();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await decorar(page, mock);
  const antes = await camara(page);
  // Girar: desde el suelo vacío, de lado; e inclinar, hacia abajo
  const hueco = await suelo(page, 7.5, 7.5);
  await page.mouse.move(hueco.x, hueco.y);
  await page.mouse.down();
  await page.mouse.move(hueco.x - 60, hueco.y + 30, { steps: 8 });
  await page.mouse.move(hueco.x - 120, hueco.y + 50, { steps: 8 });
  await page.mouse.up();
  const girada = await camara(page);
  expect(girada.giro).toBeGreaterThan(antes.giro + 0.5);
  expect(girada.pitch).toBeGreaterThan(antes.pitch);
  await page.waitForTimeout(200);
  await shot(page, info, '8-girada');
  // Con un mueble elegido, girar no lo suelta (solo un toque en el hueco lo suelta)
  const mesa = await dondeEsta(page, 'mesa-baja');
  await page.mouse.click(mesa.x, mesa.y);
  await expect(page.locator('.ep-tools')).toBeVisible();
  await quieta(page);
  const otro = await suelo(page, 7.5, 7.5);
  await page.mouse.move(otro.x, otro.y);
  await page.mouse.down();
  await page.mouse.move(otro.x + 80, otro.y, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('.ep-tools')).toBeVisible();
  expect((await camara(page)).giro).toBeLessThan(girada.giro);
  // La rueda acerca (y aleja)
  await page.mouse.click(otro.x + 80, otro.y);
  await expect(page.locator('.ep-tools')).toBeHidden();
  await quieta(page);
  // 1.175 · Sin tope de giro (se da la vuelta entera), así que se acerca hacia el sillón para que no se salga de la pantalla
  const centro = await dondeEsta(page, 'sillon');
  await page.mouse.move(centro.x, centro.y);
  for (let i = 0; i < 4; i += 1) await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await camara(page)).zoom).toBeGreaterThan(1.8);
  await page.waitForTimeout(200);
  await shot(page, info, '9-de-cerca');
  // De cerca se sigue eligiendo un mueble (1.241: el del centro; el sillón, de cerca, queda bajo el carril de la derecha)
  await page.locator('.ep-tools__name').evaluate(() => window.__edificioPiso.selectItem(null));
  const laMesa = await dondeEsta(page, 'mesa-baja');
  await page.mouse.click(laMesa.x, laMesa.y);
  await expect(page.locator('.ep-tools__name')).toContainText(/mesa/i);
  for (let i = 0; i < 6; i += 1) await page.mouse.wheel(0, 300);
  await expect.poll(async () => (await camara(page)).zoom).toBe(1);
  expect(errors).toEqual([]);
});

test('lo nuevo sale de la balda: se arrastra hacia arriba y cae en la habitación 3D', async ({ page }, info) => {
  const mock = seed();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await decorar(page, mock);
  await page.locator('.ep-chip[data-cat="lectura"]').click();
  const lampara = page.getByRole('button', { name: /^Añadir lámpara de pie/i });
  await expect(lampara).toBeVisible();
  const caja = await lampara.boundingBox();
  const hasta = await suelo(page, 6.5, 6.5);
  const cuantas = () => layout(mock).items.filter((i) => i.id === 'lampara-pie').length;
  expect(cuantas()).toBe(1);
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width / 2, caja.y - 40, { steps: 5 });
  await page.mouse.move(hasta.x, hasta.y, { steps: 10 });
  await page.waitForTimeout(250);
  await shot(page, info, '6-de-la-balda');
  await page.mouse.up();
  await expect.poll(cuantas, { timeout: 10000 }).toBe(2);
  await expect.poll(async () => (await escena(page)).pendiente, { timeout: 20000 }).toBe(false);
  await page.waitForTimeout(300);
  await shot(page, info, '7-colocada');
  expect(errors).toEqual([]);
});

// 1.175 · «me han pedido que se pueda decorar las paredes que no se ven»: la cámara da la vuelta y la pared que tapa se quita
test('girando la habitación se ven las paredes de delante, y el cuadro se cuelga en la de enfrente', async ({ page }, info) => {
  const mock = seed();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await decorar(page, mock);
  // Un cuarto de vuelta largo: desde el hueco del suelo, hacia la izquierda
  const hueco = await suelo(page, 6.5, 6.5);
  await page.mouse.move(hueco.x + 90, hueco.y);
  await page.mouse.down();
  await page.mouse.move(hueco.x - 40, hueco.y, { steps: 10 });
  await page.mouse.move(hueco.x - 90, hueco.y, { steps: 10 });
  await page.mouse.up();
  const cam = await camara(page);
  expect(cam.giro).toBeGreaterThan(1.9);
  await page.waitForTimeout(300);
  await shot(page, info, '10-otra-esquina');
  // El cuadro, de la pared de la izquierda a la de enfrente
  const cuadro = await dondeEsta(page, 'cuadro');
  await page.mouse.click(cuadro.x, cuadro.y);
  await expect(page.locator('.ep-tools__name')).toContainText(/cuadro/i);
  await quieta(page);
  const desde = await dondeEsta(page, 'cuadro');
  await page.mouse.move(desde.x, desde.y);
  await page.mouse.down();
  await page.mouse.move(desde.x + 12, desde.y + 8, { steps: 3 });
  await quieta(page);
  const enfrente = await page.evaluate(() => window.__edificioPiso.screenOf(4.5, 9, 2));
  await page.mouse.move(enfrente.x, enfrente.y, { steps: 12 });
  await page.waitForTimeout(250);
  await shot(page, info, '11-a-la-de-enfrente');
  await page.mouse.up();
  await expect.poll(() => layout(mock).items.find((i) => i.id === 'cuadro').pared, { timeout: 10000 }).toBe('frente');
  await expect.poll(async () => (await escena(page)).pendiente, { timeout: 20000 }).toBe(false);
  await quieta(page);
  await page.waitForTimeout(300);
  await shot(page, info, '12-colgado-enfrente');
  expect(errors).toEqual([]);
});
