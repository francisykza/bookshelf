import { test, expect } from '@playwright/test';
import { abrirCasa, ANA } from './v190-apoyo';
import { alEdificio } from './entrada';
test.use({ video: 'off' });
for (const tipo of ['carta', 'perfecta', 'plano'])
  test('Conserje ' + tipo, async ({ page }) => {
    test.setTimeout(110000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    const foto = (n) => page.screenshot({ path: 'qa-report/v1342-app/' + n + '-' + page.viewportSize().width + '.png' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((v) => {
      window.perfecta = v;
    }, tipo === 'perfecta');
    const mock = await abrirCasa(page, {
      init: () => {
        const key = (n) => {
          const d = new Date();
          d.setDate(d.getDate() + n);
          return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
        };
        const iso = new Date().toISOString(),
          hoy = key(0),
          pages = window.perfecta ? 300 : 135;
        const book = {
          id: 'uno',
          title: 'El faro de abril',
          author: 'Alba Lago',
          status: 'reading',
          pageCount: 300,
          currentPage: pages,
          quotes: ['a', 'b'].map((id) => ({ id, text: id, createdAt: iso })),
          readingPlan: { day: hoy, start: 135, end: key(10), days: Array(7).fill(true), unit: 'pages' },
        };
        if (window.perfecta) Object.assign(book, { status: 'read', review: 'Excelente', reviewedAt: iso, finishedAt: iso });
        const progress = { readingLog: [{ id: 's', bookId: 'uno', date: hoy, pages, from: 0, to: pages }], pomodoros: [{ at: iso }, { at: iso }] };
        localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 6, books: [book], progress, settings: { onboardingDone: true, currentBookId: 'uno' } }));
      },
    });
    const portal = await alEdificio(page);
    await portal.locator('.ed-limo').click({ timeout: 18000 });
    const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
    await hotel.getByRole('button', { name: 'Directorio' }).click({ timeout: 16000 });
    if (tipo === 'plano')
      await page.evaluate(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (t, ...a) {
          return /webgl/.test(t) ? null : get.call(this, t, ...a);
        };
      });
    await hotel
      .locator('.gh-dir')
      .getByRole('button', { name: /Vestíbulo/ })
      .click();
    if (tipo === 'plano') await hotel.getByRole('tab', { name: /Recepción/ }).click({ timeout: 20000 });
    else {
      await expect(hotel.locator('.rcp')).toHaveAttribute('data-ready', 'true', { timeout: 20000 });
      if (tipo === 'carta') await page.emulateMedia({ reducedMotion: 'no-preference' });
      await hotel
        .locator('.rcp-bar')
        .getByRole('button', { name: /Encargos/ })
        .click();
    }
    const c = hotel.locator('.c342');
    await expect(c).toBeVisible();
    await page.waitForTimeout(1700);
    await foto(tipo);
    if (tipo === 'carta') await expect(c.locator('summary')).toBeInViewport({ ratio: 0.98 });
    await expect(c.locator('[data-luz=true]')).toHaveCount(tipo === 'perfecta' ? 5 : 2);
    await expect(c.locator('.c342-caja')).toContainText('Libocoins');
    const saldo = () => mock.db.piso_cuentas?.[ANA.id]?.tickets ?? 0;
    const previo = saldo();
    await c.locator('.c342-pago button').click();
    await expect(c.locator('.c342-estado')).toContainText('Cobrado');
    expect(saldo()).toBe(previo + 12);
    if (tipo === 'carta') {
      await expect(c.locator('article')).toContainText('135/150');
      await expect(c.locator('article')).toContainText('Ana lectora');
      await c.locator('.c342-ir').click();
      await expect(page.locator('#gh-lect-title')).toBeAttached({ timeout: 17000 });
    } else {
      await c.locator('summary').click();
      await page.waitForTimeout(500);
      await foto('lista-' + tipo);
      await expect(c.locator('.gh-task')).toHaveCount(5);
      await expect(c.locator('ul')).toContainText('Cobrado');
      if (tipo === 'perfecta') {
        for (let i = 0; i < 4; i++) {
          await c.locator('ul .c342-oro').first().click();
          await expect(c.locator('ul .c342-oro')).toHaveCount(3 - i);
        }
        expect(saldo()).toBe(previo + 60);
        await page.clock.setFixedTime(
          new Date(
            await page.evaluate(() => {
              const d = new Date();
              d.setDate(d.getDate() + 7);
              return d.getTime();
            }),
          ),
        );
        await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        await expect(c.locator('[data-luz=true]')).toHaveCount(0);
        await expect(c.locator('.c342-oro')).toHaveCount(0);
      }
    }
    expect(errores).toEqual([]);
  });
