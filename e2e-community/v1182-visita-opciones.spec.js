// 1.182 · El regalo y la nota de la visita, opciones de verdad (Francisco, 30-11-2026: «cuando visitas a otra persona las
// opciones de post-it y regalo tienen que ser opciones reales no ser imágenes pegadas en sus habitaciones. Además querría algo
// más de mimo en cómo se visualizan los menús de dejarle una nota o dibujo para que sea más intuitivo y bonito»; «Sí, así» a la
// maqueta). Abajo, la barra con «Un regalo», «Una nota» y «Tablón»; cada una abre su hoja de papel. Supabase simulado y cuentas
// de prueba. Emulación: no equivale a un iPhone real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { SALA } from './v190-apoyo';
import { alEdificio } from './entrada';

const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const BRUNO = { id: '22222222-2222-4222-8222-222222222222', email: 'bruno@ejemplo.test' };
const DIR = join('qa-report', 'v1182-visita');
const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844|1440x900)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical y escritorio');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
});

function semilla() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.vecinosSocial = true;
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true }, { user_id: BRUNO.id, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' }, { user_id: BRUNO.id, edificio: 'edificio-1', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() }, { user_id: BRUNO.id, layout: SALA });
  // Ana tiene lo de su piso inicial (uno de cada) y dos pufs guardados: solo el puf se puede regalar
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  inv.puf = 2;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 }, [BRUNO.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv, [BRUNO.id]: { sillon: 1 } };
  return mock;
}

/** El tablón de Bruno: acepta notas y aún no le has dejado ninguna hoy. */
async function tablonDeBruno(page) {
  const t = { enviada: false, nota: null };
  await page.route(/\/rest\/v1\/rpc\/(tablon_[a-z_]+)/, async (route) => {
    const name = route.request().url().match(/rpc\/(tablon_[a-z_]+)/)[1];
    const json = (v) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(v) });
    if (name === 'tablon_visita') return json({ publico: null, acepta: true, enviada_hoy: t.enviada, proximo: '2026-12-01T00:00:00Z' });
    if (name === 'tablon_enviar_nota') {
      t.enviada = true;
      t.nota = route.request().postDataJSON();
      return json({ id: 'n9', repetida: false });
    }
    return json(null);
  });
  return t;
}

