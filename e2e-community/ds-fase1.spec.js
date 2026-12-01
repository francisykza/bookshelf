// 1.185 · Libotown Design System, Fase 1 (docs/DESIGN_SYSTEM.md; Francisco, 1-12-2026, «Sí, así»): las seis piezas en su
// escaparate, /?piloto=ui. Toques de 44 px, nada por debajo de 12 px, contraste, pulsar, el diálogo (foco, Escape, Atrás, «×»,
// velo, 90dvh, las etiquetas del mundo escondidas), la fila de filtros sin cortar, la nota de las divisas, el aviso que se cierra
// solo y espera a que se cierre un diálogo, la noche y el movimiento reducido. Capturas y vídeo en qa-report/design-system/fase1/.
// Emulación: no equivale a un móvil real.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join('qa-report', 'design-system', 'fase1');
const URL = '/?piloto=ui';

test.use({ video: 'on' });

const shot = (page, info, name) => page.screenshot({ path: join(DIR, info.project.name, `${name}.png`) });

async function abrir(page, info) {
  mkdirSync(join(DIR, info.project.name), { recursive: true });
  await page.goto(URL);
  await expect(page.locator('.esc-rejilla')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Contraste WCAG entre dos colores `rgb(…)` del navegador. */
const contraste = (page, selector, fondoDe = null) =>
  page.evaluate(
    ([sel, fondoSel]) => {
      const el = document.querySelector(sel);
      const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number);
      const lum = ([r, g, b]) => {
        const f = (v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const color = rgb(getComputedStyle(el).color);
      const fondo = rgb(getComputedStyle(fondoSel ? document.querySelector(fondoSel) : el).backgroundColor);
      const [a, b] = [lum(color), lum(fondo)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    },
    [selector, fondoDe],
  );

test('el escaparate: tamaños, letra y contraste', async ({ page }, info) => {
  await abrir(page, info);
  await shot(page, info, '1-escaparate');

  // Nada informativo por debajo de 12 px
  const pequenos = await page.evaluate(() => {
    const malos = [];
    const walker = document.createTreeWalker(document.querySelector('.esc'), NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const t = walker.currentNode;
      if (!t.textContent.trim() || !t.parentElement.getClientRects().length) continue;
      const px = parseFloat(getComputedStyle(t.parentElement).fontSize);
      if (px < 12) malos.push(`${t.textContent.trim().slice(0, 30)} (${px})`);
    }
    return malos;
  });
  expect(pequenos).toEqual([]);

  // Todo lo que se toca, en 44 px como mínimo (los pequeños, con su zona de toque por fuera)
  const cortos = await page.evaluate(() => {
    const malos = [];
    for (const el of document.querySelectorAll('.lt-btn, .lt-chip, .lt-divisa__capsula')) {
      const r = el.getBoundingClientRect();
      if (!r.height) continue;
      const extra = getComputedStyle(el, '::after').content !== 'none' ? -parseFloat(getComputedStyle(el, '::after').top) * 2 : 0;
      if (r.height + extra < 44 - 0.5 || r.width < 44 - 0.5) malos.push(`${el.textContent.trim()} ${r.width}×${r.height}+${extra}`);
    }
    return malos;
  });
  expect(cortos).toEqual([]);

  // Contraste del texto de las piezas (mínimo 4,5)
  for (const sel of ['.lt-btn--primary', '.lt-btn--accent', '.lt-btn--secondary', '.lt-chip--activo', '.lt-chip:not(.lt-chip--activo)', '.esc-nota']) {
    const c = await contraste(page, sel, sel === '.esc-nota' ? '.esc-seccion' : null);
    expect(c, sel).toBeGreaterThanOrEqual(4.5);
  }

  // Pulsado: baja 2 px y pierde la sombra; sin pulsar, con su sombra
  const estado = await page.evaluate(() => {
    const p = document.querySelector('.lt-btn[data-pulsado]');
    const n = document.querySelector('.lt-btn--primary:not([data-pulsado])');
    const sombras = (el) => getComputedStyle(el).boxShadow.split(/,(?![^(]*\))/).length;
    return { transform: getComputedStyle(p).transform, pulsado: sombras(p), normal: sombras(n) };
  });
  expect(estado.transform).toBe('matrix(1, 0, 0, 1, 2, 2)');
  expect(estado.pulsado).toBe(4); // solo el borde
  expect(estado.normal).toBe(8); // borde y sombra

  // De noche: las mismas piezas, con su contraste
  await page.getByRole('button', { name: 'Noche' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-ui-theme', 'noche');
  for (const sel of ['.lt-btn--primary', '.lt-btn--secondary', '.esc-nota']) {
    const c = await contraste(page, sel, sel === '.esc-nota' ? '.esc-seccion' : null);
    expect(c, `noche ${sel}`).toBeGreaterThanOrEqual(4.5);
  }
  await shot(page, info, '2-noche');
});

test('volver y las divisas: en su esquina y con su nota', async ({ page }, info) => {
  await abrir(page, info);
  const escena = page.locator('.esc-escena');
  await escena.scrollIntoViewIfNeeded();
  const pos = await page.evaluate(() => {
    const e = document.querySelector('.esc-escena').getBoundingClientRect();
    const v = document.querySelector('.esc-escena .lt-volver').getBoundingClientRect();
    const d = document.querySelector('.esc-escena .lt-divisa').getBoundingClientRect();
    return { izq: v.left - e.left, arriba: v.top - e.top, der: e.right - d.right, arribaD: d.top - e.top };
  });
  expect(pos.izq).toBeCloseTo(12, 0);
  expect(pos.arriba).toBeCloseTo(12, 0);
  expect(pos.der).toBeGreaterThanOrEqual(12);
  expect(pos.der).toBeLessThanOrEqual(16);
  await expect(page.locator('.esc-escena .lt-volver')).toHaveAttribute('data-atras', '');

  // La cápsula se toca y dice cómo se gana y dónde se gasta; dentro de la pantalla
  const capsula = page.getByRole('button', { name: '6.313 Libocoins' }).first();
  await capsula.click();
  await expect(capsula).toHaveAttribute('aria-expanded', 'true');
  const nota = page.locator('.esc-escena .lt-divisa__nota');
  await expect(nota).toBeVisible();
  await expect(nota).toContainText('Se ganan leyendo');
  const caja = await nota.boundingBox();
  const ancho = page.viewportSize().width;
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(ancho);
  await shot(page, info, '3-divisa-nota');
  // Al tocar fuera, se cierra
  await page.locator('.esc-cabecera__titulo').click();
  await expect(nota).toBeHidden();
  // Escape también
  await capsula.click();
  await expect(nota).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(nota).toBeHidden();

  // Las siete, cada una con su línea
  for (const nombre of ['140 granos', '2.886 de reputación', '30 fichas', '120 garbanzos', '12 sellos', '60 Plumas']) {
    const b = page.getByRole('button', { name: nombre });
    await b.click();
    await expect(page.locator('.lt-divisa__nota:visible')).toHaveCount(1);
    await b.click();
    await expect(page.locator('.lt-divisa__nota:visible')).toHaveCount(0);
  }
});

test('los filtros: una sola fila que se desliza, sin cortar nada', async ({ page }, info) => {
  await abrir(page, info);
  const filas = page.locator('.esc-seccion .lt-filtros');
  await filas.first().scrollIntoViewIfNeeded();
  const medidas = await page.evaluate(() =>
    [...document.querySelectorAll('.esc-seccion .lt-filtros')].map((f) => {
      const chips = [...f.querySelectorAll('.lt-chip')];
      return {
        tops: new Set(chips.map((c) => c.offsetTop)).size,
        cortados: chips.filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent),
        desliza: f.scrollWidth > f.clientWidth,
      };
    }),
  );
  for (const m of medidas) {
    expect(m.tops).toBe(1);
    expect(m.cortados).toEqual([]);
  }
  if (page.viewportSize().width < 500) expect(medidas[1].desliza).toBe(true);

  // Elegir uno lo marca; si se elige uno que no está a la vista (p. ej., con el teclado), la fila lo trae
  const zonas = filas.nth(1);
  const ultimo = zonas.getByRole('button', { name: 'Paredes y suelo' });
  await ultimo.click();
  await expect(ultimo).toHaveAttribute('aria-pressed', 'true');
  await shot(page, info, '4-filtros');
  await zonas.evaluate((f) => f.scrollTo({ left: f.scrollWidth }));
  await zonas.evaluate((f) => [...f.querySelectorAll('.lt-chip')][0].click());
  await expect(zonas.getByRole('button', { name: 'Todo' })).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() =>
      zonas.evaluate((f) => {
        const c = f.querySelector('.lt-chip--activo').getBoundingClientRect();
        const r = f.getBoundingClientRect();
        return c.left >= r.left - 1 && c.right <= r.right + 1;
      }),
    )
    .toBe(true);
});

test('el diálogo: foco, Escape, Atrás, «×», velo y 90dvh', async ({ page }, info) => {
  await abrir(page, info);
  const abrirBtn = page.getByRole('button', { name: 'Abrir Mi Escritorio' });
  const dialogo = page.getByRole('dialog', { name: 'Mi Escritorio' });
  const letrero = page.locator('.esc-escena__letrero');
  await expect(letrero).toBeVisible();

  // Con el teclado (Safari no enfoca un botón al tocarlo: con el dedo no hay foco que devolver)
  await abrirBtn.focus();
  await page.keyboard.press('Enter');
  await expect(dialogo).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-modal-abierto', '1');
  await expect(letrero).toBeHidden();
  // El foco entra en el diálogo (en su título)
  await expect(page.locator('.lt-modal__titulo')).toBeFocused();
  // Como mucho 90dvh, con el cuerpo que se desplaza y el pie a la vista
  const alto = await page.evaluate(() => ({
    caja: document.querySelector('.lt-modal').getBoundingClientRect().height,
    vista: window.innerHeight,
    desplaza: getComputedStyle(document.querySelector('.lt-modal__cuerpo')).overflowY,
    pie: document.querySelector('.lt-modal__pie').getBoundingClientRect().bottom <= window.innerHeight,
    dentro: (() => {
      const r = document.querySelector('.lt-modal').getBoundingClientRect();
      return r.left >= 12 - 0.5 && r.right + 6 <= window.innerWidth - 12 + 0.5;
    })(),
  }));
  expect(alto.dentro).toBe(true);
  expect(alto.caja).toBeLessThanOrEqual(alto.vista * 0.9 + 1);
  expect(alto.desplaza).toBe('auto');
  expect(alto.pie).toBe(true);
  // La cabecera: verde con el título claro, y la «×» de 44 px
  expect(await contraste(page, '.lt-modal__titulo', '.lt-modal__cabecera')).toBeGreaterThanOrEqual(4.5);
  const aspa = await page.getByRole('button', { name: 'Cerrar' }).boundingBox();
  // (mientras sube, la medida puede quedar en 43,99999)
  expect(aspa.width).toBeGreaterThanOrEqual(43.5);
  expect(aspa.height).toBeGreaterThanOrEqual(43.5);
  await shot(page, info, '5-dialogo');

  // El tabulador no sale del diálogo
  for (let i = 0; i < 14; i += 1) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('.lt-modal'))).toBe(true);
  }

  // Escape lo cierra y el foco vuelve al botón que lo abrió
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(page.locator('html')).not.toHaveAttribute('data-modal-abierto');
  await expect(letrero).toBeVisible();
  await expect(abrirBtn).toBeFocused();

  // Atrás del móvil lo cierra sin salir de la página
  await abrirBtn.click();
  await expect(dialogo).toBeVisible();
  await page.waitForTimeout(150);
  await page.goBack();
  await expect(dialogo).toBeHidden();
  expect(new globalThis.URL(page.url()).search).toBe('?piloto=ui');
  await expect(page.locator('.esc-rejilla')).toBeVisible();

  // La «×» y el velo, también
  await abrirBtn.click();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialogo).toBeHidden();
  await abrirBtn.click();
  await page.mouse.click(4, 4);
  await expect(dialogo).toBeHidden();

  // La nota: el pie con el botón, desactivado hasta escribir
  await page.getByRole('button', { name: 'Una nota con teclado' }).click();
  const nota = page.getByRole('dialog', { name: 'Una nota para tu vecina' });
  await expect(nota).toBeVisible();
  await expect(nota.getByRole('button', { name: 'Dejar la nota' })).toBeDisabled();
  await nota.locator('textarea').fill('Gracias por el café de ayer.');
  await expect(nota.getByRole('button', { name: 'Dejar la nota' })).toBeEnabled();
  await shot(page, info, '6-nota');
  await nota.getByRole('button', { name: 'Dejar la nota' }).click();
  await expect(nota).toBeHidden();
});

