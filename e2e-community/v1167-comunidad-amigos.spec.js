// 1.167 · Amigos dentro de la Comunidad (docs/qa/comunidad-amigos.md, bloque 2; Francisco, 28-11-2026: «Quiero que traslades lo de
// amigos a comunidad manteniendo el nombre de comunidad»). Sustituye a e2e-community/v1153-amigos.spec.js (la agenda del
// ordenador): mismas funciones, ahora en la pestaña «Amigos» de la Comunidad; buscar, en el buscador de Lectores (alias o código);
// «Lo que ven tus amigos», desde tu avatar. Supabase simulado, nunca una cuenta real. Ana tiene dos amigos (Bruno comparte lo que
// lee; Carla, nada), Dani la sigue y ella aún no, y Elena le ha pasado su código. Le han llegado una recomendación de Bruno, una
// propuesta de Carla para leer a la vez y la llave del edificio de Bruno. Las reglas de verdad, en
// src/features/social/__tests__/amigos.rls.test.js. Capturas y vídeos en qa-report/v1167-amigos/. Emulación: no equivale a un
// iPhone real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';
import { ANA, SALA } from './v190-apoyo';

const DIR = join('qa-report', 'v1167-amigos');
const uid = (h) => `${h.repeat(8)}-${h.repeat(4)}-4${h.repeat(3)}-8${h.repeat(3)}-${h.repeat(12)}`;
const BRUNO = uid('b');
const CARLA = uid('c');
const DANI = uid('d');
const ELENA = uid('e');

const libro = (id, title, author, status, extra = {}) => ({
  id,
  title,
  author,
  status,
  pageCount: 300,
  currentPage: status === 'read' ? 300 : 0,
  addedAt: '2026-10-01T10:00:00.000Z',
  finishedAt: null,
  quotes: [],
  ...extra,
});
const BIBLIOTECA = {
  version: 8,
  books: [
    libro('dracula', 'Drácula', 'Bram Stoker', 'reading', { currentPage: 120, updatedAt: '2026-11-25T10:00:00.000Z' }),
    libro('viento', 'El nombre del viento', 'Patrick Rothfuss', 'read', { finishedAt: '2026-11-18T10:00:00.000Z' }),
    libro('rebeca', 'Rebeca', 'Daphne du Maurier', 'want'),
  ],
  settings: { sound: false, sfx: false, onboardingDone: true },
  progress: { readingLog: [], pomodoros: [], claimed: {} },
};

function seed() {
  const mock = createMockSupabase({ edificio_vecinos: [], edificio_llaves: [] });
  const perfil = (user_id, alias, avatar_id) => mock.db.profiles.push({ user_id, alias, avatar_id, community_enabled: true });
  perfil(ANA.id, 'Ana lectora', 'gato-lector');
  perfil(BRUNO, 'Bruno', 'lector-farol');
  perfil(CARLA, 'Carla', 'gato-lector');
  perfil(DANI, 'Dani', 'lector-farol');
  perfil(ELENA, 'Elena', 'gato-lector');
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-ana', puerta: '2B' });
  mock.db.edificio_vecinos.push({ user_id: BRUNO, edificio: 'edificio-bruno', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
  mock.db.pisos.push({ user_id: BRUNO, layout: SALA });
  mock.db.libraries.push({ user_id: ANA.id, data: BIBLIOTECA, updated_at: new Date().toISOString(), version: 5 });
  const sigue = (follower, followed) => mock.db.follows.push({ follower, followed, created_at: '2026-11-20T10:00:00.000Z' });
  sigue(ANA.id, BRUNO);
  sigue(BRUNO, ANA.id);
  sigue(ANA.id, CARLA);
  sigue(CARLA, ANA.id);
  sigue(DANI, ANA.id);
  const ahora = new Date().toISOString();
  mock.db.amigos = {
    codigos: { [ANA.id]: 'ANAK7Q2M', [ELENA]: 'ELENAZ23' },
    lectura: {
      [BRUNO]: {
        ver_leyendo: true,
        ver_terminados: true,
        ver_juntos: true,
        leyendo: [{ titulo: 'La sombra del viento', autor: 'Carlos Ruiz Zafón' }],
        terminados: [{ titulo: 'Rebeca', autor: 'Daphne du Maurier', fecha: '2026-11-21' }],
      },
      [CARLA]: { ver_leyendo: false, ver_terminados: false, ver_juntos: true, leyendo: null, terminados: null },
    },
    recomendaciones: [{ id: 'r1', de: BRUNO, para: ANA.id, titulo: 'Orgullo y prejuicio', autor: 'Jane Austen', frase: 'te_gustara', creada: ahora, vista: false }],
    juntos: [
      { id: 'j-bruno', de: BRUNO, para: ANA.id, titulo: 'Drácula', autor: 'Bram Stoker', estado: 'activa', avances: { [BRUNO]: 70 }, creada: ahora },
      { id: 'j-carla', de: CARLA, para: ANA.id, titulo: 'Rebeca', autor: 'Daphne du Maurier', estado: 'invitada', avances: {}, creada: ahora },
    ],
  };
  mock.db.edificio_llaves.push({ codigo: 'BRUNWK3Y', edificio: 'edificio-bruno', de: BRUNO, para: ANA.id, caduca: new Date(Date.now() + 5 * 86400000).toISOString() });
  return mock;
}

const biblioteca = (page) =>
  page.addInitScript((datos) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(datos));
  }, BIBLIOTECA);

