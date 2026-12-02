// 1.190 · Libo, «¿Cómo hago…?» (bloque 4 de docs/qa/app-intuitiva.md §8; Francisco, 2-12-2026, «Sí, constrúyelo»): en «Lo de
// hoy», un botón más que enseña, en la misma tarjeta, ocho cosas que se pueden hacer, cada una con el dibujo del botón al que
// lleva y dónde está. Al elegir una, Libo te lo señala en tu piso o te lleva y te lo señala al llegar, con «La próxima vez: …».
// Supabase simulado y datos sintéticos (ninguna cuenta real). Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';
import { SALA } from './v190-apoyo';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1190-como-hago');
const DIA = 86400000;
const iso = (dias) => new Date(Date.now() - dias * DIA).toISOString();
const DATOS = {
  version: 8,
  books: [{ id: 'viento', title: 'El nombre del viento', author: 'Autoría de prueba', status: 'reading', pageCount: 300, currentPage: 120, startedAt: iso(40), cover: '', addedAt: iso(60), quotes: [], review: '', rating: null }],
  settings: { sound: false, sfx: false, onboardingDone: true, libo: { vistos: ['hola', 'bienvenida', 'edificio', 'tu-piso', 'cafe', 'hotel', 'comunidad', 'estanteria', 'ordenador', 'telefonillo'] } },
  progress: { readingLog: [], pomodoros: [], claimed: {} },
};
const LISTA = ['Añadir un amigo', 'Invitar a tu edificio', 'Añadir un libro', 'Traer tu biblioteca', 'Apuntar lo que has leído', 'Decorar tu piso', 'Poner el temporizador', 'Ir a otro sitio'];

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'a 360 y 390');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

async function casa(page) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {}, edificio_llaves: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
  mock.db.piso_inventario = { [ANA.id]: { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1, 'lampara-pie': 1 } };
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.libraries.push({ user_id: ANA.id, data: DATOS, updated_at: new Date().toISOString(), version: 5 });
  mock.db.personajes = true;
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 40, piezas: 0 } };
  mock.db.amigos = { codigos: { [ANA.id]: 'ANAK7Q2M' }, lectura: {}, recomendaciones: [], juntos: [] };
  await page.addInitScript((d) => {
    if (sessionStorage.getItem('b1190-sembrado')) return;
    sessionStorage.setItem('b1190-sembrado', '1');
    localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
}

const shot = async (page, info, name) => {
  await page.mouse.move(0, 0);
  await page.waitForFunction(() => [...document.images].filter((i) => i.getClientRects().length).every((i) => i.complete));
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
};
const tarjetaLibo = (page) => page.getByRole('dialog', { name: 'Libo: lo de hoy' });
const senal = (page) => page.locator('.libo-senal [role="dialog"]');
async function comoHago(page) {
  await page.locator('.libo-rincon__gato').click();
  await expect(tarjetaLibo(page)).toBeVisible();
  await tarjetaLibo(page).getByRole('button', { name: '¿Cómo hago…?' }).click();
  await expect(page.getByRole('list', { name: 'Lo que Libo te enseña' })).toBeVisible();
}
const elegir = (page, nombre) => page.getByRole('list', { name: 'Lo que Libo te enseña' }).getByRole('button', { name: new RegExp(`^${nombre}`) }).click();
// El hueco del velo rodea al control señalado
async function rodea(page, selector) {
  const hueco = await page.locator('.libo-senal .libo-guia__hueco').boundingBox();
  const el = await page.locator(selector).filter({ visible: true }).first().boundingBox();
  expect(hueco.x).toBeLessThanOrEqual(el.x);
  expect(hueco.y).toBeLessThanOrEqual(el.y);
  expect(hueco.x + hueco.width).toBeGreaterThanOrEqual(el.x + el.width);
  expect(hueco.y + hueco.height).toBeGreaterThanOrEqual(el.y + el.height);
}

test('«¿Cómo hago…?» en Lo de hoy; en tu piso, Libo te lo señala ahí mismo', async ({ page }, info) => {
  await casa(page);
  await comoHago(page);
  // Las ocho, en la misma tarjeta, con su dibujo y dónde está
  const filas = page.locator('[data-como] strong');
  await expect(filas).toHaveText(LISTA);
  await expect(page.locator('[data-como="amigo"] .libo-hoy__texto > span')).toHaveText('Menú › Amigos');
  await expect.poll(() => page.locator('[data-como] img').evaluateAll((is) => is.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
  await expect(page.locator('[data-como] .pp-icon')).toHaveCount(4);
  // Todo cabe en la tarjeta; si no, se desplaza solo el medio
  const cab = await page.locator('.libo-como .libo-hoy__pestana').boundingBox();
  expect(cab.y).toBeGreaterThanOrEqual(0);
  await shot(page, info, '1-lista');
  // «‹ Lo de hoy» vuelve
  await page.getByRole('button', { name: '‹ Lo de hoy' }).click();
  await expect(tarjetaLibo(page).locator('.libo-hoy__pestana')).toHaveText('Lo de hoy');
  await tarjetaLibo(page).getByRole('button', { name: '¿Cómo hago…?' }).click();

  // Decorar: en tu piso, no te mueve; te lo señala con el camino de siempre
  await elegir(page, 'Decorar tu piso');
  await expect(senal(page)).toBeVisible();
  await expect(senal(page).getByRole('heading')).toHaveText('Decorar tu piso');
  await expect(senal(page)).toContainText('La próxima vez: abajo, «Decorar»');
  await expect(page.locator('.plab-stage')).toBeVisible();
  await rodea(page, '.plab-tool[aria-label="Decorar"]');
  await expect(senal(page).getByRole('button', { name: 'Entendido' })).toBeFocused();
  await shot(page, info, '2-senala-decorar');
  // «Otra cosa» vuelve a la lista
  await senal(page).getByRole('button', { name: 'Otra cosa' }).click();
  await expect(senal(page)).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Lo que Libo te enseña' })).toBeVisible();

  // El mapa: tocar lo señalado lo usa
  await elegir(page, 'Ir a otro sitio');
  await expect(senal(page).getByRole('heading')).toHaveText('Ir a otro sitio');
  await rodea(page, '.mapa-boton');
  await shot(page, info, '3-senala-mapa');
  const mapa = await page.locator('.mapa-boton').filter({ visible: true }).first().boundingBox();
  await page.mouse.click(mapa.x + mapa.width / 2, mapa.y + mapa.height / 2);
  await expect(senal(page)).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Mapa de Libotown' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Mapa de Libotown' })).toHaveCount(0);

  // Registrar lectura: tocar fuera solo cierra la señal
  await comoHago(page);
  await elegir(page, 'Apuntar lo que has leído');
  await rodea(page, '.plab-controls .plab-primary');
  await page.mouse.click(20, 200);
  await expect(senal(page)).toHaveCount(0);
  await expect(page.locator('.plab-stage')).toBeVisible();
  await page.waitForTimeout(400);
});

