// 1.249 (SPEC §249; Francisco, 13-12-2026) · El cierre de caja con el último cliente, el lector que vuelve por uno de tus leídos (su
// saludo y «+4 · Cliente habitual» en el cobro), los remates dorados y los adornos de la barra según el nivel del café. Capturas y
// vídeos en qa-report/v1249-cierre/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { simularCafe } from './cafeMock';
import { despedir, hacerGesto, quieto } from './cafeBarra';
import { hacerLibro } from './cafeLibro';
import { createMockSupabase } from './mockSupabase';
import { ANA } from './sobreShop';
import { PLANO_INICIAL, cuenta } from '../src/features/edificio/cafe/cafeCatalogo';
import { generoDe, nombreOpcion, recetaPide } from '../src/features/edificio/cafe/cafeClientes';
import { ELIGE, ETAPAS, GESTOS, gestosDe } from '../src/features/edificio/cafe/cafeGestos';
import { dayKey } from '../src/domain/dates';
import { alEdificio } from './entrada';

const DIR = join('qa-report', 'v1249-cierre');
const tam = (info) => info.project.name.replace(/^(chromium|webkit)-/, '$1-');
const HOY = dayKey();
const libro = (id, title, extra = {}) => ({ id, title, author: `Autoría ${id}`, status: 'read', pageCount: 320, currentPage: 320, cover: '', categories: [], publishedDate: '2012', addedAt: '2026-10-01T10:00:00.000Z', finishedAt: '2026-10-20T10:00:00.000Z', quotes: [], ...extra });
const LIBROS = [
  libro('f', 'El dragón del muelle', { categories: ['Fantasy'], pageCount: 540 }),
  libro('f2', 'La bruja del faro', { categories: ['Fantasy'], pageCount: 210 }),
  libro('m', 'Crimen en la lonja', { categories: ['Mystery'], pageCount: 280 }),
  libro('m2', 'El caso del ancla', { categories: ['Mystery'], pageCount: 460 }),
  libro('a', 'Cartas de amor al puerto', { categories: ['Romance'], pageCount: 190 }),
  libro('c', 'Cuentos del tranvía', { pageCount: 120 }),
];
const BALDA = { bienvenida: true, libros: LIBROS.map((b) => ({ clave: b.id, titulo: b.title, genero: generoDe(b), caja: 0, balda: 1 })) };
// Un café intenso con leche entera y canela (todos los gestos), un té suave con miel y, el excéntrico, un café suave con canela
const SEMILLAS = [18001, 25001, 12001];
const PIDE = { 1: recetaPide({ n: 1, semilla: SEMILLAS[0] }), 2: recetaPide({ n: 2, semilla: SEMILLAS[1] }), 3: recetaPide({ n: 3, semilla: SEMILLAS[2] }) };

// Al primero le encantó uno de tus leídos; hay otro de su género en la balda
const VUELVE = { clave: 'f', titulo: 'El dragón del muelle', genero: generoDe(LIBROS[0]), cara: 77123 };

test.use({ video: { mode: 'on', size: { width: 390, height: 844 } } });

async function alCafe(page, { granos = 155, reputacion = 60, equipo = {}, nivel = 1, cierre = true } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: { [ANA.id]: { inicio_elegido: true, tickets: 120, sin_raro: 3 } }, piso_inventario: { [ANA.id]: { sillon: 1 } } });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.libraries.push({ user_id: ANA.id, data: { books: LIBROS }, updated_at: new Date().toISOString(), version: 5 });
  await page.addInitScript((books) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify({ books, progress: { readingLog: [], pomodoros: [], claimed: {} } }));
  }, LIBROS);
  await mock.attach(page, ANA);
  const estado = await simularCafe(
    page,
    { inaugurado: true, nombre: 'La Última Página', nivel, granos, reputacion, plano: structuredClone(PLANO_INICIAL), inventario: cuenta(PLANO_INICIAL), libros: BALDA, cobrados: [1] },
    { clientes: { hoy: HOY, semillas: SEMILLAS, quienes: [3], frases: [10], ritmo: true, ...(cierre ? { cierre: true, vuelven: { 1: VUELVE } } : {}) }, equipo },
  );
  await page.goto('/');
  await alEdificio(page);
  await page.getByRole('dialog', { name: 'El edificio del puerto' }).getByRole('button', { name: 'Entrar en el café-librería del bajo' }).click({ timeout: 15000 });
  const cafe = page.getByRole('dialog', { name: 'El café-librería del bajo' });
  await expect(cafe.locator('.cf3[data-ready="true"]')).toBeVisible({ timeout: 20000 });
  await page.waitForFunction(() => window.__cafe3d?.settled() && window.__cafe3d.renders() > 0);
  return { cafe, estado };
}
const BOTON = (parte, valor, r) => (parte === 'grano' && r[0] === 'te' ? (valor === 'suave' ? 'Hoja verde · suave' : 'Hoja negra · intensa') : nombreOpcion(parte, valor));
const K = { bebida: 0, grano: 1, leche: 2, toque: 3 };

