import { test, expect } from '@playwright/test';
import { abrirCasa } from './v190-apoyo';
test('Pasaporte en Hoy, trayectoria, seis sellos y vuelta al diario', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(12500);
  await page.clock.setFixedTime(new Date('2026-12-20T12:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const solicitudes = [];
  page.on('request', (r) => { if (r.url().includes('/pasaportes_lectores')) solicitudes.push(r.url()); });
  const mock = await abrirCasa(page, {
    init: () => {
      const books = Array.from({ length: 18 }, (_, i) => ({
        id: String(i),
        title: i === 0 ? 'Emma' : i === 17 ? 'Circe' : 'Cuaderno ' + i,
        author: 'Alba Lago',
        cover: '',
        status: 'read',
        finishedAt: i === 17 ? '2026-12-16' : new Date(Date.UTC(2026, 0, 18 + 17 * i)).toISOString().slice(0, 10),
        quotes: i === 1 ? [{ id: 'q', text: 'Mi primera cita', createdAt: '2026-02-04', color: 'pink' }] : [],
      }));
      books.push({ id: 'c', title: 'El faro de abril', author: 'Alba Lago', status: 'reading', cover: '', trackBy: 'pages', pageCount: 310, currentPage: 70 });
      const readingLog = Array.from({ length: 86 }, (_, i) => ({
        id: 'r' + i,
        bookId: i > 80 ? 'c' : '0',
        date: new Date(Date.UTC(2026, 0, 12 + i * 4)).toISOString().slice(0, 10),
        kind: 'read',
        pages: i === 0 ? 62 : 68,
        active: true,
        unit: 'pages',
      }));
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({ version: 8, books, settings: { onboardingDone: true }, progress: { readingLog, pomodoros: [], claimed: {} } }),
      );
    },
  });
  for (const name of ['Menú de accesos', 'Ordenador', 'Mi diario']) await page.getByRole('button', { name, exact: true }).first().click();
  const abrir = page.getByRole('button', { name: 'Pasaporte lector', exact: true });
  await expect(abrir).toBeVisible();
  const d = page.locator('.pasaporte-lector');
  const foto = async (n) => {
    await page.waitForTimeout(1100);
    if (n !== 'entrada') expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: 'qa-report/v1276-pasaporte/' + n + '-' + page.viewportSize().width + '.png' });
  };
  await abrir.scrollIntoViewIfNeeded();
  await abrir.screenshot({path: 'qa-report/v1281/entrada-' + page.viewportSize().width + '.png'});
  await foto('entrada');
  await page.evaluate(() => {
    window.efectos = [];
    document.addEventListener('animationstart', (e) => window.efectos.push(e.animationName));
  });
  await abrir.click();
  await expect(d.locator('.nums b')).toHaveText(['18', '5.842', '86']);
  await expect(d.locator('.id')).toContainText('Ana lectora');
  await foto('viaje');
  const compartir = d.getByRole('button', { name: 'Compartir sellos en mi perfil' });
  if (process.env.VITE_PASAPORTE_SOCIAL !== 'false') {
    await compartir.click();
    await expect(d.getByRole('status')).toContainText('Sellos en tu perfil');
    expect(mock.db.pasaportes_lectores).toEqual([{ user_id: mock.db.profiles[0].user_id, sellos: 15 }]);
    await page.screenshot({path: 'qa-report/v1281/compartir-' + page.viewportSize().width + '.png'});
    await d.getByRole('button', { name: 'Dejar de compartir' }).click();
    await expect(compartir).toBeVisible();
    expect(mock.db.pasaportes_lectores).toEqual([]);
  } else {
    await expect(compartir).toHaveCount(0);
    expect(solicitudes).toEqual([]);
  }
  await d.locator('.next').click();
  await expect(d.locator('dialog')).toContainText('86 de 100 días');
  await foto('pendiente');
  await page.keyboard.press('Escape');
  await expect(d.locator('dialog')).toHaveCount(0);
  await d.getByText('Sellos · 4/6').click();
  await expect(d.locator('.pas-sellos button')).toHaveCount(6);
  await expect(d.locator('.locked')).toHaveCount(2);
  await foto('sellos');
  expect(await page.evaluate(() => window.efectos)).toEqual(expect.arrayContaining(['pas-luz', 'pas-hoja', 'pas-sello', 'destello-pas']));
  for (let i = 0; i < 6; i++) {
    await d.locator('.pas-sellos button').nth(i).click();
    await expect(d.locator('dialog small')).toHaveText(i > 3 ? 'Sello por conseguir' : 'Sello conseguido');
    if (i === 3) await foto('obtenido');
    await d.locator('dialog button').click();
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await d.getByText('Mi viaje', { exact: true }).click();
  await d.getByText('Sellos · 4/6').click();
  expect(await d.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await d.locator('.pas-sellos button').first().click();
  await page.waitForTimeout(180);
  await page.goBack();
  await expect(d.locator('dialog')).toHaveCount(0);
  await expect(d).toBeVisible();
  await page.goBack();
  await expect(d).toHaveCount(0);
  await expect(abrir).toBeVisible();
  await abrir.click();
  await d.getByLabel('Volver a Mi diario').click();
  await expect(page.getByRole('button', { name: 'Registrar lectura', exact: true }).last()).toBeVisible();
});
