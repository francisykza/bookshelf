// 1.220 · La caja grande (Francisco, 7-12-2026: «que cuando tengas varios paquetes la caja que te espera sea más grande y puedas abrirlos
// mas rapido»; «Sí, constrúyela»): con dos paquetes o más, una sola caja que se abre una vez; se toca el que se quiera, y «Guardarlo
// todo» los saca seguidos. Supabase simulado y cuentas de prueba. Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { idMiniatura, serieDe } from '../src/features/edificio/miniatura';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1220-caja-grande');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const BIB = { version: 8, books: [{ id: 'l0', title: 'Circe', author: 'Autoría de prueba', status: 'reading', pageCount: 300, currentPage: 120, cover: '', addedAt: '2026-10-01T10:00:00.000Z', quotes: [] }], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 2, tono: 0 },
];
test.use({ video: 'on', serviceWorkers: 'block' });

async function enSuPiso(page, info, cuenta, antes = null) {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  test.setTimeout(180000);
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript((b) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(b));
  }, BIB);
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.libraries.push({ user_id: ANA.id, data: BIB, updated_at: new Date().toISOString(), version: 5 });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', items: structuredClone(ITEMS) } });
  mock.db.piso_inventario = { [ANA.id]: Object.fromEntries(ITEMS.map((i) => [i.id, 1])) };
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 300, sin_raro: 0, hucha: 0, ...cuenta } };
  await antes?.(mock);
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  return mock;
}
const caja = (page) => page.getByRole('dialog', { name: 'Tus paquetes' });
const bultos = (page) => page.evaluate(() => window.__pisoLab().caja.bultos());
const puntos = (page) => page.evaluate(() => window.__pisoLab().caja.puntos());
const tocar = async (page, que) => {
  const b = (await bultos(page)).find((x) => x.id.startsWith(que));
  expect(b, que).toBeTruthy();
  await page.mouse.click(b.x, b.y);
};
async function cortar(page) {
  await expect(caja(page)).toHaveAttribute('data-etapa', 'cinta', { timeout: 10000 });
  const p = await puntos(page);
  await page.mouse.move(p.cinta[0].x, p.cinta[0].y);
  await page.mouse.down();
  for (let k = 1; k <= 20; k += 1) await page.mouse.move(p.cinta[0].x + ((p.cinta[1].x - p.cinta[0].x) * k) / 20, p.cinta[0].y + ((p.cinta[1].y - p.cinta[0].y) * k) / 20, { steps: 2 });
  await page.mouse.up();
  await expect(caja(page)).toHaveAttribute('data-etapa', 'solapas');
  for (const s of ['atras', 'delante']) {
    const q = (await puntos(page))[s];
    await page.mouse.click(q.x, q.y);
    await page.waitForTimeout(500);
  }
  await expect(caja(page)).toHaveAttribute('data-etapa', 'dentro', { timeout: 8000 });
}

test('un solo aviso, se abre una vez y salen de uno en uno', async ({ page }, info) => {
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = await enSuPiso(page, info, { obras: 1, reformas: 1 });
  await expect(page.getByText(/Te han llegado \d paquetes/)).toBeVisible({ timeout: 15000 });
  await shot(page, info, '01-aviso');
  await page.getByRole('button', { name: 'Luego', exact: true }).click();
  const etiqueta = page.locator('.caja-mini__suelo[data-varios]');
  await expect(etiqueta).toBeVisible();
  const n = Number(await etiqueta.getAttribute('data-varios'));
  expect(n).toBeGreaterThan(1);
  await etiqueta.click();
  await expect(caja(page)).toHaveAttribute('data-etapa', 'cinta', { timeout: 10000 });
  await shot(page, info, '02-cerrada');
  await cortar(page);
  await page.waitForTimeout(700);
  await shot(page, info, '03-dentro');
  expect(await bultos(page)).toHaveLength(n);
  // Una pared: ponerla no te saca de la caja
  await tocar(page, 'pared:');
  await expect(page.getByRole('button', { name: 'Ponerla ahora' })).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(500);
  await shot(page, info, '04-pared');
  await page.getByRole('button', { name: 'Ponerla ahora' }).click();
  await expect(caja(page)).toBeVisible();
  await expect.poll(async () => (await bultos(page)).length).toBe(n - 1);
  await expect.poll(() => Boolean(mock.db.pisos[0].layout.revest)).toBe(true);
  // Cerrada a medias y abierta otra vez: ya no hay que cortar nada
  if (n > 2) {
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: /^Cerrar/ }).click();
    await expect(etiqueta).toBeVisible({ timeout: 10000 });
    expect(Number(await etiqueta.getAttribute('data-varios'))).toBe(n - 1);
    await page.waitForTimeout(900);
    await etiqueta.click();
    await expect(caja(page)).toHaveAttribute('data-etapa', 'dentro', { timeout: 10000 });
    await page.waitForTimeout(500);
  }
  // El regalo de la obra, en el sitio de tu mesita
  await tocar(page, 'obra-regalo:');
  await expect(page.getByRole('button', { name: 'Cambiar mi mesita' })).toBeVisible({ timeout: 8000 });
  await shot(page, info, '05-baul');
  await page.getByRole('button', { name: 'Cambiar mi mesita' }).click();
  await expect.poll(() => mock.db.pisos[0].layout.items.find((i) => i.uid === 2).id, { timeout: 15000 }).toBe('baul-viaje');
  expect(errores).toEqual([]);
});