/** La taza entera. `punto`: los gestos que se sueltan en la Zona Dorada; `reducido`: un toque por gesto. */
async function preparar(page, cafe, receta, { punto = [], foto = null, reducido = false, checks = true } = {}) {
  const caja = cafe.locator('.cf3-franja--atender');
  await cafe.getByRole('button', { name: 'A la barra' }).click();
  await expect(caja).toHaveAttribute('data-paso', 'barra');
  const r = Object.fromEntries(Object.keys(K).map((p) => [p, receta[K[p]]]));
  for (const etapa of ETAPAS) {
    if (ELIGE[etapa]) {
      await expect(caja).toHaveAttribute('data-etapa', etapa, { timeout: 8000 });
      if (foto && etapa !== 'grano') await foto(`elegir-${etapa}-${receta[0]}`);
      await cafe.locator('.cf3-opciones').getByRole('button', { name: BOTON(etapa, r[etapa], receta), exact: true }).click();
    }
    for (const tipo of gestosDe(etapa, r)) {
      if (reducido) {
        await expect(caja).toHaveAttribute('data-gesto', tipo);
        await cafe.getByRole('button', { name: GESTOS[tipo].atajo, exact: true }).click();
        continue;
      }
      const alPunto = punto.includes(tipo);
      // Sin soltar a tiempo, la foto a media barra con su zona (el té del segundo cliente)
      await hacerGesto(page, cafe, tipo, { punto: alPunto, foto: alPunto ? null : foto });
      if (alPunto) {
        await expect(cafe.locator('.cf3-punto__texto')).toContainText(/¡Al punto!|¡Perfecto!/);
        if (foto && tipo === 'palanca') await foto('al-punto');
      }
    }
    if (checks && ELIGE[etapa]) await expect(cafe.locator(`.cf3-comanda__lista li[data-hecho="true"][data-parte="${etapa}"]`)).toContainText(nombreOpcion(etapa, r[etapa]));
  }
  await expect(caja).toHaveAttribute('data-etapa', 'lista', { timeout: 8000 });
  await foto?.('comanda-hecha');
  if (!checks) await expect(cafe.locator('.cf3-comanda__ok')).toHaveCount(0);
  await cafe.getByRole('button', { name: 'Llevársela' }).click();
}

const DOS = /chromium-(360x800|390x844)$/;

/** Un cliente de principio a fin. */
async function atender(page, cafe, n, op = {}) {
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  await op.alLlegar?.();
  await preparar(page, cafe, PIDE[n], { checks: n !== 3, ...op });
  await hacerLibro(page, cafe, { reducido: op.reducido ?? false });
  await expect(cafe.locator('.cf3-resultado')).toHaveAttribute('data-cobro', 'listo', { timeout: 20000 });
  await op.alCobrar?.();
  await despedir(page, cafe);
}

