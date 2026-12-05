// 1.207 · Las ventanas, a la vista y el café que no se queda colgado (Francisco, 5-12-2026, con capturas de su pareja):
// - En Decorar no se puede poner algo alto (la escalera de macetas) pegado a la pared delante de una ventana: se ve en rojo,
//   lo dice y vuelve a su sitio; al lado de la ventana, sí.
// - En el café, la sesión caducada (el móvil dormido) se renueva sola y se sirve sin error; si se corta la red, lo dice claro, y
//   si el primer intento sí llegó, «Volver a intentarlo» no se atasca en «ya atendido»: «¡Ya me lo habías traído!».
// Supabase simulado y fallos de red provocados en la prueba; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { simularCafe } from './cafeMock';
import { createMockSupabase } from './mockSupabase';
import { ANA } from './sobreShop';
import { alEdificio } from './entrada';
import { PLANO_INICIAL, cuenta } from '../src/features/edificio/cafe/cafeCatalogo';
import { nombreOpcion, recetaPide } from '../src/features/edificio/cafe/cafeClientes';
import { ELIGE, ETAPAS, GESTOS, gestosDe } from '../src/features/edificio/cafe/cafeGestos';
import { dayKey } from '../src/domain/dates';

const dir = (info) => join('qa-report', 'v1207-ventanas-y-cafe', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });

test.use({ video: 'on', serviceWorkers: 'block' });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/chromium-(390x844|360x800)$/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

// ── Las ventanas ──
const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 7, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 5, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 2, tono: 0 },
  { uid: 6, id: 'escalera-macetas', x: 6, y: 3, rot: 0, tono: 0 },
];

async function arrastra(page, uid, x, y, { foto = null } = {}) {
  await expect.poll(() => page.evaluate((u) => window.__edificioPiso.screenOfItem(u), uid), { timeout: 5000 }).not.toBeNull();
  const quieta = () => page.evaluate(() => window.__edificioPiso.escena3d?.estado().quieta ?? true);
  await expect.poll(quieta, { timeout: 5000 }).toBe(true);
  const puntos = () => page.evaluate(([u, cx, cy]) => window.__edificioPiso.dragPoints(u, cx, cy), [uid, x, y]);
  const { from: a } = await puntos();
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.waitForTimeout(350);
  await page.mouse.move(a.x + 10, a.y + 10, { steps: 3 });
  await expect.poll(quieta, { timeout: 5000 }).toBe(true);
  const { to: b } = await puntos();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 6 });
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.waitForTimeout(300);
  if (foto) await foto();
  await page.mouse.up();
}

test('las ventanas, a la vista: lo alto no se pone delante', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', items: JSON.parse(JSON.stringify(ITEMS)) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 100, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, 'escalera-macetas': 1 } };
  await page.addInitScript(() => {
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
  });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.getByRole('button', { name: 'Decorar' }).click();
  await expect(page.locator('.ep-canvas')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1500);
  await shot(page, info, '01-decorar');
  await page.evaluate(() => window.__edificioPiso.selectItem(6));
  await page.waitForTimeout(800);
  await shot(page, info, '02-la-escalera-de-macetas');

  // Delante de la ventana: en rojo mientras la llevas, lo dice al soltar y vuelve a su sitio
  await arrastra(page, 6, 2, 0, { foto: () => shot(page, info, '03-delante-de-la-ventana-en-rojo') });
  await expect(page.locator('.ep-status')).toContainText('taparía la ventana');
  await expect.poll(() => page.evaluate(() => window.__edificioPiso.room.items.find((i) => i.uid === 6))).toMatchObject({ x: 6, y: 3 });
  await page.waitForTimeout(600);
  await shot(page, info, '04-lo-dice-y-vuelve');

  // Al lado de la ventana, sí
  await arrastra(page, 6, 4, 0);
  await expect.poll(() => page.evaluate(() => window.__edificioPiso.room.items.find((i) => i.uid === 6))).toMatchObject({ x: 4, y: 0 });
  await page.waitForTimeout(800);
  await shot(page, info, '05-al-lado-de-la-ventana');
  expect(errores).toEqual([]);
});

