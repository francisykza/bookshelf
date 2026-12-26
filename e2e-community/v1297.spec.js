import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Estimación por libro, sin alterar el plan ni el progreso', async ({ page }) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9000);
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [
        { id: 'a', title: 'El faro de abril', author: 'Alba Lago', pageCount: 330, currentPage: 180, trackBy: 'pages' },
        { id: 'b', title: 'Las horas azules', author: 'Vera Ríos', trackBy: 'percent', currentPercent: 54.5 },
        { id: 'c', title: 'Los mapas', pageCount: 220, currentPage: 25 },
      ].map((b) => ({ ...b, status: 'reading' }));
      const readingLog = books.flatMap((b) =>
        Array.from({ length: b.id === 'c' ? 1 : 4 }, (_, i) => ({
          id: b.id + i,
          bookId: b.id,
          date: '2026-12-' + (18 + i),
          minutes: 30,
          kind: 'read',
          unit: b.trackBy,
          pages: b.id === 'b' ? 0 : 15,
          delta: b.id === 'b' ? (i % 2 ? 4.6 : 4.5) : 15,
        })),
      );
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 8, settings: { onboardingDone: true }, books, progress: { readingLog } }));
    },
  });
  const d = page.locator('.plan-lector');
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const photo = async (name) => {
    await page.waitForTimeout(850);
    await page.screenshot({ path: 'qa-report/v1297-tiempo/app-' + name + '-' + page.viewportSize().width + '.png' });
    expect(await d.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  };
  const enter = async (id) => {
    await page
      .locator('[data-book="' + id + '"]')
      .first()
      .click();
    await page.locator('.pl-entry').click();
    await click('¿Cuánto me queda?');
  };
  const leave = async () => {
    await click('Volver a mi plan');
    await click('Cerrar plan');
    await page.locator('.lit-ficha').getByRole('button', { name: 'Volver' }).click();
  };
  for (const name of ['Menú de accesos', 'Mi biblioteca']) await click(name);
  await enter('a');
  if (await d.locator('.dark .pl-theme').count()) await click('Ver de día');
  await expect(d.locator('.tl-hands')).toHaveCSS('animation-name', 'tlClock');
  await expect(d.locator('.tl-row strong')).toHaveCSS('animation-name', 'tlRise');
  await expect(d.locator('.tl-track b')).toHaveCSS('transition-duration', '0.5s');
  await expect(d.locator('.tl-hero')).toContainText('5 h');
  await expect(d.locator('.tl-row strong')).toContainText('190');
  await photo('dia');
  await click('30 min');
  await click('Ver de noche');
  await expect(d.locator('.tl-row strong')).toContainText('195');
  await photo('noche');
  await page.keyboard.press('Escape');
  await click('7 días');
  const end = await d.locator('input').inputValue();
  await click('¿Cuánto me queda?');
  await click('45 min');
  await click('Volver a mi plan');
  await expect(d.locator('input')).toHaveValue(end);
  await click('¿Cuánto me queda?');
  await leave();
  await enter('b');
  await click('10 min');
  await expect(d.locator('.tl-row strong')).toContainText('56');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(d.locator('.tl-hands')).toHaveCSS('animation-name', 'none');
  await expect(d.locator('.tl-row strong')).toHaveCSS('animation-name', 'none');
  await expect(d.locator('.tl-track b')).toHaveCSS('transition-duration', '0s');
  await photo('ebook');
  await leave();
  await enter('c');
  await expect(d).toContainText('al menos dos sesiones');
  await photo('inicio');
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')));
  expect(state.progress.readingLog.length).toBe(9);
  expect(state.books.find((b) => b.id === 'a').currentPage).toBe(180);
  expect(state.books.some((b) => b.readingPlan)).toBe(false);
});
