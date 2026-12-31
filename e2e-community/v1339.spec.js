import { SALA } from './v190-apoyo';
import { expect, test } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';
import { ANA } from './sobreShop';
test.use({ video: 'off' });
for (const tipo of ['barco', 'ventana', 'abierto', 'reducido', 'plano', 'saltar']) {
  test(tipo + ' · vuelta a casa', async ({ page }) => {
    test.setTimeout(80000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    const mock = createMockSupabase({ edificio_vecinos: [] });
    mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
    if (tipo === 'ventana') mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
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
    if (tipo === 'reducido') await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const portal = await alEdificio(page);
    const piso = portal.getByRole('button', { name: /Entrar en tu piso/ });
    await expect(piso).toHaveAttribute('aria-description', tipo === 'abierto' ? /Libro abierto/ : /Barquito dorado/, { timeout: 16000 });
    const shot = (n) => page.screenshot({ path: 'qa-report/v1339-app/' + n + '-' + page.viewportSize().width + '.png' });
    await page.waitForTimeout(1400);
    if (tipo === 'barco') await shot('fachada');
    await piso.click();
    const foco = page.locator('.ed-facade[data-vuelta]');
    if (tipo !== 'reducido') await expect(foco).toHaveAttribute('data-vuelta', tipo === 'abierto' ? 'normal' : 'barco');
    if (tipo === 'saltar') await page.touchscreen.tap(155, 352);
    if (tipo === 'barco' || tipo === 'plano' || tipo === 'abierto') {
      await page.waitForTimeout(tipo === 'abierto' ? 460 : 940);
      await shot('ventana-' + tipo);
    }
    await expect(portal).toBeHidden({ timeout: 12000 });
    const vuelo = page.locator('.vuelo339');
    if (tipo === 'barco' || tipo === 'ventana') {
      await expect(vuelo).toBeAttached({ timeout: 13000 });
      await page.waitForTimeout(580);
      await shot('vuelo-' + tipo);
      await page.waitForTimeout(525);
      await shot('llegada-' + tipo);
      await expect(vuelo).toHaveCount(0);
      await alEdificio(page);
      await piso.click();
      await expect(foco).toHaveAttribute('data-vuelta', 'normal');
      await expect(portal).toBeHidden({ timeout: 12000 });
    }
    if (tipo !== 'plano') await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 18000 });
    await page.waitForTimeout(810);
    await expect(vuelo).toHaveCount(0);
    expect(errores).toEqual([]);
  });
}
