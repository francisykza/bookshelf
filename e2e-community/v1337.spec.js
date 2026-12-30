import { expect, test } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { alEdificio } from './entrada';
import { ANA } from './sobreShop';
test.use({ video: 'off' });
for (const tipo of ['otono', 'plano', 'primavera', 'verano', 'invierno', 'sin']) {
  test(tipo + ' · lectora del muelle', async ({ page }) => {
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
      localStorage.setItem('libotown:estacion', tipo === 'plano' ? 'otono' : tipo);
      if (tipo === 'plano') {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (tipo, ...args) {
          return /webgl/.test(tipo) ? null : get.call(this, tipo, ...args);
        };
      }
    }, tipo);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const portal = await alEdificio(page);
    const shot = (n) => page.screenshot({ path: 'qa-report/v1337-app/' + n + '-' + page.viewportSize().width + '.png' });
    async function luz(h, c) {
      await page.evaluate(
        async ([h, c]) => {
          const a = await import('/src/features/edificio/ambiente.js');
          a.setHora(h);
          a.setClima(c);
        },
        [h, c],
      );
      await page.waitForTimeout(330);
    }
    await expect(portal.locator('.lluvia336')).toBeVisible({ timeout: 15000 });
    await luz('dia', 'despejado');
    await shot(tipo + '-banco');
    await luz('tarde', 'lluvia');
    await shot(tipo + '-paseo');
    if (tipo !== 'plano') {
      const placas = portal.locator('.ed-calle .ed-placa--nombre');
      await expect(placas).toHaveCount(2);
      for (const placa of await placas.all()) {
        expect(
          await placa.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return el.closest('button').contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
          }),
        ).toBe(true);
      }
    }
    await luz('noche', 'despejado');
    await portal.locator('.ed-limo').click({ timeout: 18000 });
    const hotel = page.getByRole('dialog', { name: 'El Gran Hotel del Puerto' });
    await expect(hotel.locator('.lluvia336')).toHaveAttribute('data-hora', 'noche', { timeout: 20000 });
    await page.waitForTimeout(430);
    await shot(tipo + '-cinta');
    await hotel.getByRole('button', { name: 'Directorio' }).click();
    await expect(hotel.getByRole('dialog', { name: 'Directorio' })).toBeVisible({ timeout: 12000 });
    expect(errores).toEqual([]);
  });
}
test('Rutinas, poses y movimiento reducido', async ({ page }) => {
  await page.goto('/');
  const resultado = await page.evaluate(async () => {
    const { rutina, lectora, vecina } = await import('/src/features/edificio/lectora337.js');
    const { horas, climas, setHora, setClima } = await import('/src/features/edificio/ambiente.js');
    const activos = [];
    for (const hora of horas) for (const clima of climas) activos.push([false, true].map((hotel) => rutina(hotel, { hora, clima })).filter(Boolean));
    const cambios = [];
    for (const [accion, hora, clima] of [
      ['banco', 'dia', 'despejado'],
      ['paseo', 'dia', 'lluvia'],
      ['cinta', 'noche', 'lluvia'],
    ]) {
      setHora(hora);
      setClima(clima);
      const atuendos = new Set();
      for (const e of ['primavera', 'verano', 'otono', 'invierno', 'sin']) {
        const v = vecina(e, accion === 'cinta');
        const a = v(0, true).canvas.toDataURL();
        atuendos.add(a);
        if (a !== v(2, true).canvas.toDataURL()) throw Error('Pose inestable');
        const sprite = lectora(e);
        const fases = new Set();
        for (const s of [2.4, 2.95, 3.3, 3.62, 4]) {
          sprite.pintar(accion, s);
          fases.add(sprite.canvas.toDataURL());
        }
        cambios.push(fases.size);
      }
      if (atuendos.size !== 5) throw Error('Vestuario');
    }
    return { activos, cambios };
  });
  expect(resultado.activos).toEqual([
    ...Array(3)
      .fill([['banco'], ['banco'], ['paseo']])
      .flat(),
    ['cinta'],
    ['cinta'],
    ['cinta'],
  ]);
  expect(Math.min(...resultado.cambios)).toBeGreaterThanOrEqual(3);
});
