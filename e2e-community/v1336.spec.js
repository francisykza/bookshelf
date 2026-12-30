import { inicio } from './v1325-apoyo';
import { expect, test } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';
import { ANA } from './sobreShop';
test.use({ video: 'off' });
for (const tipo of ['combinaciones', 'viaje', 'plano']) {
  test(tipo + ' · un mismo cielo', async ({ page }) => {
    test.setTimeout(110000);
    const errores = [];
    page.on('pageerror', (e) => errores.push(e.message));
    page.on('console', (m) => {
      if (/Shader Error|GL_INVALID|WebGLProgram:|shader failed/i.test(m.text())) errores.push(m.text());
    });
    const mock = createMockSupabase({ edificio_vecinos: [] });
    mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
    await mock.attach(page, ANA);
    await page.addInitScript((tipo) => {
      localStorage.setItem('bookshelf:signs-hint-done', 'true');
      sessionStorage.setItem('libotown:horaSesion', 'tarde');
      sessionStorage.setItem('libotown:climaSesion', 'lluvia');
      if (tipo === 'plano') {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
          return /webgl/.test(tipo) ? null : get.call(this, tipo, ...args);
        };
      }
    }, tipo);
    if (tipo !== 'viaje') await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const portal = await alEdificio(page);
    const shot = (n) => page.screenshot({ path: 'qa-report/v1336-app/' + n + '-' + page.viewportSize().width + '.png' });
    async function probar(host, n) {
      const overlay = host.locator('.lluvia336').last();
      await expect(overlay).toHaveAttribute('data-clima', 'lluvia', { timeout: 20000 });
      await expect(overlay).toHaveAttribute('data-hora', 'tarde');
      if (tipo !== 'combinaciones') {
        await shot(tipo + '-' + n);
        return;
      }
      await expect(host.locator('.calle-canvas').last()).toBeVisible();
      const fotos = new Set();
      for (const hora of ['alba', 'dia', 'noche', 'tarde'])
        for (const clima of ['despejado', 'nublado', 'lluvia']) {
          await page.evaluate(
            async ([h, c]) => {
              const a = await import('/src/features/edificio/ambiente.js');
              a.setHora(h);
              a.setClima(c);
            },
            [hora, clima],
          );
          await expect(overlay).toHaveAttribute('data-hora', hora);
          await expect(overlay).toHaveAttribute('data-clima', clima);
          await page.waitForTimeout(170);
          fotos.add((await shot(n + '-' + hora + '-' + clima)).toString('base64'));
        }
      expect(fotos.size).toBe(12);
    }
    await probar(portal, 'edificio');
    await portal.locator('.ed-limo').click({ timeout: 18000 });
    const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
    if (tipo === 'viaje') {
      await expect(hotel.locator('.gh-ride canvas').first()).toHaveAttribute('data-clima', 'lluvia', { timeout: 20000 });
      await page.waitForTimeout(770);
      await shot('viaje-tarde-lluvia');
    }
    await probar(hotel, 'hotel');
    if (tipo === 'combinaciones')
      expect(
        await page.evaluate(async () => {
          const a = await import('/src/features/edificio/ambiente.js');
          const { renderRide } = await import('/src/features/edificio/hotel/ride.js');
          const r = renderRide('primavera');
          const fotos = new Set();
          for (const h of a.horas)
            for (const c of a.climas) {
              a.setHora(h);
              a.setClima(c);
              r.pintar(0.48);
              fotos.add(r.canvas.toDataURL());
            }
          return fotos.size;
        }),
      ).toBe(12);
    expect(errores).toEqual([]);
  });
}

test('Tu rincón conserva el clima y la hora manual al recargar', async ({ page }) => {
  test.setTimeout(80000);
  await inicio(page);
  for (const label of ['Amanecer', 'Lluvia']) {
    await page.locator('.plab-menu .plab-tool').first().tap();
    const box = page.locator('.rincon322 .cajon');
    await box.getByText('Luz', { exact: true }).tap();
    await box.getByText(label, { exact: true }).tap();
    await expect(box).toBeHidden();
  }
  await page.reload();
  await expect
    .poll(() => page.evaluate(async () => (await import('/src/features/edificio/ambiente.js')).ambiente()))
    .toMatchObject({ hora: 'alba', clima: 'lluvia', modo: 'alba' });
});
