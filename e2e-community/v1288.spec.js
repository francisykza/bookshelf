import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
for (const digital of [false, true])
  test('Historial de la ficha · ' + (digital ? 'porcentaje y relectura' : 'páginas, borrado y deshacer'), async ({ page }) => {
    test.setTimeout(80000);
    page.setDefaultTimeout(8500);
    if (digital) await page.addInitScript(() => localStorage.setItem('prueba-pct', '1'));
    await abrirCasa(page, {
      init: () => {
        const pct = localStorage.getItem('prueba-pct') === '1';
        const book = {
          id: 'a',
          title: 'El faro de abril',
          author: 'Alba Lago',
          status: 'reading',
          quotes: [],
          ...(pct
            ? {
                trackBy: 'percent',
                currentPercent: 36.5,
                startedAt: '2026-12-20T08:00:00Z',
                pastReads: [{ startedAt: '2026-12-01', finishedAt: '2026-12-19' }],
              }
            : { pageCount: 248, currentPage: 90, trackBy: 'pages' }),
        };
        const readingLog = (
          pct
            ? [
                [17, 0, 20, 35],
                [19, 20, 100, 41],
                [22, 0, 36.5, 32],
              ]
            : [
                [17, 0, 24, 35],
                [19, 24, 50, 41],
                [21, 50, 68, 25],
                [22, 68, 90, 32],
              ]
        ).map(([d, from, to, minutes], i) => ({
          id: 's' + i,
          date: '2026-12-' + d,
          bookId: 'a',
          mode: pct ? 'percent' : 'added',
          kind: 'read',
          from,
          to,
          total: pct ? null : 248,
          delta: to - from,
          pages: pct ? 0 : to - from,
          unit: pct ? 'percent' : 'pages',
          active: true,
          source: 'form',
          minutes,
        }));
        localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, books: [book], settings: { onboardingDone: true }, progress: { readingLog } }));
      },
    });
    const photo = async (name) => {
      await page.waitForTimeout(620);
      await page.screenshot({ path: 'qa-report/v1288-final/' + name + '-' + page.viewportSize().width + '.png' });
    };
    for (const name of ['Menú de accesos', 'Mi biblioteca']) await page.getByRole('button', { name, exact: true }).first().click();
    await page.locator('.lit-libro').first().click();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => {
      window.movimientos = [];
      document.addEventListener('animationstart', (e) => window.movimientos.push(e.animationName));
      document.addEventListener('transitionrun', (e) => {
        if (e.target.matches('.hs .track i')) window.movimientos.push(e.propertyName);
      });
    });
    for (const name of ['Diario', 'Historial']) await page.getByText(name, { exact: true }).filter({ visible: true }).first().click();
    const entries = page.locator('.hs article button'),
      input = page.locator('#hs-num'),
      click = (name) => page.locator('.hs-dialog').getByRole('button', { name, exact: true }).click();
    const datos = () =>
      page.evaluate(() => {
        const s = JSON.parse(localStorage.getItem('bookshelf:v1'));
        return [s.books[0].currentPage, s.books[0].currentPercent, s.progress.readingLog.map((e) => e.to)];
      });
    const undo = () => page.locator('.hs-notice button').click();
    await expect(entries).toHaveCount(digital ? 3 : 4);
    if (digital) {
      await entries.first().click();
      await input.fill('101');
      await expect(page.locator('.hs-dialog .primary')).toBeDisabled();
      await input.fill('42,5');
      await photo('porcentaje');
      await click('Guardar cambios');
      expect((await datos())[1]).toBe(42.5);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await entries.nth(1).click();
      await input.fill('95');
      await expect(page.locator('#hs-preview')).toContainText('se mantiene');
      await photo('anterior');
      await expect(page.locator('.hs-dialog')).toHaveCSS('animation-name', 'none');
      await expect(page.locator('.hs .track i')).toHaveCSS('transition-duration', '0s');
      await click('Guardar cambios');
      expect((await datos()).slice(1)).toEqual([42.5, [20, 95, 42.5]]);
      await undo();
      expect((await datos())[2]).toEqual([20, 100, 42.5]);
      return;
    }
    await photo('historial');
    await entries.first().click();
    await input.fill('27');
    await photo('editar');
    await click('Guardar cambios');
    await photo('guardado');
    expect(await page.evaluate(() => window.movimientos)).toEqual(expect.arrayContaining(['hs-entrada', 'hs-sube', 'width']));
    expect((await datos())[0]).toBe(95);
    await undo();
    expect((await datos())[0]).toBe(90);
    await entries.nth(1).click();
    await input.fill('45');
    await expect(page.locator('.hs-dialog .primary')).toBeDisabled();
    await input.fill('15');
    await expect(page.locator('#hs-preview')).toContainText('pasarás');
    await click('Guardar cambios');
    expect((await datos())[2]).toEqual([24, 50, 65, 90]);
    await undo();
    for (const volver of [true, false]) {
      await entries.first().click();
      await click('Eliminar sesión');
      if (volver) {
        await photo('eliminar');
        await page.locator('.choice').last().click();
      }
      await click('Eliminar');
      expect((await datos())[0]).toBe(volver ? 68 : 90);
      await undo();
      await expect(entries).toHaveCount(4);
    }
    await entries.first().click();
    await input.fill('27');
    await page.evaluate(() => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'bookshelf:v1' && v.includes('"currentPage":95')) throw new Error('simulado');
        return orig.call(this, k, v);
      };
    });
    await click('Guardar cambios');
    await expect(page.locator('.hs-dialog [role=alert]')).toBeVisible();
    await expect(input).toHaveValue('27');
    expect((await datos())[0]).toBe(90);
  });