async function alPisoDeBruno(page) {
  const mock = semilla();
  await mock.attach(page, ANA);
  const tablon = await tablonDeBruno(page);
  await page.goto('/');
  const portal = await alEdificio(page);
  await portal.getByRole('button', { name: 'Llamar y entrar en el piso de Bruno, 1.º A' }).click({ timeout: 15000 });
  const piso = page.getByRole('dialog', { name: 'Piso de Bruno' });
  await expect(piso.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  return { mock, tablon, piso };
}

/** Nada se sale por los lados y la hoja cabe en la pantalla. */
async function dentro(page, loc) {
  const vp = page.viewportSize();
  // Las hojas suben desde abajo y el panel termina de entrar: se mide ya asentado
  await expect.poll(async () => {
    const r = await loc.boundingBox();
    return Math.round(r.y + r.height);
  }, { timeout: 5000 }).toBeLessThanOrEqual(vp.height);
  const b = await loc.boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 0.5);
  expect(b.y).toBeGreaterThanOrEqual(0);
  expect(b.y + b.height).toBeLessThanOrEqual(vp.height + 0.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  return b;
}

test('la visita: el regalo y la nota en la barra de abajo, con sus hojas de papel', async ({ page }, info) => {
  test.setTimeout(180000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  const { mock, tablon, piso } = await alPisoDeBruno(page);
  const vp = page.viewportSize();

  // Ya no hay objetos pegados en su habitación: las opciones están en la barra, de verdad
  await expect(piso.locator('.ed-visita3d__objetos, .ed-visita3d__obj')).toHaveCount(0);
  const barra = piso.getByRole('navigation', { name: 'Para Bruno' });
  await expect(barra).toBeVisible();
  const regalo = barra.getByRole('button', { name: 'Dejarle un regalo a Bruno' });
  const nota = barra.getByRole('button', { name: 'Dejarle una nota a Bruno' });
  const verTablon = barra.getByRole('button', { name: 'Ver el tablón de Bruno' });
  await expect(regalo).toContainText('Un regalo');
  await expect(regalo).toContainText('Para su piso');
  await expect(nota).toContainText('Una nota');
  await expect(nota).toContainText('Escrita o dibujada');
  await expect(verTablon).toContainText('Tablón');
  for (const b of [regalo, nota, verTablon]) {
    const r = await dentro(page, b);
    expect(r.height).toBeGreaterThanOrEqual(44);
  }
  await page.waitForTimeout(800);
  await shot(page, info, '1-visita');

  // Una nota: la hoja de papel desde abajo, con Escribir y Dibujar
  await nota.click();
  const hn = piso.getByRole('dialog', { name: 'Una nota para Bruno' });
  await expect(hn).toBeVisible();
  const hb = await dentro(page, hn);
  expect(hb.height).toBeLessThanOrEqual(vp.height * 0.8 + 1);
  const escribir = hn.getByRole('tab', { name: 'Escribir' });
  const dibujar = hn.getByRole('tab', { name: 'Dibujar' });
  await expect(escribir).toHaveAttribute('aria-selected', 'true');
  await expect(hn.getByText('Se pega en su tablón. Solo la ve Bruno hasta que la clave. Una nota al día.')).toBeVisible();
  // Se escribe en el propio post-it, clavado en el corcho; la letra empieza grande
  const papel = hn.getByLabel('Tu nota para Bruno');
  await papel.fill('¡Qué estantería más bonita! Te dejo un puf para leer.');
  await expect(hn.locator('.vh-postit')).toHaveAttribute('data-letra', 'grande');
  await expect(hn.locator('.vh-postit small')).toHaveText('53 / 200');
  // El color cambia el papel
  await hn.getByRole('radio', { name: 'Azul' }).check();
  await expect(hn.locator('.vh-postit')).toHaveCSS('background-color', 'rgb(183, 207, 216)');
  await hn.getByRole('checkbox', { name: 'Puede enseñarla en su tablón público' }).check();
  await page.waitForTimeout(300);
  await shot(page, info, '2-nota-escribir');

  // Dibujar: la hoja clavada, los lápices, Deshacer y Borrar, y la forma; sin la vista previa oscura de antes
  await dibujar.click();
  await expect(dibujar).toHaveAttribute('aria-selected', 'true');
  await expect(hn.getByText('Dibuja con el dedo. Comparte cupo con la nota escrita: una al día.')).toBeVisible();
  await expect(hn.locator('.tb-dib__corcho')).toHaveCount(0);
  const deshacer = hn.getByRole('button', { name: 'Deshacer' });
  await expect(deshacer).toBeDisabled();
  await hn.getByRole('button', { name: 'Rojo' }).click();
  await expect(hn.getByRole('button', { name: 'Rojo' })).toHaveAttribute('aria-pressed', 'true');
  const lienzo = hn.getByRole('img', { name: 'Hoja para dibujar con el dedo' });
  await lienzo.scrollIntoViewIfNeeded();
  const c = await lienzo.boundingBox();
  await page.mouse.move(c.x + c.width * 0.25, c.y + c.height * 0.6);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(c.x + c.width * (0.25 + i * 0.04), c.y + c.height * (0.6 - Math.sin(i / 2) * 0.2));
  await page.mouse.up();
  await expect(deshacer).toBeEnabled();
  await expect(hn.getByRole('button', { name: 'Pegarlo en su tablón' })).toBeEnabled();
  await hn.getByRole('button', { name: 'Recortada' }).click();
  await expect(hn.getByRole('button', { name: 'Recortada' })).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(300);
  await shot(page, info, '3-nota-dibujar');

  // Volver a Escribir no borra lo escrito; se pega en su tablón
  await escribir.click();
  await expect(papel).toHaveValue('¡Qué estantería más bonita! Te dejo un puf para leer.');
  await hn.getByRole('button', { name: 'Pegarla en su tablón' }).click();
  await expect(hn.getByText(/^Pegada en su tablón\. Podrás dejarle otra el /)).toBeVisible();
  expect(JSON.stringify(tablon.nota)).toContain('estantería');
  expect(JSON.stringify(tablon.nota)).toContain('azul');
  // Ya no hay pestañas: hoy no se le puede dejar otra
  await expect(hn.getByRole('tab')).toHaveCount(0);
  await page.waitForTimeout(300);
  await shot(page, info, '4-nota-pegada');
  // Escape cierra la hoja, no saca del piso, y el foco vuelve a la barra, que ya dice que está pegada
  await page.keyboard.press('Escape');
  await expect(hn).toHaveCount(0);
  await expect(piso.locator('.plab-stage[data-ready]')).toBeVisible();
  const pegada = barra.getByRole('button', { name: 'Ya le has dejado tu nota de hoy a Bruno; mañana, otra' });
  await expect(pegada).toBeFocused();
  await expect(pegada).toContainText('Pegada');
  await expect(pegada).toContainText('Mañana, otra');

  // Un regalo: lo que tienes repetido en tarjetas; lo que tienes una sola vez, apagado; el elegido, ya envuelto
  await regalo.click();
  const hr = piso.getByRole('dialog', { name: 'Un regalo para Bruno' });
  await expect(hr).toBeVisible();
  await dentro(page, hr);
  await expect(hr.getByRole('group', { name: 'Elige qué regalarle' }).getByRole('button')).toHaveText(['Puf×2']);
  expect(await hr.locator('.vh-mueble.is-no').count()).toBeGreaterThan(0);
  const dejar = hr.getByRole('button', { name: 'Envolverlo y dejárselo' });
  await expect(dejar).toBeDisabled();
  await expect(hr.getByText('Elige qué regalarle y aquí lo verás envuelto.')).toBeVisible();
  await hr.getByRole('button', { name: 'Puf (tienes 2 libres)' }).click();
  await expect(hr.locator('.vh-envuelto')).toContainText('Puf, ya envuelto. Te quedará uno.');
  await expect(dejar).toBeEnabled();
  await page.waitForTimeout(500);
  await shot(page, info, '5-regalo');
  await dejar.click();
  await expect(hr.getByText('Le has regalado: puf. Le llegará envuelto a su piso. Mañana podrás regalar otro.')).toBeVisible();
  expect(mock.db.piso_inventario[BRUNO.id].puf).toBe(1);
  expect(mock.db.piso_inventario[ANA.id].puf).toBe(1);
  await page.waitForTimeout(300);
  await shot(page, info, '6-regalado');
  // Tocar fuera de la hoja (el velo sobre su habitación) la cierra
  await page.mouse.click(vp.width / 2, 120);
  await expect(hr).toHaveCount(0);
  const hecho = barra.getByRole('button', { name: 'Ya le has hecho tu regalo de hoy a Bruno; mañana, otro' });
  await expect(hecho).toContainText('Regalado');
  await expect(hecho).toBeFocused();
  await page.waitForTimeout(400);
  await shot(page, info, '7-hecho');
  // Volver a abrirlo lo dice, sin nada que elegir
  await hecho.click();
  await expect(hr.getByText('Ya has hecho tu regalo de hoy; mañana, otro.')).toBeVisible();
  await expect(hr.getByRole('group', { name: 'Elige qué regalarle' })).toHaveCount(0);
  await hr.getByRole('button', { name: 'Cerrar la nota' }).click();

  // Tablón: abre el suyo y, al volver, el foco regresa a la barra
  await verTablon.click();
  const suyo = page.getByRole('dialog', { name: 'Tablón de Bruno' });
  await expect(suyo).toBeVisible();
  await suyo.getByRole('button', { name: 'Volver' }).click();
  await expect(suyo).toHaveCount(0);
  await expect(verTablon).toBeFocused();
  expect(errores).toEqual([]);
});

test('sin tablón: «Firmar» su libro de visitas en la barra', async ({ page }, info) => {
  test.skip(!/^chromium-390x844$/.test(info.project.name), 'una vez basta');
  test.setTimeout(150000);
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.goto('/');
  const portal = await alEdificio(page);
  await portal.getByRole('button', { name: 'Llamar y entrar en el piso de Bruno, 1.º A' }).click({ timeout: 15000 });
  const piso = page.getByRole('dialog', { name: 'Piso de Bruno' });
  await expect(piso.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  const barra = piso.getByRole('navigation', { name: 'Para Bruno' });
  await expect(barra.getByRole('button', { name: 'Firmar el libro de visitas de Bruno' })).toContainText('Su libro de visitas');
  await expect(barra.getByRole('button', { name: /tablón/ })).toHaveCount(0);
  await barra.getByRole('button', { name: 'Firmar el libro de visitas de Bruno' }).click();
  const hoja = piso.getByRole('dialog', { name: 'Su libro de visitas' });
  await hoja.getByRole('button', { name: 'Vuelvo pronto' }).click();
  await expect(hoja.getByText('Has firmado su libro: «Vuelvo pronto».')).toBeVisible();
  await shot(page, info, '8-firmar');
});
