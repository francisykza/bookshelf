import { test, expect } from '@playwright/test';
import { inicio } from './v1325-apoyo';
test.use({ video: 'off' });
const leer = (page) =>
  page.evaluate(() => {
    const d = window.__pisoLab().debug(),
      e = d.exterior;
    return {
      estacion: e.estacion,
      fase: e.fases[0],
      jardin: e.jardines,
      cinta: e.cinta,
      hora: d.hora,
      vista: d.windows[0].vista,
      clima: e.clima,
      reloj: e.waterRunning,
      memoria: d.memory,
    };
  });
async function menu(page) {
  await page.locator('.plab-menu .plab-tool').first().tap();
  const box = page.locator('.rincon322 .cajon');
  await box.getByText('Luz', { exact: true }).tap();
  return box.getByRole('combobox', { name: 'Estación' });
}
async function elegir(page, valor) {
  const campo = await menu(page);
  await campo.selectOption(valor);
  await expect(campo).toBeHidden();
  if (valor !== 'auto')
    await expect.poll(() => leer(page)).toMatchObject({ estacion: valor === 'sin' ? '' : valor, cinta: valor !== 'sin', jardin: valor === 'sin' ? 0 : 1 });
}
test('Estaciones en la ventana, libro y metas en las 144 combinaciones', async ({ page }) => {
  test.setTimeout(155000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => {
    if (/Shader Error|GL_INVALID|WebGLProgram:|shader failed/i.test(m.text())) errores.push(m.text());
  });
  await inicio(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const w = page.viewportSize().width;
  const foto = async (n, clip) => page.screenshot({ path: 'qa-report/v1332-app/' + n + '-' + w + '.png', clip });
  await expect.poll(() => leer(page)).toMatchObject({ cinta: true, jardin: 1 });
  const selector = await menu(page);
  await expect(selector).toHaveValue('auto');
  await page.waitForTimeout(380);
  await foto('menu');
  await selector.selectOption('sin');
  await expect(selector).toBeHidden();
  await page.waitForTimeout(360);
  // Las paredes guardan una textura por franja. Comparar después de cargar las cuatro.
  for (const hora of ['dia', 'alba', 'noche', 'tarde']) {
    await page.evaluate((h) => window.__pisoLab().setHora(h), hora);
    await page.waitForTimeout(280);
  }
  const base = (await leer(page)).memoria;
  for (const estacion of ['primavera', 'verano', 'otono', 'invierno']) {
    await elegir(page, estacion);
    for (const vista of ['hotel', 'monte', 'mar']) {
      await page.evaluate((v) => window.__pisoLab().setVista(v), vista);
      for (const clima of ['despejado', 'nublado', 'lluvia']) {
        await page.evaluate((v) => window.__pisoLab().setClima(v), clima);
        for (const hora of ['dia', 'alba', 'tarde', 'noche']) {
          await page.evaluate((h) => window.__pisoLab().setHora(h), hora);
          await page.waitForTimeout(110);
          expect(await leer(page)).toMatchObject({ estacion, hora, vista, clima, cinta: true, jardin: 1, reloj: false });
          if (vista === 'hotel' && clima === 'despejado' && hora === 'dia') {
            await foto(estacion);
            if (w === 390) await foto('libro-' + estacion, { x: 0, y: 545, width: 185, height: 128 });
            if (w === 390) await foto('ventana-' + estacion, { x: 14, y: 210, width: 185, height: 216 });
          }
          if (clima === 'lluvia' && vista === 'monte' && hora === 'tarde') await foto('lluvia-' + estacion);
        }
      }
    }
  }
  await page.evaluate(async () => {
    const a = window.__pisoLab();
    await a.setVista('');
    await a.setClima('despejado');
    a.setHora('tarde');
  });
  await elegir(page, 'sin');
  await page.waitForTimeout(400);
  expect((await leer(page)).memoria).toEqual(base);
  await elegir(page, 'auto');
  const mark = page.locator('.marca325');
  await expect(mark).toContainText('48,3');
  await mark.tap();
  await expect(page.locator('.metas325 .fila')).toHaveCount(3);
  expect(errores).toEqual([]);
});
test('Calendario de Libo, giro y pausa de las cuatro animaciones', async ({ page }) => {
  test.setTimeout(65000);
  await inicio(page);
  for (const [mes, estacion] of [
    [3, 'primavera'],
    [6, 'verano'],
    [9, 'otono'],
    [11, 'invierno'],
  ]) {
    const ms = await page.evaluate((m) => new Date(2026, m, 15, 12).getTime(), mes);
    await page.clock.setFixedTime(new Date(ms));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect.poll(() => leer(page)).toMatchObject({ estacion });
    const f = (await leer(page)).fase;
    await expect.poll(async () => (await leer(page)).fase).not.toBe(f);
  }
  await page.evaluate(() => window.__pisoLab().lookTo(Math.PI));
  const p = (await leer(page)).fase;
  await page.waitForTimeout(1050);
  expect((await leer(page)).fase).toBe(p);
  await page.evaluate(() => window.__pisoLab().lookTo(0));
  await expect.poll(async () => (await leer(page)).fase).not.toBe(p);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => leer(page)).toMatchObject({ reloj: false });
});
