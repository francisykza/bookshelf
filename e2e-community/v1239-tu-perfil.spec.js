// 1.239 · «Tu perfil» (Francisco, 9-12-2026: «Hacer más intuitiva la opción de personalizar tu perfil»; maqueta 2 aprobada el
// 10-12-2026 con una corrección: «el personaje sale descentrado de los marcos y del eje principal»). La placa del Menú de tu piso
// y tu avatar de la Comunidad abren la misma hoja; se viste el personaje en el escaparate (centrado en su eje), se elige la
// compañía y lo de socio, el alias y la privacidad, y un solo «Guardar» lo guarda todo. Supabase simulado; no sustituye a la
// prueba en un móvil físico. Evidencias en qa-report/v1239/.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { DEFAULT_AVATAR } from '../src/features/edificio/actor.js';
import { todayKey } from '../src/features/edificio/dailyMissions.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DATOS = { version: 8, books: [], settings: { sound: false, sfx: false, onboardingDone: true }, progress: { readingLog: [], pomodoros: [], claimed: {} } };
const dir = (info) => join('qa-report', 'v1239', info.project.name);
const shot = async (page, info, n) => {
  mkdirSync(dir(info), { recursive: true });
  await page.screenshot({ path: join(dir(info), `${n}.png`) });
};

test.use({ video: 'on', serviceWorkers: 'block' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/390x844|360x800/.test(info.project.name), '390 y 360');
  await page.addInitScript((d) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(d));
  }, DATOS);
});

function semilla({ plan = 'plus' } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.personajes = true;
  mock.db.misticos = true;
  mock.db.comunidadPersonajes = true;
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom(), personaje: DEFAULT_AVATAR, companero: null });
  const inv = { dragoncillo: 1, 'mapache-crupier': 1 };
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {} } };
  mock.db.casino = { fichas: 30, semana: 30 };
  mock.db.tique = {};
  mock.db.socio_probador = Boolean(plan);
  mock.db.socio_plan = plan;
  mock.db.socio_aspecto = {};
  mock.db.amigos = {};
  // Ya cobrado este mes: sin la fiesta de los Libocoins encima
  const hoy = todayKey();
  mock.db.socio_cobros = { mes_desde: hoy, mes_pagado: plan === 'plus' ? 500 : 200, dia: hoy, dia_pagado: plan === 'plus' ? 30 : 15 };
  return mock;
}

/** El tablón en el servidor (como tablon.spec.js): publicado, abierto a post-its y un post-it tuyo en el de Bruno. */
async function tablonSimulado(page) {
  const t = { acepta: true, publica: 'c1', permiso: false, llamadas: [] };
  await page.route(/\/rest\/v1\/rpc\/(tablon_[a-z_]+)/, async (route) => {
    const name = route.request().url().match(/rpc\/(tablon_[a-z_]+)/)[1];
    const body = route.request().postDataJSON?.() ?? {};
    t.llamadas.push({ name, body });
    const json = (v) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(v) });
    if (name === 'tablon_cargar') return json({ tablero: { acepta: t.acepta, activa: 'c1', publica: t.publica }, composiciones: [{ id: 'c1', title: 'Mis lecturas de otoño', visibility: t.publica ? 'public' : 'private', revision: 1 }], actual: { id: 'c1', title: 'Mis lecturas de otoño', visibility: 'private', revision: 1, bounds: {}, items: [], edges: [] }, recibidas: [], sin_leer: 0, avisos: [] });
    if (name === 'tablon_mis_enviadas') return json([{ id: 'n1', alias: 'Bruno', body: '¡Qué bonita estantería!', author_allows_public: t.permiso, withdrawn_at: null, dibujo: null }]);
    if (name === 'tablon_ajustes') {
      if (body.acepta != null) t.acepta = body.acepta;
      return json(null);
    }
    if (name === 'tablon_despublicar') {
      t.publica = null;
      return json(null);
    }
    if (name === 'tablon_permiso_nota') {
      t.permiso = body.permitir;
      return json(null);
    }
    return json(null);
  });
  return t;
}

/** El centro horizontal de una caja. */
const centroX = (b) => b.x + b.width / 2;
const centroY = (b) => b.y + b.height / 2;

