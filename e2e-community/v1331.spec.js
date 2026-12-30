import { test, expect } from '@playwright/test';
import { inicio } from './v1325-apoyo';
test.use({ video: 'off' });
const leer = (page) =>
  page.evaluate(() => {
    const d = window.__pisoLab().debug();
    return {
      hora: d.hora,
      vista: d.windows[0].vista,
      clima: d.exterior.clima,
      paso: d.exterior.pulsos[0],
      capas: d.exterior.lluvia[0],
      reloj: d.exterior.waterRunning,
      memoria: d.memory,
    };
  });
async function menu(page) {
  await page.locator('.plab-menu .plab-tool').first().tap();
  const box = page.locator('.rincon322 .cajon');
  await box.getByText('Luz', { exact: true }).tap();
  await expect(box.getByRole('radio', { name: 'Lluvia' })).toBeVisible();
  return box;
}
async function elegir(page, label) {
  const box = await menu(page);
  await box.getByRole('radio', { name: label }).tap();
  await expect(box).toBeHidden();
  await expect.poll(() => leer(page)).toMatchObject({ clima: label.toLowerCase(), capas: label === 'Lluvia' ? 2 : 0 });
}
test('Clima, hora y vista independientes en las 36 combinaciones', async ({ page }) => {
  test.setTimeout(115000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => {
    if (/Shader Error|GL_INVALID|WebGLProgram:|shader failed/i.test(m.text())) errores.push(m.text());
  });
  await inicio(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const w = page.viewportSize().width;
  const foto = async (nombre, clip) => page.screenshot({ path: 'qa-report/v1331-app/' + nombre + '-' + w + '.png', clip });
  expect((await leer(page)).clima).toBe('despejado');
  for (const clima of ['despejado', 'nublado', 'lluvia']) {
    if (clima !== 'despejado') await elegir(page, clima === 'nublado' ? 'Nublado' : 'Lluvia');
    for (const vista of ['mar', 'monte', 'hotel']) {
      await page.evaluate((v) => window.__pisoLab().setVista(v), vista);
      for (const hora of ['alba', 'dia', 'noche', 'tarde']) {
        await page.evaluate((h) => window.__pisoLab().setHora(h), hora);
        await page.waitForTimeout(230);
        expect(await leer(page)).toMatchObject({ clima, vista, hora, reloj: false, capas: clima === 'lluvia' ? 2 : 0 });
        const nombre = [clima, vista, hora].join('-');
        await foto(nombre);
        if (w === 390) await foto('ventana-' + nombre, { x: 14, y: 210, width: 185, height: 216 });
      }
    }
  }
  const box = await menu(page);
  await page.waitForTimeout(350);
  await foto('menu');
  expect(await box.evaluate((b) => b.scrollHeight - b.clientHeight)).toBeLessThanOrEqual(1);
  await expect(box.getByRole('radio', { name: 'Lluvia' })).toBeChecked();
  await box.getByText('Noche', { exact: true }).tap();
  await expect.poll(() => leer(page)).toMatchObject({ hora: 'noche', clima: 'lluvia' });
  expect(errores).toEqual([]);
});
test('Lluvia, giro, reposo, movimiento reducido y liberación de texturas', async ({ page }) => {
  await inicio(page);
  await elegir(page, 'Lluvia');
  await expect.poll(async () => (await leer(page)).paso).toBeGreaterThan(4);
  await page.evaluate(() => window.__pisoLab().lookTo(Math.PI));
  const p = (await leer(page)).paso;
  await page.waitForTimeout(630);
  expect((await leer(page)).paso).toBe(p);
  await page.evaluate(() => window.__pisoLab().lookTo(0));
  await expect.poll(async () => (await leer(page)).paso).toBeGreaterThan(p);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(async () => (await leer(page)).reloj).toBe(false);
  const fin = (await leer(page)).paso;
  await page.waitForTimeout(460);
  expect((await leer(page)).paso).toBe(fin);
  await elegir(page, 'Despejado');
  await page.waitForTimeout(350);
  const memoria = (await leer(page)).memoria;
  await elegir(page, 'Lluvia');
  await elegir(page, 'Nublado');
  await elegir(page, 'Despejado');
  await page.waitForTimeout(350);
  expect((await leer(page)).memoria).toEqual(memoria);
});