// ── El café ──
const HOY = dayKey();
const SEMILLAS = [1000, 8919, 16838];
const PIDE = { 1: recetaPide({ n: 1, semilla: SEMILLAS[0] }), 2: recetaPide({ n: 2, semilla: SEMILLAS[1] }) };
const BOTON = (parte, valor, receta) => (parte === 'grano' && receta[0] === 'te' ? (valor === 'suave' ? 'Hoja verde · suave' : 'Hoja negra · intensa') : nombreOpcion(parte, valor));
const PARTE = ['bebida', 'grano', 'leche', 'toque'];

/** Con movimiento reducido y la balda vacía: la receta con botones, cada gesto con su atajo, y a su mesa. */
async function hastaLaMesa(page, cafe, receta) {
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  const caja = cafe.locator('.cf3-franja--atender');
  await expect(caja).toHaveAttribute('data-paso', 'pide');
  await cafe.getByRole('button', { name: 'A la barra' }).click();
  await expect(caja).toHaveAttribute('data-paso', 'barra');
  for (const etapa of ETAPAS) {
    await expect(caja).toHaveAttribute('data-etapa', etapa);
    if (ELIGE[etapa]) {
      const k = PARTE.indexOf(etapa);
      await cafe.locator('.cf3-opciones').getByRole('button', { name: BOTON(etapa, receta[k], receta), exact: true }).click();
      await expect.poll(async () => (await caja.getAttribute('data-receta')).split(',')[k]).toBe(receta[k]);
    }
    for (const tipo of gestosDe(etapa, { bebida: receta[0], grano: receta[1], leche: receta[2], toque: receta[3] })) {
      await expect(caja).toHaveAttribute('data-gesto', tipo);
      await cafe.getByRole('button', { name: GESTOS[tipo].atajo, exact: true }).click();
      await expect(caja).not.toHaveAttribute('data-gesto', tipo);
    }
  }
  await expect(caja).toHaveAttribute('data-etapa', 'lista');
  await cafe.getByRole('button', { name: 'Llevársela' }).click();
  await expect(caja).toHaveAttribute('data-paso', 'libro', { timeout: 15000 });
  return caja;
}

