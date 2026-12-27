import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Mi última página desde el diario', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(9000);
  await abrirCasa(page, {
    init: () => {
      if (sessionStorage.getItem('ce-start')) return;
      sessionStorage.setItem('ce-start', '1');
      const books = [
        'El faro de abril',
        'Jardín de invierno',
        'Las horas azules',
        'Violetas de sal',
        'La plaza del sol',
        'El último verano',
        'Pendiente',
      ].map((title, i) => ({
        title,
        author: ['Alba Lago', 'Clara Sol', 'Vera Ríos', 'Luna Vidal', 'Inés Mar', 'Leo Alba', 'Ana Sol'][i],
        id: 'b' + i,
        status: i === 6 ? 'want' : 'read',
        pageCount: 240,
        currentPage: i === 6 ? 0 : 240,
        finishedAt: i === 6 ? null : '2026-0' + (i + 1) + '-12',
      }));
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
  const entry = page.locator('.pcd-estrellas'),
    main = page.locator('dialog.ce-main');
  await entry.click();
  await click('Abrir ficha');
  await page.getByText('Diario', { exact: true }).filter({ visible: true }).first().click();
  await page.getByText('✦ Mi última página', { exact: true }).click();
  const dialog = page.locator('dialog.ultima301');
  await expect(dialog).toContainText('6 h 24 min');
  const snap301 = async (n) => {
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'qa-report/v1301-ultima/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  };
  if (await dialog.locator('.up-night').count()) await click('Ver de día');
  await snap301('dia');
  await expect(dialog.locator('i')).toHaveCSS('animation-name', 'up-line');
  await click('Otra cita');
  await expect(dialog).toContainText('Pág. 72');
  await click('Ver de noche');
  await snap301('noche');
  await dialog.getByRole('button', { name: /Ver mi estrella/ }).click();
  await expect(main).toContainText('El faro de abril');
  await click('Cerrar constelación');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(dialog.locator('i')).toHaveCSS('animation-name', 'none');
  await click('Mis próximas lecturas');
  await expect(page.locator('dialog.proximas')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await dialog.locator('.up-star').click();
  await click('Abrir ficha');
  await expect(dialog).toHaveCount(0);
  await page.getByText('✦ Mi última página', { exact: true }).click();
  await click('Cerrar última página');
  await expect(page.locator('.lit-ficha')).toBeVisible();
});