test('el turno entero: el lector que vuelve y el cierre de caja', async ({ page }, info) => {
  test.skip(!DOS.test(info.project.name), '360 y 390');
  test.setTimeout(420000);
  mkdirSync(DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const foto = (nombre) => page.screenshot({ path: join(DIR, `${nombre}-${tam(info)}.png`) });
  const { cafe, estado } = await alCafe(page);
  const ticket = cafe.getByRole('dialog', { name: 'Cierre de caja' });
  await atender(page, cafe, 1, {
    alLlegar: async () => {
      await expect(cafe.locator('.cf3-franja--atender')).toContainText('«El dragón del muelle»');
      await quieto(page, 400);
      await foto('vuelve');
    },
    alCobrar: async () => {
      await expect(cafe.locator('.cf3-dado')).toContainText('+4 · Cliente habitual');
      await quieto(page, 300);
      await foto('cobro-habitual');
      expect(await cafe.locator('.cf3-dado').evaluate((h) => [h, ...h.querySelectorAll('*')].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map((x) => x.textContent))).toEqual([]);
    },
  });
  await atender(page, cafe, 2, { alCobrar: async () => expect(cafe.locator('.cf3-dado')).not.toContainText('Cliente habitual') });
  await page.waitForTimeout(1200);
  await expect(ticket).toHaveCount(0);
  let antes = 0;
  await atender(page, cafe, 3, { alCobrar: async () => (antes = estado.granos) });
  // El ticket sale solo, con las cuentas del turno y el bono que sube a la caja
  await expect(ticket).toBeVisible({ timeout: 20000 });
  await expect(ticket.locator('[data-renglon="clientes"] dd')).toHaveText('3');
  await expect(ticket.locator('[data-renglon="granos"] dd')).toHaveText(`+${antes - 155}`);
  await expect(ticket).toContainText('+15 granos');
  await expect(ticket).toHaveAttribute('data-cobrado', 'true', { timeout: 5000 });
  await page.waitForTimeout(250);
  await foto('cierre-bono');
  await page.waitForTimeout(1300);
  await foto('cierre');
  expect(estado.granos).toBe(antes + 15);
  await expect(ticket.locator('.cf3-cierre__caja')).toContainText(String(antes + 15));
  expect(await ticket.evaluate((h) => [...h.querySelectorAll('h2, p, dt, dd, button')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent))).toEqual([]);
  expect(await ticket.evaluate((h) => h.scrollHeight - h.clientHeight)).toBeLessThanOrEqual(1);
  for (const b of await ticket.getByRole('button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  // «Ver mejoras» lleva a la hoja de mejoras y el ticket no vuelve a salir ni a pagar
  await ticket.getByRole('button', { name: 'Ver mejoras' }).click();
  await expect(cafe.getByRole('dialog', { name: 'Mejoras del local' })).toBeVisible();
  await quieto(page, 400);
  await cafe.getByRole('button', { name: 'Volver a la barra' }).click();
  await page.waitForTimeout(2500);
  await expect(ticket).toHaveCount(0);
  expect(estado.granos).toBe(antes + 15);
  expect(errors).toEqual([]);
});

test('con movimiento reducido: Escape cierra solo el ticket', async ({ page }, info) => {
  test.skip(!DOS.test(info.project.name), '360 y 390');
  test.setTimeout(300000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { cafe } = await alCafe(page);
  for (const n of [1, 2, 3]) await atender(page, cafe, n, { reducido: true });
  const ticket = cafe.getByRole('dialog', { name: 'Cierre de caja' });
  await expect(ticket).toBeVisible({ timeout: 20000 });
  await page.keyboard.press('Escape');
  await expect(ticket).toHaveCount(0);
  await expect(cafe).toBeVisible();
});

test('«Al edificio», desde el ticket', async ({ page }, info) => {
  test.skip(!/chromium-390x844$/.test(info.project.name), 'una vez basta');
  test.setTimeout(300000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { cafe } = await alCafe(page);
  for (const n of [1, 2, 3]) await atender(page, cafe, n, { reducido: true });
  const ticket = cafe.getByRole('dialog', { name: 'Cierre de caja' });
  await expect(ticket).toBeVisible({ timeout: 20000 });
  await ticket.getByRole('button', { name: 'Al edificio' }).click();
  await expect(cafe).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'El edificio del puerto' })).toBeVisible();
});

test('sin la migración no hay ticket ni lector que vuelve', async ({ page }, info) => {
  test.skip(!/chromium-390x844$/.test(info.project.name), 'una vez basta');
  test.setTimeout(300000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { cafe, estado } = await alCafe(page, { cierre: false });
  for (const n of [1, 2, 3]) await atender(page, cafe, n, { reducido: true });
  const antes = estado.granos;
  await page.waitForTimeout(3000);
  await expect(cafe.getByRole('dialog', { name: 'Cierre de caja' })).toHaveCount(0);
  expect(estado.granos).toBe(antes);
});

test('la barra según el nivel del café, con las piezas al máximo', async ({ page }, info) => {
  test.skip(!DOS.test(info.project.name), '360 y 390');
  test.setTimeout(300000);
  mkdirSync(DIR, { recursive: true });
  for (const nivel of [1, 2, 3, 5, 8]) {
    const ctx = await page.context().browser().newContext({ viewport: page.viewportSize(), deviceScaleFactor: 2, baseURL: info.project.use.baseURL });
    const p = await ctx.newPage();
    const { cafe } = await alCafe(p, { nivel, reputacion: [0, 60, 400, 1300, 3000, 6500, 10500, 15500, 21500][nivel], equipo: { tetera_cobre: 3, espumador_laton: 3, sello_lacre: 3, molinillo_artesanal: 3 } });
    await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
    await cafe.getByRole('button', { name: 'A la barra' }).click();
    await quieto(p, 900);
    for (let k = 0; k < (nivel === 3 ? 6 : 1); k += 1) {
      await p.screenshot({ path: join(DIR, `barra-nivel-${nivel}${k ? `-${k}` : ''}-${tam(info)}.png`) });
      await p.waitForTimeout(250);
    }
    await ctx.close();
  }
});
