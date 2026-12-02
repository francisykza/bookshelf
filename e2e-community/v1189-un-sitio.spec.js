// 1.189 · Un nombre y un sitio para cada cosa (bloque 3 de docs/qa/app-intuitiva.md §7; Francisco, 2-12-2026, «Sí, constrúyelo»):
// el Menú de tu rincón, solo sitios y ajustes (con «Ver de noche» en la balda y los encargos de don Celestino al pie); el ordenador
// en una sola pantalla, sin el cajón «Aplicaciones», con sus doce fichas en la tarjeta «Herramientas» (una pestaña por grupo, del
// color de sus fichas); «Estantería» en la barra; «Mi biblioteca», «Encargos de don Celestino», «Misiones de la semana» y «Añadir
// un libro» con el mismo nombre en todas partes; y el botón del mapa, su Libo con el mapa y la brújula. Supabase simulado y datos
// sintéticos (ninguna cuenta real). Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';
import { SALA } from './v190-apoyo';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1189-un-sitio');
const DIA = 86400000;
const iso = (dias) => new Date(Date.now() - dias * DIA).toISOString();
const DATOS = {
  version: 8,
  books: [
    { id: 'viento', title: 'El nombre del viento', author: 'Autoría de prueba', status: 'reading', pageCount: 300, currentPage: 120, startedAt: iso(40), cover: '', addedAt: iso(60), quotes: [], review: '', rating: null },
  ],
  settings: { sound: false, sfx: false, onboardingDone: true, libo: { vistos: ['hola', 'bienvenida', 'edificio', 'tu-piso', 'cafe', 'hotel', 'comunidad', 'estanteria', 'ordenador'] } },
  progress: { readingLog: [], pomodoros: [], claimed: {} },
};

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

