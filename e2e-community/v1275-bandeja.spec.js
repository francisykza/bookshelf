import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('La bandeja reúne el correo y respeta las cartas selladas', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(12000);
  await page.clock.setFixedTime(new Date('2026-12-20T12:00:00Z'));
  await abrirCasa(page, {
    init: () => {
      const books = [0, 1, 2, 3, 4].map((i) => ({
        id: String(i),
        title: 'Cuaderno ' + i,
        status: 'read',
        finishedAt: '2026-' + (i < 3 ? '11' : '10') + '-12T12:00:00Z',
        cover: '',
        author: 'Alba',
      }));
      const futureLetters = [
        { id: 'uno', fecha: '2026-06-20', entrega: '2026-12-20', libro: 'Circe', texto: 'Mi recuerdo del verano' },
        { id: 'dos', fecha: '2026-08-12', entrega: '2027-02-12', libro: 'Mar', texto: 'La carta secreta' },
        { id: 'tres', fecha: '2026-04-15', entrega: '2026-10-15', leida: true, libro: 'Emma', texto: 'Recuerdo de abril' },
      ];
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          books,
          settings: { onboardingDone: true },
          progress: { futureLetters, readingLog: [], pomodoros: [], claimed: {}, monthNotes: { '2026-10': { cartaFavorita: true } } },
        }),
      );
    },
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    window.efectos = [];
    document.addEventListener('animationstart', (e) => window.efectos.push(e.animationName));
  });
  const d = page.getByRole('dialog', { name: 'Bandeja del correo' });
  const click = (t) => page.getByText(t, { exact: true }).click();
  const foto = async (n) => {
    await page.waitForTimeout(900);
    expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: 'qa-report/v1275-bandeja/' + n + '-' + page.viewportSize().width + '.png' });
  };
  await page.getByLabel('Menú de accesos').click();
  await expect(page.getByRole('button', { name: /^(Cartas de Libo|Una carta al futuro)$/ })).toHaveCount(0);
  await page.getByRole('button', { name: /^Correo del barrio/ }).click();
  await expect(d.getByText('2 cartas sin leer')).toBeVisible();
  await foto('bandeja');
  await click('De Libo');
  await foto('libo');
  await click('Mis cartas');
  await expect(d.locator('.sellada button')).toBeDisabled();
  await expect(page.getByText('La carta secreta')).toHaveCount(0);
  await foto('personales');
  await click('Tu carta de junio');
  await page.getByLabel('Cerrar carta').click();
  await expect(d.getByText('2 cartas sin leer')).toBeVisible();
  await click('Tu carta de junio');
  await click('Abrir mi carta');
  await expect(page.getByText('Mi recuerdo del verano')).toBeVisible();
  await click('Volver al correo');
  await expect(d.getByText('1 carta sin leer')).toBeVisible();
  await page.waitForTimeout(750);
  expect(await page.evaluate(() => window.efectos)).toEqual(
    expect.arrayContaining(['libo-correspondencia', 'correo-papeles', 'correo-lacre', 'correo-archivar']),
  );
  await click('Tu carta de junio');
  await expect(page.getByText('Mi recuerdo del verano')).toBeVisible();
  await page.goBack();
  await expect(d.locator('nav [aria-pressed=true]')).toHaveText('Mis cartas');
  await click('Bandeja');
  await click('Noviembre');
  await d.locator('.back').click();
  await expect(d.locator('header b')).toHaveText('Todo leído');
  await foto('leidas');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await click('De Libo');
  expect(await d.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await d.getByLabel('Volver al piso').click();
  await expect(page.locator('.lua-aviso')).toHaveCount(0);
});
