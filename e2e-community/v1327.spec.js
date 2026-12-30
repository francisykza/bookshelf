import { abrirCasa } from './v190-apoyo';
import { test, expect } from '@playwright/test';
import { inicio } from './v1325-apoyo';
test.use({ video: 'off' });
test('Luz de la ventana, lámpara y sombras con y sin movimiento', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/Shader Error|VALIDATE_STATUS|GL_INVALID|WebGLProgram:|shader failed/i.test(m.text())) errors.push(m.text());
  });
  await inicio(page);
  const info = () =>
    page.evaluate(() => {
      const d = window.__pisoLab().debug();
      return { hora: d.hora, activa: d.transicionLuz, memoria: d.memory, dibujos: d.exterior.renders };
    });
  const cambiar = (h) =>
    page.evaluate((h) => {
      const a = window.__pisoLab();
      a.setHora(h);
      return a.debug().transicionLuz;
    }, h);
  const foto = async (h) => {
    await expect.poll(async () => (await info()).activa).toBe(false);
    await page.waitForTimeout(440);
    await page.screenshot({ path: 'qa-report/v1327-app/' + h + '-' + page.viewportSize().width + '.png' });
  };
  await expect(page.locator('.marca325')).toBeVisible();
  for (const h of ['dia', 'tarde', 'noche']) {
    expect(await cambiar(h)).toBe(true);
    await foto(h);
    expect((await info()).hora).toBe(h);
    await expect(page.locator('.marca325')).toBeVisible();
  }
  const antes = await info();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const h of ['dia', 'noche', 'dia', 'tarde', 'noche']) {
    expect(await cambiar(h)).toBe(false);
    await page.waitForTimeout(200);
  }
  const fin = await info();
  expect(fin.memoria).toEqual(antes.memoria);
  await page.waitForTimeout(650);
  expect((await info()).dibujos).toEqual(fin.dibujos);
  expect(errors).toEqual([]);
});
test('La luz se adapta al cambiar la lámpara de sitio y al quitar los focos y ventanas', async ({ page }) => {
  const errores = [];
  page.on('console', (m) => {
    if (/Shader Error|VALIDATE_STATUS|GL_INVALID|WebGLProgram:|shader failed/i.test(m.text())) errores.push(m.text());
  });
  const mock = await abrirCasa(page);
  const piso = mock.db.pisos[0];
  piso.layout = structuredClone(piso.layout);
  const lampara = piso.layout.items.find((i) => i.id === 'lampara-pie');
  lampara.x = 2;
  lampara.y = 1;
  for (const variante of ['movida', 'sin-luz']) {
    if (variante === 'sin-luz') piso.layout.items = piso.layout.items.filter((i) => i.id !== 'lampara-pie' && i.id !== 'ventana');
    await page.reload();
    await page.locator('.plab-stage[data-ready]').waitFor({ timeout: 30000 });
    await page.locator('.plab-menu .plab-tool').first().tap();
    const box = page.locator('.rincon322 .cajon');
    await box.getByText('Luz', { exact: true }).click();
    await box.getByText('Noche', { exact: true }).click();
    await expect(box).toBeHidden();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const d = window.__pisoLab().debug();
          return d.hora === 'noche' && !d.transicionLuz;
        }),
      )
      .toBe(true);
    const ventanas = await page.evaluate(() => window.__pisoLab().debug().exterior.windows);
    expect(ventanas).toBe(variante === 'movida' ? 1 : 0);
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'qa-report/v1327-app/' + variante + '-' + page.viewportSize().width + '.png' });
  }
  expect(errores).toEqual([]);
});
