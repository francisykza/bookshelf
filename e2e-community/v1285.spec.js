import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { abrirCasa } from './v190-apoyo';
test('Exportar las notas seleccionadas', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(9000);
  await abrirCasa(page, {
    init: () => {
      const books = [
        [
          'El faro de abril',
          'Alba Lago',
          [
            ['«El faro no encendía la noche. Le enseñaba al barco dónde terminaba el miedo.»', 'pink', 42],
            ['Volver al primer capítulo. Ahora entiendo por qué Clara dejaba la luz de la cocina encendida.', 'yellow', 86],
            ['«En la mesa quedaban dos tazas. Una para el café y otra para las cosas que aún no sabíamos decir.»', 'blue', 121],
          ],
        ],
        ['La isla de las cartas', 'Alba Lago', [['Comparar la primera carta con la del farero. ¿Es la misma letra?', 'yellow', 17]]],
        [
          'Anotación extensa',
          'Mar Sol',
          [['Comienzo. ' + 'Paseaba por el muelle cuando los barcos regresaban al puerto. '.repeat(87) + 'Último renglón.', 'pink', 1]],
        ],
      ].map(([title, author, notes], i) => ({
        id: String(i),
        title,
        author,
        cover: '',
        pageCount: 248,
        status: 'read',
        quotes: notes.map(([text, color, page], j) => ({ id: 'nota' + i + j, text, color, page, createdAt: '2026-04-' + (17 - i * 3 - j) + 'T12:00:00Z' })),
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          books,
          settings: { onboardingDone: true, quoteMeanings: { blue: { label: 'Para recordar' } } },
          progress: { readingLog: [], pomodoros: [], claimed: {} },
        }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Mi diario']) await page.getByRole('button', { name, exact: true }).first().click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    document.documentElement.dataset.uiTheme = 'noche';
    window.anim = [];
    document.addEventListener('animationstart', (e) => window.anim.push(e.animationName));
  });
  await page.getByRole('tab', { name: 'Notas y citas' }).click();
  const dir = 'qa-report/v1285-final/',
    w = page.viewportSize().width;
  const photo = async (n) => {
    await page.waitForTimeout(650);
    await page.screenshot({ path: dir + n + '-' + w + '.png' });
  };
  const notes = page.locator('.pcd-cuaderno'),
    d = page.locator('dialog.nx'),
    open = notes.getByRole('button', { name: 'Exportar', exact: true });
  await expect(open).toBeEnabled();
  await photo('acceso');
  await open.click();
  const scope = d.getByLabel('Selección de notas');
  await scope.selectOption('libro-0');
  await photo('exportar');
  expect(
    await d.evaluate((x) => x.querySelector('.previewLink').getBoundingClientRect().bottom <= x.querySelector('footer').getBoundingClientRect().top + 1),
  ).toBe(true);
  expect(await d.evaluate((x) => x.querySelector('.nx-ribbon').getBoundingClientRect().left > x.getBoundingClientRect().left + x.clientWidth * 0.72)).toBe(
    true,
  );
  await d.locator('.previewLink').click();
  await expect(d.locator('.entry')).toHaveCount(3);
  await expect(d).toContainText('Para recordar');
  await photo('vista');
  expect(await d.evaluate((x) => x.scrollWidth <= x.clientWidth)).toBe(true);
  const pdf = async (name) => {
    if (w === 390) await page.pdf({ path: dir + name + '.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });
  };
  await pdf('Cuaderno');
  await page.keyboard.press('Escape');
  await expect(scope).toBeVisible();
  await scope.selectOption('todo');
  await d.locator('.previewLink').click();
  await d.getByLabel('Siguiente').click();
  await expect(d).toContainText('La isla de las cartas');
  await d.locator('.back').click();
  await scope.selectOption('libro-2');
  await pdf('Extensa');
  await d.getByLabel('Cerrar exportación').click();
  await notes.getByRole('radio', { name: /Idea/ }).click();
  await notes.getByRole('searchbox').fill('capitulo');
  await expect(notes.locator('.pcd-entrada')).toHaveCount(1);
  await open.click();
  await expect(scope).toHaveValue('filtro');
  await expect(d.locator('.entry')).toContainText('capítulo');
  for (const c of await d.getByRole('checkbox').all()) await c.uncheck();
  await expect(page.locator('.nx-print')).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(page.locator('.nx-print article')).toHaveCount(1);
  await expect(page.locator('.nx-print')).not.toContainText('Idea');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(page.locator('.nx-print')).toHaveCount(0);
  await pdf('Filtrada');
  for (const ext of ['md', 'txt']) {
    await d.getByRole('button', { name: ext === 'md' ? 'Markdown' : 'Texto', exact: true }).click();
    const pending = page.waitForEvent('download');
    await d.locator('.primary').click();
    const file = await pending;
    const data = fs.readFileSync(await file.path(), 'utf8');
    expect(data).toContain('capítulo');
    expect(data).not.toMatch(/carta|tazas|Idea|Pág|2026|nota01/);
    if (w === 390) await file.saveAs(dir + 'Filtrada.' + ext);
  }
  expect(await page.evaluate(() => window.anim)).toEqual(expect.arrayContaining(['nx-open', 'nx-lift', 'nx-drop']));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    window.anim = [];
  });
  await d.getByRole('button', { name: 'PDF', exact: true }).click();
  await d.getByLabel('Categoría').check();
  await d.locator('.previewLink').click();
  await page.waitForTimeout(350);
  expect(await page.evaluate(() => window.anim.filter((x) => x.startsWith('nx-')))).toEqual([]);
  await page.goBack();
  await expect(scope).toBeVisible();
  await page.goBack();
  await expect(d).toHaveCount(0);
  await expect(notes.getByRole('searchbox')).toHaveValue('capitulo');
  await notes.getByRole('searchbox').fill('zzzzzz');
  await expect(open).toBeDisabled();
});
