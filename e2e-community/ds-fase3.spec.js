// Libotown Design System, Fase 3 (docs/DESIGN_SYSTEM.md; SPEC §187): diálogos y listas con las piezas. Mi Escritorio (el ordenador
// de tu piso y el de antes), la Biblioteca (la estantería de madera y la de tu piso), la Ficha del libro (la de la biblioteca y la de
// tu piso), Comunidad y las hojas de regalo y nota de la visita: la cabecera verde de ModalShell, las pestañas y filtros en una sola
// fila (FilterBar) y los botones del sistema. «Plano» del casino y la sala de lectura, en ds-fase2. Supabase simulado y datos
// sintéticos (ninguna cuenta real). Emulación: no equivale a un móvil real. Capturas en qa-report/design-system/fase3/<proyecto>/
// (con DS_FASE=antes solo hace las capturas, con el prefijo «antes-»).
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { starterRoom } from '../src/features/edificio/demo.js';
import { createMockSupabase } from './mockSupabase';
import { SALA } from './v190-apoyo';
import { abrir, abrirBiblioteca, abrirLibroActual, abrirOrdenador, alEdificio, inicio } from './entrada';

const DIR = join('qa-report', 'design-system', 'fase3');
const ANTES = process.env.DS_FASE === 'antes';
const PREFIJO = ANTES ? 'antes-' : '';
const ANA = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@ejemplo.test' };
const BRUNO = { id: '22222222-2222-4222-8222-222222222222', email: 'bruno@ejemplo.test' };

test.use({ video: 'on' });

test.beforeEach(async ({ page }, info) => {
  test.skip(!/^chromium-(360x800|390x844)$|^webkit-390x844$/.test(info.project.name), 'móvil vertical');
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.addInitScript(() => localStorage.setItem('bookshelf:signs-hint-done', 'true'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
const shot = async (page, info, name) => {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(DIR, info.project.name, `${PREFIJO}${name}.png`) });
};

function semilla() {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.vecinosSocial = true;
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true }, { user_id: BRUNO.id, alias: 'Bruno', avatar_id: 'lector-farol', community_enabled: true });
  mock.db.follows.push({ follower: ANA.id, followed: BRUNO.id });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' }, { user_id: BRUNO.id, edificio: 'edificio-1', puerta: '1A' });
  mock.db.pisos.push({ user_id: ANA.id, layout: starterRoom() }, { user_id: BRUNO.id, layout: SALA });
  const inv = {};
  for (const i of starterRoom().items) inv[i.id] = (inv[i.id] ?? 0) + 1;
  inv.puf = 2;
  mock.db.piso_cuentas = { [ANA.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 }, [BRUNO.id]: { inicio_elegido: true, tickets: 30, sin_raro: 0 } };
  mock.db.piso_inventario = { [ANA.id]: inv, [BRUNO.id]: { sillon: 1 } };
  return mock;
}

/** El color de un token, como lo pinta el navegador. */
const token = (page, nombre) =>
  page.evaluate((n) => {
    const d = document.createElement('div');
    d.style.background = `var(${n})`;
    document.body.append(d);
    const v = getComputedStyle(d).backgroundColor;
    d.remove();
    return v;
  }, nombre);

/** La cabecera del sistema dentro de `raiz`: verde bosque, el título en la letra de píxel y la «×» cuadrada de 44 px. */
async function cabecera(page, raiz, titulo, cerrar = 'Cerrar') {
  const cab = raiz.locator('.lt-modal__cabecera').first();
  await expect(cab).toBeVisible();
  if (titulo) await expect(cab.locator('.lt-modal__titulo')).toHaveText(titulo);
  const fuente = await cab.locator('.lt-modal__titulo').evaluate((n) => getComputedStyle(n).fontFamily);
  if (await raiz.evaluate((n) => n.classList.contains('ficha-mar'))) {
    expect(await cab.evaluate((n) => getComputedStyle(n).backgroundImage)).toContain('rgb(49, 90, 48)');
    expect(fuente).toMatch(/Georgia/);
  } else {
    expect(await cab.evaluate((n) => getComputedStyle(n).backgroundColor)).toBe(await token(page, '--accent-forest'));
    expect(fuente).toMatch(/PuertoPixel/);
  }
  const x = cab.getByRole('button', { name: cerrar, exact: true });
  await expect(x).toHaveClass(/lt-modal__cerrar/);
  const caja = await x.boundingBox();
  expect(caja.width).toBeGreaterThanOrEqual(43.5);
  expect(caja.height).toBeGreaterThanOrEqual(43.5);
  return cab;
}

/**
 * Una fila de filtros del sistema: todos en la misma línea y sin ningún nombre cortado. Con `enteras` (las pestañas, en
 * reparto), caben todas sin desplazar; si no, la fila se desliza y el borde por el que sigue se desvanece.
 */
