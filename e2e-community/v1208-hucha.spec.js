// 1.208 · La hucha de las obras, en tu cuarto (Francisco, 5-12-2026: «una hucha y que tu metas las monedas y tenga una animación
// divertida 3D de la hucha progresando hasta el siguiente objetivo»; al ver la primera versión: «querría que se viese en 3D en la
// habitación, con sus mecánicas integradas en 3D como la caja y demás, y que veas el progreso fácilmente como un milestone»):
// - El cerdito de cristal está encima de tu estantería, con su indicador colgado encima; al tocarlo, la cámara se acerca y todo pasa ahí.
// - Tocando la hucha caen 10 Libocoins (y con los montones de abajo, más); el saldo baja y la hucha sube, en el servidor.
// - Llena y con las miniaturas que pide, tres golpecitos y se rompe; la obra queda hecha y, al volver, tu cuarto ya es más grande.
// - Sin las miniaturas se ahorra igual, pero no se rompe; sin la migración, no sale. En Obras, lo de la hucha cuenta.
// Supabase simulado; no sustituye a la prueba en un móvil físico.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createMockSupabase } from './mockSupabase';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const ITEMS = [
  { uid: 1, id: 'sillon', x: 4, y: 6, rot: 2, tono: 1 },
  { uid: 2, id: 'mesa-baja', x: 4, y: 4, rot: 0, tono: 0 },
  { uid: 3, id: 'estanteria', x: 6, y: 0, rot: 0, tono: 0 },
  { uid: 4, id: 'escritorio', x: 0, y: 3, rot: 3, tono: 0 },
  { uid: 5, id: 'ventana', pared: 'fondo', a: 2, tono: 0 },
];
const COPIAS = { sillon: 1, 'mesa-baja': 1, estanteria: 1, escritorio: 1, ventana: 1 };

function seed({ tickets, hucha = 0, acabada = true }) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: { v: 1, pared: 'yeso', suelo: 'tablas', items: JSON.parse(JSON.stringify(ITEMS)) } });
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets, sin_raro: 0, obras: 0, reformas: 0, hucha } };
  mock.db.piso_inventario = { [ANA.id]: { ...COPIAS, ...(acabada ? { 'libreria-miniatura': 1 } : null) } };
  const series = acabada ? { libreria: 6 } : {};
  mock.db.diarias = { [ANA.id]: { prendas: [], dias: {}, series, piezas: acabada ? 6 : 0 } };
  return mock;
}
const ready3d = (page) => expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
const dir = (info) => join('qa-report', 'v1208-hucha', info.project.name);
const shot = (page, info, n) => page.screenshot({ path: join(dir(info), `${n}.png`) });
const capa = (page) => page.getByRole('dialog', { name: 'Tu hucha' });
const cuentaDe = (mock) => mock.db.piso_cuentas[ANA.id];

/** Dónde está la hucha en la pantalla (y qué se tocaría ahí), cuando la escena la tiene. */
const sondaHucha = (page) => page.evaluate(() => window.__pisoLab?.()?.probe('hucha') ?? null);
/** Toca el cerdito (en tu cuarto o de cerca: ahí, la capa de encima lo pasa a la escena). */
async function tocarCerdito(page) {
  const p = await sondaHucha(page);
  await page.mouse.click(p.x, p.y);
}
async function acercarse(page) {
  await expect.poll(async () => (await sondaHucha(page))?.hit ?? null, { timeout: 15000 }).toBe('hucha');
  await tocarCerdito(page);
  await expect(capa(page)).toBeVisible();
  // La cámara, ya delante de la estantería
  await page.waitForTimeout(1300);
}