test('el café no se queda colgado: sesión caducada, corte de red y «ya estaba servido»', async ({ page }, info) => {
  test.skip(!/chromium-390x844$/.test(info.project.name), 'Chromium 390');
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: { [ANA.id]: { inicio_elegido: true, tickets: 120, sin_raro: 3 } }, piso_inventario: { [ANA.id]: { sillon: 1 } } });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  await page.addInitScript(() => {
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify({ books: [], progress: { readingLog: [], pomodoros: [], claimed: {} } }));
  });
  await mock.attach(page, ANA);
  await simularCafe(
    page,
    { inaugurado: true, nombre: 'Taza y Lomo', granos: 0, plano: structuredClone(PLANO_INICIAL), inventario: cuenta(PLANO_INICIAL), libros: { bienvenida: true, libros: [] } },
    { clientes: { hoy: HOY, semillas: SEMILLAS, quienes: [3], frases: [10] } },
  );

  // Lo que hace el «servidor» con cada entrega: 1.º sesión caducada; 3.º llega pero la respuesta se pierde (red cortada)
  let entregas = 0;
  let refrescos = 0;
  const llamadas = [];
  await page.route('**/rest/v1/rpc/cafe_entregar', async (route) => {
    entregas += 1;
    llamadas.push(entregas);
    if (entregas === 1) return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST301', message: 'JWT expired' }) });
    if (entregas === 3) {
      // El servidor lo apunta (otra petición igual, que sí llega)…, pero la respuesta no vuelve al móvil
      const req = route.request();
      await page.evaluate(([url, body, headers]) => fetch(url, { method: 'POST', body, headers }).then(() => null), [req.url(), req.postData(), req.headers()]);
      return route.abort('internetdisconnected');
    }
    return route.fallback();
  });
  await page.route('**/auth/v1/token?grant_type=refresh_token', async (route) => {
    refrescos += 1;
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ANA.id, email: ANA.email, role: 'authenticated', aud: 'authenticated', exp })}.firma-renovada`;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: token, refresh_token: 'refresco-2', token_type: 'bearer', expires_in: 3600, expires_at: exp, user: { id: ANA.id, aud: 'authenticated', role: 'authenticated', email: ANA.email, app_metadata: {}, user_metadata: {} } }) });
  });

  await page.goto('/');
  await alEdificio(page);
  const portal = page.getByRole('dialog', { name: 'El edificio del puerto' });
  await portal.getByRole('button', { name: 'Entrar en el café-librería del bajo' }).click({ timeout: 15000 });
  const cafe = page.getByRole('dialog', { name: 'El café-librería del bajo' });
  await expect(cafe.locator('.cf3[data-ready="true"]')).toBeVisible({ timeout: 20000 });
  await page.waitForFunction(() => window.__cafe3d?.settled() && window.__cafe3d.renders() > 0);
  await shot(page, info, '06-el-cafe');

  // 1) Con la sesión caducada: se renueva sola y se sirve a la primera, sin ningún aviso
  let caja = await hastaLaMesa(page, cafe, PIDE[1]);
  await cafe.getByRole('button', { name: 'Solo el café' }).click();
  await expect(caja).toHaveAttribute('data-paso', 'gracias', { timeout: 15000 });
  await expect(cafe.locator('.cf3-error')).toHaveCount(0);
  expect(refrescos).toBe(1);
  expect(entregas).toBe(2);
  await shot(page, info, '07-sesion-renovada-y-servido');
  await cafe.getByRole('button', { name: 'Hasta luego' }).click();
  // El primer cliente del día trae su cartel («¡Primer día con clientes!»)
  const logro = cafe.locator('.cf3-logro');
  if (await logro.isVisible().catch(() => false) || (await logro.waitFor({ timeout: 3000 }).then(() => true, () => false))) await logro.getByRole('button', { name: 'Seguir' }).click();

  // 2) Se corta la red justo al servir (el servidor sí lo apuntó): lo dice claro, sin el «No se ha podido guardar»
  caja = await hastaLaMesa(page, cafe, PIDE[2]);
  await cafe.getByRole('button', { name: 'Solo el café' }).click();
  await expect(cafe.locator('.cf3-error')).toContainText('Se ha cortado la conexión', { timeout: 15000 });
  // Sin libro, volver a intentarlo es el mismo «Solo el café» (con libro, «Volver a intentarlo»)
  await expect(cafe.getByRole('button', { name: 'Solo el café' })).toBeEnabled();
  await page.waitForTimeout(400);
  await shot(page, info, '08-se-corto-la-red');
  // Y al volver a intentarlo, como ya estaba servido, no se atasca: lo dice y se sigue
  await cafe.getByRole('button', { name: 'Solo el café' }).click();
  await expect(caja).toHaveAttribute('data-paso', 'ya-servido', { timeout: 15000 });
  await expect(cafe.locator('.cf3-franja--atender')).toContainText('¡Ya me lo habías traído!');
  await expect(cafe.locator('.cf3-error')).toHaveCount(0);
  await page.waitForTimeout(400);
  await shot(page, info, '09-ya-estaba-servido');
  await cafe.getByRole('button', { name: 'Seguir' }).click();
  await expect(cafe.locator('.cf3-franja--atender')).toHaveCount(0);
  // El día, al día: quedan los que de verdad quedan
  await expect(cafe.locator('.cf3-dice')).toContainText('Tienes un cliente esperando', { timeout: 10000 });
  await page.waitForTimeout(600);
  await shot(page, info, '10-el-dia-al-dia');
  // 1 y 2: la sesión; 3: el que se cortó (y 4, el que sí llegó); 5: el reintento
  expect(llamadas.length).toBe(5);
  expect(errores).toEqual([]);
});
