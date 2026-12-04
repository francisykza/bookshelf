// 1.202 · El aviso de una miniatura nueva, según su rareza (Francisco, 4-12-2026, con su maqueta: «me gustaría que la notificación
// de que has conseguido una pieza saliese así para las unicas y de manera más sutil pero tambien siguiendo ese estilo para las
// otras, acorde a su rareza»). Arriba del bocadillo de Libo, la cinta, la pieza en su vitrina, su placa y su etiqueta: «Nueva
// pieza» (la de siempre, sin brillos), «¡Nueva miniatura!» (la primera pieza), «¡Miniatura acabada!» (la última, con confeti).
// La especial está en v1199 y la única en v1201. Supabase simulado y una cuenta de prueba; no sustituye a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { todayKey } from '../src/features/edificio/dailyMissions.js';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const DIR = join('qa-report', 'v1202-avisos');

test.use({ video: 'on' });

function seed({ piezas = 0, inventario = {}, items = [] } = {}) {
  const mock = createMockSupabase({ edificio_vecinos: [], piso_cuentas: {} });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '1A' });
  const room = starterRoom();
  room.items = room.items.filter((i) => i.id !== 'libros');
  room.items.push(...items);
  mock.db.pisos.push({ user_id: ANA.id, layout: room });
  mock.db.piso_cuentas[ANA.id] = { inicio_elegido: true, tickets: 60, sin_raro: 0 };
  mock.db.piso_inventario = { [ANA.id]: { ...room.items.reduce((m, i) => ({ ...m, [i.id]: (m[i.id] ?? 0) + 1 }), {}), ...inventario } };
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, plumas: 80, piezas } };
  return mock;
}
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });
const bocadillo = (page) => page.locator('.libo-bocadillo[data-anuncio="paquete"]');
const dibujado = (loc) => expect.poll(() => loc.evaluate((img) => img.complete && img.naturalWidth > 0), { timeout: 20000 }).toBe(true);

async function piso(page, mock, { leer = true } = {}) {
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  if (!leer) return;
  await page.waitForFunction(() => localStorage.getItem('bookshelf:v1'));
  await page.addInitScript((hoy) => {
    try {
      const st = JSON.parse(localStorage.getItem('bookshelf:v1'));
      if (!st || st.progress.readingLog.some((e) => e.id === 'prueba-hoy')) return;
      const libro = st.books.find((b) => b.status === 'reading') ?? st.books[0];
      st.progress.readingLog = [
        ...st.progress.readingLog,
        {
          id: 'prueba-hoy',
          date: hoy,
          bookId: libro.id,
          kind: 'read',
          unit: 'pages',
          mode: 'added',
          from: null,
          to: null,
          pages: 18,
          delta: 18,
          total: null,
          active: true,
          source: 'quick',
          createdAt: new Date().toISOString(),
        },
      ];
      localStorage.setItem('bookshelf:v1', JSON.stringify(st));
    } catch {
      // Sin estado guardado, la prueba fallará más abajo con un mensaje claro
    }
  }, todayKey());
  await page.reload();
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
}

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$/.test(info.project.name), 'móvil vertical, Chromium');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

async function aviso(page, info, { nivel, cinta, placa, etiqueta, nombre, brillos }) {
  const b = bocadillo(page);
  await expect(b).toBeVisible({ timeout: 15000 });
  await expect(b).toHaveAttribute('data-logro', nivel);
  const logro = b.locator(`.libo-logro[data-nivel="${nivel}"]`);
  await expect(logro.locator('.libo-logro__cinta')).toHaveText(cinta);
  await expect(logro.locator('.libo-logro__placa')).toHaveText(placa);
  await expect(logro.locator('.libo-logro__etiqueta')).toHaveText(etiqueta);
  await expect(logro.locator('.libo-logro__brillo')).toHaveCount(brillos);
  await expect(logro.locator('.libo-logro__titulo')).toHaveCount(0);
  await dibujado(logro.locator('.libo-logro__vitrina img'));
  // Lo de siempre sigue debajo: lo que cuenta Libo, su albarán y sus botones
  await expect(b.locator('.libo-albaran')).toBeVisible();
  await expect(b.getByRole('button', { name: 'Abrirlo' })).toBeVisible();
  await page.waitForTimeout(1800);
  await shot(page, info, nombre);
  return logro;
}

test('otra pieza: el aviso más sutil, «Nueva pieza», sin brillos ni confeti', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await piso(page, seed({ piezas: 8, inventario: { 'libreria-miniatura': 1, 'casa-victoriana-miniatura-dos': 1 } }));
  const logro = await aviso(page, info, { nivel: 'pieza', cinta: 'Nueva pieza', placa: 'Casa victoriana en miniatura', etiqueta: '3 de 6', brillos: 0, nombre: '1-nueva-pieza' });
  await expect(logro.locator('.libo-logro__confeti')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('la primera pieza: «¡Nueva miniatura!», con tres brillos', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await piso(page, seed({ piezas: 0 }));
  const logro = await aviso(page, info, { nivel: 'nueva', cinta: '¡Nueva miniatura!', placa: 'Librería en miniatura', etiqueta: '1 de 6', brillos: 3, nombre: '2-nueva-miniatura' });
  await expect(logro.locator('.libo-logro__confeti')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('la última pieza: «¡Miniatura acabada!», con brillos y confeti', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  await piso(page, seed({ piezas: 17, inventario: { 'libreria-miniatura': 1, 'casa-victoriana-miniatura': 1, 'barco-botella-miniatura-cinco': 1 } }));
  const logro = await aviso(page, info, { nivel: 'acabada', cinta: '¡Miniatura acabada!', placa: 'Barco en botella', etiqueta: 'Acabada', brillos: 6, nombre: '3-miniatura-acabada' });
  await expect(logro.locator('.libo-logro__confeti i')).toHaveCount(10);
  expect(errores).toEqual([]);
});

test('con movimiento reducido, el aviso sale quieto', async ({ page }, info) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await piso(page, seed({ piezas: 17, inventario: { 'libreria-miniatura': 1, 'casa-victoriana-miniatura': 1, 'barco-botella-miniatura-cinco': 1 } }));
  const logro = await aviso(page, info, { nivel: 'acabada', cinta: '¡Miniatura acabada!', placa: 'Barco en botella', etiqueta: 'Acabada', brillos: 6, nombre: '4-movimiento-reducido' });
  const animaciones = await logro.evaluate((el) => [...el.querySelectorAll('.libo-logro__brillo, .libo-logro__confeti i, img')].map((n) => getComputedStyle(n).animationName));
  expect(animaciones.every((a) => a === 'none')).toBe(true);
});
