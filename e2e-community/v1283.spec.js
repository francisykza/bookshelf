import { test, expect } from '@playwright/test';
import { abrirCasa, ANA } from './v190-apoyo';

test('Colecciones: progreso privado, filtros, búsqueda y orden', async ({ page }) => {
  test.setTimeout(100000);
  page.setDefaultTimeout(9000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const mock = await abrirCasa(page, {
    init: () => {
      const titles = [
        'El faro de abril',
        'Las islas de sal',
        'Al otro lado del mar',
        'Cartas de otoño',
        'La casa azul',
        'El bosque de cristal',
        'Medianoche',
        'La librería del puerto',
        'Agosto',
      ];
      const books = Array.from({ length: 104 }, (_, i) => ({
        id: String(i),
        title: titles[i] ?? 'Zafiro ' + i,
        author: 'Alba Lago',
        pageCount: 200,
        cover: '',
        status: [0, 1, 3, 5, 6, 7].includes(i) ? 'read' : 'want',
        favorite: i === 0,
      }));
      localStorage.setItem('bookshelf:v1', JSON.stringify({ version: 6, books, settings: { onboardingDone: true } }));
    },
  });
  const libros = await page.evaluate(() => JSON.parse(localStorage.getItem('bookshelf:v1')).books);
  for (const [i, title] of ['Historias de mar', 'Tardes de otoño', 'Para releer'].entries()) {
    mock.db.collections.push({
      id: 'c' + (i + 1),
      updated_at: new Date(2026, 0, 10 - i).toISOString(),
      owner: ANA.id,
      title,
      visible: i === 1,
      books: [
        [0, 1, 2],
        [4, 8, 3],
        [0, 5, 6],
      ][i].map((id) => ({ id: String(id), title: libros.find((b) => b.id === String(id)).title, author: 'Alba Lago', cover: '' })),
    });
  }
  const d = page.locator('.pc-sheet');
  const foto = async (n) => {
    await page.waitForTimeout(1100);
    await page.screenshot({ path: 'qa-report/v1283-final/' + n + '-' + page.viewportSize().width + '.png' });
  };
  const pulsar = (name) => page.getByRole('button', { name, exact: true }).first().click();
  await pulsar('Menú de accesos');
  await pulsar('Mi biblioteca');
  await page.evaluate(() => {
    window.anim = [];
    document.addEventListener('animationstart', (e) => window.anim.push(e.animationName));
    document.documentElement.dataset.uiTheme = 'dia';
  });
  await foto('acceso');
  await pulsar('Colecciones');
  await expect(d.locator('.pc-card')).toHaveCount(3);
  await expect(d.locator('.pc-card').filter({ hasText: 'Historias de mar' })).toContainText('2 de 3 leídos');
  await foto('panel');
  expect(await d.evaluate((x) => x.scrollWidth <= x.clientWidth)).toBe(true);
  expect(await page.evaluate(() => window.anim)).toEqual(expect.arrayContaining(['pc-abrir', 'pc-abanico', 'pc-avance']));
  await d.locator('.pc-elegir').filter({ hasText: 'Historias de mar' }).click();
  const count = page.locator('.plab-library__count');
  await expect(count).toContainText('3 libros');
  await pulsar('Filtros y orden');
  await page.getByLabel('Favoritos', { exact: true }).check();
  await expect(count).toContainText('1 libro');
  await pulsar('Filtros y orden');
  await foto('filtrada');
  await page.locator('.lit-libro').first().click();
  await page.locator('.lit-ficha').getByRole('button', { name: 'Volver', exact: true }).click();
  await expect(count).toContainText('1 libro');
  await pulsar('Quitar colección Historias de mar');
  await pulsar('Colecciones');
  await pulsar('Editar Historias de mar');
  await foto('editar');
  await pulsar('Añadir libros');
  await foto('elegir');
  await pulsar('Cartas de otoño, Alba Lago');
  await expect.poll(() => page.evaluate(() => window.anim.includes('ce-elegir'))).toBe(true);
  await page.getByRole('dialog', { name: 'Añadir libros' }).getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.locator('.ce .row')).toHaveCount(3);
  await pulsar('Cancelar');
  await d.getByText('Crear colección', { exact: false }).click();
  async function nombre(t) {
    await pulsar('Editar nombre');
    await page.getByLabel('Título', { exact: true }).fill(t);
    await page.getByRole('dialog', { name: 'Nombre de la colección' }).getByRole('button', { name: 'Listo' }).click();
  }
  await nombre('Por descubrir');
  await pulsar('Añadir libros');
  for (const t of ['Zafiro 99', 'El faro de abril']) {
    await page.getByRole('dialog', { name: 'Añadir libros' }).getByRole('searchbox').fill(t);
    await pulsar(t + ', Alba Lago');
  }
  await pulsar('Confirmar selección');
  await pulsar('Ordenar');
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.matches('.ce .row')) window.anim.push('ce-mover');
      return animate.apply(this, args);
    };
  });
  await pulsar('Subir El faro de abril');
  expect(await page.evaluate(() => window.anim)).toContain('ce-mover');
  await foto('orden');
  await pulsar('Listo');
  await pulsar('Opciones de El faro de abril');
  await page.getByLabel('Frase del libro').fill('Junto al mar');
  await pulsar('Listo');
  await pulsar('Guardar colección');
  await expect.poll(() => page.evaluate(() => window.anim.includes('ce-destello'))).toBe(true);
  await expect(d.locator('.pc-card')).toHaveCount(4);
  const nueva = mock.db.collections.find((x) => x.title === 'Por descubrir');
  expect(nueva.visible).toBe(false);
  expect(nueva.books.map((b) => b.id)).toEqual(['0', '99']);
  expect(nueva.books[0]).not.toHaveProperty('favorite');
  expect(nueva.books[0]).not.toHaveProperty('status');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    window.anim = [];
    document.documentElement.dataset.uiTheme = 'noche';
  });
  await pulsar('Editar Por descubrir');
  await expect(page.locator('.ce .row').first()).toContainText('Junto al mar');
  await pulsar('Ordenar');
  await pulsar('Bajar El faro de abril');
  await nombre('Por descubrir en otoño');
  await pulsar('Guardar colección');
  await expect(d.locator('.pc-card').first()).toContainText('Por descubrir en otoño');
  expect(mock.db.collections).toHaveLength(4);
  expect(await page.evaluate(() => window.anim.filter((x) => /^(pc|ce)-/.test(x)))).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(d).toHaveCount(0);
  await expect(count).toBeVisible();
  await pulsar('Colecciones');
  await expect(d.locator('.pc-card')).toHaveCount(4);
  await page.goBack();
  await expect(d).toHaveCount(0);
  await expect(count).toBeVisible();
});