test('lo de otro sitio: Libo te lleva y te lo señala al llegar', async ({ page }, info) => {
  await casa(page);
  // Añadir un amigo: a Amigos; tocar lo señalado enfoca el buscador
  await comoHago(page);
  await elegir(page, 'Añadir un amigo');
  await expect(senal(page).getByRole('heading')).toHaveText('Añadir un amigo', { timeout: 15000 });
  await expect(page.locator('.am-anadir__busca')).toBeVisible();
  await expect(senal(page)).toContainText('La próxima vez: Menú › Amigos');
  await rodea(page, '.am-anadir__busca');
  // Lejos de tu piso no hay «Otra cosa»
  await expect(senal(page).getByRole('button', { name: 'Otra cosa' })).toHaveCount(0);
  await shot(page, info, '4-senala-amigo');
  const busca = await page.locator('.am-anadir__busca').boundingBox();
  await page.mouse.click(busca.x + busca.width / 2, busca.y + busca.height / 2);
  await expect(senal(page)).toHaveCount(0);
  await expect(page.getByRole('searchbox', { name: 'Buscar por alias o código de amigo' })).toBeFocused();
  await page.waitForTimeout(400);
  await page.goBack();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(500);

  // El temporizador: al ordenador, en la pestaña Lectura
  await comoHago(page);
  await elegir(page, 'Poner el temporizador');
  await expect(senal(page).getByRole('heading')).toHaveText('Poner el temporizador', { timeout: 15000 });
  await expect(page.getByRole('tab', { name: 'Lectura' })).toHaveAttribute('aria-selected', 'true');
  await rodea(page, '#pp-tools-panel button[data-name="Temporizador"]');
  await shot(page, info, '5-senala-temporizador');
  // Escape la cierra sin cerrar el ordenador
  await page.keyboard.press('Escape');
  await expect(senal(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible();
  await page.waitForTimeout(400);
  await page.goBack();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(500);

  // Añadir un libro: el buscador de «Añadir un libro»
  await comoHago(page);
  await elegir(page, 'Añadir un libro');
  await expect(senal(page).getByRole('heading')).toHaveText('Añadir un libro', { timeout: 15000 });
  await rodea(page, '.index-card__search');
  await shot(page, info, '6-senala-libro');
  // Atrás del móvil cierra la señal, no la pantalla
  await page.goBack();
  await expect(senal(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Añadir un libro' })).toBeVisible();
  await page.waitForTimeout(400);
  await page.goBack();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(500);

  // Traer tu biblioteca: el sitio del archivo de Goodreads
  await comoHago(page);
  await elegir(page, 'Traer tu biblioteca');
  await expect(senal(page).getByRole('heading')).toHaveText('Traer tu biblioteca', { timeout: 15000 });
  await rodea(page, '.gr-drop');
  await shot(page, info, '7-senala-importar');
  await senal(page).getByRole('button', { name: 'Entendido' }).click();
  await expect(senal(page)).toHaveCount(0);
  await page.waitForTimeout(400);
  await page.goBack();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(500);

  // Invitar a tu edificio: al edificio, el telefonillo
  await comoHago(page);
  await elegir(page, 'Invitar a tu edificio');
  await expect(senal(page).getByRole('heading')).toHaveText('Invitar a tu edificio', { timeout: 20000 });
  await rodea(page, '.ed-telefonillo');
  await shot(page, info, '8-senala-telefonillo');
  await senal(page).getByRole('button', { name: 'Entendido' }).click();
  await expect(senal(page)).toHaveCount(0);
  await page.waitForTimeout(400);
});
