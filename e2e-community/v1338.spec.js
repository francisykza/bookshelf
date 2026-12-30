import { expect, test } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';
import { ANA } from './sobreShop';
test.use({ video: 'off' });
for (const tipo of ['barco', 'abierto', 'cerrado', 'plano', 'animado']) {
  test(tipo + ' · balcón privado', async ({ page }) => {
    test.setTimeout(80000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    const mock = createMockSupabase({ edificio_vecinos: [] });
    mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
    await mock.attach(page, ANA);
    await page.addInitScript((tipo) => {
      const hoy = new Date();
      const fecha = () => [hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, '0'), String(hoy.getDate()).padStart(2, '0')].join('-');
      const day = fecha();
      hoy.setDate(hoy.getDate() + 1);
      const currentPage = tipo === 'cerrado' ? 0 : tipo === 'abierto' ? 10 : 55;
      const books = [
        {
          id: 'uno',
          title: 'El faro',
          author: 'Ana',
          pageCount: 100,
          currentPage,
          status: 'reading',
          quotes: [],
          readingPlan: { day, start: 0, end: fecha(), days: Array(7).fill(true), unit: 'pages' },
        },
      ];
      const readingLog = currentPage
        ? [
            {
              id: 'registro',
              bookId: 'uno',
              date: day,
              at: new Date().toISOString(),
              pages: currentPage,
              from: 0,
              to: currentPage,
              delta: currentPage,
              unit: 'pages',
              active: true,
            },
          ]
        : [];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 6, books, progress: { readingLog }, settings: { onboardingDone: true, currentBookId: 'uno' } }),
      );
      localStorage.setItem('bookshelf:signs-hint-done', 'true');
      localStorage.setItem('libotown:estacion', 'primavera');
      sessionStorage.setItem('libotown:horaSesion', tipo === 'cerrado' ? 'dia' : tipo === 'abierto' ? 'tarde' : 'noche');
      sessionStorage.setItem('libotown:climaSesion', tipo === 'abierto' ? 'lluvia' : 'despejado');
      if (tipo === 'plano') {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
          return /webgl/.test(tipo) ? null : get.call(this, tipo, ...args);
        };
      }
    }, tipo);
    if (tipo !== 'animado') await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const portal = await alEdificio(page);
    const piso = portal.getByRole('button', { name: /Entrar en tu piso/ });
    await expect(piso).toHaveAttribute('aria-description', tipo === 'cerrado' ? /Libro cerrado/ : tipo === 'abierto' ? /Libro abierto/ : /Barquito dorado/, {
      timeout: 15000,
    });
    await expect(portal.locator('.ed-facade [aria-description]')).toHaveCount(1);
    const captura = async (n) => {
      const path = 'qa-report/v1338-app/' + n + '-' + page.viewportSize().width + '.png';
      await page.screenshot({ path });
    };
    if (tipo === 'animado') {
      await page.waitForTimeout(1620);
      await captura('apertura');
      await page.waitForTimeout(2500);
    } else await page.waitForTimeout(420);
    await captura(tipo);
    await piso.screenshot({ path: 'qa-report/v1338-app/detalle-' + tipo + '-' + page.viewportSize().width + '.png' });
    if (tipo === 'barco') {
      const manana = await page.evaluate(() => new Date().setHours(24, 5, 0, 0));
      await page.clock.setFixedTime(new Date(manana));
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await expect(piso).toHaveAttribute('aria-description', /Libro cerrado/);
    }
    await piso.click();
    await expect(portal).toBeHidden({ timeout: 14000 });
    expect(errores).toEqual([]);
  });
}
