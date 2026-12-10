// 1.179 · Don Celestino da las misiones (Francisco, 30-11-2026, «Sí, así»): «Los encargos de don Celestino», su hoja de papel con
// él al lado, se abre desde el Menú de tu piso y desde «Lo de hoy» de Libo; cada encargo con su sello de «Hecho» o «Ir» a donde se
// hace, y abajo las Plumas con lo que falta para la pieza. Los avisos de las misiones los da él, con su pose (se alegra; con la
// última del día, salta). En tu piso no está fijo (Libo es el único): se asoma por el borde izquierdo al entrar con encargos
// pendientes, una vez al día, y al contarse uno; tocándole, sus encargos. Supabase simulado y datos sintéticos (ninguna cuenta
// real). Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { NEIGHBOURS } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { missionsOf, todayKey } from '../src/features/edificio/dailyMissions';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1179-celestino');
const DIA = 86400000;
const iso = (dias) => new Date(Date.now() - dias * DIA).toISOString();
const libro = (id, title, extra) => ({
  id,
  title,
  author: 'Autoría de prueba',
  status: 'want',
  pageCount: 300,
  currentPage: 0,
  cover: '',
  addedAt: iso(60),
  quotes: [],
  review: '',
  rating: null,
  ...extra,
});
const VISTOS = ['hola', 'bienvenida', 'edificio', 'tu-piso', 'cafe', 'hotel', 'comunidad'];
const DATOS = {
  version: 8,
  books: [libro('viento', 'El nombre del viento', { status: 'reading', currentPage: 120, startedAt: iso(40) })],
  settings: { sound: false, sfx: false, onboardingDone: true, libo: { vistos: VISTOS } },
  progress: { readingLog: [], pomodoros: [], claimed: {} },
};
const POSES_DE_LA_HOJA = ['saluda', 'cafe', 'lee', 'duerme', 'salta'];

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