/** La Comunidad, abierta en una pestaña (como si se llegase con el historial). */
async function comunidad(page, mock, tab = 'amigos') {
  await biblioteca(page);
  await mock.attach(page, ANA);
  await page.addInitScript((t) => {
    if (sessionStorage.getItem('v1167-nav')) return;
    sessionStorage.setItem('v1167-nav', '1');
    history.replaceState({ bookshelf: { loc: { view: 'room', panel: { type: 'social', tab: t } }, depth: 0, parent: null } }, '');
  }, tab);
  await page.goto('/');
  await expect(page.getByRole('tablist', { name: 'Secciones de la comunidad' })).toBeVisible({ timeout: 30000 });
}

const shot = async (page, info, nombre) => {
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.waitForTimeout(350);
  await page.screenshot({ path: join(DIR, info.project.name, `${nombre}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${nombre}`).toBe(true);
};
const am = (page) => page.locator('.am--comunidad');
const aviso = (page) => am(page).locator('.am-aviso');
const subir = (page, sel) => page.locator(sel).first().evaluate((n) => n.scrollIntoView({ block: 'start' }));

test.use({ video: 'on' });

test.beforeEach(({}, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
});

test('Amigos es la primera de cuatro pestañas: lo que te ha llegado, lo que leéis a la vez y una ficha por amigo', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await comunidad(page, mock);
  const tabs = page.getByRole('tablist', { name: 'Secciones de la comunidad' }).getByRole('tab');
  await expect(tabs).toHaveText(['Amigos', 'Lectores', 'Salón']);
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.social-hub__cabecera .lt-modal__titulo')).toHaveText('Comunidad');
  // Las cuatro caben a 360 px, sin desplazar, con 44 px para el dedo y el texto entero
  const geo = await page.locator('.social-hub__filtros .lt-filtros').evaluate((list) => ({
    desborde: list.scrollWidth - list.clientWidth,
    botones: [...list.querySelectorAll('button')].map((b) => ({ alto: b.offsetHeight, corta: b.scrollWidth > b.clientWidth + 1 })),
  }));
  expect(geo.desborde).toBeLessThanOrEqual(0);
  for (const b of geo.botones) {
    // Desde la 1.187 la pestaña es el FilterChip: 36 px dibujados y el toque llega a 44 con su ::after (ui.css)
    expect(b.alto + 8).toBeGreaterThanOrEqual(44);
    expect(b.corta).toBe(false);
  }
  // Lo que te ha llegado (el buzón de la agenda): la llave de Bruno, la propuesta de Carla y la recomendación
  const llega = am(page).locator('section', { has: page.getByRole('heading', { name: 'Te ha llegado' }) });
  await expect(llega.locator('.am-carta--llave')).toContainText('Bruno te ha dado la llave de su edificio.');
  await expect(llega.locator('.am-carta', { hasText: 'Carla' })).toContainText('te propone leer a la vez Rebeca');
  await expect(llega.locator('.am-carta', { hasText: 'Orgullo y prejuicio' })).toContainText('«Creo que te gustará»');
  await expect.poll(() => mock.db.amigos.recomendaciones.find((r) => r.id === 'r1').vista).toBe(true);
  await shot(page, info, '1-amigos-arriba');
  // Leemos a la vez: Drácula con Bruno, tu 40 % (120 de 300) y su 70 %
  const junto = am(page).locator('.am-junto', { hasText: 'Drácula' });
  await expect(junto.getByRole('progressbar', { name: 'Tú: 40 %' })).toBeAttached();
  await expect(junto.getByRole('progressbar', { name: 'Bruno: 70 %' })).toBeAttached();
  const bruno = am(page).locator('.am-ficha', { hasText: 'Bruno' });
  await expect(bruno).toContainText('La sombra del viento');
  await expect(am(page).locator('.am-ficha', { hasText: 'Carla' })).toContainText('No lo comparte');
  // Al abrir, tu app manda lo que lees, lo terminado y tu avance en lo de Bruno (como hacía la agenda)
  await expect.poll(() => mock.db.amigos.llamadas?.some((l) => l.rpc === 'amigos_publicar')).toBe(true);
  expect(mock.db.amigos.llamadas.find((l) => l.rpc === 'amigos_publicar').body.avances).toEqual([{ id: 'j-bruno', pct: 40 }]);
  await subir(page, '.am-junto');
  await shot(page, info, '2-leeis-y-fichas');
  // 1.183: tu código está arriba, en «Añadir un amigo» (ya no hay carné abajo)
  await subir(page, '.am-anadir');
  await expect(am(page).locator('.am-anadir__cod')).toHaveText('ANAK-7Q2M');
  await shot(page, info, '3-anadir-y-codigo');
  expect(errores).toEqual([]);
});

test('desde cada ficha: recomendar, darle la llave y, con lo que te ha llegado, leer a la vez y mudarse', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed();
  await comunidad(page, mock);
  const bruno = am(page).locator('.am-ficha', { hasText: 'Bruno' });
  // 1.183: recomendar, leer el mismo y la sala, en «Más cosas juntos»
  await bruno.getByRole('button', { name: 'Más cosas juntos' }).click();
  await bruno.getByRole('button', { name: 'Recomendar un libro' }).click();
  // La hoja va encima de la pantalla, no al final de la lista
  const hoja = page.getByRole('dialog', { name: 'Recomendar un libro' });
  await expect(hoja).toBeInViewport();
  await hoja.getByRole('radio', { name: /El nombre del viento/ }).click();
  await hoja.getByText('«No pude soltarlo»').click();
  await shot(page, info, '4-recomendar');
  await hoja.getByRole('button', { name: 'Recomendárselo' }).click();
  await expect(aviso(page)).toHaveText('Le has recomendado «El nombre del viento» a Bruno.');
  expect(mock.db.amigos.recomendaciones.find((r) => r.para === BRUNO)).toMatchObject({ titulo: 'El nombre del viento', frase: 'no_pude_soltarlo' });
  // 1.183: darle la llave es «Invitar a tu edificio»
  await am(page).locator('.am-ficha', { hasText: 'Carla' }).getByRole('button', { name: 'Invitar a tu edificio' }).click();
  await expect(aviso(page)).toHaveText('Has invitado a Carla a tu edificio: le llega tu llave en sus avisos.');
  await expect(am(page).locator('.am-ficha', { hasText: 'Carla' }).locator('.am-sello--llave')).toHaveText('Tiene tu llave');
  expect(mock.db.edificio_llaves.find((l) => l.para === CARLA)).toMatchObject({ de: ANA.id, edificio: 'edificio-ana' });
  // Carla: Rebeca a la vez (Ana ya la tiene en Quiero leer)
  await am(page).locator('.am-carta', { hasText: 'Carla' }).getByRole('button', { name: 'Leerlo a la vez' }).click();
  await expect(aviso(page)).toHaveText('Leéis a la vez «Rebeca».');
  expect(mock.db.amigos.juntos.find((j) => j.id === 'j-carla').estado).toBe('activa');
  await am(page).locator('.am-carta', { hasText: 'Orgullo y prejuicio' }).getByRole('button', { name: 'Añadir a Quiero leer' }).click();
  await expect(am(page).locator('.am-carta', { hasText: 'Orgullo y prejuicio' }).getByText('Ya lo tienes')).toBeVisible();
  await am(page).locator('.am-carta--llave').getByRole('button', { name: 'Mudarme' }).click();
  const mudarse = page.getByRole('dialog', { name: 'Mudarse' });
  await expect(mudarse).toContainText('¿Te mudas al edificio de Bruno?');
  await expect(mudarse).toBeInViewport();
  await shot(page, info, '5-mudarse');
  // Atrás del móvil cierra la hoja sin salir de la Comunidad
  await page.goBack();
  await expect(mudarse).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Amigos' })).toHaveAttribute('aria-selected', 'true');
  await am(page).locator('.am-carta--llave').getByRole('button', { name: 'Mudarme' }).click();
  await page.getByRole('dialog', { name: 'Mudarse' }).getByRole('button', { name: 'Mudarme' }).click();
  await expect(aviso(page)).toHaveText('Ya vives en el edificio de Bruno.');
  expect(mock.db.edificio_vecinos.find((v) => v.user_id === ANA.id).edificio).toBe('edificio-bruno');
  await expect(am(page).locator('.am-ficha', { hasText: 'Bruno' }).locator('.am-sello')).toHaveText('Vive en tu edificio');
});

