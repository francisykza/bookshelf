import { test, expect } from '@playwright/test';
import { abrirCasa, ANA } from './v190-apoyo';
test.use({ video: 'off' });
for (const modo of ['noche', 'dia', 'automatico'])
  test('Cinco minutos más ' + modo, async ({ page }) => {
    test.setTimeout(110000);
    page.setDefaultTimeout(11000);
    page.on('pageerror', (e) => {
      throw e;
    });
    const foto = (n) => page.screenshot({ path: 'qa-report/v1349-app/' + n + '-' + page.viewportSize().width + '.png' });
    const hora = (m) => page.clock.setFixedTime(new Date(Date.parse('2026-12-23T12:00:00Z') + m * 60000));
    await hora(0);
    await page.emulateMedia({ reducedMotion: modo === 'noche' ? 'no-preference' : 'reduce' });
    await page.addInitScript(
      ({ modo, id }) => {
        sessionStorage.setItem('libotown:horaSesion', modo === 'noche' ? 'noche' : 'dia');
        sessionStorage.setItem('libotown:climaSesion', modo === 'noche' ? 'lluvia' : 'despejado');
        if (modo !== 'dia') localStorage.setItem('bookshelf:correo:' + id, '2026-11');
      },
      { modo, id: ANA.id },
    );
    await abrirCasa(page, {
      init: () => {
        if (localStorage.getItem('bookshelf:v1')) return;
        localStorage.setItem(
          'bookshelf:v1',
          JSON.stringify({
            version: 8,
            settings: { onboardingDone: true, currentBookId: 'a' },
            books: [{ id: 'a', title: 'El faro de abril', author: 'Alba Lago', status: 'reading', pageCount: 330, currentPage: 180, quotes: [] }],
            progress: { readingLog: [], pomodoros: [], claimed: {} },
          }),
        );
      },
    });
    await page.getByLabel('Libo, el gato guía').click();
    await page.locator('.leer345').click();
    await page.getByText('Empezar a leer').click();
    const reloj = page.getByRole('timer');
    const boton = (nombre) => page.getByRole('button', { name: nombre, exact: true });
    const cinco = boton('Añadir cinco minutos');
    await expect(reloj).toHaveText('20:00');
    if (modo === 'noche') await boton('Luz de lectura').click();
    await hora(18.9);
    await expect(reloj).toHaveText('01:06');
    await expect(cinco).toHaveCount(0);
    await hora(19.2);
    await expect(reloj).toHaveText('00:48');
    await expect(cinco).toBeVisible();
    if (modo !== 'noche') await expect(cinco.locator('svg')).toHaveCSS('animation-name', 'none');
    await page.waitForTimeout(1620);
    await foto(modo);
    if (modo === 'automatico') {
      await hora(20);
      await expect(page.locator('.mr-summary')).toContainText('20 min');
      return;
    }
    await cinco.click();
    await expect(reloj).toHaveText('05:48');
    await expect(cinco).toHaveCount(0);
    await foto('ampliada-' + modo);
    if (modo === 'dia') {
      await page.reload();
      await hora(35);
      await page.locator('.plab-primary').waitFor();
      if (!(await page.locator('.rr-time').isVisible())) {
        await page.getByLabel('Libo, el gato guía').click();
        await page.locator('.leer345').click();
      }
      await expect(page.locator('.rr-time')).toContainText('25 minutos');
      await page.locator('.rr-panel .mr-end').click();
      await expect(reloj).toHaveText('05:48');
      await page.locator('.r344-fin').click();
      await expect(page.locator('.mr-summary')).toContainText('19 min');
      return;
    }
    await boton('Pausar').click();
    await hora(49.2);
    await expect(reloj).toHaveText('05:48');
    await boton('Reanudar').click();
    await hora(54);
    await expect(cinco).toBeVisible();
    await hora(55);
    await expect(page.locator('.mr-summary')).toContainText('25 min');
    await page.locator('.reading-form__input input:visible').fill('195');
    await page.locator('.reading-form__save:visible').click();
    const log = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).progress.readingLog);
    await expect.poll(log).toHaveLength(1);
    expect((await log())[0]).toMatchObject({ bookId: 'a', minutes: 25 });
  });
