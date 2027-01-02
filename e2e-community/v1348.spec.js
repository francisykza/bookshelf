import { test, expect } from '@playwright/test';
import { abrirCasa, ANA } from './v190-apoyo';
test.use({ video: 'off' });
for (const modo of ['noche', 'dia', 'automatico'])
  test('Luz de lectura ' + modo, async ({ page }) => {
    test.setTimeout(110000);
    page.setDefaultTimeout(11000);
    page.on('pageerror', (e) => {
      throw e;
    });
    const foto = (n) => page.screenshot({ path: 'qa-report/v1348-app/' + n + '-' + page.viewportSize().width + '.png' });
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
    await expect(reloj).toHaveText('20:00');
    await hora(4);
    await expect(reloj).toHaveText('16:00');
    await page.waitForTimeout(900);
    await foto('entrada-' + modo);
    await boton('Luz de lectura').click();
    await page.waitForTimeout(1150);
    await expect(page.locator('.plab-controls')).toBeHidden();
    await expect(reloj).toHaveText('16:00');
    await expect(boton('Mostrar controles')).toBeVisible();
    await foto(modo);
    if (modo === 'automatico') {
      await hora(21);
      await expect(page.locator('.mr-summary')).toContainText('20 min');
      await expect(page.locator('.r344')).toHaveCount(0);
      return;
    }
    await boton('Pausar').click();
    await hora(34);
    await expect(page.locator('canvas[data-libo344]')).toHaveAttribute('data-libo344', 'siesta');
    await expect(reloj).toHaveText('16:00');
    await foto('pausa-' + modo);
    await boton('Reanudar').click();
    await hora(35);
    await expect(reloj).toHaveText('15:00');
    if (modo === 'dia') await page.goBack();
    else await boton('Mostrar controles').click();
    await expect(boton('Terminar')).toBeVisible();
    await expect(page.locator('.plab-controls')).toBeVisible();
    await expect(reloj).toHaveText('15:00');
    await page.waitForTimeout(1200);
    await foto('vuelta-' + modo);
    expect(await page.evaluate(() => [sessionStorage.getItem('libotown:horaSesion'), sessionStorage.getItem('libotown:climaSesion')])).toEqual([
      modo,
      modo === 'noche' ? 'lluvia' : 'despejado',
    ]);
    await boton('Terminar').click();
    await expect(page.locator('.mr-summary')).toContainText('5 min');
  });