test('el aviso: arriba, se cierra solo y espera a que se cierre un diálogo', async ({ page }, info) => {
  await abrir(page, info);
  const aviso = page.locator('.lt-aviso');
  await page.getByRole('button', { name: 'Enseñar un aviso' }).click();
  await expect(aviso).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Don Celestino tiene un encargo nuevo para ti.');
  const caja = await aviso.boundingBox();
  expect(caja.y).toBeLessThan(80);
  await shot(page, info, '7-aviso');
  // No se lleva el foco
  expect(await page.evaluate(() => !!document.activeElement.closest('.lt-aviso'))).toBe(false);
  // Se cierra solo (4 s)
  await expect(aviso).toBeHidden({ timeout: 6000 });

  // Con un diálogo abierto, espera; al cerrarlo, sale
  await page.getByRole('button', { name: 'Aviso con un diálogo abierto' }).click();
  await expect(page.getByRole('dialog', { name: 'Mi Escritorio' })).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(aviso).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(aviso).toBeVisible();
  await expect(aviso).toBeHidden({ timeout: 6000 });
});

test('con movimiento reducido, el diálogo y el aviso aparecen sin moverse', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, info);
  await page.getByRole('button', { name: 'Abrir Mi Escritorio' }).click();
  expect(await page.locator('.lt-modal').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Enseñar un aviso' }).click();
  expect(await page.locator('.lt-aviso').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
});
