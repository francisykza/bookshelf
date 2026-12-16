import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Postal del mes', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [
        ['El faro de abril', 'Alba Lago', 'A veces volver a casa es reconocer una luz en la distancia.', 'pink', 82],
        ['Luna de sal', 'Luz Valle', 'Buscar la receta que la abuela dejó entre las páginas del atlas.', 'yellow', 116],
        ['El olivo', 'Clara Ríos', 'El verano se marchó en el último tren de la tarde.', 'pink', 65],
      ].map(([title, author, text, color, num], i) => ({
        id: String(i),
        title,
        author,
        quotes: [{ id: 'q' + i, text, color, page: num, createdAt: '2026-12-' + (15 - i) + 'T12:00:00Z' }],
        pageCount: 240,
        currentPage: 140,
        trackBy: 'pages',
        cover: '',
        status: 'read',
        finishedAt: '2026-12-' + (11 + i) + 'T10:00:00Z',
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          books,
          settings: { onboardingDone: true },
          progress: {
            monthNotes: { '2026-12': { favorites: ['0', '1', '2'], quote: 'Este mes volví al mar sin salir de casa.' } },
            readingLog: [1, 2, 4, 7, 9, 10, 11, 14, 15, 2, 7, 9, 10, 15].map((i, j) => ({
              date: '2026-12-' + String(i).padStart(2, '0'),
              id: 'r' + j,
              bookId: String(j % 3),
              pages: [32, 20, 15, 38, 64, 39, 41, 25, 36, 55, 20, 35, 41, 12][j],
              unit: 'pages',
              kind: 'read',
              active: true,
            })),
            pomodoros: [],
            claimed: {},
          },
        }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Calendario'])
    await page.getByRole('button', { name, exact: true }).first().click({ timeout: 8000 });
  const cal = page.locator('.port-cal');
  await expect(cal).toBeVisible();
  await cal.locator('.port-cal__mes').click();
  const mes = page.locator('.mb');
  await expect(mes.locator('.mb-podio li')).toHaveCount(3);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    document.documentElement.dataset.uiTheme = 'dia';
    window.efectos = [];
    document.addEventListener('animationstart', (e) => window.efectos.push(e.animationName));
  });
  await mes.locator('.mb__guardar').click();
  const d = page.getByRole('dialog', { name: 'Vista previa del resumen' }),
    img = d.locator('.rx__vista img').first();
  const lista = async () => {
    await expect(d).toHaveAttribute('data-estado', 'ready', { timeout: 20000 });
    await img.evaluate((n) => n.decode());
  };
  const dir = 'qa-report/v1268-postal/';
  const guardar = async (h) => {
    await lista();
    await page.waitForTimeout(900);
    await page.screenshot({ path: dir + 'vista-' + h + '-' + page.viewportSize().width + '.png' });
    const descarga = page.waitForEvent('download');
    await d.getByRole('button', { name: 'Guardar imagen' }).click();
    const archivo = await descarga;
    const ruta = dir + h + '-' + page.viewportSize().width + '.png';
    await archivo.saveAs(ruta);
    const png = (await import('node:fs')).readFileSync(ruta);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
    const hash = await img.evaluate(async (n) =>
      Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await (await fetch(n.src)).arrayBuffer()))),
    );
    expect(hash).toEqual(Array.from((await import('node:crypto')).createHash('sha256').update(png).digest()));
    return hash;
  };
  await expect(d.getByRole('button', { name: 'Día' })).toHaveAttribute('aria-pressed', 'true');
  const dia = await guardar('dia');
  await d.getByRole('button', { name: 'Noche' }).click();
  const noche = await guardar('noche');
  expect(noche).not.toEqual(dia);
  expect(await page.evaluate(() => window.efectos)).toEqual(expect.arrayContaining(['postal-revelar', 'postal-luz', 'postal-sello']));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => (window.efectos = []));
  await d.getByLabel('Incluir mi recuerdo').uncheck();
  await lista();
  await d.getByLabel('Incluir mis favoritos').uncheck();
  const privado = await guardar('sin-favoritos');
  expect(privado).not.toEqual(noche);
  await d.getByRole('button', { name: 'Día' }).click();
  await lista();
  expect(await page.evaluate(() => window.efectos.filter((x) => x.startsWith('postal-')))).toEqual([]);
  await d.getByRole('button', { name: 'Cerrar la vista previa' }).click();
  await expect(mes.locator('.mb__frase')).toContainText('volví al mar');
});
