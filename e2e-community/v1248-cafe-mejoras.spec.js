// 1.248 (SPEC §248; Francisco, 13-12-2026) · «Mejoras del local»: el botón con su puntito, la hoja según su maqueta, comprar (los
// granos bajan, el doble toque no compra dos), el botón escondido con un cliente delante, el cobro con el molinillo y el sello, la
// Zona Dorada más ancha, y las cuatro piezas en el 3D. Capturas y vídeos en qa-report/v1248-mejoras/.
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

const DIR = join('qa-report', 'v1248-mejoras');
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

async function alCafe(page, { granos = 155, reputacion = 60, equipo = {}, nivel = 1 } = {}) {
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
    { clientes: { hoy: HOY, semillas: SEMILLAS, quienes: [3], frases: [10], ritmo: true }, equipo },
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
const boton = (cafe) => cafe.getByRole('button', { name: /^Mejoras del local/ });
const tarjeta = (cafe, id) => cafe.locator(`.cf3-pieza[data-mejora="${id}"]`);

test('comprar una mejora y cobrar con ella', async ({ page }, info) => {
  test.skip(!DOS.test(info.project.name), '360 y 390');
  test.setTimeout(240000);
  mkdirSync(DIR, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const foto = (nombre) => page.screenshot({ path: join(DIR, `${nombre}-${tam(info)}.png`) });
  const { cafe, estado } = await alCafe(page);
  await expect(boton(cafe)).toHaveAccessibleName(/te llega para una/);
  await expect(cafe.locator('.cf3-equipo-btn__punto')).toBeVisible();
  await quieto(page, 300);
  await foto('boton');
  await boton(cafe).click();
  const hoja = cafe.getByRole('dialog', { name: 'Mejoras del local' });
  await expect(hoja).toBeVisible();
  await page.waitForTimeout(400);
  await foto('hoja');
  // A 360 y 390 se ve entera: las cuatro tarjetas sin desplazar, y nada cortado
  const cuerpo = hoja.locator('.cf3-equipo__cuerpo');
  expect(await cuerpo.evaluate((x) => x.scrollHeight - x.clientHeight)).toBeLessThanOrEqual(1);
  expect(await hoja.evaluate((h) => [...h.querySelectorAll('h2, h3, p, button')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  // Dos toques seguidos compran un solo nivel
  await tarjeta(cafe, 'molinillo_artesanal').getByRole('button').evaluate((b) => {
    b.click();
    b.click();
  });
  await expect(tarjeta(cafe, 'molinillo_artesanal')).toHaveAttribute('data-nivel', '1');
  await page.waitForTimeout(180);
  await foto('comprando');
  expect(estado.granos).toBe(95);
  await expect(hoja.getByRole('alert')).toHaveCount(0);
  await expect(hoja.locator('.cf3-equipo__granos')).toHaveText('95 granos');
  await tarjeta(cafe, 'sello_lacre').getByRole('button').click();
  await expect(hoja.locator('.cf3-equipo__granos')).toHaveText('25 granos');
  expect(estado.equipo).toMatchObject({ molinillo_artesanal: 1, sello_lacre: 1, tetera_cobre: 0, espumador_laton: 0 });
  // Ya no llega para ninguna: botones apagados y sin puntito
  await expect(hoja.locator('.cf3-pieza__btn:not(:disabled)')).toHaveCount(0);
  await page.waitForTimeout(700);
  await foto('comprado');
  await hoja.getByRole('button', { name: 'Volver a la barra' }).click();
  await expect(hoja).toHaveCount(0);
  await expect(cafe.locator('.cf3-equipo-btn__punto')).toHaveCount(0);
  // Escape también cierra, y el foco vuelve al botón
  await boton(cafe).click();
  await page.keyboard.press('Escape');
  await expect(hoja).toHaveCount(0);
  await expect(cafe).toBeVisible();
  await expect(boton(cafe)).toBeFocused();

  // Con un cliente delante no hay botón; el cobro lleva el molinillo y el sello aparte
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  await expect(boton(cafe)).toHaveCount(0);
  await preparar(page, cafe, PIDE[1], { punto: ['palanca'] });
  await hacerLibro(page, cafe);
  await expect(cafe.locator('.cf3-resultado')).toHaveAttribute('data-cobro', 'listo', { timeout: 20000 });
  for (const t of ['+17 granos', '5 por la taza', '6 por tu libro', '2 del molinillo', '2 del sello', '2 al punto']) await expect(cafe.locator('.cf3-dado')).toContainText(t);
  await quieto(page, 300);
  await foto('cobro');
  expect(estado.granos).toBe(42);
  await despedir(page, cafe);
  await expect(boton(cafe)).toBeVisible();
  expect(errors).toEqual([]);
});

test('todo al máximo: «¡Máximo!», la zona ancha y las piezas en la barra; sin migración, sin botón', async ({ page }, info) => {
  test.skip(!DOS.test(info.project.name), '360 y 390');
  test.setTimeout(240000);
  mkdirSync(DIR, { recursive: true });
  const foto = (nombre) => page.screenshot({ path: join(DIR, `${nombre}-${tam(info)}.png`) });
  const { cafe } = await alCafe(page, { granos: 400, equipo: { tetera_cobre: 3, espumador_laton: 3, sello_lacre: 3, molinillo_artesanal: 3 } });
  await expect(cafe.locator('.cf3-equipo-btn__punto')).toHaveCount(0);
  await boton(cafe).click();
  await expect(cafe.locator('.cf3-pieza__comprado')).toHaveCount(4);
  await page.waitForTimeout(400);
  await foto('maximo');
  await cafe.getByRole('button', { name: 'Volver a la barra' }).click();
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  await preparar(page, cafe, PIDE[1], { punto: ['palanca', 'vapor'], foto: (n) => (/gesto-manivela|gesto-vapor|elegir|al-punto|ayuda/.test(n) ? foto(`3d-${n}`) : null) });
  await hacerLibro(page, cafe, { punto: true });
  await expect(cafe.locator('.cf3-dado')).toContainText('6 del molinillo', { timeout: 20000 });
  await expect(cafe.locator('.cf3-dado')).toContainText('6 del sello');
  await quieto(page, 400);
  await foto('cobro-maximo');
  const alto = (await cafe.locator('.cf3-franja--atender').boundingBox()).y;
  const rotulo = await cafe.locator('.cf3-placa').boundingBox();
  expect(alto).toBeGreaterThan(rotulo.y + rotulo.height);
  await despedir(page, cafe);
  // El té, con la Tetera de Cobre: menos vaivenes del colador
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  await preparar(page, cafe, PIDE[2], { foto: (n) => (/tetera|colador/.test(n) ? foto(`3d-${n}`) : null) });
});

test('sin la migración no hay botón, y cobra como antes', async ({ page }, info) => {
  test.skip(!/chromium-390x844$/.test(info.project.name), 'una vez basta');
  const { cafe } = await alCafe(page, { equipo: null });
  await expect(cafe.getByRole('button', { name: 'Atender', exact: true })).toBeVisible();
  await expect(boton(cafe)).toHaveCount(0);
});

test('las piezas de cerca, de nivel 0 a 3', async ({ page }, info) => {
  test.skip(!/chromium-390x844$/.test(info.project.name), 'una vez basta');
  mkdirSync(DIR, { recursive: true });
  const { cafe } = await alCafe(page);
  await cafe.getByRole('button', { name: 'Atender', exact: true }).click();
  await cafe.getByRole('button', { name: 'A la barra' }).click();
  await quieto(page, 900);
  for (const n of [0, 1, 2, 3]) {
    await page.evaluate((k) => window.__cafe3d.setEquipo({ tetera_cobre: k, espumador_laton: k, sello_lacre: k, molinillo_artesanal: k }), n);
    await quieto(page, 300);
    await page.screenshot({ path: join(DIR, `barra-nivel-${n}.png`) });
  }
});
