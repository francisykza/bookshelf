// 1.183 · Amigos en un sitio y con un verbo (docs/qa/app-intuitiva.md §5; Francisco, 30-11-2026, «Sí, así», tras la maqueta de
// qa-report/amigos-propuesta/). «Amigos» en el Menú de tu rincón, con quien quiere ser tu amigo; Comunidad abre en Amigos; arriba,
// «Añadir un amigo» (alias o código, tu código y tu enlace); «Quiere ser tu amigo» con «Añadir» y «Ahora no»; cada amigo con dos
// botones y «Más cosas juntos»; el aviso en el ordenador; y el enlace #amigo= con su hoja. Supabase simulado, nunca una cuenta
// real: Ana tiene dos amigos (Bruno y Carla), Dani la ha añadido y ella aún no, y Elena le ha pasado su código. Capturas y vídeos
// en qa-report/v1183-amigos/. Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';
import { ANA, SALA } from './v190-apoyo';

const DIR = join('qa-report', 'v1183-amigos');
const uid = (h) => `${h.repeat(8)}-${h.repeat(4)}-4${h.repeat(3)}-8${h.repeat(3)}-${h.repeat(12)}`;
const BRUNO = uid('b');
const CARLA = uid('c');
const DANI = uid('d');
const ELENA = uid('e');

const libro = (id, title, author, status, extra = {}) => ({ id, title, author, status, pageCount: 300, currentPage: status === 'read' ? 300 : 0, addedAt: '2026-10-01T10:00:00.000Z', finishedAt: null, quotes: [], ...extra });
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

function seed({ sinAmigos = false } = {}) {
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
  if (!sinAmigos) {
    sigue(ANA.id, BRUNO);
    sigue(BRUNO, ANA.id);
    sigue(ANA.id, CARLA);
    sigue(CARLA, ANA.id);
    sigue(DANI, ANA.id);
  }
  mock.db.amigos = {
    codigos: { [ANA.id]: 'ANAK7Q2M', [ELENA]: 'ELENAZ23' },
    lectura: {
      [BRUNO]: { ver_leyendo: true, ver_terminados: true, ver_juntos: true, leyendo: [{ titulo: 'La sombra del viento', autor: 'Carlos Ruiz Zafón' }], terminados: [{ titulo: 'Rebeca', autor: 'Daphne du Maurier', fecha: '2026-11-21' }] },
      [CARLA]: { ver_leyendo: false, ver_terminados: false, ver_juntos: true, leyendo: null, terminados: null },
    },
    recomendaciones: [],
    juntos: [],
  };
  return mock;
}

const biblioteca = (page) =>
  page.addInitScript((datos) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    if (!localStorage.getItem('bookshelf:v1')) localStorage.setItem('bookshelf:v1', JSON.stringify(datos));
  }, BIBLIOTECA);

async function alPiso(page, mock, ruta = '/?inicio=habitacion') {
  await biblioteca(page);
  await mock.attach(page, ANA);
  await page.goto(ruta);
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(800);
}

const shot = async (page, info, nombre) => {
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.waitForTimeout(350);
  await page.screenshot({ path: join(DIR, info.project.name, `${nombre}.png`) });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `desborde en ${nombre}`).toBe(true);
};
const am = (page) => page.locator('.am--comunidad');
const aviso = (page) => am(page).locator('.am-aviso');
const menu = (page) => page.getByRole('button', { name: 'Menú de accesos' });

test.use({ video: 'on' });

test.beforeEach(({}, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
});