async function filaUnica(fila, cuantos, enteras = true) {
  await expect(fila).toHaveClass(/lt-filtros/);
  const chips = fila.locator('.lt-chip');
  await expect(chips).toHaveCount(cuantos);
  const medidas = await chips.evaluateAll((l) => l.map((n) => ({ top: Math.round(n.getBoundingClientRect().top), entero: n.scrollWidth <= n.clientWidth + 1 })));
  expect(new Set(medidas.map((m) => m.top)).size).toBe(1);
  expect(medidas.every((m) => m.entero)).toBe(true);
  const sobra = await fila.evaluate((n) => n.scrollWidth - n.clientWidth);
  if (enteras) {
    expect(sobra, 'caben todas sin desplazar').toBeLessThanOrEqual(1);
    await expect(fila).not.toHaveAttribute('data-sigue', /./);
  } else if (sobra > 1) await expect(fila).toHaveAttribute('data-sigue', /der|ambos/);
}

test('el ordenador de antes, la biblioteca de madera y su ficha', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = semilla();
  await mock.attach(page, ANA);
  await inicio(page);
  await page.waitForTimeout(1500);
  await abrirOrdenador(page);
  const pc = page.locator('.panel--laptop');
  await expect(pc).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1200);
  if (!ANTES) {
    // «Salir» es el volver de las escenas, «A tu piso»; cada app abre con la cabecera verde
    const volver = pc.getByRole('button', { name: 'A tu piso' });
    await expect(volver).toHaveAttribute('data-atras', '');
    const win = pc.locator('.pc-win:not([hidden])');
    const titulo = (await win.locator('.lt-modal__titulo').textContent()).trim();
    await cabecera(page, win, titulo, `Cerrar ${titulo}`);
  }
  await shot(page, info, '1-escritorio');
  if (!ANTES) {
    await pc.getByRole('button', { name: 'A tu piso' }).click();
    await expect(pc).toHaveCount(0);
  } else await page.goBack();
  await page.waitForTimeout(800);

  await abrirBiblioteca(page);
  await page.waitForTimeout(1500);
  const lib = page.locator('.library[data-open="true"]');
  if (!ANTES) {
    const volver = lib.getByRole('button', { name: 'A tu piso' });
    await expect(volver).toHaveAttribute('data-atras', '');
    const v = await volver.boundingBox();
    expect(v.height).toBeGreaterThanOrEqual(43.5);
    const fila = lib.getByRole('radiogroup', { name: 'Qué baldas ver' });
    await filaUnica(fila, 5, false);
    await fila.getByRole('radio', { name: 'Leyendo' }).click();
    await expect(fila.getByRole('radio', { name: 'Leyendo' })).toHaveAttribute('aria-checked', 'true');
    expect(await fila.getByRole('radio', { name: 'Leyendo' }).evaluate((n) => getComputedStyle(n).backgroundColor)).toBe(await token(page, '--accent-forest'));
    await fila.getByRole('radio', { name: 'Todos' }).click();
  }
  await shot(page, info, '2-biblioteca');
  if (!ANTES) {
    await lib.getByRole('button', { name: 'A tu piso' }).click();
    await expect(page.locator('.library[data-open="true"]')).toHaveCount(0);
  } else await page.goBack();
  await page.waitForTimeout(800);

  await abrirLibroActual(page);
  await page.waitForTimeout(1200);
  const ficha = page.locator('.book-sheet');
  if (!ANTES) {
    // Sin el cuaderno de anillas; la cabecera con el título del libro (que sigue también en la página)
    await expect(page.locator('.book-sheet .notebook-shell__binding, .notebook-shell.book-sheet')).toHaveCount(0);
    const titulo = (await ficha.locator('.lt-modal__titulo').textContent()).trim();
    expect(titulo.length).toBeGreaterThan(0);
    await expect(ficha.locator('.book-sheet__scroll').getByText(titulo, { exact: true }).first()).toBeVisible();
    await cabecera(page, ficha, titulo);
    const paginas = ficha.getByRole('tablist', { name: 'Páginas del libro' });
    await filaUnica(paginas, 3);
    await paginas.getByRole('tab', { name: 'Diario' }).click();
    await expect(paginas.getByRole('tab', { name: 'Diario' })).toHaveAttribute('aria-selected', 'true');
    // Las flechas pasan de una pestaña a la de al lado
    await page.keyboard.press('ArrowRight');
    await expect(paginas.getByRole('tab', { name: 'Lectores' })).toHaveAttribute('aria-selected', 'true');
    await expect(paginas.getByRole('tab', { name: 'Lectores' })).toBeFocused();
    await paginas.getByRole('tab', { name: 'Ficha' }).click();
  }
  await shot(page, info, '3-ficha');
  if (!ANTES) {
    await ficha.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await expect(ficha).toHaveCount(0);
  }
});