/** Tu piso, con las misiones del día en el servidor simulado: ninguna hecha todavía y 40 Plumas guardadas. */
async function casa(page) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: NEIGHBOURS.find((n) => n.id === '1a').room() });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.libraries.push({ user_id: ANA.id, data: DATOS, updated_at: new Date().toISOString(), version: 5 });
  mock.db.personajes = true;
  mock.db.casino = { fichas: 30, semana: 30, ruleta: {} };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 40, piezas: 0 } };
  await page.addInitScript((d) => {
    if (sessionStorage.getItem('cel-sembrado')) return;
    sessionStorage.setItem('cel-sembrado', '1');
    localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
  await mock.attach(page, ANA);
  // El simulador da por visto su asomo de hoy (para las demás pruebas); aquí, la primera vez que se entra, todavía no
  await page.addInitScript(() => {
    if (sessionStorage.getItem('cel-asomo-quitado')) return;
    sessionStorage.setItem('cel-asomo-quitado', '1');
    localStorage.removeItem('bookshelf:celestino-asomo');
  });
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  return mock;
}

const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const hoja = (page) => page.getByRole('dialog', { name: 'Encargos de don Celestino' });
const aviso = (page) => page.locator('.cel-aviso');

/** Que las imágenes de la hoja (su pose y la moneda) hayan cargado antes de la captura. */
const imagenesListas = (page) => page.waitForFunction(() => [...document.querySelectorAll('.cel-encargos img, .cel-aviso img')].every((i) => i.complete && i.naturalWidth > 0));

/** El aviso ya asentado: del todo opaco, en su sitio, y su pose acabada de brincar. */
async function avisoQuieto(page) {
  await page.waitForFunction(() => {
    const a = document.querySelector('.cel-aviso');
    if (!a) return false;
    const cs = getComputedStyle(a);
    return cs.opacity === '1' && new DOMMatrix(cs.transform).m42 === 0;
  });
  await page.waitForTimeout(650);
}

/** Ya llegado del todo (1.181: entra andando y se para) y con su bocadillo opaco; y sus imágenes, cargadas. */
async function asomado(page) {
  await page.waitForFunction(() => {
    const r = document.querySelector('.cel-rincon');
    const b = document.querySelector('.cel-rincon__bocadillo');
    if (!r || !b) return false;
    return r.dataset.fase === 'esta' && getComputedStyle(b).opacity === '1';
  });
  await page.waitForFunction(() => [...document.querySelectorAll('.cel-rincon img, .libo-rincon img')].every((i) => i.complete && i.naturalWidth > 0));
  await page.waitForTimeout(700);
}

/** La hoja dentro de la pantalla, con sus botones de 44 px como mínimo. */
const medir = (page) =>
  page.evaluate(() => {
    const h = document.querySelector('.cel-encargos');
    const r = h.getBoundingClientRect();
    return {
      dentro: r.left >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5,
      botones: [...h.querySelectorAll('button')].map((b) => Math.min(b.getBoundingClientRect().height, b.getBoundingClientRect().width)),
    };
  });

test('los encargos de don Celestino: se asoma en tu piso, desde el Menú y desde Libo, el aviso con su pose e «Ir» a donde se hace', async ({ page }, info) => {
  test.setTimeout(240000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = await casa(page);
  const hoy = missionsOf(todayKey());

  // 0 · Al entrar con los tres pendientes, viene de visita (1.181): entra andando por el suelo desde la izquierda, se para y saluda
  // (Libo, a lo suyo a la derecha)
  const asomo = page.locator('.cel-rincon');
  const el = page.getByRole('button', { name: 'Don Celestino: tus encargos de hoy (quedan 3)' });
  await expect(el).toBeVisible({ timeout: 15000 });
  await expect(asomo).toHaveAttribute('data-fase', 'llega');
  await expect(asomo.locator('img')).toHaveAttribute('data-pose', 'camina');
  await page.waitForTimeout(650);
  await shot(page, info, '00-llega-andando');
  // Andando todavía no habla
  await expect(asomo.locator('.cel-rincon__bocadillo')).toHaveCount(0);
  await expect(asomo).toHaveAttribute('data-fase', 'esta');
  await expect(asomo.locator('img')).toHaveAttribute('data-pose', 'saluda');
  await expect(asomo).toHaveAttribute('data-tipo', 'saludo');
  await expect(asomo).toHaveAttribute('data-pose', 'saluda');
  await expect(asomo.locator('.cel-rincon__bocadillo')).toContainText('Te he apuntado tres encargos para hoy. Tócame y te los enseño.');
  expect(await page.evaluate(() => localStorage.getItem('bookshelf:celestino-asomo'))).toBe(todayKey());
  await asomado(page);
  const sitio = await page.evaluate(() => {
    const c = document.querySelector('.cel-rincon__el').getBoundingClientRect();
    const l = document.querySelector('.libo-rincon__gato').getBoundingClientRect();
    const b = document.querySelector('.cel-rincon__bocadillo').getBoundingClientRect();
    return { borde: c.left < 12, separados: c.right < l.left, alto: c.height, ancho: c.width, bocadillo: b.left >= 0 && b.right <= innerWidth && b.top >= 0 };
  });
  expect(sitio).toMatchObject({ borde: true, separados: true, bocadillo: true });
  expect(Math.min(sitio.alto, sitio.ancho)).toBeGreaterThanOrEqual(44);
  await shot(page, info, '00-se-asoma');
  // Tocándole mientras está, sus encargos; al cerrar, tu piso queda solo con Libo (hoy ya se ha asomado)
  await el.click();
  await expect(hoja(page).getByRole('list', { name: 'Encargos de hoy, 0 de 3 hechos' })).toBeVisible({ timeout: 10000 });
  await expect(asomo).toHaveCount(0);
  await hoja(page).getByRole('button', { name: 'Cerrar los encargos' }).click();
  await expect(hoja(page)).toBeHidden();
  await expect(page.locator('.libo-rincon__gato')).toBeVisible();
  await page.waitForTimeout(2500);
  await expect(asomo).toHaveCount(0);
  await shot(page, info, '00-solo-libo');

  // 1 · Desde el Menú de tu piso: su placa con su retrato abre la hoja; al abrir, saluda
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  const placa = page.getByRole('button', { name: 'Encargos de don Celestino' });
  await expect(placa.locator('img.pp-menu__retrato')).toBeVisible();
  await shot(page, info, '01-menu');
  await placa.click();
  await expect(hoja(page)).toBeVisible();
  const lista = hoja(page).getByRole('list', { name: 'Encargos de hoy, 0 de 3 hechos' });
  await expect(lista).toBeVisible({ timeout: 10000 });
  await expect(hoja(page).locator('.cel-encargos')).toHaveAttribute('data-pose', 'saluda');
  for (const m of hoy) {
    await expect(lista.getByText(m.texto)).toBeVisible();
    await expect(lista.getByRole('button', { name: `Ir: ${m.texto.toLowerCase()}` })).toBeVisible();
  }
  await expect(hoja(page).getByText('40 de 90 Plumas')).toBeVisible();
  await expect(hoja(page).locator('.cel-plumillas i[data-llena]')).toHaveCount(4);
  const medida = await medir(page);
  expect(medida.dentro).toBe(true);
  for (const b of medida.botones) expect(b).toBeGreaterThanOrEqual(43.5);
  await imagenesListas(page);
  await shot(page, info, '02-hoja-saluda');
  // Enseguida vuelve a lo suyo (según la hora: con su café, leyendo o, de noche, dormido)
  await expect(hoja(page).locator('.cel-encargos')).not.toHaveAttribute('data-pose', 'saluda', { timeout: 5000 });
  expect(POSES_DE_LA_HOJA).toContain(await hoja(page).locator('.cel-encargos').getAttribute('data-pose'));
  await imagenesListas(page);
  await shot(page, info, '03-hoja-lo-suyo');
  await hoja(page).getByRole('button', { name: 'Cerrar los encargos' }).click();
  await expect(hoja(page)).toBeHidden();

  // 2 · Una misión hecha, en tu piso: se asoma a decirlo, alegrándose, con su bocadillo (sin tapar toques); arriba no baja nada;
  // y se vuelve a ir solo
  await page.evaluate((id) => window.__misiones.cumplir(id), hoy[0].id);
  const bocadillo = asomo.locator('.cel-rincon__bocadillo');
  await expect(bocadillo).toBeVisible({ timeout: 10000 });
  await expect(asomo).toHaveAttribute('data-tipo', 'aviso');
  await expect(asomo).toHaveAttribute('data-pose', 'celebra');
  await expect(bocadillo).toContainText('¡Encargo hecho!');
  await expect(bocadillo).toContainText(`${hoy[0].texto} · +20 Plumas`);
  await expect(page.getByRole('button', { name: 'Don Celestino: tus encargos de hoy (quedan 2)' })).toBeVisible();
  await expect(aviso(page)).toHaveCount(0);
  expect(await bocadillo.evaluate((a) => getComputedStyle(a).pointerEvents)).toBe('none');
  await asomado(page);
  await shot(page, info, '04-se-asoma-encargo-hecho');
  // Se va andando de espaldas por donde vino (la misma pose, mirando a la izquierda) y sin bocadillo que tocar
  await expect(asomo).toHaveAttribute('data-fase', 'va', { timeout: 10000 });
  await expect(asomo.locator('img')).toHaveAttribute('data-pose', 'camina');
  expect(await asomo.locator('img').evaluate((i) => getComputedStyle(i).scale)).toBe('-1 1');
  await expect(asomo).toHaveCount(0, { timeout: 10000 });

  // 3 · Desde «Lo de hoy» de Libo, la fila de las misiones abre la misma hoja: la primera, con su sello de «Hecho»
  await page.locator('.libo-rincon__gato').click();
  await expect(page.locator('[data-aviso="misiones"]')).toBeVisible({ timeout: 10000 });
  await page.locator('[data-aviso="misiones"] button').click();
  await expect(hoja(page).getByRole('list', { name: 'Encargos de hoy, 1 de 3 hechos' })).toBeVisible({ timeout: 10000 });
  await expect(hoja(page).locator('.cel-encargo[data-hecha]')).toHaveCount(1);
  await expect(hoja(page).locator('.cel-encargo[data-hecha]')).toContainText(hoy[0].texto);
  await expect(hoja(page).locator('.cel-encargo[data-hecha] .cel-encargo__sello')).toHaveText('Hecho');
  await expect(hoja(page).getByText('60 de 90 Plumas')).toBeVisible();
  await imagenesListas(page);
  await shot(page, info, '05-hoja-desde-libo');

  // 4 · «Ir» lleva a donde se hace el encargo; Atrás vuelve a la hoja de la que saliste
  const otra = hoy[1];
  await hoja(page)
    .getByRole('button', { name: `Ir: ${otra.texto.toLowerCase()}` })
    .click();
  await expect(hoja(page)).toBeHidden();
  await page.waitForTimeout(2500);
  await shot(page, info, `06-ir-${otra.id}`);
  await page.goBack();
  await expect(hoja(page).getByRole('list', { name: 'Encargos de hoy, 1 de 3 hechos' })).toBeVisible({ timeout: 30000 });

  // 5 · Con la hoja abierta (él no se asoma), cada encargo contado pone su sello al momento y el aviso baja arriba; con el último, salta y anuncia el premio
  await page.evaluate((id) => window.__misiones.cumplir(id), hoy[1].id);
  await expect(hoja(page).getByRole('list', { name: 'Encargos de hoy, 2 de 3 hechos' })).toBeVisible({ timeout: 10000 });
  await expect(aviso(page)).toContainText('¡Encargo hecho!', { timeout: 10000 });
  await page.evaluate((id) => window.__misiones.cumplir(id), hoy[2].id);
  await expect(aviso(page)).toContainText('¡Los tres encargos de hoy!', { timeout: 10000 });
  await expect(aviso(page)).toHaveAttribute('data-pose', 'salta');
  await expect(aviso(page)).toContainText('Prenda nueva en tu armario');
  await expect(hoja(page).getByRole('list', { name: 'Encargos de hoy, 3 de 3 hechos' })).toBeVisible();
  await expect(hoja(page).locator('.cel-encargo[data-hecha]')).toHaveCount(3);
  await expect(hoja(page).getByText('80 de 90 Plumas')).toBeVisible();
  expect(mock.db.diarias[ANA.id].plumas).toBe(80);
  await avisoQuieto(page);
  await imagenesListas(page);
  await expect(hoja(page).locator('.cel-encargos')).toBeInViewport();
  await shot(page, info, '07-aviso-los-tres');
  await expect(aviso(page)).toBeHidden({ timeout: 10000 });

  // 6 · Atrás del móvil cierra la hoja; al volver a abrirla, con los tres hechos, salta de alegría
  await page.goBack();
  await expect(hoja(page)).toBeHidden();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible();
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Encargos de don Celestino' }).click();
  await expect(hoja(page).getByRole('list', { name: 'Encargos de hoy, 3 de 3 hechos' })).toBeVisible({ timeout: 10000 });
  await expect(hoja(page).locator('.cel-encargos')).not.toHaveAttribute('data-pose', 'saluda', { timeout: 5000 });
  await expect(hoja(page).locator('.cel-encargos')).toHaveAttribute('data-pose', 'salta');
  await imagenesListas(page);
  await expect(hoja(page).getByText('El premio de los tres de hoy ya es tuyo.')).toBeVisible();
  await shot(page, info, '08-hoja-los-tres');
  await hoja(page).getByRole('button', { name: 'Cerrar los encargos' }).click();
  await expect(hoja(page)).toBeHidden();
  // Con los tres hechos no tiene nada que decir: tu piso, solo con Libo
  await page.waitForTimeout(2500);
  await expect(asomo).toHaveCount(0);
  expect(errores).toEqual([]);
});

// 1.181 · Con movimiento reducido no anda: aparece ya parado, con su pose y su bocadillo, y se va sin andar
test('con movimiento reducido, la visita de don Celestino aparece y se va sin andar', async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await casa(page);
  const visita = page.locator('.cel-rincon');
  await expect(visita).toBeVisible({ timeout: 15000 });
  await expect(visita).toHaveAttribute('data-fase', 'esta');
  await expect(visita.locator('img')).toHaveAttribute('data-pose', 'saluda');
  await expect(visita.locator('.cel-rincon__bocadillo')).toBeVisible();
  expect(await visita.locator('.cel-rincon__el').evaluate((b) => getComputedStyle(b).animationName)).toBe('none');
  await expect(visita).toHaveCount(0, { timeout: 12000 });
});

// 1.237 (Francisco, 9-12-2026: «Cuando llegas se solapa lo que te dice libo con las misiones de celestino»): mientras Libo habla
// (su bocadillo o su guía), don Celestino espera; y si Libo se pone a hablar con él a la vista, se va antes.
test('al llegar, don Celestino espera a que Libo se calle y se va si Libo habla', async ({ page }, info) => {
  test.setTimeout(120000);
  await casa(page);
  // Libo habla nada más entrar, antes de que llegue don Celestino
  await page.locator('.libo-rincon__gato').click();
  await expect(page.locator('.libo-bocadillo')).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(3500);
  await expect(page.locator('.cel-rincon')).toHaveCount(0);
  await shot(page, info, '10-libo-habla-celestino-espera');
  // Libo se calla: entonces llega él
  await page.keyboard.press('Escape');
  await expect(page.locator('.libo-bocadillo')).toHaveCount(0);
  await expect(page.locator('.cel-rincon')).toBeVisible({ timeout: 10000 });
  await asomado(page);
  await expect(page.locator('.libo-bocadillo')).toHaveCount(0);
  await shot(page, info, '11-libo-callado-llega-celestino');
  // Con él a la vista, Libo se pone a hablar: don Celestino se va
  await page.locator('.libo-rincon__gato').click();
  await expect(page.locator('.libo-bocadillo')).toBeVisible();
  await expect(page.locator('.cel-rincon')).toHaveAttribute('data-fase', 'va', { timeout: 3000 });
  await expect(page.locator('.cel-rincon')).toHaveCount(0, { timeout: 5000 });
  await shot(page, info, '12-libo-habla-celestino-se-va');
});