test.use({ video: 'on', serviceWorkers: 'block' });
test.beforeEach(async ({ page }, info) => {
  test.skip(!/chromium-(390x844|360x800)$/.test(info.project.name), '390 y 360');
  mkdirSync(dir(info), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

test('la hucha, en tu cuarto: se echan Libocoins, se llena y a golpecitos se rompe y la primera obra queda hecha', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  const mock = seed({ tickets: 1340 });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  // Su indicador, colgado encima de la hucha de cristal: la siguiente obra y cuánto llevas
  const cartel = page.getByRole('button', { name: 'Tu hucha: 0 de 1200 Libocoins para la primera obra' });
  await expect(cartel).toBeVisible({ timeout: 15000 });
  await expect(cartel).toContainText('10 × 10');
  await expect(cartel).toContainText('0%');
  await page.waitForTimeout(500);
  await shot(page, info, '01-la-hucha-en-tu-estanteria');

  await acercarse(page);
  const c = capa(page);
  for (const t of ['Para la primera obra', 'Toca la hucha para echar 10 Libocoins', 'Tu cuarto, de 10 × 10', '0 de 1200 Libocoins', 'Faltan 1200', 'Tienes 1340 Libocoins']) await expect(c.getByText(t)).toBeVisible();
  await expect(c.getByRole('list', { name: 'Tus obras y reformas' }).getByRole('listitem')).toHaveCount(5);
  await shot(page, info, '02-de-cerca');

  // Tocando la hucha, caen 10
  await tocarCerdito(page);
  await page.waitForTimeout(380);
  await shot(page, info, '03-cae-una-moneda');
  await expect(c.getByText('10 de 1200 Libocoins')).toBeVisible({ timeout: 8000 });
  expect(cuentaDe(mock)).toMatchObject({ hucha: 10, tickets: 1330 });

  // Con los montones: cien, mil (el tope de una vez) y lo que falta
  await c.getByRole('button', { name: 'Echar 100 Libocoins' }).click();
  await page.waitForTimeout(450);
  await shot(page, info, '04-caen-cien');
  await expect(c.getByText('110 de 1200 Libocoins')).toBeVisible({ timeout: 8000 });
  await c.getByRole('button', { name: 'Echar 1000 Libocoins' }).click();
  await expect(c.getByText('1110 de 1200 Libocoins')).toBeVisible({ timeout: 8000 });
  await c.getByRole('button', { name: 'Echar lo que falta, 90 Libocoins' }).click();
  await expect(c.getByText('1200 de 1200 Libocoins')).toBeVisible({ timeout: 8000 });
  expect(cuentaDe(mock)).toMatchObject({ hucha: 1200, tickets: 140 });
  await expect(c.getByText('¡Llena! Dale tres golpecitos para romperla')).toBeVisible();
  await shot(page, info, '05-llena');

  // Tres golpecitos: tiembla cada vez más y, al tercero, se rompe
  await tocarCerdito(page);
  await expect(c.getByText('¡Otro golpecito!')).toBeVisible();
  await tocarCerdito(page);
  await expect(c.getByText('¡Uno más!')).toBeVisible();
  await page.waitForTimeout(250);
  await shot(page, info, '06-dos-golpecitos');
  await tocarCerdito(page);
  await page.waitForTimeout(1000);
  await shot(page, info, '07-se-rompe');
  await page.waitForTimeout(500);
  await shot(page, info, '08-monedas-por-el-suelo');
  await expect(c.getByText('¡Obra hecha!')).toBeVisible({ timeout: 10000 });
  await expect(c.getByText(/Tu cuarto ya es de 10 × 10: caben 46 muebles\. Lo que tenías está donde lo dejaste\. La hucha nueva ahorra para la terracita\./)).toBeVisible();
  // En los hitos, la primera obra ya hecha y la terracita, la de ahora
  await expect(c.locator('.hcp-hito[data-estado="hecho"]')).toHaveCount(1);
  await expect(c.locator('.hcp-hito[data-estado="ahora"]')).toContainText('Terracita');
  await page.waitForTimeout(600);
  await shot(page, info, '09-obra-hecha');
  expect(cuentaDe(mock)).toMatchObject({ hucha: 0, tickets: 140, obras: 1 });
  expect(mock.db.pisos.find((p) => p.user_id === ANA.id).layout.tam).toBe(10);
  expect(mock.db.llamadasHucha.filter((l) => l !== 'piso_hucha')).toEqual(['piso_hucha_echar', 'piso_hucha_echar', 'piso_hucha_echar', 'piso_hucha_echar', 'piso_hucha_romper']);

  // «Seguir»: de vuelta al sillón, el cuarto ya de 10 × 10 y la hucha nueva con su indicador, para la terracita
  await c.getByRole('button', { name: 'Seguir' }).click();
  await expect(capa(page)).toHaveCount(0);
  await ready3d(page);
  // 1.218 · A mitad de camino la hucha regaló una pared: Libo lo cuenta al salir (no con la hucha de cerca) y espera junto a la puerta
  const bocadillo = page.locator('.libo-bocadillo[data-anuncio="paquete"]');
  await expect(bocadillo).toContainText('¡Tu hucha va por la mitad del camino!', { timeout: 15000 });
  await bocadillo.getByRole('button', { name: 'Luego' }).click();
  await expect(page.getByRole('button', { name: 'Abrir el regalo de tu hucha' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tu hucha: 0 de 1000 Libocoins para la terracita' })).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(800);
  await shot(page, info, '10-la-hucha-nueva');
  expect(errores).toEqual([]);
});

test('sin la miniatura se ahorra igual, pero no se rompe; en Obras cuenta lo de la hucha; sin la migración no sale', async ({ page }, info) => {
  test.setTimeout(180000);
  const mock = seed({ tickets: 300, hucha: 1150, acabada: false });
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await ready3d(page);
  await acercarse(page);
  const c = capa(page);
  await expect(c.getByText('1150 de 1200 Libocoins')).toBeVisible();
  await expect(c.getByText('Para romperla: una miniatura acabada (tienes 0)')).toBeVisible();
  await c.getByRole('button', { name: 'Echar lo que falta, 50 Libocoins' }).click();
  await expect(c.getByText('1200 de 1200 Libocoins')).toBeVisible({ timeout: 8000 });
  await expect(c.getByText('Llena. Para romperla: una miniatura acabada')).toBeVisible();
  // Tocarla llena no hace nada sin la miniatura
  await tocarCerdito(page);
  await page.waitForTimeout(400);
  await expect(c.getByRole('button', { name: /Romper la hucha/ })).toHaveCount(0);
  expect(cuentaDe(mock)).toMatchObject({ hucha: 1200, obras: 0 });
  await shot(page, info, '11-sin-la-miniatura');
  await c.getByRole('button', { name: 'Cerrar (volver al sillón)' }).click();
  await expect(capa(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Tu hucha: 1200 de 1200/ })).toBeVisible();

  // Con la miniatura: en Obras, se paga rompiéndola
  mock.db.piso_inventario[ANA.id]['libreria-miniatura'] = 1;
  mock.db.diarias[ANA.id] = { ...mock.db.diarias[ANA.id], series: { libreria: 6 }, piezas: 6 };
  await page.reload();
  await ready3d(page);
  await page.getByRole('button', { name: 'Decorar' }).click();
  await page.locator('.ep-chip[data-cat="casa"]').click();
  await page.getByRole('button', { name: 'Ver las obras' }).click();
  const obras = page.getByRole('dialog', { name: 'Las obras de tu piso' });
  await expect(obras.getByText('Tienes 250 y 1200 en tu hucha')).toBeVisible();
  await expect(obras.getByText(/Se rompe tu hucha y lo que falte sale de tu saldo/)).toBeVisible();
  await shot(page, info, '12-obras-con-la-hucha');
  await obras.getByRole('button', { name: 'Hacer la obra por 1200 Libocoins' }).click();
  await expect(obras.getByText('¡Obra hecha!')).toBeVisible();
  expect(cuentaDe(mock)).toMatchObject({ hucha: 0, tickets: 250, obras: 1 });
  await obras.getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: 'Volver al sillón' }).click();
  await ready3d(page);

  // Sin la migración: la estantería, sin hucha ni indicador
  mock.db.sinHucha = true;
  await page.reload();
  await ready3d(page);
  await page.waitForTimeout(1500);
  expect(await sondaHucha(page)).toBeNull();
  await expect(page.getByRole('button', { name: /Tu hucha/ })).toHaveCount(0);
});