test('«Amigos» en el Menú de tu rincón, con quien quiere serlo, abre la Comunidad en Amigos; el ordenador, también', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = seed();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await alPiso(page, mock);
  await menu(page).click();
  // En el hueco de «Edificio» (que ya está arriba, «Al edificio»): «Amigos», con su número
  const amigos = page.getByRole('button', { name: 'Amigos, 1 persona quiere ser tu amigo' });
  await expect(amigos).toBeVisible({ timeout: 15000 });
  await expect(amigos.locator('.pp-slot__num')).toHaveText('1');
  await expect(page.locator('.pp-slot', { hasText: /^Edificio$/ })).toHaveCount(0);
  await shot(page, info, '1-menu');
  await amigos.click();
  await expect(page.getByRole('tab', { name: 'Amigos' })).toHaveAttribute('aria-selected', 'true', { timeout: 15000 });
  await expect(am(page).getByRole('heading', { name: 'Añadir un amigo' })).toBeVisible();
  // Atrás vuelve a tu rincón; desde el ordenador, Comunidad también abre en Amigos
  await page.goBack();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 15000 });
  await menu(page).click();
  await page.getByRole('button', { name: 'Ordenador', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Mi escritorio' })).toBeVisible({ timeout: 12000 });
  // El aviso: «Dani quiere ser tu amigo», el primero
  const fila = page.locator('.pp-av-card .pp-av-fila').first();
  await expect(fila).toContainText('Dani quiere ser tu amigo.');
  await shot(page, info, '6-aviso');
  await page.locator('.pp-desk__main').getByRole('button', { name: 'Comunidad', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Amigos' })).toHaveAttribute('aria-selected', 'true', { timeout: 15000 });
  expect(errores).toEqual([]);
});

test('arriba, añadir: por código, «Añadir» y esperar; quien te ha añadido, «Añadir» o «Ahora no»', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = seed();
  await alPiso(page, mock);
  await menu(page).click();
  await page.getByRole('button', { name: /^Amigos/ }).click();
  const anadir = am(page).locator('.am-anadir');
  await expect(anadir).toBeVisible({ timeout: 15000 });
  await expect(anadir).toContainText('Cuando os añadís los dos, sois amigos');
  await expect(anadir.locator('.am-anadir__cod')).toHaveText('ANAK-7Q2M');
  const quieren = am(page).locator('.am-quieren');
  await expect(quieren.getByRole('heading', { name: 'Quiere ser tu amigo' })).toBeVisible();
  // Ya no están «Te siguen», «Seguir también» ni el carné de abajo
  await expect(am(page).getByText('Seguir también')).toHaveCount(0);
  await expect(am(page).locator('.am-carnet')).toHaveCount(0);
  await shot(page, info, '2-amigos');
  // Por código, con guion y en minúsculas: Elena, «Añadir»
  const busca = anadir.getByRole('searchbox', { name: 'Buscar por alias o código de amigo' });
  await busca.fill('elen-az23');
  const res = anadir.getByRole('region', { name: 'Resultados' });
  await expect(res.getByRole('button', { name: 'Añadir a Elena' })).toBeVisible();
  await shot(page, info, '3-buscar');
  await res.getByRole('button', { name: 'Añadir a Elena' }).click();
  await expect(aviso(page)).toHaveText('Has añadido a Elena. Le ha llegado un aviso: cuando te añada, seréis amigos.');
  expect(mock.db.follows.some((f) => f.follower === ANA.id && f.followed === ELENA)).toBe(true);
  await expect(res.locator('li', { hasText: 'Elena' })).toContainText('Esperando a que te añada. Le ha llegado un aviso.');
  await expect(am(page).getByRole('heading', { name: 'Esperando a que te añadan' })).toBeAttached();
  await shot(page, info, '4-esperando');
  // Por alias: a quien ya es amigo no se le ofrece «Añadir»
  await busca.fill('Bru');
  await expect(res.locator('li', { hasText: 'Bruno' }).locator('.am-sello')).toHaveText('Ya sois amigos');
  await expect(res.getByRole('button', { name: 'Añadir a Bruno' })).toHaveCount(0);
  await busca.fill('');
  // Dani: «Ahora no» le quita de aquí (en este dispositivo) sin tocar el servidor
  await quieren.getByRole('button', { name: 'Ahora no, Dani' }).click();
  await expect(am(page).locator('.am-quieren')).toHaveCount(0);
  await expect(aviso(page)).toHaveText('Vale. Dani ya no sale aquí; si cambias de idea, búscale arriba.');
  expect(mock.db.follows.some((f) => f.follower === ANA.id && f.followed === DANI)).toBe(false);
  // …pero se le encuentra arriba: te ha añadido, y al añadirle sois amigos
  await busca.fill('Dani');
  await expect(res.locator('li', { hasText: 'Dani' })).toContainText('Te ha añadido: añádele y seréis amigos.');
  await res.getByRole('button', { name: 'Añadir a Dani' }).click();
  await expect(aviso(page)).toHaveText('Ya sois amigos Dani y tú.');
  await expect(am(page).locator('.am-ficha', { hasText: 'Dani' })).toBeVisible();
});

test('cada amigo: «Visitar su piso», «Invitar a tu edificio» y «Más cosas juntos», que se despliega', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = seed();
  await alPiso(page, mock);
  await menu(page).click();
  await page.getByRole('button', { name: /^Amigos/ }).click();
  const carla = am(page).locator('.am-ficha', { hasText: 'Carla' });
  await expect(carla).toBeVisible({ timeout: 15000 });
  await expect(carla.getByRole('button', { name: 'Visitar su piso' })).toBeVisible();
  await expect(carla.getByRole('button', { name: 'Recomendar un libro' })).toBeHidden();
  await am(page).locator('.am-fichas').evaluate((n) => n.scrollIntoView({ block: 'start' }));
  await shot(page, info, '5-fichas');
  const mas = carla.getByRole('button', { name: 'Más cosas juntos' });
  await expect(mas).toHaveAttribute('aria-expanded', 'false');
  await mas.click();
  await expect(mas).toHaveAttribute('aria-expanded', 'true');
  await expect(carla.getByRole('button', { name: 'Recomendar un libro' })).toBeVisible();
  await expect(carla.getByRole('button', { name: 'Leer el mismo' })).toBeVisible();
  await expect(carla.getByRole('button', { name: 'Leer juntos en la sala' })).toBeVisible();
  await shot(page, info, '5b-mas-cosas');
  // Invitar a tu edificio es darle la llave
  await carla.getByRole('button', { name: 'Invitar a tu edificio' }).click();
  await expect(aviso(page)).toHaveText('Has invitado a Carla a tu edificio: le llega tu llave en sus avisos.');
  expect(mock.db.edificio_llaves.find((l) => l.para === CARLA)).toMatchObject({ de: ANA.id, edificio: 'edificio-ana' });
  await expect(carla.locator('.am-sello--llave')).toHaveText('Tiene tu llave');
  await expect(carla.getByRole('button', { name: 'Invitar a tu edificio' })).toHaveCount(0);
});