async function abrirDesdeElMenu(page, info) {
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  const placa = page.getByRole('button', { name: 'Tu perfil: aspecto, nombre y privacidad' });
  await expect(placa).toBeVisible();
  await expect(placa).toContainText('Ana lectora');
  await expect(placa.locator('.perfil-menu__cinta')).toHaveText('Nuevo');
  await page.waitForTimeout(400);
  await shot(page, info, '01-la-placa-del-menu');
  await placa.click();
  const hoja = page.getByRole('dialog', { name: /Tu perfil/ });
  await expect(hoja).toBeVisible();
  await expect(hoja.locator('.perfil-escaparate__pj')).toBeVisible({ timeout: 10000 });
  return hoja;
}

test('el escaparate: el personaje en el eje, girarlo, vestirse, la compañía y lo de socio; un solo «Guardar»', async ({ page }, info) => {
  test.setTimeout(120000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const mock = semilla();
  await mock.attach(page, ANA);
  const hoja = await abrirDesdeElMenu(page, info);
  await page.waitForTimeout(500);
  await shot(page, info, '02-tu-perfil-aspecto');

  // El personaje, la peana y la placa, en el mismo eje que el escaparate (±1 px); el retrato, centrado en su marco y el emblema en
  // la cabecera
  const caja = async (sel) => hoja.locator(sel).first().boundingBox();
  const eje = centroX(await caja('.perfil-escaparate'));
  for (const sel of ['.perfil-escaparate__pj', '.perfil-escaparate__peana', '.perfil-escaparate__placa', '.perfil-escaparate__rotulo']) expect(Math.abs(centroX(await caja(sel)) - eje), sel).toBeLessThanOrEqual(1);
  const modal = await page.locator('.perfil-modal').boundingBox();
  expect(Math.abs(centroX(await page.locator('.perfil-emblema').boundingBox()) - centroX(modal))).toBeLessThanOrEqual(1);
  for (const [hueco, dentro] of [
    ['.perfil-emblema', '.perfil-emblema .reader-avatar'],
    ['.perfil-escaparate__retrato', '.perfil-escaparate__retrato .reader-avatar'],
  ]) {
    const a = await page.locator(hueco).boundingBox();
    const b = await page.locator(dentro).boundingBox();
    expect(Math.abs(centroX(a) - centroX(b)), dentro).toBeLessThanOrEqual(1);
  }
  const emblema = await page.locator('.perfil-emblema').boundingBox();
  const retEmblema = await page.locator('.perfil-emblema .reader-avatar').boundingBox();
  expect(Math.abs(centroY(emblema) - centroY(retEmblema))).toBeLessThanOrEqual(1);
  // Los píxeles del personaje, también centrados en su imagen (no solo la caja)
  const centroPintado = await hoja.locator('.perfil-escaparate__pj').evaluate(async (img) => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let min = c.width;
    let max = -1;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      const px = (i / 4) % c.width;
      min = Math.min(min, px);
      max = Math.max(max, px);
    }
    return { medio: (min + max + 1) / 2, ancho: c.width };
  });
  expect(Math.abs(centroPintado.medio - centroPintado.ancho / 2)).toBeLessThanOrEqual(2);

  // Girarlo con las flechas: sigue en el eje
  await hoja.getByRole('button', { name: 'Girar a la derecha' }).click();
  await expect(hoja.locator('.perfil-escaparate__pj')).toHaveAttribute('alt', 'Tu personaje, girado un cuarto de vuelta');
  expect(Math.abs(centroX(await caja('.perfil-escaparate__pj')) - eje)).toBeLessThanOrEqual(1);
  await page.waitForTimeout(300);
  await shot(page, info, '03-girado');
  await hoja.getByRole('button', { name: 'Girar a la izquierda' }).click();

  // Vestirse: un jersey, que se ve arriba y lleva «Tu elección»
  const opciones = hoja.getByRole('group', { name: 'Jersey' }).getByRole('button');
  await opciones.nth(2).click();
  await expect(opciones.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(opciones.nth(2).locator('.perfil-opcion__eleccion')).toHaveText('Tu elección');
  await expect(hoja.locator('.perfil-pie__nota')).toContainText('Ya se ve arriba');
  // Nada se ha guardado todavía
  expect(mock.db.pisos[0].personaje).toEqual(DEFAULT_AVATAR);
  await page.waitForTimeout(300);
  await shot(page, info, '04-un-jersey-nuevo');

  // Pelo
  await hoja.getByRole('tab', { name: 'Pelo' }).click();
  await hoja.getByRole('group', { name: 'Color del pelo' }).getByRole('button').nth(3).click();
  await page.waitForTimeout(300);
  await shot(page, info, '05-pelo');

  // Compañía: el mapache, a un lado (el personaje no se mueve del eje)
  await hoja.getByRole('tab', { name: 'Compañía' }).click();
  // 1.250 · El dragoncillo ya no sale (sigue en el inventario)
  await expect(hoja.locator('[data-pal="dragoncillo"]')).toHaveCount(0);
  await hoja.locator('[data-pal="mapache-crupier"]').click();
  await expect(hoja.locator('.perfil-escaparate__pal')).toBeVisible();
  expect(Math.abs(centroX(await caja('.perfil-escaparate__pj')) - eje)).toBeLessThanOrEqual(1);
  await page.waitForTimeout(300);
  await shot(page, info, '06-con-el-mapache');

  // De socio (LiboPremium+): un marco, que se ve en el emblema y en el retrato del escaparate
  await hoja.getByRole('tab', { name: 'De socio' }).click();
  await hoja.getByRole('radio', { name: /bosque/i }).click();
  await expect(page.locator('.perfil-emblema .reader-avatar')).toHaveAttribute('data-marco', 'bosque');
  await expect(hoja.locator('.perfil-escaparate__retrato .reader-avatar')).toHaveAttribute('data-marco', 'bosque');
  const a = await page.locator('.perfil-escaparate__retrato').boundingBox();
  const b = await page.locator('.perfil-escaparate__retrato .reader-avatar').boundingBox();
  expect(Math.abs(centroX(a) - centroX(b))).toBeLessThanOrEqual(1);
  await page.waitForTimeout(300);
  await shot(page, info, '07-de-socio-con-marco');

  // Un solo «Guardar»: el personaje, la compañía y el marco
  await hoja.getByRole('button', { name: 'Guardar' }).click();
  await expect(hoja.locator('.perfil-pie__nota')).toHaveText('Guardado. Así te ven en la Comunidad, en Amigos y de visita.');
  expect(mock.db.pisos[0].personaje.jersey).not.toBe(DEFAULT_AVATAR.jersey);
  expect(mock.db.pisos[0].personaje.colorPelo).not.toBe(DEFAULT_AVATAR.colorPelo);
  expect(mock.db.pisos[0].companero).toBe('mapache-crupier');
  expect(mock.db.socio_aspecto[ANA.id]).toEqual({ retrato: null, marco: 'bosque' });
  await expect(hoja.getByRole('button', { name: 'Guardar' })).toBeDisabled();
  await page.waitForTimeout(300);
  await shot(page, info, '08-guardado');

  // Deshacer vuelve a lo guardado
  await hoja.getByRole('tab', { name: 'Ropa' }).click();
  await hoja.getByRole('group', { name: 'Pantalón' }).getByRole('button').nth(1).click();
  await hoja.getByRole('button', { name: 'Deshacer' }).click();
  await expect(hoja.getByRole('button', { name: 'Guardar' })).toBeDisabled();

  // Cerrar vuelve a tu piso; la cinta «Nuevo» ya no sale
  await hoja.getByRole('button', { name: 'Cerrar tu perfil' }).click();
  await expect(hoja).toHaveCount(0);
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await expect(page.locator('.perfil-menu__cinta')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('Nombre y Privacidad: el alias, participar y lo que ven tus amigos, con el mismo «Guardar»', async ({ page }, info) => {
  test.setTimeout(90000);
  const mock = semilla({ plan: null });
  await mock.attach(page, ANA);
  const tablon = await tablonSimulado(page);
  const hoja = await abrirDesdeElMenu(page, info);
  // Sin LiboPremium+, sin «De socio»
  await expect(hoja.getByRole('tab', { name: 'De socio' })).toHaveCount(0);

  await hoja.getByRole('tab', { name: 'Nombre' }).click();
  const campo = hoja.getByLabel('Alias público');
  await expect(campo).toHaveValue('Ana lectora');
  await campo.fill('A');
  await expect(hoja.locator('.perfil-nombre__ayuda')).not.toContainText('Entre 2');
  await campo.fill('Ana del puerto');
  await expect(hoja.locator('.perfil-escaparate__placa, .perfil-placa').first()).toHaveText('Ana del puerto');
  await page.waitForTimeout(300);
  await shot(page, info, '09-nombre');

  await hoja.getByRole('tab', { name: 'Privacidad' }).click();
  const terminados = hoja.getByRole('switch', { name: /Los libros que terminas/ });
  await expect(terminados).toBeChecked();
  await terminados.click({ force: true });
  await expect(terminados).not.toBeChecked();
  await expect(hoja.getByRole('switch', { name: /Participar/ })).toBeChecked();
  await expect(hoja.getByText('No has bloqueado a nadie.')).toBeVisible();
  await page.waitForTimeout(300);
  await shot(page, info, '10-privacidad');

  // Tu tablón: lo que ven tus visitas, recibir post-its y el permiso de lo que dejaste en otros tablones
  const seccion = hoja.getByRole('region', { name: 'Tu tablón' });
  await seccion.scrollIntoViewIfNeeded();
  await expect(seccion).toContainText('Publicada: «Mis lecturas de otoño»');
  const visitas = seccion.getByRole('switch', { name: /Tus visitas ven tu tablón/ });
  const recibir = seccion.getByRole('switch', { name: /Recibir post-its y dibujos/ });
  const bruno = seccion.getByRole('switch', { name: /Para Bruno/ });
  await expect(visitas).toBeChecked();
  await expect(recibir).toBeChecked();
  await expect(bruno).not.toBeChecked();
  await visitas.click({ force: true });
  await recibir.click({ force: true });
  await bruno.click({ force: true });
  await expect(seccion).toContainText('Al guardar, nadie más lo verá');
  // Nada llega al servidor hasta «Guardar»
  expect(tablon.llamadas.filter((l) => l.name !== 'tablon_cargar' && l.name !== 'tablon_mis_enviadas')).toEqual([]);
  await page.waitForTimeout(300);
  await shot(page, info, '10b-tu-tablon');

  await hoja.getByRole('button', { name: 'Guardar' }).click();
  await expect(hoja.locator('.perfil-pie__nota')).toHaveText('Guardado. Así te ven en la Comunidad, en Amigos y de visita.');
  expect(mock.db.profiles.find((p) => p.user_id === ANA.id).alias).toBe('Ana del puerto');
  expect(mock.db.amigos.lectura[ANA.id].ver_terminados).toBe(false);
  expect(tablon).toMatchObject({ acepta: false, publica: null, permiso: true });
  await hoja.getByRole('button', { name: 'Cerrar tu perfil' }).click();
  // Y se queda: al volver a abrir, el interruptor sigue apagado
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Tu perfil: aspecto, nombre y privacidad' }).click();
  const otra = page.getByRole('dialog', { name: /Tu perfil/ });
  await otra.getByRole('tab', { name: 'Privacidad' }).click();
  await expect(otra.getByRole('switch', { name: /Los libros que terminas/ })).not.toBeChecked();
});

test('en la Comunidad, tu avatar abre «Tu perfil» directamente', async ({ page }, info) => {
  test.setTimeout(90000);
  const mock = semilla({ plan: null });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: /^Amigos/ }).click();
  const tuPerfil = page.getByRole('button', { name: 'Tu perfil', exact: true });
  await expect(tuPerfil).toBeVisible({ timeout: 15000 });
  await tuPerfil.click();
  const hoja = page.getByRole('dialog', { name: /Tu perfil/ });
  await expect(hoja).toBeVisible();
  await expect(hoja.locator('.perfil-escaparate__pj')).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(400);
  await shot(page, info, '11-desde-la-comunidad');
  // Cerrar deja la Comunidad donde estaba
  await hoja.getByRole('button', { name: 'Cerrar tu perfil' }).click();
  await expect(hoja).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Lectores' })).toBeVisible();
});