// 1.183 (docs/qa/app-intuitiva.md §5): Amigos tiene su propio «Añadir un amigo» y su verbo es «Añadir» (v1183-amigos.spec.js);
// Lectores sigue buscando por alias o código, y allí «Seguir» se queda para las reseñas de desconocidos
test('en Lectores se sigue buscando por alias o por código, y «Seguir» se queda allí', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed();
  await comunidad(page, mock);
  // Dani te ha añadido: «Añadir» y ya sois amigos
  const quieren = am(page).locator('.am-quieren');
  await quieren.getByRole('button', { name: 'Añadir a Dani' }).click();
  await expect(aviso(page)).toHaveText('Ya sois amigos Dani y tú.');
  await expect(am(page).locator('.am-ficha', { hasText: 'Dani' })).toBeVisible();
  await page.getByRole('tab', { name: 'Lectores' }).click();
  const busca = page.getByRole('searchbox', { name: 'Buscar lectoras y lectores' });
  await expect(busca).toHaveAttribute('placeholder', 'Alias o código de amigo');
  await busca.fill('elen-az23');
  const res = page.getByRole('region', { name: 'Resultados de la búsqueda' });
  await expect(res.getByRole('button', { name: 'Ver el perfil de Elena' })).toBeVisible();
  await shot(page, info, '6-buscar-por-codigo');
  await res.getByRole('button', { name: 'Seguir a Elena' }).click();
  await expect(res.getByRole('status')).toHaveText('Sigues a Elena. Si te sigue, ya sois amigos.');
  expect(mock.db.follows.some((f) => f.follower === ANA.id && f.followed === ELENA)).toBe(true);
  // Por alias, como siempre; a quien ya sigues no se le ofrece «Seguir»
  await busca.fill('Bru');
  await expect(res.getByRole('button', { name: 'Visitar el piso de Bruno' })).toBeVisible();
  await expect(res.getByRole('button', { name: 'Seguir a Bruno' })).toHaveCount(0);
});