test('la estantería, la ficha y el ordenador de tu piso', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = semilla();
  await mock.attach(page, ANA);
  await inicio(page);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Mi biblioteca', exact: true }).click();
  const estanteria = page.locator('.plab-library');
  await expect(estanteria).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1200);
  if (!ANTES) {
    await cabecera(page, estanteria, 'Mi biblioteca', 'Volver');
    const filtros = estanteria.getByRole('group', { name: 'Filtrar' });
    await filaUnica(filtros, 5, false);
    await filtros.getByRole('button', { name: 'Leídos' }).click();
    await expect(filtros.getByRole('button', { name: 'Leídos' })).toHaveAttribute('aria-pressed', 'true');
    await filtros.getByRole('button', { name: 'Todos' }).click();
  }
  await shot(page, info, '2b-estanteria-piso');
  await page.locator('.lit-libro').first().click();
  const ficha = page.locator('.lit-ficha');
  await expect(ficha).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1200);
  if (!ANTES) {
    const titulo = (await ficha.locator('.lt-modal__titulo').textContent()).trim();
    await expect(ficha.locator('.mar-obra').getByText(titulo, { exact: true })).toBeVisible();
    const cab = await cabecera(page, ficha, titulo, 'Volver');
    // «Más acciones», el botón cuadrado de la cabecera
    const mas = cab.getByRole('button', { name: 'Más acciones' });
    await expect(mas).toHaveClass(/lt-modal__accion/);
    await mas.click();
    await expect(ficha.locator('.mar-menu')).toBeVisible();
    await mas.click();
    await expect(ficha.locator('.mar-menu')).toHaveCount(0);
    const secciones = ficha.getByRole('tablist', { name: 'Páginas del libro' });
    await filaUnica(secciones, 3);
    await secciones.getByRole('tab', { name: 'Diario' }).click();
    await expect(secciones.getByRole('tab', { name: 'Diario' })).toHaveAttribute('aria-selected', 'true');
    await secciones.getByRole('tab', { name: 'Ficha' }).click();
  }
  await shot(page, info, '3b-ficha-piso');
  // El Atrás del móvil cierra solo lo último abierto: la ficha, y la estantería sigue
  await page.goBack();
  await expect(ficha).toHaveCount(0);
  await expect(estanteria).toBeVisible();
  if (!ANTES) await estanteria.getByRole('button', { name: 'Volver', exact: true }).click();
  else await page.goBack();
  await expect(estanteria).toHaveCount(0);
  await page.waitForTimeout(1200);

  // El ordenador de tu piso: su escritorio y una de sus apps
  await page.getByRole('button', { name: 'Menú de accesos' }).click();
  await page.getByRole('button', { name: 'Ordenador', exact: true }).click();
  const pc = page.locator('.port-computer');
  await expect(pc).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1200);
  if (!ANTES) await cabecera(page, pc, 'Mi escritorio', 'Salir del ordenador');
  await shot(page, info, '1b-ordenador-piso');
  await pc.getByRole('button', { name: 'Estadísticas', exact: true }).click();
  await page.waitForTimeout(1200);
  if (!ANTES) {
    const cab = await cabecera(page, pc, 'Estadísticas', 'Salir del ordenador');
    await expect(cab.getByRole('button', { name: 'Volver al escritorio' })).toHaveClass(/lt-modal__accion/);
  }
  await shot(page, info, '1c-ordenador-app');
  if (!ANTES) {
    await pc.getByRole('button', { name: 'Volver al escritorio' }).click();
    await expect(pc.locator('.lt-modal__titulo')).toHaveText('Mi escritorio');
    await pc.getByRole('button', { name: 'Salir del ordenador' }).click();
    await expect(pc).toHaveCount(0);
  }
});

