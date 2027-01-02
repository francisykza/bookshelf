import { test, expect } from '@playwright/test';
import { ANA, abrirCasa } from './v190-apoyo';
test.use({ video: 'off' });
for (const tipo of ['plan', 'ebook', 'recuperar'])
  test('Acceso Libo ' + tipo, async ({ page }) => {
    test.setTimeout(100000);
    page.setDefaultTimeout(10500);
    page.on('pageerror', (e) => {
      throw e;
    });
    const foto = (n) => page.screenshot({ path: 'qa-report/v1345-app/' + n + '-' + page.viewportSize().width + '.png' });
    const hora = (m) => page.clock.setFixedTime(new Date(Date.parse('2026-12-23T12:00:00Z') + m * 60000));
    await hora(0);
    await page.emulateMedia({ reducedMotion: tipo === 'plan' ? 'no-preference' : 'reduce' });
    await page.addInitScript((v) => {
      window.tipoLibro = v;
    }, tipo);
    if (tipo === 'plan') await page.addInitScript(uid=>localStorage.setItem('bookshelf:correo:'+uid, '2026-11'), ANA.id);
    await abrirCasa(page, {
      init: () => {
        if (localStorage.getItem('bookshelf:v1')) return;
        const ebook = window.tipoLibro === 'ebook';
        const book = { id: 'a', title: 'El faro de abril', author: 'Alba Lago', status: 'reading', pageCount: 330, currentPage: 180, quotes: [] };
        if (ebook) Object.assign(book, { trackBy: 'percent', currentPercent: 36.5, pageCount: null });
        if (window.tipoLibro === 'plan') book.readingPlan = { start: 180, day: '2026-12-23', unit: 'pages', days: Array(7).fill(true), end: '2027-01-01' };
        const marks = ebook ? {} : { a: { chapter: 'Capítulo 12', note: 'La carta sigue en el faro.', position: 'Pág. 180 de 330', at: '2026-12-23' } };
        localStorage.setItem(
          'bookshelf:v1',
          JSON.stringify({
            version: 8,
            settings: { onboardingDone: true, currentBookId: 'a', readingMarks: marks },
            books: [book],
            progress: { readingLog: [], pomodoros: [], claimed: {} },
          }),
        );
      },
    });
    const abrir = async () => {
      await page.getByLabel('Libo, el gato guía').click();
      await expect(page.locator('.leer345')).toBeVisible();
      await page.waitForTimeout(600);
      await foto('acceso');
      await page.locator('.leer345').click();
    };
    await abrir();
    const d = page.locator('.ficha345');
    await expect(d).toBeVisible();
    await page.waitForTimeout(1300);
    await foto(tipo);
    await expect(page.locator('.plab-board-sharp:visible')).toHaveCount(0);
    await expect(d).toContainText('El faro de abril');
    expect(await d.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    if (tipo === 'ebook') {
      await expect(d).toContainText('36,5');
      await expect(d.locator('.nota345')).toHaveCount(0);
      await d.getByText('10 min').click();
    } else await expect(d).toContainText('La carta sigue en el faro.');
    if (tipo === 'plan') {
      await d.locator('.cerrar345').click();
      await expect(d).toHaveCount(0);
      await abrir();
    }
    await d.getByText('Empezar a leer').click();
    await expect(page.getByRole('timer')).toHaveText(tipo === 'ebook' ? '10:00' : '20:00');
    await hora(4);
    await expect(page.getByRole('timer')).toHaveText(tipo === 'ebook' ? '06:00' : '16:00');
    await page.waitForTimeout(1100);
    await foto('reloj-' + tipo);
    const captura = (fase) => page.screenshot({path:'qa-report/v1346-app/'+fase+'-'+page.viewportSize().width+'.png'});
    const pose = (nombre) => expect(page.locator('canvas[data-libo344]')).toHaveAttribute('data-libo344', nombre);
    await page.locator('.r344-pausa').click();
    await pose('siesta');
    await expect(page.locator('.r344-pausa')).toHaveText('Reanudar');
    await hora(34);
    await expect(page.getByRole('timer')).toHaveText(tipo === 'ebook' ? '06:00' : '16:00');
    await captura('pausa-'+tipo);
    expect(await page.locator('.descanso346').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
    if (tipo === 'plan') {
      await page.locator('.r344-pausa').click();
      await pose('despertando');
      await pose('mesa');
      await captura('reanudar');
      await page.locator('.r344-pausa').click();
      await pose('cerrando');
      await page.locator('.r344-pausa').click();
      await pose('mesa');
    }
    if (tipo === 'recuperar') {
      await page.reload();
      await hora(38);
      await page.locator('.plab-primary').waitFor();
      if (!(await page.locator('.rr-time').isVisible())) await abrir();
      await expect(page.locator('.rr-time')).toContainText('16 min');
      await page.locator('.rr-panel .mr-end').click();
      await expect(page.locator('.r344-reloj')).toBeVisible();
      await expect(page.getByRole('timer')).toHaveText('16:00');
    }
    await page.locator('.r344-fin').click();
    await expect(page.locator('.mr-summary')).toContainText('4 min');
    await expect(page.locator('.mr-summary')).toContainText(tipo === 'plan' ? 'Meta de hoy' : 'Lectura libre');
    const log = () => page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).progress.readingLog);
    expect(await log()).toHaveLength(0);
    await page.locator('.reading-form__input input:visible').fill(tipo === 'ebook' ? '40,5' : '195');
    await page.locator('.reading-form__save:visible').click();
    await expect.poll(log).toHaveLength(1);
    expect((await log())[0]).toMatchObject({ bookId: 'a', minutes: 4 });
    const aviso = page.locator('.guardado347');
    await expect(aviso).toContainText(tipo === 'ebook' ? '40,5' : 'Página 195 de 330');
    await expect(aviso).toContainText('4 min');
    await pose('guardado');
    await page.waitForTimeout(1500);
    await page.screenshot({path:'qa-report/v1347-app/'+tipo+'-'+page.viewportSize().width+'.png'});
    expect(await aviso.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
    if(tipo==='plan'){
      await aviso.getByText('Ver resumen').click();
      await page.locator('.bl-close').click();
      await expect(aviso).toBeVisible();
    }
    if(tipo==='ebook') await expect(page.locator('.plab-primary__pct')).toContainText('40,5');
    if(tipo==='recuperar'){
      await expect(aviso).toHaveCount(0, {timeout:10000});
      await expect(page.locator('canvas[data-libo344]')).toHaveCount(0);
      expect(await log()).toHaveLength(1);
      return;
    }
    await aviso.getByText('Deshacer').click();
    await expect.poll(log).toHaveLength(0);
    await expect(page.locator('canvas[data-libo344]')).toHaveCount(0);
  });