test('«Guardarlo todo»: todos fuera y la lista de lo que traía', async ({ page }, info) => {
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = await enSuPiso(page, info, { obras: 3, reformas: 2 });
  await page.getByRole('button', { name: 'Abrirla', exact: true }).click({ timeout: 15000 });
  await cortar(page);
  await page.waitForTimeout(700);
  await shot(page, info, '06-muchos');
  await page.getByRole('button', { name: 'Guardarlo todo' }).click();
  const lista = page.locator('.caja-mini__lista li');
  await expect(lista.filter({ hasText: 'La gran librería' })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('No se ha podido abrir')).toHaveCount(0);
  await shot(page, info, '07-lista');
  await page.getByRole('button', { name: 'Listo', exact: true }).click();
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0);
  expect(Object.values(mock.db.regalosObra[ANA.id])).toEqual(['abierto', 'abierto', 'abierto', 'abierto']);
  expect(errores).toEqual([]);
});

test('mezclados: dos piezas de la misma miniatura (por orden), el regalo de un amigo y un pedido', async ({ page }, info) => {
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const SERIE = serieDe('casa-victoriana-miniatura');
  const [uno, dos] = [idMiniatura(2, SERIE), idMiniatura(3, SERIE)];
  const BRUNO = '22222222-2222-4222-8222-222222222222';
  const mock = await enSuPiso(page, info, { obras: 0, reformas: 0 }, async (m) => {
    m.db.sinParedes = true;
    m.db.vecinosSocial = true;
    m.db.regalosAmigos = true;
    m.db.profiles.push({ user_id: BRUNO, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true });
    m.db.follows.push({ follower: ANA.id, followed: BRUNO }, { follower: BRUNO, followed: ANA.id });
    m.db.piso_regalos = [{ id: 7, de: BRUNO, para: ANA.id, mueble: 'puf', creado: new Date().toISOString(), abierto: null }];
    Object.assign(m.db.piso_inventario[ANA.id], { [dos]: 1, puf: 1, 'lampara-pie': 1, 'vitrina-miniaturas': 1 });
    m.db.pisos[0].layout.items.push({ uid: 91, id: 'vitrina-miniaturas', x: 1, y: 8, rot: 2, tono: 0 });
    await page.addInitScript(
      ([u, s, cajas]) => {
        if (localStorage.getItem('prueba:sembrado')) return;
        localStorage.setItem('prueba:sembrado', '1');
        localStorage.setItem(`bookshelf:miniatura-cajas:${u}`, JSON.stringify({ [s]: 1, cajas }));
        localStorage.setItem(`bookshelf:pedidos-almacen:${u}`, JSON.stringify([{ clave: 'p1', articulos: [{ id: 'lampara-pie', n: 1 }], creado: new Date().toISOString() }]));
      },
      [ANA.id, SERIE, [uno, dos]],
    );
  });
  await page.getByRole('button', { name: 'Luego', exact: true }).click({ timeout: 15000 });
  const etiqueta = page.locator('.caja-mini__suelo[data-varios="4"]');
  await etiqueta.click();
  await cortar(page);
  await page.waitForTimeout(700);
  await shot(page, info, '08-mezclados');
  expect((await bultos(page)).map((b) => b.clase).sort()).toEqual(['carton', 'regalo', 'seda', 'seda']);
  // El regalo de Bruno: guardarlo y seguir
  await tocar(page, 'regalo:');
  await page.getByRole('button', { name: 'Siguiente' }).click({ timeout: 8000 });
  await expect.poll(() => Boolean(mock.db.piso_regalos[0].abierto)).toBe(true);
  await expect.poll(async () => (await bultos(page)).length).toBe(3);
  await page.waitForTimeout(400);
  // Se toca la pieza 3, pero sale antes la 2; vuela a la vitrina y se vuelve a la caja, ya abierta
  await tocar(page, dos);
  await expect(page.locator('.caja-mini__num')).toHaveText('Pieza 2 de 6', { timeout: 8000 });
  await shot(page, info, '09-pieza');
  await page.locator('.caja-mini__colocar').click();
  await page.getByRole('button', { name: 'Seguir', exact: true }).click({ timeout: 12000 });
  await expect(caja(page)).toHaveAttribute('data-etapa', 'dentro', { timeout: 12000 });
  expect((await bultos(page)).map((b) => b.id)).toEqual([dos, 'pedido:p1']);
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Guardarlo todo' }).click();
  await expect(page.locator('.caja-mini__lista li')).toHaveCount(2, { timeout: 10000 });
  await shot(page, info, '10-lo-demas');
  await page.getByRole('button', { name: 'Listo', exact: true }).click();
  await expect(page.locator('.caja-mini__suelo')).toHaveCount(0);
  expect(errores).toEqual([]);
});
