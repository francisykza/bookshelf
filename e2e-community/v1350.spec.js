import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Rumbo al puerto desde una lectura antigua', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(9000);
  await abrirCasa(page, {
    init: () => {
      if (sessionStorage.getItem('ce-start')) return;
      sessionStorage.setItem('ce-start', '1');
      const books = ['El faro de abril', 'Jardín de invierno', 'Las horas azules', 'Violetas de sal', 'La plaza del sol', 'El último verano', 'Pendiente'].map(
        (title, i) => ({
          title,
          author: ['Alba Lago', 'Clara Sol', 'Vera Ríos', 'Luna Vidal', 'Inés Mar', 'Leo Alba', 'Ana Sol'][i],
          id: 'b' + i,
          status: i === 6 ? 'want' : 'read',
          pageCount: 240,
          currentPage: i === 6 ? 0 : 240,
          finishedAt: i === 6 ? null : '2026-0' + (i + 1) + '-12',
        }),
      );
      Object.assign(books[0], {
        rating: 4,
        startedAt: '2026-01-01',
        pageCount: 330,
        currentPage: 330,
        quotes: [
          { id: 'uno', page: 218, text: 'El faro se encendía cada tarde, incluso cuando nadie esperaba volver a casa.' },
          { id: 'dos', page: 72, text: 'De todas las cosas que dejó en el puerto, solo echaba de menos el olor a pan.' },
        ],
      });
      const constellation = {
        slots: ['b0', 'b1', 'b2', 'b3', null, null],
        notes: { b0: 'Lo terminé en el tren de vuelta a casa. Por primera vez en meses, me pasé de parada por seguir leyendo.' },
      };
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          settings: { onboardingDone: true, constellation },
          books,
          progress: {
            readingLog: Array.from({ length: 12 }, (_, i) => ({
              id: 's' + i,
              bookId: 'b0',
              minutes: 32,
              pages: 20,
              date: '2026-01-' + String(i + 1).padStart(2, '0'),
            })),
          },
        }),
      );
    },
  });
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  for (const n of ['Menú de accesos', 'Ordenador', 'Mi diario']) await click(n);
  const entry = page.locator('.pcd-estrellas');
  await entry.click();
  await click('Abrir ficha');
  await page.getByText('Diario', { exact: true }).filter({ visible: true }).first().click();
  await page.getByText('✦ Mi última página', { exact: true }).click();
  const dialog = page.locator('dialog.ultima301');
  await expect(dialog).toContainText('6 h 24 min');
  await click('Otra cita');
  const abrir = () => dialog.getByRole('button', { name: /Rumbo al puerto/ }).click();
  const foto = async (nombre) => page.screenshot({ path: 'qa-report/v1350-app/' + nombre + '-' + page.viewportSize().width + '.png' });
  const historial = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).progress.readingLog);
  const antes = await historial();
  await abrir();
  const iniciar = dialog.getByRole('button', { name: 'Zarpar' });
  await expect(iniciar).toBeEnabled({ timeout: 20000 });
  await expect(dialog.locator('canvas')).toBeVisible();
  await page.waitForTimeout(500);

  await expect(iniciar).toBeInViewport({ ratio: 1 });
  expect(await dialog.locator('canvas').evaluate((el) => el.clientWidth)).toBeGreaterThan(300);
  await foto('inicio');
  await iniciar.click();
  await page.waitForTimeout(1410);
  await foto('zarpar');
  await expect(dialog.getByText('En el puerto')).toBeVisible();
  await foto('puerto');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await click('Revivir');
  await expect(dialog.getByText('En el puerto')).toBeVisible({ timeout: 1200 });
  await dialog.getByRole('button', { name: 'Volver' }).click();
  await expect(dialog).toContainText('Pág. 72');
  await expect(dialog).toContainText('6 h 24 min');
  expect(await historial()).toEqual(antes);
  await abrir();
  await expect(iniciar).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(dialog.locator('.up-puerto')).toBeVisible();
});