test('el enlace #amigo=: «Elena te invita a ser amigos», «Añadir a Elena» y a tus amigos', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = seed();
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await alPiso(page, mock, '/?inicio=habitacion#amigo=ELENAZ23');
  const hoja = page.getByRole('dialog', { name: 'Elena te invita a ser amigos' });
  await expect(hoja).toBeVisible({ timeout: 20000 });
  await expect(hoja).toBeInViewport();
  // El código sale de la barra de direcciones
  expect(await page.evaluate(() => location.hash)).toBe('');
  await page.waitForTimeout(400);
  await shot(page, info, '7-enlace');
  await hoja.getByRole('button', { name: 'Añadir a Elena' }).click();
  const nota = page.locator('[data-amigo="hecho"]');
  await expect(nota).toContainText('Has añadido a Elena. Le ha llegado un aviso: cuando te añada, seréis amigos.');
  expect(mock.db.follows.some((f) => f.follower === ANA.id && f.followed === ELENA)).toBe(true);
  await shot(page, info, '7b-enlace-hecho');
  await nota.getByRole('button', { name: 'Ver mis amigos' }).click();
  await expect(page.getByRole('tab', { name: 'Amigos' })).toHaveAttribute('aria-selected', 'true', { timeout: 15000 });
  await expect(am(page).locator('section', { has: page.getByRole('heading', { name: 'Esperando a que te añadan' }) })).toContainText('Elena');
  // Usado, el enlace se olvida: no vuelve a preguntar
  expect(await page.evaluate(() => localStorage.getItem('bookshelf:amigo'))).toBeNull();
  expect(errores).toEqual([]);
});

test('tu propio enlace y «Ahora no» en la hoja no añaden a nadie', async ({ page }) => {
  test.setTimeout(120000);
  const mock = seed();
  await alPiso(page, mock, '/?inicio=habitacion#amigo=ANAK7Q2M');
  await expect(page.locator('[data-amigo="aviso"]')).toContainText('Es tu propio enlace', { timeout: 20000 });
  await page.evaluate(() => {
    location.hash = '#amigo=ELENAZ23';
  });
  await page.reload();
  const hoja = page.getByRole('dialog', { name: 'Elena te invita a ser amigos' });
  await expect(hoja).toBeVisible({ timeout: 20000 });
  await hoja.getByRole('button', { name: 'Ahora no' }).click();
  await expect(hoja).toHaveCount(0);
  expect(mock.db.follows.some((f) => f.follower === ANA.id && f.followed === ELENA)).toBe(false);
});

test('sin amigos todavía: añadir arriba y qué hacer, sin mandarte a otra pestaña', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = seed({ sinAmigos: true });
  await alPiso(page, mock);
  await menu(page).click();
  await expect(page.getByRole('button', { name: 'Amigos', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Amigos', exact: true }).click();
  await expect(am(page).locator('.am-anadir')).toBeVisible({ timeout: 15000 });
  await expect(am(page).locator('.am-vacio-nota')).toHaveText('Aún no tienes amigos aquí. Pásale tu enlace a quien quieras: con un toque, os añadís.');
  await expect(am(page).getByRole('button', { name: 'Buscar en Lectores' })).toHaveCount(0);
  await shot(page, info, '8-sin-amigos');
  // «Compartir mi enlace»: sin compartir del sistema, lo copia
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    window.__copiado = '';
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => (window.__copiado = t) }, configurable: true });
  });
  await am(page).getByRole('button', { name: 'Compartir mi enlace' }).click();
  await expect(aviso(page)).toHaveText('Enlace copiado: pégaselo a quien quieras.');
  expect(await page.evaluate(() => window.__copiado)).toMatch(/^Añádeme en Libotown \(mi código es ANAK-7Q2M\): http:\/\/[^ ]+\/#amigo=ANAK7Q2M$/);
});
