// 1.247 (SPEC §247; Francisco, 13-12-2026) · El ritmo del café: los ✓ de la comanda, la Zona Dorada (soltar dentro: «¡Al punto!»
// y +2 granos, dos por cliente), el cobro por pasos con su desglose y la racha «Buena mano · x1.5» al tercer cliente seguido de
// 3 estrellas. Con movimiento reducido, un toque por gesto y sin perder la propina. Capturas y vídeos en qa-report/v1247-ritmo/.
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

const DIR = join('qa-report', 'v1247-ritmo');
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

test.use({ video: { mode: 'on', size: { width: 390, height: 844 } } });

async function alCafe(page, { granos = 155, reputacion = 60 } = {}) {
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
    { inaugurado: true, nombre: 'La Última Página', granos, reputacion, plano: structuredClone(PLANO_INICIAL), inventario: cuenta(PLANO_INICIAL), libros: BALDA, cobrados: [1] },
    { clientes: { hoy: HOY, semillas: SEMILLAS, quienes: [3], frases: [10], ritmo: true } },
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

test('tres clientes de 3 estrellas: al punto, el cobro por pasos y «Buena mano»', async ({ page }, info) => {
  test.skip(!/chromium-(360x800|390x844)$/.test(info.project.name), '360 y 390');
  test.setTimeout(300000);
  mkdirSync(DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const foto = (nombre) => page.screenshot({ path: join(DIR, `${nombre}-${tam(info)}.png`) });
  const { cafe, estado } = await alCafe(page);
  const caja = cafe.locator('.cf3-franja--atender');
  const racha = cafe.locator('.cf3-racha');
  await expect(racha).toHaveCount(0);

  // 1. Dos gestos al punto y el sello: el tope son dos por cliente (+4)
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  await preparar(page, cafe, PIDE[1], { punto: ['palanca', 'vapor'], foto });
  await hacerLibro(page, cafe, { punto: true });
  await expect(caja).toHaveAttribute('data-paso', 'gracias', { timeout: 20000 });
  const cobro = cafe.locator('.cf3-resultado');
  await expect(cobro).toHaveAttribute('data-cobro', 'listo');
  await expect(cafe.locator('.cf3-estrella[data-llena="true"]')).toHaveCount(3);
  await expect(cafe.locator('.cf3-dado')).toHaveText('+15 granos5 por la taza6 por tu libro4 al punto+14 reputación');
  await foto('cobro');
  expect(estado.granos).toBe(170);
  await despedir(page, cafe);
  await expect(racha).toHaveAttribute('aria-label', '1 de 3 clientes seguidos con 3 estrellas');

  // 2. Sin acertar en la zona: todo sigue igual que siempre, sin propina
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  await preparar(page, cafe, PIDE[2], { foto });
  await hacerLibro(page, cafe);
  await expect(caja).toHaveAttribute('data-paso', 'gracias', { timeout: 20000 });
  await expect(cafe.locator('.cf3-dado')).toHaveText('+11 granos5 por la taza6 por tu libro+14 reputación');
  await despedir(page, cafe);
  await expect(racha.locator('[data-llena="true"]')).toHaveCount(2);
  await quieto(page, 200);
  await foto('racha-2');

  // 3. El excéntrico: sin ✓ que delaten sus acertijos, y el tercero seguido ya cobra la buena mano
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  await preparar(page, cafe, PIDE[3], { checks: false });
  await hacerLibro(page, cafe);
  await expect(caja).toHaveAttribute('data-paso', 'gracias', { timeout: 20000 });
  await expect(racha).toContainText('Buena mano');
  await expect(racha).toContainText('x1.5');
  await expect(cafe.locator('.cf3-dado')).toContainText('15 por la taza');
  await expect(cafe.locator('.cf3-dado')).toContainText('8 por buena mano');
  await expect(cobro).toHaveAttribute('data-cobro', 'listo');
  await quieto(page, 400);
  await foto('buena-mano');
  // El cobro, aun con todas sus líneas, no sube hasta el rótulo del café
  const alto = (await caja.boundingBox()).y;
  const rotulo = await cafe.locator('.cf3-placa').boundingBox();
  expect(alto).toBeGreaterThan(rotulo.y + rotulo.height);
  // La placa no le quita sitio al rótulo del café
  expect(await cafe.locator('.cf3-hud').evaluate((h) => [...h.querySelectorAll('*')].some((x) => x.children.length === 0 && /Última Página/i.test(x.textContent) && x.scrollWidth > x.clientWidth + 1))).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await despedir(page, cafe);
  // Con todos atendidos, la racha se va con la jornada
  await expect(racha).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('con movimiento reducido: un toque por gesto, también al punto, y el cobro de una vez', async ({ page }, info) => {
  test.skip(!/chromium-390x844$/.test(info.project.name), 'una vez basta');
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { cafe } = await alCafe(page);
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  await preparar(page, cafe, PIDE[1], { reducido: true });
  await hacerLibro(page, cafe, { reducido: true });
  await expect(cafe.locator('.cf3-dado')).toHaveText('+15 granos5 por la taza6 por tu libro4 al punto+14 reputación', { timeout: 20000 });
  await expect(cafe.locator('.cf3-resultado')).toHaveAttribute('data-cobro', 'listo');
});
