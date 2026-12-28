import { test, expect } from '@playwright/test';
import { createMockSupabase } from './mockSupabase';
import { ANA, SALA } from './v190-apoyo';
async function abrir(page) {
  const mock = createMockSupabase({ edificio_vecinos: [] });
  mock.db.profiles.push({ user_id: ANA.id, alias: 'Ana lectora', avatar_id: 'gato-lector', community_enabled: true });
  mock.db.edificio_vecinos.push({ user_id: ANA.id, edificio: 'edificio-1', puerta: '2B' });
  mock.db.pisos.push({ user_id: ANA.id, layout: SALA });
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  const datos = (local) => ({
    version: 6,
    settings: { onboardingDone: true },
    books: [
      {
        id: 'a',
        title: 'El faro de abril',
        author: 'Alba Lago',
        status: 'reading',
        pageCount: 330,
        currentPage: local ? 180 : 195,
        readingPlan: {
          unit: 'pages',
          day: '2026-12-23',
          start: 180,
          end: '2027-01-05',
          days: [true, false, true, false, true, true, true],
          ...(local ? { restDate: '2026-12-23' } : {}),
        },
      },
      {
        id: 'b',
        title: 'Las horas azules',
        author: 'Vera Ríos',
        status: 'reading',
        pageCount: 200,
        currentPage: 30,
        quotes: Array.from({ length: local ? 6 : 5 }, (_, i) => ({ id: 'c' + i, text: 'Contenido reservado ' + i })),
      },
    ],
    progress: { readingLog: [], pomodoros: [], claimed: {} },
  });
  mock.db.libraries.push({ user_id: ANA.id, data: datos(false), updated_at: '2026-12-23T10:00:00.000Z' });
  await page.addInitScript((data) => {
    localStorage.setItem('bookshelf:signs-hint-done', 'true');
    localStorage.setItem('bookshelf:v1', JSON.stringify(data));
  }, datos(true));
  await mock.attach(page, ANA);
  await page.goto('/?inicio=habitacion');
  await expect(page.locator('.plab-stage[data-ready]')).toBeVisible({ timeout: 30000 });
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  await click('Menú de accesos');
  await click('Ajustes');
  const pane = page.locator('.bn-pane');
  await expect(pane).toContainText('Hoy descansas');
  await expect(pane).toContainText('Meta cumplida');
  await expect(pane).not.toContainText('Contenido reservado');
  const photo = async (n) => {
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: 'qa-report/v1309-app/' + n + '-' + page.viewportSize().width + '.png' });
  };
  return { mock, photo, click, pane };
}
test('Comparar, aplazar, volver y restaurar la cuenta con copia verificada', async ({ page }) => {
  const { mock, photo, click, pane } = await abrir(page);
  await expect(pane.locator('.bn-bar i').first()).toHaveCSS('animation-name', 'bn-fill');
  await photo('comparar');
  await click('Decidir más tarde');
  await click('Comparar versiones');
  await click('Revisar las opciones ›');
  await expect(pane.locator('.bn-go')).toBeDisabled();
  await pane.locator('.bn-pick').first().click();
  await expect(pane.locator('.bn-result')).toHaveCSS('animation-name', 'bn-pick');
  await photo('local');
  await pane.locator('.bn-pick').last().click();
  await expect(pane.locator('.bn-warning')).toContainText('6 citas');
  await photo('cuenta');
  await click('Volver a comparar');
  expect(mock.db.libraries[0].data.books[0].currentPage).toBe(195);
  await click('Revisar las opciones ›');
  await expect(pane.locator('.bn-go')).toBeDisabled();
  await pane.locator('.bn-pick').last().click();
  await click('Usar la versión de mi cuenta');
  await expect(page.locator('.bn-ok img')).toHaveCSS('animation-name', 'bn-lua');
  await expect(page.getByText('Historial de copias (1)')).toBeAttached();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books[1].quotes.length)).toBe(5);
});
test('Versión local y movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { mock, click, pane } = await abrir(page);
  await expect(pane.locator('.bn-bar i').first()).toHaveCSS('animation-name', 'none');
  await click('Revisar las opciones ›');
  await pane.locator('.bn-pick').first().click();
  await expect(pane.locator('.bn-result')).toHaveCSS('animation-name', 'none');
  await click('Usar la versión local');
  await expect(page.locator('.bn-ok img')).toHaveCSS('animation-name', 'none');
  expect(mock.db.libraries[0].data.books[1].quotes).toHaveLength(6);
});
