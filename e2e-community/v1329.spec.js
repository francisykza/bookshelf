import { test, expect } from '@playwright/test';
import { inicio } from './v1325-apoyo';
test.use({ video: 'off' });
const leer = (page) =>
  page.evaluate(() => {
    const d = window.__pisoLab().debug();
    return {
      vista: d.windows[0].vista,
      hora: d.hora,
      visible: d.exterior.inView,
      paso: d.exterior.pasos[0],
      reloj: d.exterior.waterRunning,
      capas: d.exterior.layers,
      memoria: d.memory,
    };
  });
const foto = (page, n) => page.screenshot({ path: 'qa-report/v1330-app/' + n + '-' + page.viewportSize().width + '.png' });
async function menu(page) {
  await page.locator('.plab-menu .plab-tool').first().tap();
  const box = page.locator('.rincon322 .cajon');
  await box.getByText('Luz', { exact: true }).tap();
  await expect(box.getByRole('combobox', { name: 'Vistas' })).toBeVisible();
  return box;
}
async function seleccionar(page, vista) {
  const box = await menu(page);
  await box.getByRole('combobox', { name: 'Vistas' }).selectOption(vista);
  await expect(box).toBeHidden();
  await expect.poll(async () => (await leer(page)).vista).toBe(vista || 'hotel');
}
test('Las tres vistas y sus doce luces desde el sillón', async ({ page }) => {
  test.setTimeout(150000);
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await inicio(page);
  expect((await leer(page)).vista).toBe('hotel');
  // Aislar el reposo del monte cuando no hay animaciones estacionales.
  const panel = await menu(page);
  await panel.getByRole('combobox', { name: 'Estación' }).selectOption('sin');
  await expect(panel).toBeHidden();
  let memoria;
  for (const vista of ['mar', 'hotel', 'monte']) {
    await seleccionar(page, vista);
    for (const [hora, label] of [
      ['alba', 'Amanecer'],
      ['dia', 'Día'],
      ['tarde', 'Atardecer'],
      ['noche', 'Noche'],
    ]) {
      const box = await menu(page);
      if (vista === 'mar' && hora === 'dia') {
        await page.waitForTimeout(350);
        await foto(page, 'menu');
      }
      await box.getByText(label, { exact: true }).tap();
      await expect(box).toBeHidden();
      await expect.poll(async () => (await leer(page)).hora).toBe(hora);
      if (vista === 'monte' && hora !== 'dia') {
        await expect.poll(async () => (await leer(page)).paso).toBe(3);
        expect((await leer(page)).reloj).toBe(false);
      } else await page.waitForTimeout(1120);
      expect(await leer(page)).toMatchObject({ vista, hora, visible: true, capas: 4 });
      await foto(page, vista + '-' + hora);
      if (page.viewportSize().width === 390) {
        await page.screenshot({ path: 'qa-report/v1330-app/ventana-' + vista + '-' + hora + '.png', clip: { x: 14, y: 210, width: 185, height: 216 } });
      }
      if (hora === 'noche') {
        const actual = (await leer(page)).memoria;
        if (memoria) expect(actual).toEqual(memoria);
        memoria = actual;
      }
    }
  }
  await seleccionar(page, '');
  expect(errores).toEqual([]);
});
test('Movimiento, giro, reposo, menú y movimiento reducido', async ({ page }) => {
  await inicio(page);
  for (const vista of ['hotel', 'mar']) {
    if (vista === 'mar') await seleccionar(page, vista);
    const paso = (await leer(page)).paso;
    await expect.poll(async () => (await leer(page)).paso).toBeGreaterThan(paso);
    await page.evaluate(() => window.__pisoLab().lookTo(Math.PI));
    expect((await leer(page)).visible).toBe(false);
    const oculto = await leer(page);
    await page.waitForTimeout(1050);
    expect((await leer(page)).paso).toBe(oculto.paso);
    await page.evaluate(() => window.__pisoLab().lookTo(0));
    await expect.poll(async () => (await leer(page)).paso).toBeGreaterThan(oculto.paso);
  }
  await menu(page);
  await expect.poll(async () => (await leer(page)).reloj).toBe(false);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await leer(page)).reloj).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seleccionar(page, 'monte');
  expect(await leer(page)).toMatchObject({ reloj: false, paso: 3 });
  await seleccionar(page, 'mar');
  const quieto = await leer(page);
  await page.waitForTimeout(960);
  expect((await leer(page)).paso).toBe(quieto.paso);
});
