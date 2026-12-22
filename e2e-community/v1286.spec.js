import { test, expect } from '@playwright/test';
import JSZip from 'jszip';
import { abrirCasa } from './v190-apoyo';
async function muestra() {
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip');
  zip.file(
    'META-INF/container.xml',
    '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="libro.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
  );
  zip.file(
    'libro.opf',
    '<package version="3.0" xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>El faro de abril</dc:title><dc:creator>Alba Lago</dc:creator><dc:language>es</dc:language></metadata><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="b.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/><itemref idref="b"/></spine></package>',
  );
  const body = (t, p) => '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>' + t + '</title></head><body><h1>' + t + '</h1>' + p + '</body></html>';
  zip.file(
    'a.xhtml',
    body(
      'La última luz del puerto',
      '<p>Clara llegó al muelle cuando el último barco de la tarde soltaba amarras. En el bolsillo del abrigo llevaba una llave y un papel doblado en cuatro.</p><p>Las ventanas se encendieron una a una, como si alguien estuviera leyendo el barrio en voz baja.</p><p>Desde allí se veía la librería de su abuelo. El toldo de rayas, las macetas de albahaca y, en el piso de arriba, una sombra detrás del cristal.</p><p>Clara sacó la llave.</p>',
    ),
  );
  zip.file(
    'b.xhtml',
    body(
      'La librería',
      Array.from(
        { length: 45 },
        (_, i) => '<p>La carta número ' + (i + 1) + ' seguía en el cajón. Era de papel azul y tenía un sello con la silueta de un faro.</p>',
      ).join(''),
    ),
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}
test('Lectura EPUB y notas', async ({ page }) => {
  test.setTimeout(110000);
  page.setDefaultTimeout(8500);
  await abrirCasa(page, {
    init: () => {
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 8,
          settings: { onboardingDone: true },
          books: [{ id: 'uno', title: 'El faro de abril', author: 'Alba Lago', cover: '', pageCount: 248, status: 'reading', quotes: [] }],
        }),
      );
    },
  });
  const foto = async (name) => {
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'qa-report/v1286-final/' + name + '-' + page.viewportSize().width + '.png' });
  };
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  await click('Menú de accesos');
  await click('Mi biblioteca');
  await page.locator('.lit-libro').first().click();
  await page.locator('summary').filter({ hasText: 'Archivo EPUB' }).click();
  await page.locator('.epub-box input[type=file]').setInputFiles({ name: 'faro.epub', mimeType: 'application/epub+zip', buffer: await muestra() });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    window.anim = [];
    document.addEventListener('animationstart', (e) => window.anim.push(e.animationName));
  });
  await click('Vincular y leer');
  const root = page.locator('.epub-reader'),
    frame = page.frameLocator('.epub-reader__frame');
  const ready = async () => {
    await expect(frame.locator('h1')).toBeVisible();
    await page.waitForTimeout(700);
  };
  await ready();
  await expect(root).toHaveAttribute('data-theme', 'paper');
  await frame
    .locator('p')
    .nth(1)
    .evaluate((p) => {
      const sel = p.ownerDocument.getSelection();
      sel.removeAllRanges();
      const r = p.ownerDocument.createRange();
      r.selectNodeContents(p);
      sel.addRange(r);
    });
  await root.locator('.epub-reader__select').click();
  await root.locator('.epub-note textarea').fill('Me recuerda a las noches de verano en el puerto.');
  await root.locator('.epub-note [role=radio]').first().click();
  await foto('cita');
  await root.locator('.epub-note__actions .sheet-btn').click();
  await expect(root.locator('.epub-note')).toHaveCount(0);
  await expect(root.locator('.epub-reader__notice')).toHaveCount(0, { timeout: 10000 });
  await foto('lectura');
  await click('Activar modo noche');
  await ready();
  await click('Letra y forma de leer');
  await foto('ajustes');
  const radio = (name) => root.getByRole('radio', { name, exact: true }).click();
  await radio('Claro');
  await ready();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await radio('Noche');
  await ready();
  await click('Letra más grande');
  await ready();
  await click('Letra más pequeña');
  await ready();
  await click('Volver a la lectura');
  await click('Enfoque');
  await expect(root.locator('footer')).toHaveCount(0);
  await foto('enfoque');
  await click('Mostrar herramientas');
  await click('Mi diario');
  await expect(root.locator('.epub-sheet')).toContainText('noches de verano');
  await root.getByRole('button', { name: 'Volver a la lectura' }).click();
  expect(await page.evaluate(() => window.anim)).toEqual(expect.arrayContaining(['lector-barras', 'lector-hoja', 'lector-avance']));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    window.anim = [];
  });
  await click('Siguiente sección');
  await expect(frame.locator('h1')).toHaveText('La librería');
  await ready();
  const area = root.locator('.epub-reader__page');
  await area.evaluate((x) => (x.scrollTop = x.scrollHeight / 2));
  await page.waitForTimeout(850);
  const top = () =>
    area.evaluate(
      (x) =>
        Array.from(x.querySelector('iframe').contentDocument.querySelectorAll('p')).find((p) => p.offsetTop + p.offsetHeight > x.scrollTop + 4)?.textContent,
    );
  const before = await top();
  expect(before).toMatch(/número [1-9][0-9]/);
  await click('Activar modo día');
  await ready();
  await expect.poll(top).toBe(before);
  await click('Letra y forma de leer');
  await radio('Por páginas');
  await ready();
  await click('Volver a la lectura');
  await expect(root.locator('.epub-reader__label')).toContainText('Pág.');
  await foto('pagina');
  await click('Letra y forma de leer');
  await radio('Continuo');
  await ready();
  await click('Volver a la lectura');
  await expect.poll(top).toBe(before);
  expect(await page.evaluate(() => window.anim.filter((x) => x.startsWith('lector-')))).toEqual([]);
});