test('comunidad: la cabecera verde, sin la franja oscura, y las pestañas como filtros', async ({ page }, info) => {
  test.setTimeout(120000);
  const mock = semilla();
  await mock.attach(page, ANA);
  await inicio(page);
  await abrir(page, { type: 'social', tab: 'lectores' });
  const tabs = page.getByRole('tablist', { name: 'Secciones de la comunidad' });
  await expect(tabs).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(1500);
  const hub = page.locator('.social-hub');
  if (!ANTES) {
    await expect(hub.locator('.social-hub__head')).toHaveCount(0);
    const cab = await cabecera(page, hub, 'Comunidad');
    // Tu retrato sigue en la cabecera y abre tu perfil (1.237: sin «Mi rincón»)
    await expect(cab.getByRole('button', { name: 'Tu perfil', exact: true })).toBeVisible();
    await filaUnica(tabs, 3); // 1.237: sin Clubes (ocultos por ahora)
    await expect(tabs.getByRole('tab', { name: 'Lectores' })).toHaveAttribute('aria-selected', 'true');
    // «Visitar piso», el Button del sistema
    const visitar = hub.getByRole('button', { name: 'Visitar el piso de Bruno' }).first();
    await expect(visitar).toBeVisible();
    expect(await visitar.evaluate((n) => getComputedStyle(n).backgroundColor)).toBe(await token(page, '--accent-forest'));
    expect(await visitar.evaluate((n) => getComputedStyle(n).fontFamily)).toMatch(/Lora/);
  }
  await shot(page, info, '4-comunidad');
  if (!ANTES) {
    await tabs.getByRole('tab', { name: 'Salón' }).click();
    await expect(tabs.getByRole('tab', { name: 'Salón' })).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(tabs.getByRole('tab', { name: 'Lectores' })).toHaveAttribute('aria-selected', 'true');
    await hub.locator('.lt-modal__cabecera').getByRole('button', { name: 'Cerrar', exact: true }).click();
    await expect(hub).toHaveCount(0);
  }
});

test('el regalo y la nota de la visita: la hoja con la cabecera del sistema', async ({ page }, info) => {
  test.setTimeout(150000);
  const mock = semilla();
  await mock.attach(page, ANA);
  await page.route(/\/rest\/v1\/rpc\/(tablon_[a-z_]+)/, async (route) => {
    const name = route.request().url().match(/rpc\/(tablon_[a-z_]+)/)[1];
    const json = (v) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(v) });
    if (name === 'tablon_visita') return json({ publico: null, acepta: true, enviada_hoy: false, proximo: '2026-12-01T00:00:00Z' });
    return json(null);
  });
  await page.goto('/');
  const portal = await alEdificio(page);
  await portal.getByRole('button', { name: 'Llamar y entrar en el piso de Bruno, 1.º A' }).click({ timeout: 15000 });
  const piso = page.getByRole('dialog', { name: 'Piso de Bruno' });
  await expect(piso.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  const barra = piso.getByRole('navigation', { name: 'Para Bruno' });
  await barra.getByRole('button', { name: 'Dejarle un regalo a Bruno' }).click();
  await page.waitForTimeout(1200);
  const regalo = page.getByRole('dialog', { name: 'Un regalo para Bruno' });
  if (!ANTES) {
    await cabecera(page, regalo, 'Un regalo para Bruno', 'Cerrar la nota');
    // La hoja sigue anclada abajo, de borde a borde en el móvil
    const caja = await regalo.boundingBox();
    const vista = page.viewportSize();
    expect(Math.round(caja.y + caja.height)).toBeGreaterThanOrEqual(vista.height - 1);
    const dejar = regalo.getByRole('button', { name: 'Envolverlo y dejárselo' });
    await expect(dejar).toHaveClass(/lt-btn--primary/);
    await expect(dejar).toBeDisabled();
  }
  await shot(page, info, '5-regalo');
  if (!ANTES) await regalo.getByRole('button', { name: 'Cerrar la nota' }).click();
  else await page.keyboard.press('Escape');
  await expect(regalo).toHaveCount(0);
  await expect(piso).toBeVisible();
  await page.waitForTimeout(600);
  await barra.getByRole('button', { name: 'Dejarle una nota a Bruno' }).click();
  await page.waitForTimeout(1200);
  const nota = page.getByRole('dialog', { name: 'Una nota para Bruno' });
  if (!ANTES) {
    await cabecera(page, nota, 'Una nota para Bruno', 'Cerrar la nota');
    const como = nota.getByRole('tablist', { name: 'Cómo se la dejas' });
    await filaUnica(como, 2);
    await expect(como.getByRole('tab', { name: 'Escribir' })).toHaveAttribute('aria-selected', 'true');
    await expect(nota.getByRole('button', { name: 'Pegarla en su tablón' })).toHaveClass(/lt-btn--primary/);
  }
  await shot(page, info, '6-nota');
  if (!ANTES) {
    const como = nota.getByRole('tablist', { name: 'Cómo se la dejas' });
    await como.getByRole('tab', { name: 'Dibujar' }).click();
    await expect(nota.locator('#vh-pestana-dibujar')).toBeVisible();
    await expect(nota.getByRole('button', { name: 'Pegarlo en su tablón' })).toHaveClass(/lt-btn--primary/);
    await shot(page, info, '7-dibujo');
    // Escape cierra la nota y deja la visita
    await page.keyboard.press('Escape');
    await expect(nota).toHaveCount(0);
    await expect(piso).toBeVisible();
  }
});