async function casa(page) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, 'lampara-pie': 1 } };
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.libraries.push({ user_id: ANA.id, data: DATOS, updated_at: new Date().toISOString(), version: 5 });
  mock.db.personajes = true;
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 40, piezas: 0 } };
  await page.addInitScript((d) => {
    if (sessionStorage.getItem('b1189-sembrado')) return;
    sessionStorage.setItem('b1189-sembrado', '1');
    localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
}

const shot = async (page, info, name) => {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
};
const menu = (page) => page.getByRole('dialog', { name: 'Tu rincón' });
const pestanas = (page) => page.getByRole('tablist', { name: 'Herramientas' });
const fichas = (page) => page.locator('#pp-tools-panel button');
const fichasCargadas = (page) => page.waitForFunction(() => [...document.querySelectorAll('.pp-tools__ficha img')].every((i) => i.complete && i.naturalWidth > 0));

async function ordenador(page) {
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await menu(page).getByRole('button', { name: 'Ordenador', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
  await fichasCargadas(page);
}

test('la barra, el mapa y el Menú: solo sitios y ajustes', async ({ page }, info) => {
  await casa(page);
  // «Estantería», no «Balda»; y el mapa, Libo con el mapa y la brújula
  const barra = page.getByRole('group', { name: 'Más acciones' });
  await expect(barra.getByRole('button', { name: 'Ver tu estantería' })).toHaveText('Estantería');
  await expect(page.getByRole('button', { name: 'Ver la balda' })).toHaveCount(0);
  const mapa = page.locator('.mapa-boton:visible img');
  await expect(mapa).toHaveAttribute('src', /libo-mapa-busto-48\.webp$/);
  await expect.poll(() => mapa.evaluate((i) => i.complete && i.naturalWidth)).toBeTruthy();
  await shot(page, info, '1-piso');

  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await expect(menu(page)).toBeVisible();
  // Ordenador y Mi biblioteca; el Tablón y Amigos; Sonido y Ajustes; Ver de noche; y al pie, los encargos de don Celestino
  await expect(menu(page).getByRole('button', { name: /^(?!Cerrar)/ })).toHaveText(['Ordenador', 'Mi biblioteca', 'Tablón', 'Amigos', /^Sonido/, 'Ajustes', 'Ver de noche', 'Encargos de don Celestino']);
  for (const fuera of ['Decorar', 'Calendario', 'Mi diario', /^Registrar lectura/]) await expect(menu(page).getByRole('button', { name: fuera })).toHaveCount(0);
  // Cabe sin desplazar
  const sobra = await menu(page).evaluate((hoja) => [hoja, ...hoja.querySelectorAll('*')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY)).map((e) => e.scrollHeight - e.clientHeight));
  expect(Math.max(0, ...sobra)).toBeLessThanOrEqual(1);
  // La luna, en su hueco, con su color
  const luna = menu(page).getByRole('button', { name: 'Ver de noche' }).locator('.pp-icon--port svg');
  await expect(luna).toBeVisible();
  await expect.poll(() => luna.evaluate((s) => getComputedStyle(s).color)).toBe('rgb(242, 213, 138)');
  await shot(page, info, '2-menu');

  // Ver de noche: la habitación pasa a la noche y el hueco ofrece la siguiente hora
  await menu(page).getByRole('button', { name: 'Ver de noche' }).click();
  await expect(menu(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await expect(menu(page).getByRole('button', { name: 'Ver de día' })).toBeVisible();
  await page.keyboard.press('Escape');

  // Los encargos, desde el pie del Menú, con su nombre
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await menu(page).getByRole('button', { name: 'Encargos de don Celestino' }).click();
  await expect(page.getByRole('dialog', { name: 'Encargos de don Celestino' }).getByRole('heading', { name: 'Encargos de don Celestino' })).toBeVisible({ timeout: 15000 });
  await shot(page, info, '3-encargos');
});

test('el ordenador en una pantalla: cinco objetos y las herramientas con pestañas de color', async ({ page }, info) => {
  await casa(page);
  await ordenador(page);
  // Sin Sesiones arriba (está en la pestaña Lectura), «Mi biblioteca» con su nombre y sin el cajón «Aplicaciones»
  await expect(page.locator('.pp-desk__main button')).toHaveText(['Calendario', 'Mi diario', 'Estadísticas', 'Mi biblioteca', 'Comunidad']);
  await expect(page.getByRole('button', { name: 'Aplicaciones' })).toHaveCount(0);
  for (const fuera of ['Avisos', 'Cuenta y copias', 'Almacén']) await expect(page.locator(`button[data-name="${fuera}"]`)).toHaveCount(0);
  await shot(page, info, '4-escritorio');

  // Tres pestañas; abierta, Lectura, en azul; las otras dos, en su tono claro
  await expect(pestanas(page).getByRole('tab')).toHaveText(['Lectura', 'Progreso', 'Libros']);
  const lectura = pestanas(page).getByRole('tab', { name: 'Lectura' });
  await expect(lectura).toHaveAttribute('aria-selected', 'true');
  const fondo = (n) => pestanas(page).getByRole('tab').nth(n).evaluate((b) => getComputedStyle(b).backgroundColor);
  expect([await fondo(0), await fondo(1), await fondo(2)]).toEqual(['rgb(83, 107, 133)', 'rgb(243, 226, 191)', 'rgb(241, 214, 207)']);
  await expect(fichas(page)).toHaveCount(4);
  expect(await fichas(page).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')))).toEqual(['Temporizador', 'Sesiones', 'Radio', 'Notas']);
  await page.locator('.pp-tools').scrollIntoViewIfNeeded();
  await shot(page, info, '5-herramientas-lectura');

  // Con las flechas, a la de al lado; su color pasa a lleno
  await lectura.focus();
  await page.keyboard.press('ArrowRight');
  const progreso = pestanas(page).getByRole('tab', { name: 'Progreso' });
  await expect(progreso).toHaveAttribute('aria-selected', 'true');
  await expect(progreso).toBeFocused();
  expect(await fondo(1)).toBe('rgb(143, 98, 32)');
  expect(await fichas(page).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')))).toEqual(['Reto anual', 'Encargos de don Celestino', 'Misiones de la semana', expect.stringMatching(/^Citas(, sobre por abrir)?$/)]);
  await fichasCargadas(page);
  await shot(page, info, '6-herramientas-progreso');

  await pestanas(page).getByRole('tab', { name: 'Libros' }).click();
  expect(await fondo(2)).toBe('rgb(156, 91, 82)');
  expect(await fichas(page).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')))).toEqual(['Añadir un libro', 'Importar biblioteca', 'Pedir recomendación', 'Mapa de sagas']);
  await fichasCargadas(page);
  await shot(page, info, '7-herramientas-libros');

  // Añadir un libro: la hoja se llama igual; al volver, la misma pestaña y el foco en la ficha
  await page.getByRole('button', { name: 'Añadir un libro' }).click();
  await expect(page.getByRole('heading', { name: 'Añadir un libro', exact: true })).toBeVisible({ timeout: 12000 });
  await expect(page.getByRole('heading', { name: 'Ficha de biblioteca' })).toHaveCount(0);
  await shot(page, info, '8-anadir-un-libro');
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
  await expect(pestanas(page).getByRole('tab', { name: 'Libros' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Añadir un libro' })).toBeFocused();

  // Los encargos de don Celestino, también desde aquí; Atrás vuelve al ordenador
  await pestanas(page).getByRole('tab', { name: 'Progreso' }).click();
  await page.getByRole('button', { name: 'Encargos de don Celestino' }).click();
  await expect(page.getByRole('dialog', { name: 'Encargos de don Celestino' })).toBeVisible({ timeout: 15000 });
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });

  // Las misiones de la semana, con su nombre
  await page.getByRole('button', { name: 'Misiones de la semana' }).click();
  await expect(page.locator('.lt-modal__titulo, .pc-win__title').filter({ hasText: /Misiones/ }).first()).toBeVisible({ timeout: 12000 });
});
