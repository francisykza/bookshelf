import { test, expect } from '@playwright/test';
import { inicio } from './v1325-apoyo';
import { abrirCasa } from './v190-apoyo';
test.use({ video: 'off' });
async function observarOro(page) {
  // Comprueba qué valores llegan al shader durante la maniobra sin grabar vídeo.
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype,
      location = gl.getUniformLocation,
      uniform = gl.uniform1f;
    const oro = new WeakSet();
    window.destellos328 = 0;
    gl.getUniformLocation = function (program, name) {
      const loc = location.call(this, program, name);
      if (loc && name === 'oro328') oro.add(loc);
      return loc;
    };
    gl.uniform1f = function (loc, value) {
      if (oro.has(loc) && value > 0 && value < 1.26) window.destellos328++;
      return uniform.call(this, loc, value);
    };
  });
}
function errores(page) {
  const lista = [];
  page.on('pageerror', (e) => lista.push(e.message));
  page.on('console', (m) => {
    if (/Shader Error|VALIDATE_STATUS|GL_INVALID|WebGLProgram:|shader failed/i.test(m.text())) lista.push(m.text());
  });
  return lista;
}
const foto = async (page, n) => {
  await page.waitForTimeout(360);
  await page.screenshot({ path: 'qa-report/v1328-app/' + n + '-' + page.viewportSize().width + '.png' });
};
test('Tela, oro y materiales en el piso y al acercarse', async ({ page }) => {
  const lista = errores(page);
  await observarOro(page);
  await inicio(page);
  await expect(page.locator('.marca325')).toBeVisible();
  await foto(page, 'piso');
  expect(await page.evaluate(() => window.__pisoLab().debug().book.coverReal)).toBe(false);
  await page.evaluate(() => window.__pisoLab().leanToBook(true));
  await foto(page, 'barquito');
  expect(await page.evaluate(() => window.destellos328)).toBeGreaterThan(0);
  await page.evaluate(() => window.__pisoLab().leanToBook(false));
  await page.evaluate(() => window.__pisoLab().zoomShelf(2));
  await foto(page, 'estanteria');
  await page.evaluate(() => window.__pisoLab().zoomShelf(null));
  await page.evaluate(() => window.__pisoLab().lookTo(0.18));
  await foto(page, 'giro');
  await page.evaluate(() => window.__pisoLab().lookTo(0));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const h of ['dia', 'noche']) {
    await page.evaluate((h) => window.__pisoLab().setHora(h), h);
    await foto(page, h);
  }
  await page.evaluate(() => window.__pisoLab().leanToBook(true));
  await expect(page.locator('.marca325')).toBeVisible();
  expect(lista).toEqual([]);
});
test('La portada original se conserva en mesa y estantería', async ({ page }) => {
  const lista = errores(page);
  await observarOro(page);
  await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [
            { id: 'uno', title: 'El faro de abril', cover: '/lab/covers/c1.png', pageCount: 300, currentPage: 130, status: 'reading', quotes: [] },
            { id: 'dos', title: 'Alba', status: 'read', quotes: [] },
          ],
          settings: { onboardingDone: true, currentBookId: 'uno' },
          progress: { readingLog: [] },
        }),
      ),
  });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const d = window.__pisoLab().debug();
        return [d.book?.coverReal, d.shelf.coverReal];
      }),
    )
    .toEqual([true, true]);
  await page.evaluate(() => window.__pisoLab().leanToBook(true));
  await foto(page, 'original');
  expect(await page.evaluate(() => window.destellos328)).toBe(0);
  expect(lista).toEqual([]);
});
test('Respeta los acabados del piso y deja sitio para un título largo', async ({ page }) => {
  const lista = errores(page);
  const mock = await abrirCasa(page, {
    init: () =>
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [
            {
              id: 'uno',
              title: 'El largo viaje de la pequeña biblioteca que cruzó el mar al amanecer',
              pageCount: 300,
              currentPage: 130,
              status: 'reading',
              quotes: [],
            },
          ],
          settings: { onboardingDone: true, currentBookId: 'uno' },
          progress: { readingLog: [] },
        }),
      ),
  });
  const piso = mock.db.pisos[0];
  piso.layout = structuredClone(piso.layout);
  piso.layout.pared = 'salvia';
  piso.layout.suelo = 'damero';
  piso.layout.items.find((i) => i.id === 'lampara-pie').tono = 2;
  await page.reload();
  await page.locator('.plab-stage[data-ready]').waitFor({ timeout: 30000 });
  await page.evaluate(() => window.__pisoLab().setHora('dia'));
  await expect.poll(() => page.evaluate(() => window.__pisoLab().debug().transicionLuz)).toBe(false);
  await foto(page, 'personalizado');
  await page.evaluate(() => window.__pisoLab().leanToBook(true));
  await foto(page, 'titulo');
  expect(lista).toEqual([]);
});
