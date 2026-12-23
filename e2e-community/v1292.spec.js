import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';

test('Reto anual, relecturas, meta y animaciones', async ({ page }) => {
  test.setTimeout(90000);
  page.setDefaultTimeout(9500);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const titles = [
        'El faro de abril',
        'Pájaros de sal',
        'La casa del olivo',
        'El cielo de cobre',
        'Un verano en el sur',
        'El mapa del viento',
        'Un jardín en Lisboa',
        'Bajo los naranjos',
        'Marea de agosto',
        'La calle del reloj',
        'El ruido de las hojas',
        'Cartas a Inés',
        'El hilo de luz',
        'El café del puerto',
        'Las horas azules',
        'La brújula de papel',
        'Jardín de invierno',
      ];
      const books = titles.map((title, i) => ({
        title,
        author: ['Alba Lago', 'Mar Vera', 'Elena Ruiz', 'Lucas Mar', 'Iris Alba', 'Clara Sol'][i % 6],
        id: 'b' + i,
        status: 'read',
        pageCount: 320,
        currentPage: 320,
        rating: i % 2 ? 4.5 : 5,
        finishedAt: i === 0 ? '2026-11-03' : i === 16 ? '2026-12-18' : new Date(Date.UTC(2026, 0, i * 21)).toISOString().slice(0, 10),
        pastReads: i === 0 ? [{ finishedAt: '2026-01-09' }] : [],
      }));
      const readingLog = books.map((b, i) => ({
        id: 's' + i,
        bookId: b.id,
        date: b.finishedAt,
        unit: 'pages',
        mode: 'page',
        active: true,
        kind: 'read',
        pages: i ? 310 : 312,
        delta: i ? 310 : 312,
        from: 0,
        to: i ? 310 : 312,
        total: 320,
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 6, books, progress: { readingLog, pomodoros: [], claimed: {} }, settings: { onboardingDone: true, yearGoal: 24 } }),
      );
    },
  });
  const btn = (name) => page.getByRole('button', { name, exact: true }).first();
  const click = (name) => btn(name).click();
  for (const name of ['Menú de accesos', 'Ordenador', 'Estadísticas', 'Volver al escritorio']) await click(name);
  await page.getByRole('tab', { name: 'Progreso', exact: true }).click();
  await click('Reto anual');
  const app = page.locator('.reto-anual'),
    summary = app.locator('.ra-summary'),
    detail = app.locator('.ra-detail'),
    spines = app.locator('.ra-shelf button');
  const photo = async (n) => {
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'qa-report/v1292-reto/app-' + n + '-' + page.viewportSize().width + '.png' });
    expect(await app.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  await expect(spines).toHaveCount(18);
  if (await btn('Ver de día').count()) await click('Ver de día');
  await photo('dia');
  await expect(summary).toContainText('75 %');
  await expect(app.locator('.ra-gap')).toHaveCount(6);
  await expect(detail).toContainText('Jardín de invierno');
  await expect(app.locator('.ra-track div')).toHaveCSS('animation-name', 'raFill');
  await expect(detail).toHaveCSS('animation-name', 'raOpen');
  await expect(app.locator('.ra-spine').first()).toHaveCSS('transition-property', 'transform');
  await click('Ver de noche');
  await app.getByRole('button', { name: /El faro de abril, relectura 1/ }).click();
  await expect(detail).toContainText('Relectura 1');
  await expect(detail).toContainText('El faro de abril');
  await photo('noche');
  const input = page.locator('#meta-lecturas');
  const edit = () => click('Editar meta');
  await edit();
  await input.fill('20');
  await photo('meta');
  await expect(page.locator('#meta-previa')).toContainText('90 %');
  await click('Cancelar');
  await expect(summary).toContainText('de 24');
  await edit();
  await input.fill('36');
  await page.keyboard.press('Escape');
  await expect(input).toHaveCount(0);
  await expect(summary).toContainText('de 24');
  await edit();
  for (const n of ['0', '366', '', '2.5', '1e2']) {
    await input.fill(n);
    await expect(btn('Guardar meta')).toBeDisabled();
  }
  await input.fill('17');
  await click('Sumar una');
  await click('Guardar meta');
  await expect(summary).toContainText('Meta alcanzada');
  await photo('logrado');
  await edit();
  await click('Restar una');
  await input.press('Enter');
  await expect(summary).toContainText('de 17');
  await expect(spines).toHaveCount(18);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await edit();
  await input.fill('365');
  await click('Guardar meta');
  await expect(app.locator('.ra-track div')).toHaveCSS('animation-name', 'none');
  await expect(detail).toHaveCSS('animation-name', 'none');
  await expect(app.locator('.ra-spine').first()).toHaveCSS('transition-duration', '0s');
  await click('Estante siguiente');
  await expect(app.locator('.ra-gap')).toHaveCount(24);
  await click('Estante anterior');
  await expect(spines).toHaveCount(18);
  await expect(page.locator('.pc-finished li')).toHaveCount(18);
  await click('Volver al escritorio');
  await click('Reto anual');
  await expect(summary).toContainText('de 365');
  await expect(spines).toHaveCount(18);
});

test('Primer año sin lecturas, meta vacía y cierre seguro', async ({ page }) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9500);
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 6, books: [], progress: { readingLog: [], pomodoros: [], claimed: {} }, settings: { onboardingDone: true, yearGoal: 1 } }),
      ),
  });
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  for (const name of ['Menú de accesos', 'Ordenador', 'Estadísticas', 'Volver al escritorio']) await click(name);
  await page.getByRole('tab', { name: 'Progreso', exact: true }).click();
  await click('Reto anual');
  const app = page.locator('.reto-anual');
  await expect(app.locator('.ra-gap')).toHaveCount(1);
  await expect(app.locator('.ra-percent')).toHaveText('0 %');
  await expect(app.locator('.ra-hint')).toContainText('próximas lecturas');
  await click('Editar meta');
  await page.locator('#meta-lecturas').fill('');
  await click('Cerrar sin guardar');
  await expect(app.locator('.ra-summary')).toContainText('de 1');
});
