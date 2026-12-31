import { test, expect } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { SALA, ANA } from './v190-apoyo';
test.use({ video: 'off' });
for (const tipo of ['carta', 'grupo', 'plano'])
  test('Lúa y recepción ' + tipo, async ({ page }) => {
    test.setTimeout(95000);
    page.setDefaultTimeout(11000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    const foto = (n) => page.screenshot({ path: 'qa-report/v1343-app/' + n + '-' + page.viewportSize().width + '.png' });
    await page.clock.setFixedTime(new Date('2026-12-30T20:00:00Z'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(
      ({ uid, tipo }) => {
        localStorage.setItem('bookshelf:correo:' + uid, '2026-11');
        window.grupo = tipo === 'grupo';
      },
      { uid: ANA.id, tipo },
    );
    const mock = createMockSupabase({
      edificio_vecinos: [{ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' }],
      piso_cuentas: { [ANA.id]: { tickets: 30, inicio_elegido: true } },
      piso_inventario: { [ANA.id]: {} },
    });
    mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
    mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
    await mock.attach(page, ANA);
    await page.addInitScript(() => {
      const iso = new Date().toISOString();
      const book = {
        id: 'uno',
        title: 'El faro de abril',
        author: 'Alba Lago',
        status: 'reading',
        pageCount: 300,
        currentPage: 165,
        quotes: ['a', 'b'].map((id) => ({ id, text: id, createdAt: iso })),
      };
      const progress = { readingLog: [], pomodoros: window.grupo ? [{ at: iso }, { at: iso }] : [] };
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 6, books: [book], progress, settings: { onboardingDone: true, currentBookId: 'uno' } }));
      localStorage.setItem('bookshelf:signs-hint-done', 'true');
    });
    await page.goto('/?inicio=habitacion');
    await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
    await page.waitForTimeout(1400);
    await foto('barra');
    const { width, height } = page.viewportSize();
    const barra = page.locator('.plab-controls');
    await expect(barra.locator('.plab-primary__pct')).toContainText('55 %');
    await expect(barra.locator('.plab-tools svg[data-icono]')).toHaveCount(3);
    await page.screenshot({ path: 'qa-report/v1343-app/menu-' + width + '.png', clip: { x: 0, y: height - 114, width, height: 114 } });
    await page.evaluate(() => {
      window.animaciones = [];
      document.addEventListener('animationstart', (e) => window.animaciones.push(e.animationName));
    });
    const lua = page.locator('.lua-aviso');
    if (tipo === 'carta') await page.emulateMedia({ reducedMotion: 'no-preference' });
    await lua.click();
    const d = page.locator('.carta343');
    const total = tipo === 'grupo' ? 24 : 12;
    await expect(d).toContainText(total + ' Libocoins');
    await expect(d).toContainText('Ana lectora');
    await page.waitForTimeout(960);
    await foto(tipo);
    const efectos = await page.evaluate(() => window.animaciones);
    for (const efecto of ['desplegar343', 'sellar343']) expect(efectos.includes(efecto)).toBe(tipo === 'carta');
    await d.getByText('Más tarde').click();
    await expect(lua).toHaveCount(0);
    await page.getByLabel('Menú de accesos').click();
    await page.getByRole('button', { name: /^Correo del barrio/ }).click();
    await page.locator('.lua-bandeja .escribir').filter({ hasText: 'Gran Hotel' }).click();
    await expect(d).toBeVisible();
    if (tipo === 'plano')
      await page.evaluate(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (t, ...a) {
          return /webgl/.test(t) ? null : get.call(this, t, ...a);
        };
      });
    await d.getByText('Ir a recepción').click();
    const c = page.locator('.c342');
    await expect(c).toBeVisible({ timeout: 22000 });
    await page.waitForTimeout(1500);
    await foto('destino-' + tipo);
    expect(await page.evaluate(() => window.animaciones.includes('puerto343'))).toBe(tipo === 'carta');
    const saldo = () => mock.db.piso_cuentas?.[ANA.id]?.tickets ?? 0;
    const antes = saldo();
    await c.locator('.c342-pago button').click();
    await expect(c.locator('.c342-estado')).toContainText('Cobrado');
    expect(saldo()).toBe(antes + 12);
    await page.getByRole('button', { name: 'A tu piso', exact: true }).click();
    if (tipo === 'plano') {
      await page.getByRole('button', { name: /Correo del barrio/ }).click({ timeout: 18000 });
      await expect(page.locator('.lua-bandeja')).toBeVisible();
      await expect(page.locator('.lua-bandeja')).not.toContainText('Gran Hotel');
    } else {
      await expect(page.locator('.plab-primary')).toBeVisible({ timeout: 18000 });
      await page.getByLabel('Menú de accesos').click();
      await page.getByRole('button', { name: /^Correo del barrio/ }).click();
      await expect(page.locator('.lua-bandeja')).toBeVisible();
      if (tipo === 'grupo') await expect(page.locator('.lua-bandeja')).toContainText('12 Libocoins');
      else await expect(page.locator('.lua-bandeja')).not.toContainText('Gran Hotel');
    }

    await expect(lua).toHaveCount(0);
    expect(errores).toEqual([]);
  });