// 1.239: «Lo que ven tus amigos» está en la pestaña Privacidad de «Tu perfil», y se guarda con su «Guardar»
test('lo que ven tus amigos, desde tu avatar: apagar «Qué lees ahora» lo borra del servidor', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed();
  await comunidad(page, mock);
  await expect.poll(() => mock.db.amigos.lectura[ANA.id]?.leyendo?.length).toBe(1);
  await page.getByRole('button', { name: 'Tu perfil', exact: true }).click();
  const hoja = page.getByRole('dialog', { name: /Tu perfil/ });
  await hoja.getByRole('tab', { name: 'Privacidad' }).click();
  const leo = hoja.getByRole('switch', { name: /Qué lees ahora/ });
  await expect(leo).toBeChecked();
  await shot(page, info, '7-lo-que-ven');
  await leo.click({ force: true });
  await expect(leo).not.toBeChecked();
  await hoja.getByRole('button', { name: 'Guardar' }).click();
  await expect(hoja.locator('.perfil-pie__nota')).toHaveText(/^Guardado/);
  expect(mock.db.amigos.lectura[ANA.id]).toMatchObject({ ver_leyendo: false, leyendo: null });
  // Atrás cierra la hoja y deja Amigos como estaba
  await page.goBack();
  await expect(hoja).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Amigos' })).toHaveAttribute('aria-selected', 'true');
});

test('desde el ordenador, un aviso de amigos (1.169) abre la Comunidad en Amigos; visitar a un amigo vuelve a Amigos', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = seed();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await biblioteca(page);
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Ordenador', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
  // Desde la 1.169 la tarjeta «Amigos» es la de «Avisos»: lo de amigos lleva a la Comunidad, en Amigos
  await page.locator('.pp-av-card .pp-av-fila[data-name="aviso:amigos"]').first().click();
  await expect(page.getByRole('tab', { name: 'Amigos' })).toHaveAttribute('aria-selected', 'true', { timeout: 15000 });
  await expect(am(page).locator('.am-ficha', { hasText: 'Bruno' })).toBeVisible();
  // Visitar su piso; «Volver a Amigos» regresa a la pestaña
  await am(page).locator('.am-ficha', { hasText: 'Bruno' }).getByRole('button', { name: 'Visitar su piso' }).click();
  const piso = page.getByRole('dialog', { name: 'Piso de Bruno' });
  await expect(piso.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await shot(page, info, '8-visita-desde-amigos');
  await piso.getByRole('button', { name: 'Volver a Amigos' }).click();
  await expect(page.getByRole('tab', { name: 'Amigos' })).toHaveAttribute('aria-selected', 'true');
  // Y Atrás, del todo, al escritorio del ordenador
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
  // El ordenador ya no tiene la app «Amigos»
  await expect(page.locator('[data-pc-app="amigos"]')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('sin la migración de Amigos, la pestaña lo dice sin romper nada', async ({ page }) => {
  const mock = seed();
  delete mock.db.amigos;
  await comunidad(page, mock);
  await expect(page.getByRole('heading', { name: 'Amigos llega pronto' })).toBeVisible();
  await page.getByRole('tab', { name: 'Lectores' }).click();
  await expect(page.getByRole('region', { name: 'Lectores que sigo' })).toBeVisible();
});
